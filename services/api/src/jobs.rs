//! B-019 (09 §8.6): the Postgres job queue, without Redis or BullMQ. Next.js enqueues a row (kind, payload, dedupe
//! key; `lib/media/variant-jobs.ts`); this module owns the processing columns (attempts, lease, retry time, error,
//! completion). Due rows are claimed with `for update skip locked`, so concurrent runners never take the same job, and a
//! claim leases the row: a runner that dies mid-job leaves a lease that expires, and the job is taken again. At least
//! once, so every handler is idempotent. A cron invocation or the `invitesion-jobs` binary runs `run_due`.

use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use sqlx::{PgPool, Row};
use time::{Duration, PrimitiveDateTime};

use crate::media;
use crate::payment;
use crate::payment::decision::{SUPPORTED_CURRENCIES, order_currency};
use crate::retention::{self, parse_js_instant};
use crate::storage::Storage;

/// How long a claim holds a job before another runner may take it again.
pub const LEASE: Duration = Duration::minutes(5);

/// Phase D (M5): expire overdue `PENDING` orders and release their held coupon reservations.
pub const ORDER_EXPIRY_JOB: &str = "order_expiry";
pub const ORDER_EXPIRY_MAX_ATTEMPTS: i32 = 10;

/// Phase D (M6/M7): classify a pending or closed order against a verified provider observation.
pub const ORDER_RECONCILE_JOB: &str = "order_reconcile";
pub const ORDER_RECONCILE_MAX_ATTEMPTS: i32 = 10;

/// Maximum grace window accepted by `ORDER_EXPIRY_GRACE_SECONDS` (24 hours).
const MAX_EXPIRY_GRACE_SECONDS: i64 = 86_400;

/// `jobs.last_error` is a `varchar(500)`; errors name keys and causes, never personal data.
const ERROR_MAX_CHARS: usize = 500;

/// `payment_events.event_id` is a `varchar(200)`.
const EVENT_ID_MAX_CHARS: usize = 200;

/// Stored `orders.status` values (`lib/db/schema.ts`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum OrderStatus {
    Pending,
    Paid,
    Failed,
    Expired,
}

impl OrderStatus {
    pub fn parse(raw: &str) -> Option<Self> {
        match raw {
            "PENDING" => Some(Self::Pending),
            "PAID" => Some(Self::Paid),
            "FAILED" => Some(Self::Failed),
            "EXPIRED" => Some(Self::Expired),
            _ => None,
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::Pending => "PENDING",
            Self::Paid => "PAID",
            Self::Failed => "FAILED",
            Self::Expired => "EXPIRED",
        }
    }

    pub fn is_final(self) -> bool {
        !matches!(self, Self::Pending)
    }
}

/// Configuration for the periodic M5 order-expiry sweep.
///
/// Enabled by default (only affects `PENDING` orders whose `expires_at` is set and past cutoff, so manual windowless
/// QRIS orders are never touched). Set `ORDER_EXPIRY_SWEEP=off` to pause the sweep without redeploying.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct OrderExpiryConfig {
    pub enabled: bool,
    pub grace_seconds: i64,
}

impl Default for OrderExpiryConfig {
    fn default() -> Self {
        Self { enabled: true, grace_seconds: 0 }
    }
}

/// Parses `ORDER_EXPIRY_GRACE_SECONDS` strictly as a whole number in `0..=86400`; invalid values fall back to `0`.
pub fn parse_grace_seconds(raw: Option<&str>) -> i64 {
    let Some(value) = raw.map(str::trim).filter(|s| !s.is_empty()) else {
        return 0;
    };
    if !value.bytes().all(|b| b.is_ascii_digit()) {
        return 0;
    }
    value.parse::<i64>().ok().filter(|&secs| (0..=MAX_EXPIRY_GRACE_SECONDS).contains(&secs)).unwrap_or(0)
}

impl OrderExpiryConfig {
    pub fn from_env() -> Self {
        Self::from_lookup(&|name| std::env::var(name).ok())
    }

    pub fn from_lookup(env: &dyn Fn(&str) -> Option<String>) -> Self {
        let enabled = !matches!(
            env("ORDER_EXPIRY_SWEEP").as_deref().map(str::trim),
            Some(raw)
                if raw.eq_ignore_ascii_case("off")
                    || raw.eq_ignore_ascii_case("false")
                    || raw == "0"
                    || raw.eq_ignore_ascii_case("no")
        );
        let grace_seconds = parse_grace_seconds(env("ORDER_EXPIRY_GRACE_SECONDS").as_deref());
        Self { enabled, grace_seconds }
    }

    pub fn cutoff(&self, now: PrimitiveDateTime) -> PrimitiveDateTime {
        now - Duration::seconds(self.grace_seconds)
    }
}

/// Read-only view of an order evaluated by the M5 expiry rule.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct OrderExpirySnapshot {
    pub order_id: i32,
    pub status: String,
    pub expires_at: Option<PrimitiveDateTime>,
    /// Number of `order_coupons` rows currently attached to this order.
    pub held_coupon_count: usize,
}

/// Pure M5 decision for a single order at a given expiry cutoff.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ExpiryDecision {
    /// Order is `PENDING` and past its cutoff; transition to `EXPIRED` and release `release_coupons` reservations.
    Expire { release_coupons: usize },
    /// Order is `PENDING` without a payment window (e.g., manual QRIS); closed only by operator action.
    KeepPendingNoWindow,
    /// Order is `PENDING` and still inside its payment window (`expires_at > cutoff`).
    KeepPendingNotDue,
    /// Order is already `PAID`; never mutate.
    SkipAlreadyPaid,
    /// Order is already `EXPIRED` or `FAILED`; idempotent no-op.
    SkipAlreadyClosed(OrderStatus),
    /// Unrecognized status value; refuse to mutate.
    SkipUnknownStatus,
}

/// Pure M5 decision function: matches `liveRedemption` in `lib/payment/service.ts` (`expires_at > cutoff` is live;
/// `expires_at <= cutoff` has elapsed). Never expires `PAID` orders or windowless (`expires_at IS NULL`) orders.
pub fn decide_order_expiry(order: &OrderExpirySnapshot, cutoff: PrimitiveDateTime) -> ExpiryDecision {
    match OrderStatus::parse(&order.status) {
        Some(OrderStatus::Paid) => ExpiryDecision::SkipAlreadyPaid,
        Some(status @ (OrderStatus::Expired | OrderStatus::Failed)) => ExpiryDecision::SkipAlreadyClosed(status),
        None => ExpiryDecision::SkipUnknownStatus,
        Some(OrderStatus::Pending) => match order.expires_at {
            None => ExpiryDecision::KeepPendingNoWindow,
            Some(expires_at) if expires_at <= cutoff => {
                ExpiryDecision::Expire { release_coupons: order.held_coupon_count }
            }
            Some(_) => ExpiryDecision::KeepPendingNotDue,
        },
    }
}

/// Aggregate counters from an M5 order-expiry pass.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OrderExpirySummary {
    pub scanned: usize,
    pub expired: usize,
    pub coupons_released: usize,
    pub skipped_already_paid: usize,
    pub skipped_already_closed: usize,
    pub skipped_not_due: usize,
}

/// Pure batch planner for M5: returns the order IDs eligible to transition to `EXPIRED` and the exact release counts.
pub fn plan_expiry_batch(orders: &[OrderExpirySnapshot], cutoff: PrimitiveDateTime) -> (Vec<i32>, OrderExpirySummary) {
    let mut to_expire = Vec::new();
    let mut summary = OrderExpirySummary { scanned: orders.len(), ..OrderExpirySummary::default() };
    for order in orders {
        match decide_order_expiry(order, cutoff) {
            ExpiryDecision::Expire { release_coupons } => {
                to_expire.push(order.order_id);
                summary.expired += 1;
                summary.coupons_released += release_coupons;
            }
            ExpiryDecision::SkipAlreadyPaid => summary.skipped_already_paid += 1,
            ExpiryDecision::SkipAlreadyClosed(_) => summary.skipped_already_closed += 1,
            ExpiryDecision::KeepPendingNoWindow
            | ExpiryDecision::KeepPendingNotDue
            | ExpiryDecision::SkipUnknownStatus => {
                summary.skipped_not_due += 1;
            }
        }
    }
    (to_expire, summary)
}

/// Deterministic `payment_events.event_id` for an automatic M5 expiry transition.
pub fn expiry_event_id(reference: &str) -> String {
    bounded_event_id(&format!("expiry-sweep:{reference}"))
}

/// Provider-reported payment state read independently from the gateway (M6/M7).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ProviderPaymentState {
    Paid,
    Unpaid,
    Closed,
    Unknown,
}

/// Verified provider-side snapshot of an order's charge (no PII: IDs, rail, method, minor-unit amount, state only).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProviderObservation {
    pub rail: String,
    pub state: ProviderPaymentState,
    #[serde(default)]
    pub paid_amount: Option<i64>,
    #[serde(default)]
    pub paid_currency: Option<String>,
    #[serde(default)]
    pub payment_method: Option<String>,
    #[serde(default)]
    pub provider_transaction_id: Option<String>,
    #[serde(default)]
    pub provider_request_id: Option<String>,
    /// Optional payment timestamp reported by the provider.
    #[serde(default)]
    pub paid_at: Option<PrimitiveDateTime>,
}

/// Local database snapshot of an order for M6/M7 reconciliation.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LocalOrderState {
    pub order_id: i32,
    pub reference: String,
    pub status: String,
    pub rail: String,
    pub amount: i64,
    pub currency: String,
    pub expires_at: Option<PrimitiveDateTime>,
    pub provider_request_id: Option<String>,
    pub provider_transaction_id: Option<String>,
    pub has_paid_payment_row: bool,
}

/// M6/M7 reconciliation outcome categories.
///
/// Only `ReadyToSettle` permits downstream settlement/activation. Every `*_hold` variant must be preserved for
/// operator review and must NEVER silently activate an invitation.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ReconcileClassification {
    AlreadySettled,
    MethodMismatchHold,
    AmountMismatchHold,
    ExpiredLatePaymentHold,
    StillPending,
    ReadyToSettle,
}

impl ReconcileClassification {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::AlreadySettled => "already_settled",
            Self::MethodMismatchHold => "method_mismatch_hold",
            Self::AmountMismatchHold => "amount_mismatch_hold",
            Self::ExpiredLatePaymentHold => "expired_late_payment_hold",
            Self::StillPending => "still_pending",
            Self::ReadyToSettle => "ready_to_settle",
        }
    }

    pub fn requires_operator_review(self) -> bool {
        matches!(self, Self::MethodMismatchHold | Self::AmountMismatchHold | Self::ExpiredLatePaymentHold)
    }

    pub fn permits_activation(self) -> bool {
        matches!(self, Self::ReadyToSettle)
    }

    /// Fits `payment_events.status` (`varchar(30)`).
    pub fn audit_event_status(self) -> Option<&'static str> {
        match self {
            Self::MethodMismatchHold => Some("HOLD_METHOD_MISMATCH"),
            Self::AmountMismatchHold => Some("HOLD_AMOUNT_MISMATCH"),
            Self::ExpiredLatePaymentHold => Some("HOLD_EXPIRED_LATE_PAYMENT"),
            Self::AlreadySettled | Self::StillPending | Self::ReadyToSettle => None,
        }
    }
}

/// Full M6/M7 reconciliation decision for one order.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReconcileDecision {
    pub classification: ReconcileClassification,
    pub requires_operator_review: bool,
    pub permits_activation: bool,
    pub reason: String,
}

impl ReconcileDecision {
    fn new(classification: ReconcileClassification, reason: impl Into<String>) -> Self {
        Self {
            classification,
            requires_operator_review: classification.requires_operator_review(),
            permits_activation: classification.permits_activation(),
            reason: reason.into(),
        }
    }
}

/// Aggregate counters from classifying a batch of reconciliation checks.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReconcileBatchSummary {
    pub total: usize,
    pub already_settled: usize,
    pub method_mismatch_hold: usize,
    pub amount_mismatch_hold: usize,
    pub expired_late_payment_hold: usize,
    pub still_pending: usize,
    pub ready_to_settle: usize,
    pub operator_holds: usize,
}

fn is_valid_method_for_rail(order_rail: &str, provider: &ProviderObservation) -> Result<(), String> {
    if !provider.rail.trim().eq_ignore_ascii_case(order_rail) {
        return Err(format!("provider rail '{}' does not match order rail '{}'", provider.rail.trim(), order_rail));
    }
    if order_rail.eq_ignore_ascii_case("qris") {
        match provider.payment_method.as_deref().map(str::trim) {
            Some(method) if method.eq_ignore_ascii_case("qris") => Ok(()),
            Some(method) if !method.is_empty() => {
                Err(format!("non-QRIS payment method '{method}' received on QRIS rail (Q-O20 hold)"))
            }
            _ => Err("missing payment method on QRIS rail (Q-O20 hold)".into()),
        }
    } else if order_rail.eq_ignore_ascii_case("stripe") {
        match provider.payment_method.as_deref().map(str::trim) {
            Some("") => Err("empty payment method on Stripe rail".into()),
            Some(method) if method.eq_ignore_ascii_case("qris") => {
                Err("QRIS payment method reported on Stripe rail".into())
            }
            _ => Ok(()),
        }
    } else {
        Err(format!("unsupported order rail '{order_rail}'"))
    }
}

fn is_late_for_pending_order(
    expires_at: Option<PrimitiveDateTime>,
    provider_paid_at: Option<PrimitiveDateTime>,
    now: PrimitiveDateTime,
) -> bool {
    let Some(expires_at) = expires_at else {
        return false;
    };
    match provider_paid_at {
        Some(paid_at) => paid_at > expires_at,
        None => expires_at <= now,
    }
}

/// Pure M6/M7 reconciliation classifier comparing local order state against a verified provider observation.
///
/// Guarantees:
/// - Already-`PAID` orders return `AlreadySettled` (idempotent, never re-activated).
/// - Non-paid provider states never activate an order (`StillPending` for pending orders, `AlreadySettled` for terminal
///   `EXPIRED`/`FAILED` orders).
/// - Late payments on `EXPIRED`/`FAILED` orders or elapsed windows without proof of timely payment return
///   `ExpiredLatePaymentHold`.
/// - Wrong rail or non-QRIS payment method on the `qris` rail (Q-O20) returns `MethodMismatchHold`.
/// - Missing, non-positive, wrong-currency, underpaid, or overpaid amounts return `AmountMismatchHold`.
/// - Only an exact match on a live `PENDING` order returns `ReadyToSettle`.
pub fn reconcile_order_state(
    order: &LocalOrderState,
    provider: &ProviderObservation,
    now: PrimitiveDateTime,
) -> ReconcileDecision {
    let status = OrderStatus::parse(&order.status);

    if matches!(status, Some(OrderStatus::Paid)) {
        let reason = if order.has_paid_payment_row {
            "order is already settled with a recorded payment"
        } else {
            "order is already marked PAID"
        };
        return ReconcileDecision::new(ReconcileClassification::AlreadySettled, reason);
    }

    match provider.state {
        ProviderPaymentState::Paid => {}
        non_paid => {
            return match status {
                Some(OrderStatus::Expired | OrderStatus::Failed) => ReconcileDecision::new(
                    ReconcileClassification::AlreadySettled,
                    format!("order is terminal ({}) and provider reports no payment", order.status),
                ),
                Some(OrderStatus::Pending) => {
                    let detail = match non_paid {
                        ProviderPaymentState::Unpaid => "provider reports payment still unpaid",
                        ProviderPaymentState::Closed => "provider reports request closed without payment",
                        ProviderPaymentState::Unknown | ProviderPaymentState::Paid => {
                            "provider status is unresolved; order stays pending"
                        }
                    };
                    ReconcileDecision::new(ReconcileClassification::StillPending, detail)
                }
                None | Some(OrderStatus::Paid) => ReconcileDecision::new(
                    ReconcileClassification::StillPending,
                    format!("unrecognized local order status '{}'; no action taken", order.status),
                ),
            };
        }
    }

    // Provider reports PAID: enforce expiry, rail/method (Q-O20), and exact minor-unit amount/currency invariants.
    match status {
        Some(OrderStatus::Expired | OrderStatus::Failed) => {
            return ReconcileDecision::new(
                ReconcileClassification::ExpiredLatePaymentHold,
                format!("provider reported payment after order became {}; held for operator review", order.status),
            );
        }
        None => {
            return ReconcileDecision::new(
                ReconcileClassification::ExpiredLatePaymentHold,
                format!("unrecognized local order status '{}'; payment held for operator review", order.status),
            );
        }
        Some(OrderStatus::Pending) => {
            if is_late_for_pending_order(order.expires_at, provider.paid_at, now) {
                return ReconcileDecision::new(
                    ReconcileClassification::ExpiredLatePaymentHold,
                    "provider payment arrived after the order's expiry cutoff; held for operator review",
                );
            }
        }
        Some(OrderStatus::Paid) => {
            return ReconcileDecision::new(ReconcileClassification::AlreadySettled, "order is already marked PAID");
        }
    }

    if let Err(reason) = is_valid_method_for_rail(&order.rail, provider) {
        return ReconcileDecision::new(ReconcileClassification::MethodMismatchHold, reason);
    }

    let expected_currency = order_currency(&order.currency);
    match (provider.paid_amount, provider.paid_currency.as_deref()) {
        (Some(paid_amount), Some(paid_currency))
            if paid_amount > 0
                && SUPPORTED_CURRENCIES.contains(&paid_currency)
                && paid_currency == expected_currency
                && paid_amount == order.amount =>
        {
            ReconcileDecision::new(
                ReconcileClassification::ReadyToSettle,
                "verified provider payment matches order rail, method, currency, and exact amount",
            )
        }
        (None, _) | (_, None) => ReconcileDecision::new(
            ReconcileClassification::AmountMismatchHold,
            "provider payment amount or currency is missing; held for operator review",
        ),
        (Some(paid_amount), Some(paid_currency)) => ReconcileDecision::new(
            ReconcileClassification::AmountMismatchHold,
            format!(
                "provider collected {paid_amount} {paid_currency} against expected {} {expected_currency}; held for operator review",
                order.amount
            ),
        ),
    }
}

/// Summarizes a batch of `(LocalOrderState, ProviderObservation)` pairs through `reconcile_order_state`.
pub fn classify_reconciliation_batch(
    items: &[(LocalOrderState, ProviderObservation)],
    now: PrimitiveDateTime,
) -> (Vec<ReconcileDecision>, ReconcileBatchSummary) {
    let mut decisions = Vec::with_capacity(items.len());
    let mut summary = ReconcileBatchSummary { total: items.len(), ..ReconcileBatchSummary::default() };
    for (order, provider) in items {
        let decision = reconcile_order_state(order, provider, now);
        match decision.classification {
            ReconcileClassification::AlreadySettled => summary.already_settled += 1,
            ReconcileClassification::MethodMismatchHold => summary.method_mismatch_hold += 1,
            ReconcileClassification::AmountMismatchHold => summary.amount_mismatch_hold += 1,
            ReconcileClassification::ExpiredLatePaymentHold => summary.expired_late_payment_hold += 1,
            ReconcileClassification::StillPending => summary.still_pending += 1,
            ReconcileClassification::ReadyToSettle => summary.ready_to_settle += 1,
        }
        if decision.requires_operator_review {
            summary.operator_holds += 1;
        }
        decisions.push(decision);
    }
    (decisions, summary)
}

/// Deterministic `payment_events.event_id` for a reconciliation exception hold.
pub fn reconcile_exception_event_id(
    order_id: i32,
    classification: ReconcileClassification,
    provider_transaction_id: Option<&str>,
) -> String {
    let tx = provider_transaction_id.map(str::trim).filter(|s| !s.is_empty());
    let raw = match tx {
        Some(tx_id) => format!("reconcile:{order_id}:{}:{tx_id}", classification.as_str()),
        None => format!("reconcile:{order_id}:{}", classification.as_str()),
    };
    bounded_event_id(&raw)
}

#[derive(Debug, Clone)]
pub struct Job {
    pub id: i64,
    pub kind: String,
    pub payload: Value,
    /// Including the current attempt.
    pub attempts: i32,
    pub max_attempts: i32,
}

/// What a handler decided about one claimed job.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Outcome {
    /// Finished (including "nothing to do"); never claimed again.
    Done,
    /// A transient failure: taken again after `backoff`, until `max_attempts`.
    Retry(String),
    /// A failure no retry can fix (a malformed payload, an undecodable image): never claimed again.
    GiveUp(String),
}

#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub struct RunSummary {
    pub claimed: usize,
    pub done: usize,
    pub retried: usize,
    pub gave_up: usize,
}

/// 2, 4, 8, 16, 32 minutes, then hourly.
pub fn backoff(attempts: i32) -> Duration {
    let exponent = attempts.clamp(1, 6) as u32;
    Duration::minutes(2_i64.pow(exponent - 1) * 2).min(Duration::hours(1))
}

fn bounded(error: &str) -> String {
    error.chars().take(ERROR_MAX_CHARS).collect()
}

fn bounded_event_id(event_id: &str) -> String {
    event_id.chars().take(EVENT_ID_MAX_CHARS).collect()
}

/// Payload accepted by the `order_expiry` job.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct OrderExpiryJobPayload {
    pub order_id: i32,
    pub grace_seconds: i64,
}

/// Parses `{ "orderId": <positive int>, "graceSeconds"?: <0..=86400> }`.
pub fn parse_order_expiry_payload(payload: &Value) -> Result<OrderExpiryJobPayload, &'static str> {
    let order_id = payload
        .get("orderId")
        .and_then(Value::as_i64)
        .and_then(|v| i32::try_from(v).ok())
        .filter(|&id| id > 0)
        .ok_or("malformed order_expiry payload: missing positive orderId")?;
    let grace_seconds = match payload.get("graceSeconds") {
        None | Some(Value::Null) => 0,
        Some(raw) => raw
            .as_i64()
            .filter(|&secs| (0..=MAX_EXPIRY_GRACE_SECONDS).contains(&secs))
            .ok_or("malformed order_expiry payload: invalid graceSeconds")?,
    };
    Ok(OrderExpiryJobPayload { order_id, grace_seconds })
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct RawProviderObservation {
    rail: String,
    state: ProviderPaymentState,
    #[serde(default)]
    paid_amount: Option<i64>,
    #[serde(default)]
    paid_currency: Option<String>,
    #[serde(default)]
    payment_method: Option<String>,
    #[serde(default)]
    provider_transaction_id: Option<String>,
    #[serde(default)]
    provider_request_id: Option<String>,
    #[serde(default)]
    paid_at: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct RawReconcileJobPayload {
    order_id: i32,
    provider: RawProviderObservation,
}

/// Validated payload for the `order_reconcile` job.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct OrderReconcileJobPayload {
    pub order_id: i32,
    pub provider: ProviderObservation,
}

/// Parses `{ "orderId": <positive int>, "provider": { ... } }` with strict ISO-8601 `paidAt` parsing when present.
pub fn parse_order_reconcile_payload(payload: &Value) -> Result<OrderReconcileJobPayload, &'static str> {
    let raw: RawReconcileJobPayload =
        serde_json::from_value(payload.clone()).map_err(|_| "malformed order_reconcile payload")?;
    if raw.order_id <= 0 {
        return Err("malformed order_reconcile payload: orderId must be positive");
    }
    if raw.provider.rail.trim().is_empty() {
        return Err("malformed order_reconcile payload: provider rail is empty");
    }
    let paid_at = match raw.provider.paid_at.as_deref() {
        None => None,
        Some(ts) => {
            let parsed = parse_js_instant(ts).ok_or("malformed order_reconcile payload: invalid paidAt instant")?;
            Some(parsed)
        }
    };
    Ok(OrderReconcileJobPayload {
        order_id: raw.order_id,
        provider: ProviderObservation {
            rail: raw.provider.rail,
            state: raw.provider.state,
            paid_amount: raw.provider.paid_amount,
            paid_currency: raw.provider.paid_currency,
            payment_method: raw.provider.payment_method,
            provider_transaction_id: raw.provider.provider_transaction_id,
            provider_request_id: raw.provider.provider_request_id,
            paid_at,
        },
    })
}

/// Phase D (M5): transactional periodic sweep that finds overdue `PENDING` orders (`expires_at IS NOT NULL` and
/// `expires_at <= cutoff`), transitions each to `EXPIRED` idempotently (never touching `PAID` orders), records an
/// idempotent `EXPIRED` audit row in `payment_events`, and counts the `order_coupons` reservations released by the
/// status transition (per `liveRedemption` in `lib/payment/service.ts`).
pub async fn sweep_expired_orders(
    pool: &PgPool,
    now: PrimitiveDateTime,
    config: &OrderExpiryConfig,
    limit: i64,
) -> Result<OrderExpirySummary, sqlx::Error> {
    if !config.enabled || limit <= 0 {
        return Ok(OrderExpirySummary::default());
    }
    let cutoff = config.cutoff(now);
    let mut tx = pool.begin().await?;

    let rows = sqlx::query(
        "select id, reference, rail, status, expires_at \
         from orders \
         where status = 'PENDING' and expires_at is not null and expires_at <= $1 \
         order by expires_at, id \
         limit $2 \
         for update skip locked",
    )
    .bind(cutoff)
    .bind(limit)
    .fetch_all(&mut *tx)
    .await?;

    let mut summary = OrderExpirySummary { scanned: rows.len(), ..OrderExpirySummary::default() };

    for row in rows {
        let order_id: i32 = row.try_get("id")?;
        let reference: String = row.try_get("reference")?;
        let rail: String = row.try_get("rail")?;
        let status: String = row.try_get("status")?;
        let expires_at: Option<PrimitiveDateTime> = row.try_get("expires_at")?;

        let held_count: i64 = sqlx::query_scalar("select count(*) from order_coupons where order_id = $1")
            .bind(order_id)
            .fetch_one(&mut *tx)
            .await?;
        let held_coupon_count = usize::try_from(held_count).unwrap_or(0);

        let snapshot = OrderExpirySnapshot { order_id, status, expires_at, held_coupon_count };
        match decide_order_expiry(&snapshot, cutoff) {
            ExpiryDecision::Expire { release_coupons } => {
                let updated: Option<i32> = sqlx::query_scalar(
                    "update orders set status = 'EXPIRED' \
                     where id = $1 and status = 'PENDING' and expires_at is not null and expires_at <= $2 \
                     returning id",
                )
                .bind(order_id)
                .bind(cutoff)
                .fetch_optional(&mut *tx)
                .await?;

                if updated.is_some() {
                    let event_id = expiry_event_id(&reference);
                    let audit_payload = json!({
                        "source": "order-expiry-sweep",
                        "orderId": order_id,
                        "couponsReleased": release_coupons,
                    });
                    sqlx::query(
                        "insert into payment_events (rail, event_id, order_id, status, raw_payload) \
                         values ($1, $2, $3, 'EXPIRED', $4) \
                         on conflict (rail, event_id) do nothing",
                    )
                    .bind(&rail)
                    .bind(&event_id)
                    .bind(order_id)
                    .bind(audit_payload)
                    .execute(&mut *tx)
                    .await?;

                    summary.expired += 1;
                    summary.coupons_released += release_coupons;
                }
            }
            ExpiryDecision::SkipAlreadyPaid => summary.skipped_already_paid += 1,
            ExpiryDecision::SkipAlreadyClosed(_) => summary.skipped_already_closed += 1,
            ExpiryDecision::KeepPendingNoWindow
            | ExpiryDecision::KeepPendingNotDue
            | ExpiryDecision::SkipUnknownStatus => {
                summary.skipped_not_due += 1;
            }
        }
    }

    tx.commit().await?;
    if summary.expired > 0 {
        tracing::info!(
            expired = summary.expired,
            coupons_released = summary.coupons_released,
            "expired overdue pending orders and released held coupon reservations"
        );
    }
    Ok(summary)
}

/// Phase D (M5): targeted `order_expiry` job handler for a single order ID.
pub async fn run_order_expiry(pool: &PgPool, job: &Job, now: PrimitiveDateTime) -> Outcome {
    let parsed = match parse_order_expiry_payload(&job.payload) {
        Ok(parsed) => parsed,
        Err(reason) => return Outcome::GiveUp(reason.into()),
    };
    let cutoff = now - Duration::seconds(parsed.grace_seconds);

    let mut tx = match pool.begin().await {
        Ok(tx) => tx,
        Err(error) => return Outcome::Retry(format!("starting order_expiry tx for {}: {error}", parsed.order_id)),
    };

    let row = match sqlx::query("select id, reference, rail, status, expires_at from orders where id = $1 for update")
        .bind(parsed.order_id)
        .fetch_optional(&mut *tx)
        .await
    {
        Ok(Some(row)) => row,
        Ok(None) => return Outcome::GiveUp(format!("order {} not found", parsed.order_id)),
        Err(error) => return Outcome::Retry(format!("locking order {}: {error}", parsed.order_id)),
    };

    let (reference, rail, status, expires_at): (String, String, String, Option<PrimitiveDateTime>) =
        match (row.try_get("reference"), row.try_get("rail"), row.try_get("status"), row.try_get("expires_at")) {
            (Ok(reference), Ok(rail), Ok(status), Ok(expires_at)) => (reference, rail, status, expires_at),
            _ => return Outcome::GiveUp(format!("reading order {} columns failed", parsed.order_id)),
        };

    let held_count: i64 = match sqlx::query_scalar("select count(*) from order_coupons where order_id = $1")
        .bind(parsed.order_id)
        .fetch_one(&mut *tx)
        .await
    {
        Ok(count) => count,
        Err(error) => {
            return Outcome::Retry(format!("counting coupons for order {}: {error}", parsed.order_id));
        }
    };
    let held_coupon_count = usize::try_from(held_count).unwrap_or(0);

    let snapshot = OrderExpirySnapshot { order_id: parsed.order_id, status, expires_at, held_coupon_count };
    match decide_order_expiry(&snapshot, cutoff) {
        ExpiryDecision::Expire { release_coupons } => {
            let updated: Option<i32> = match sqlx::query_scalar(
                "update orders set status = 'EXPIRED' \
                 where id = $1 and status = 'PENDING' and expires_at is not null and expires_at <= $2 \
                 returning id",
            )
            .bind(parsed.order_id)
            .bind(cutoff)
            .fetch_optional(&mut *tx)
            .await
            {
                Ok(updated) => updated,
                Err(error) => return Outcome::Retry(format!("expiring order {}: {error}", parsed.order_id)),
            };

            if updated.is_some() {
                let event_id = expiry_event_id(&reference);
                let audit_payload = json!({
                    "source": "order-expiry-job",
                    "orderId": parsed.order_id,
                    "couponsReleased": release_coupons,
                });
                if let Err(error) = sqlx::query(
                    "insert into payment_events (rail, event_id, order_id, status, raw_payload) \
                     values ($1, $2, $3, 'EXPIRED', $4) \
                     on conflict (rail, event_id) do nothing",
                )
                .bind(&rail)
                .bind(&event_id)
                .bind(parsed.order_id)
                .bind(audit_payload)
                .execute(&mut *tx)
                .await
                {
                    return Outcome::Retry(format!("recording expiry event for order {}: {error}", parsed.order_id));
                }
            }
            if let Err(error) = tx.commit().await {
                return Outcome::Retry(format!("committing expiry of order {}: {error}", parsed.order_id));
            }
            tracing::info!(
                order = parsed.order_id,
                coupons_released = release_coupons,
                "order_expiry job expired order and released held coupons"
            );
            Outcome::Done
        }
        ExpiryDecision::SkipAlreadyPaid
        | ExpiryDecision::SkipAlreadyClosed(_)
        | ExpiryDecision::KeepPendingNoWindow => Outcome::Done,
        ExpiryDecision::KeepPendingNotDue => {
            Outcome::Retry(format!("order {} expiry window has not elapsed yet", parsed.order_id))
        }
        ExpiryDecision::SkipUnknownStatus => {
            Outcome::GiveUp(format!("order {} has unrecognized status", parsed.order_id))
        }
    }
}

/// Phase D (M6/M7): `order_reconcile` job handler.
///
/// Classifies a locked local order against a verified provider observation via `reconcile_order_state`, records
/// operator-review holds idempotently in `payment_events` and on `jobs.payload`, and NEVER silently activates an
/// invitation or bypasses the settlement writer.
pub async fn run_order_reconcile(pool: &PgPool, job: &Job, now: PrimitiveDateTime) -> Outcome {
    let parsed = match parse_order_reconcile_payload(&job.payload) {
        Ok(parsed) => parsed,
        Err(reason) => return Outcome::GiveUp(reason.into()),
    };

    let mut tx = match pool.begin().await {
        Ok(tx) => tx,
        Err(error) => return Outcome::Retry(format!("starting order_reconcile tx for {}: {error}", parsed.order_id)),
    };

    let row = match sqlx::query(
        "select o.id, o.reference, o.status, o.rail, o.amount, o.currency, \
                o.expires_at, o.provider_request_id, o.provider_transaction_id, \
                exists(select 1 from payments p where p.order_id = o.id and p.status = 'PAID') as has_paid_payment \
         from orders o \
         where o.id = $1 \
         for update",
    )
    .bind(parsed.order_id)
    .fetch_optional(&mut *tx)
    .await
    {
        Ok(Some(row)) => row,
        Ok(None) => return Outcome::GiveUp(format!("order {} not found", parsed.order_id)),
        Err(error) => return Outcome::Retry(format!("locking order {} for reconcile: {error}", parsed.order_id)),
    };

    let local = match (
        row.try_get::<i32, _>("id"),
        row.try_get::<String, _>("reference"),
        row.try_get::<String, _>("status"),
        row.try_get::<String, _>("rail"),
        row.try_get::<i32, _>("amount"),
        row.try_get::<String, _>("currency"),
        row.try_get::<Option<PrimitiveDateTime>, _>("expires_at"),
        row.try_get::<Option<String>, _>("provider_request_id"),
        row.try_get::<Option<String>, _>("provider_transaction_id"),
        row.try_get::<bool, _>("has_paid_payment"),
    ) {
        (
            Ok(order_id),
            Ok(reference),
            Ok(status),
            Ok(rail),
            Ok(amount),
            Ok(currency),
            Ok(expires_at),
            Ok(provider_request_id),
            Ok(provider_transaction_id),
            Ok(has_paid_payment_row),
        ) => LocalOrderState {
            order_id,
            reference,
            status,
            rail,
            amount: i64::from(amount),
            currency,
            expires_at,
            provider_request_id,
            provider_transaction_id,
            has_paid_payment_row,
        },
        _ => return Outcome::GiveUp(format!("reading order {} columns failed", parsed.order_id)),
    };

    let decision = reconcile_order_state(&local, &parsed.provider, now);

    if let Some(audit_status) = decision.classification.audit_event_status() {
        let event_id = reconcile_exception_event_id(
            local.order_id,
            decision.classification,
            parsed.provider.provider_transaction_id.as_deref(),
        );
        let audit_payload = json!({
            "source": "order-reconciliation",
            "classification": decision.classification,
            "requiresOperatorReview": decision.requires_operator_review,
            "permitsActivation": decision.permits_activation,
            "reason": decision.reason,
            "providerRail": parsed.provider.rail,
            "providerState": parsed.provider.state,
            "paymentMethod": parsed.provider.payment_method,
            "paidAmount": parsed.provider.paid_amount,
            "paidCurrency": parsed.provider.paid_currency,
            "providerTransactionId": parsed.provider.provider_transaction_id,
            "providerRequestId": parsed.provider.provider_request_id,
        });
        if let Err(error) = sqlx::query(
            "insert into payment_events (rail, event_id, order_id, status, raw_payload) \
             values ($1, $2, $3, $4, $5) \
             on conflict (rail, event_id) do nothing",
        )
        .bind(&local.rail)
        .bind(&event_id)
        .bind(local.order_id)
        .bind(audit_status)
        .bind(audit_payload)
        .execute(&mut *tx)
        .await
        {
            return Outcome::Retry(format!("recording reconciliation hold for order {}: {error}", local.order_id));
        }
    }

    let result_patch = json!({
        "reconcileResult": {
            "classification": decision.classification,
            "requiresOperatorReview": decision.requires_operator_review,
            "permitsActivation": decision.permits_activation,
            "reason": decision.reason,
        }
    });
    if let Err(error) = sqlx::query("update jobs set payload = payload || $2 where id = $1")
        .bind(job.id)
        .bind(result_patch)
        .execute(&mut *tx)
        .await
    {
        return Outcome::Retry(format!("recording reconciliation outcome on job {}: {error}", job.id));
    }

    if let Err(error) = tx.commit().await {
        return Outcome::Retry(format!("committing reconciliation for order {}: {error}", local.order_id));
    }

    if decision.requires_operator_review {
        tracing::warn!(
            order = local.order_id,
            classification = decision.classification.as_str(),
            reason = %decision.reason,
            "order reconciliation flagged exception hold for operator review"
        );
    } else {
        tracing::info!(
            order = local.order_id,
            classification = decision.classification.as_str(),
            "order reconciliation completed"
        );
    }
    Outcome::Done
}

/// Claims up to `limit` due jobs (oldest first), leasing each until `now + LEASE` and counting the attempt.
pub async fn claim_due(pool: &PgPool, now: PrimitiveDateTime, limit: i64) -> Result<Vec<Job>, sqlx::Error> {
    let lease_until = now + LEASE;
    let mut jobs: Vec<Job> = sqlx::query!(
        r#"with due as (
             select id from jobs
             where done_at is null and run_at <= $1 and attempts < max_attempts
               and (locked_until is null or locked_until <= $1)
             order by run_at, id
             limit $2
             for update skip locked
           )
           update jobs set attempts = jobs.attempts + 1, locked_until = $3
           from due where jobs.id = due.id
           returning jobs.id, jobs.kind, jobs.payload, jobs.attempts, jobs.max_attempts"#,
        now,
        limit,
        lease_until
    )
    .fetch_all(pool)
    .await?
    .into_iter()
    .map(|row| Job {
        id: row.id,
        kind: row.kind,
        payload: row.payload,
        attempts: row.attempts,
        max_attempts: row.max_attempts,
    })
    .collect();
    jobs.sort_by_key(|job| job.id);
    Ok(jobs)
}

pub async fn complete(pool: &PgPool, id: i64, now: PrimitiveDateTime) -> Result<(), sqlx::Error> {
    sqlx::query!("update jobs set done_at = $2, locked_until = null, last_error = null where id = $1", id, now)
        .execute(pool)
        .await?;
    Ok(())
}

/// Releases the lease and schedules the next attempt; a job at `max_attempts` stays unfinished with its last error.
pub async fn retry_later(pool: &PgPool, job: &Job, now: PrimitiveDateTime, error: &str) -> Result<(), sqlx::Error> {
    sqlx::query!(
        "update jobs set locked_until = null, run_at = $2, last_error = $3 where id = $1",
        job.id,
        now + backoff(job.attempts),
        bounded(error)
    )
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn give_up(pool: &PgPool, id: i64, error: &str) -> Result<(), sqlx::Error> {
    sqlx::query!(
        "update jobs set locked_until = null, attempts = max_attempts, last_error = $2 where id = $1",
        id,
        bounded(error)
    )
    .execute(pool)
    .await?;
    Ok(())
}

async fn handle(pool: &PgPool, storage: &Storage, job: &Job, now: PrimitiveDateTime) -> Outcome {
    match job.kind.as_str() {
        media::IMAGE_VARIANTS_JOB => media::run_image_variants(pool, storage, &job.payload, now).await,
        retention::PURGE_JOB_KIND => retention::run_invitation_purge(pool, storage, job, now).await,
        payment::outbox::PAYMENT_SETTLED_JOB => payment::outbox::run_payment_settled(pool, job).await,
        ORDER_EXPIRY_JOB => run_order_expiry(pool, job, now).await,
        ORDER_RECONCILE_JOB => run_order_reconcile(pool, job, now).await,
        _ => Outcome::GiveUp("unknown job kind".into()),
    }
}

/// One pass: claim up to `limit` due jobs and run them one after another (image work is CPU-bound and runs on the
/// blocking pool, so a pass never starves the runtime).
pub async fn run_due(
    pool: &PgPool,
    storage: &Storage,
    now: PrimitiveDateTime,
    limit: i64,
) -> Result<RunSummary, sqlx::Error> {
    let jobs = claim_due(pool, now, limit).await?;
    let mut summary = RunSummary { claimed: jobs.len(), ..RunSummary::default() };
    for job in &jobs {
        match handle(pool, storage, job, now).await {
            Outcome::Done => {
                complete(pool, job.id, now).await?;
                summary.done += 1;
            }
            Outcome::Retry(error) => {
                tracing::warn!(job = job.id, kind = %job.kind, attempts = job.attempts, %error, "job will be retried");
                retry_later(pool, job, now, &error).await?;
                summary.retried += 1;
            }
            Outcome::GiveUp(error) => {
                tracing::error!(job = job.id, kind = %job.kind, attempts = job.attempts, %error, "job given up");
                give_up(pool, job.id, &error).await?;
                summary.gave_up += 1;
            }
        }
    }
    Ok(summary)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;
    use time::macros::datetime;

    fn qris_order(status: &str, expires_at: Option<PrimitiveDateTime>) -> LocalOrderState {
        LocalOrderState {
            order_id: 101,
            reference: "vne_0123456789abcdef01234567".into(),
            status: status.into(),
            rail: "qris".into(),
            amount: 149_000,
            currency: "IDR".into(),
            expires_at,
            provider_request_id: Some("req_mayar_001".into()),
            provider_transaction_id: None,
            has_paid_payment_row: status == "PAID",
        }
    }

    fn qris_paid_provider(amount: i64, method: Option<&str>) -> ProviderObservation {
        ProviderObservation {
            rail: "qris".into(),
            state: ProviderPaymentState::Paid,
            paid_amount: Some(amount),
            paid_currency: Some("IDR".into()),
            payment_method: method.map(str::to_string),
            provider_transaction_id: Some("tx_mayar_999".into()),
            provider_request_id: Some("req_mayar_001".into()),
            paid_at: None,
        }
    }

    #[test]
    fn backoff_doubles_from_two_minutes_and_caps_at_an_hour() {
        let minutes: Vec<i64> = (1..=8).map(|n| backoff(n).whole_minutes()).collect();
        assert_eq!(minutes, [2, 4, 8, 16, 32, 60, 60, 60]);
        assert_eq!(backoff(0), Duration::minutes(2));
    }

    #[test]
    fn errors_fit_the_column() {
        assert_eq!(bounded(&"é".repeat(600)).chars().count(), ERROR_MAX_CHARS);
        assert_eq!(bounded("short"), "short");
    }

    #[test]
    fn job_kinds_and_audit_identifiers_fit_database_columns() {
        assert!(ORDER_EXPIRY_JOB.len() <= 40, "fits jobs.kind varchar(40)");
        assert!(ORDER_RECONCILE_JOB.len() <= 40, "fits jobs.kind varchar(40)");
        for classification in [
            ReconcileClassification::AlreadySettled,
            ReconcileClassification::MethodMismatchHold,
            ReconcileClassification::AmountMismatchHold,
            ReconcileClassification::ExpiredLatePaymentHold,
            ReconcileClassification::StillPending,
            ReconcileClassification::ReadyToSettle,
        ] {
            if let Some(status) = classification.audit_event_status() {
                assert!(status.len() <= 30, "fits payment_events.status varchar(30): {status}");
            }
        }
        let long_ref = "r".repeat(300);
        assert_eq!(expiry_event_id(&long_ref).chars().count(), EVENT_ID_MAX_CHARS);
        let long_tx = "t".repeat(300);
        assert_eq!(
            reconcile_exception_event_id(42, ReconcileClassification::AmountMismatchHold, Some(&long_tx))
                .chars()
                .count(),
            EVENT_ID_MAX_CHARS
        );
    }

    // ─────────────────────────────────────────────────────────────────────────
    // M5: Order Expiry & Automatic Coupon Reservation Release
    // ─────────────────────────────────────────────────────────────────────────

    #[test]
    fn m5_expiry_boundary_matches_live_redemption_rule() {
        let cutoff = datetime!(2026-12-16 10:00:00.000);
        let past = OrderExpirySnapshot {
            order_id: 1,
            status: "PENDING".into(),
            expires_at: Some(datetime!(2026-12-16 09:59:59.999)),
            held_coupon_count: 1,
        };
        let exact = OrderExpirySnapshot {
            order_id: 2,
            status: "PENDING".into(),
            expires_at: Some(cutoff),
            held_coupon_count: 2,
        };
        let future = OrderExpirySnapshot {
            order_id: 3,
            status: "PENDING".into(),
            expires_at: Some(datetime!(2026-12-16 10:00:00.001)),
            held_coupon_count: 1,
        };
        let no_window =
            OrderExpirySnapshot { order_id: 4, status: "PENDING".into(), expires_at: None, held_coupon_count: 1 };

        assert_eq!(decide_order_expiry(&past, cutoff), ExpiryDecision::Expire { release_coupons: 1 });
        assert_eq!(decide_order_expiry(&exact, cutoff), ExpiryDecision::Expire { release_coupons: 2 });
        assert_eq!(decide_order_expiry(&future, cutoff), ExpiryDecision::KeepPendingNotDue);
        assert_eq!(decide_order_expiry(&no_window, cutoff), ExpiryDecision::KeepPendingNoWindow);
    }

    #[test]
    fn m5_expiry_is_idempotent_and_never_touches_paid_or_closed_orders() {
        let cutoff = datetime!(2026-12-16 12:00:00);
        let elapsed = Some(datetime!(2026-12-16 11:00:00));

        let paid =
            OrderExpirySnapshot { order_id: 10, status: "PAID".into(), expires_at: elapsed, held_coupon_count: 2 };
        let expired =
            OrderExpirySnapshot { order_id: 11, status: "EXPIRED".into(), expires_at: elapsed, held_coupon_count: 2 };
        let failed =
            OrderExpirySnapshot { order_id: 12, status: "FAILED".into(), expires_at: elapsed, held_coupon_count: 1 };
        let unknown =
            OrderExpirySnapshot { order_id: 13, status: "CANCELLED".into(), expires_at: elapsed, held_coupon_count: 1 };

        assert_eq!(decide_order_expiry(&paid, cutoff), ExpiryDecision::SkipAlreadyPaid);
        assert_eq!(decide_order_expiry(&expired, cutoff), ExpiryDecision::SkipAlreadyClosed(OrderStatus::Expired));
        assert_eq!(decide_order_expiry(&failed, cutoff), ExpiryDecision::SkipAlreadyClosed(OrderStatus::Failed));
        assert_eq!(decide_order_expiry(&unknown, cutoff), ExpiryDecision::SkipUnknownStatus);
    }

    #[test]
    fn m5_batch_planner_counts_released_coupon_reservations_accurately() {
        let cutoff = datetime!(2026-12-16 12:00:00);
        let batch = vec![
            // Overdue PENDING with 0 coupons
            OrderExpirySnapshot {
                order_id: 1,
                status: "PENDING".into(),
                expires_at: Some(datetime!(2026-12-16 11:30:00)),
                held_coupon_count: 0,
            },
            // Overdue PENDING with 3 stacked coupons (MAX_CODES_PER_ORDER)
            OrderExpirySnapshot {
                order_id: 2,
                status: "PENDING".into(),
                expires_at: Some(datetime!(2026-12-16 12:00:00)),
                held_coupon_count: 3,
            },
            // Overdue PENDING with 1 coupon
            OrderExpirySnapshot {
                order_id: 3,
                status: "PENDING".into(),
                expires_at: Some(datetime!(2026-12-16 11:00:00)),
                held_coupon_count: 1,
            },
            // Already PAID with 2 coupons -> must NEVER be expired or counted as released
            OrderExpirySnapshot {
                order_id: 4,
                status: "PAID".into(),
                expires_at: Some(datetime!(2026-12-16 10:00:00)),
                held_coupon_count: 2,
            },
            // Already EXPIRED with 1 coupon -> idempotent no-op, 0 newly released
            OrderExpirySnapshot {
                order_id: 5,
                status: "EXPIRED".into(),
                expires_at: Some(datetime!(2026-12-16 10:00:00)),
                held_coupon_count: 1,
            },
            // Manual QRIS (no window) with 1 coupon -> stays pending
            OrderExpirySnapshot { order_id: 6, status: "PENDING".into(), expires_at: None, held_coupon_count: 1 },
            // Active PENDING still within window with 1 coupon -> stays pending
            OrderExpirySnapshot {
                order_id: 7,
                status: "PENDING".into(),
                expires_at: Some(datetime!(2026-12-16 12:05:00)),
                held_coupon_count: 1,
            },
        ];

        let (to_expire, summary) = plan_expiry_batch(&batch, cutoff);
        assert_eq!(to_expire, vec![1, 2, 3]);
        assert_eq!(
            summary,
            OrderExpirySummary {
                scanned: 7,
                expired: 3,
                coupons_released: 4,
                skipped_already_paid: 1,
                skipped_already_closed: 1,
                skipped_not_due: 2,
            }
        );

        // Re-running on already-transitioned rows is a clean idempotent no-op.
        let second_pass: Vec<OrderExpirySnapshot> = batch
            .into_iter()
            .map(|mut o| {
                if to_expire.contains(&o.order_id) {
                    o.status = "EXPIRED".into();
                }
                o
            })
            .collect();
        let (again_ids, again_summary) = plan_expiry_batch(&second_pass, cutoff);
        assert!(again_ids.is_empty());
        assert_eq!(again_summary.expired, 0);
        assert_eq!(again_summary.coupons_released, 0);
        assert_eq!(again_summary.skipped_already_paid, 1);
        assert_eq!(again_summary.skipped_already_closed, 4);
    }

    #[test]
    fn m5_expiry_config_reads_env_and_computes_grace_cutoff() {
        let empty = OrderExpiryConfig::from_lookup(&|_| None);
        assert_eq!(empty, OrderExpiryConfig { enabled: true, grace_seconds: 0 });

        let mut env = HashMap::new();
        env.insert("ORDER_EXPIRY_SWEEP", "off");
        env.insert("ORDER_EXPIRY_GRACE_SECONDS", "120");
        let paused = OrderExpiryConfig::from_lookup(&|k| env.get(k).map(|v| (*v).to_string()));
        assert_eq!(paused, OrderExpiryConfig { enabled: false, grace_seconds: 120 });

        let now = datetime!(2026-12-16 10:02:00);
        assert_eq!(paused.cutoff(now), datetime!(2026-12-16 10:00:00));

        // Invalid or out-of-range grace values fall back safely to 0.
        assert_eq!(parse_grace_seconds(Some("-10")), 0);
        assert_eq!(parse_grace_seconds(Some("abc")), 0);
        assert_eq!(parse_grace_seconds(Some("999999")), 0);
        assert_eq!(parse_grace_seconds(Some("86400")), 86_400);
    }

    #[test]
    fn m5_order_expiry_payload_parser_validates_strictly() {
        assert_eq!(
            parse_order_expiry_payload(&json!({ "orderId": 42 })),
            Ok(OrderExpiryJobPayload { order_id: 42, grace_seconds: 0 })
        );
        assert_eq!(
            parse_order_expiry_payload(&json!({ "orderId": 42, "graceSeconds": 300 })),
            Ok(OrderExpiryJobPayload { order_id: 42, grace_seconds: 300 })
        );
        assert!(parse_order_expiry_payload(&json!({})).is_err());
        assert!(parse_order_expiry_payload(&json!({ "orderId": 0 })).is_err());
        assert!(parse_order_expiry_payload(&json!({ "orderId": -5 })).is_err());
        assert!(parse_order_expiry_payload(&json!({ "orderId": "42" })).is_err());
        assert!(parse_order_expiry_payload(&json!({ "orderId": 42, "graceSeconds": -1 })).is_err());
        assert!(parse_order_expiry_payload(&json!({ "orderId": 42, "graceSeconds": 90_000 })).is_err());
    }

    // ─────────────────────────────────────────────────────────────────────────
    // M6/M7: Reconciliation & Exception Classification
    // ─────────────────────────────────────────────────────────────────────────

    #[test]
    fn m6_m7_already_settled_on_paid_order_and_terminal_unpaid_order() {
        let now = datetime!(2026-12-16 10:00:00);
        let paid_order = qris_order("PAID", Some(datetime!(2026-12-16 11:00:00)));
        let paid_obs = qris_paid_provider(149_000, Some("qris"));

        let decision = reconcile_order_state(&paid_order, &paid_obs, now);
        assert_eq!(decision.classification, ReconcileClassification::AlreadySettled);
        assert!(!decision.requires_operator_review);
        assert!(!decision.permits_activation);

        // Even if provider returns unpaid/unknown on an already-PAID order, local state remains settled.
        let unpaid_obs = ProviderObservation { state: ProviderPaymentState::Unpaid, ..paid_obs.clone() };
        let decision_unpaid = reconcile_order_state(&paid_order, &unpaid_obs, now);
        assert_eq!(decision_unpaid.classification, ReconcileClassification::AlreadySettled);
        assert!(!decision_unpaid.permits_activation);

        // Terminal EXPIRED order with Closed provider state is reconciled with no hold.
        let expired_order = qris_order("EXPIRED", Some(datetime!(2026-12-16 09:00:00)));
        let closed_obs = ProviderObservation { state: ProviderPaymentState::Closed, ..paid_obs };
        let decision_closed = reconcile_order_state(&expired_order, &closed_obs, now);
        assert_eq!(decision_closed.classification, ReconcileClassification::AlreadySettled);
        assert!(!decision_closed.requires_operator_review);
        assert!(!decision_closed.permits_activation);
    }

    #[test]
    fn m6_m7_still_pending_for_non_paid_provider_states() {
        let now = datetime!(2026-12-16 10:00:00);
        let pending = qris_order("PENDING", Some(datetime!(2026-12-16 11:00:00)));

        for state in [ProviderPaymentState::Unpaid, ProviderPaymentState::Closed, ProviderPaymentState::Unknown] {
            let obs = ProviderObservation {
                rail: "qris".into(),
                state,
                paid_amount: None,
                paid_currency: None,
                payment_method: None,
                provider_transaction_id: None,
                provider_request_id: Some("req_mayar_001".into()),
                paid_at: None,
            };
            let decision = reconcile_order_state(&pending, &obs, now);
            assert_eq!(decision.classification, ReconcileClassification::StillPending, "state={state:?}");
            assert!(!decision.requires_operator_review);
            assert!(!decision.permits_activation);
        }
    }

    #[test]
    fn m6_m7_ready_to_settle_only_when_pending_timely_method_and_amount_match() {
        let now = datetime!(2026-12-16 10:00:00);
        let pending = qris_order("PENDING", Some(datetime!(2026-12-16 10:30:00)));
        let obs = qris_paid_provider(149_000, Some("QRIS"));

        let decision = reconcile_order_state(&pending, &obs, now);
        assert_eq!(decision.classification, ReconcileClassification::ReadyToSettle);
        assert!(!decision.requires_operator_review);
        assert!(decision.permits_activation);

        // Windowless manual QRIS order (expires_at = None) with exact match is also ready_to_settle.
        let manual = qris_order("PENDING", None);
        let manual_decision = reconcile_order_state(&manual, &obs, now);
        assert_eq!(manual_decision.classification, ReconcileClassification::ReadyToSettle);
        assert!(manual_decision.permits_activation);

        // Delayed webhook: order window elapsed at 10:00, reconciliation runs at 10:05,
        // but provider proves customer paid at 09:58 (before expiry) -> timely, ready_to_settle.
        let elapsed_pending = qris_order("PENDING", Some(datetime!(2026-12-16 10:00:00)));
        let mut timely_obs = qris_paid_provider(149_000, Some("qris"));
        timely_obs.paid_at = Some(datetime!(2026-12-16 09:58:00));
        let timely_decision = reconcile_order_state(&elapsed_pending, &timely_obs, datetime!(2026-12-16 10:05:00));
        assert_eq!(timely_decision.classification, ReconcileClassification::ReadyToSettle);
        assert!(timely_decision.permits_activation);

        // Stripe USD exact match.
        let stripe_order = LocalOrderState {
            order_id: 202,
            reference: "vne_abcdef0123456789abcdef01".into(),
            status: "PENDING".into(),
            rail: "stripe".into(),
            amount: 1_900,
            currency: "USD".into(),
            expires_at: Some(datetime!(2026-12-16 11:00:00)),
            provider_request_id: Some("cs_test_123".into()),
            provider_transaction_id: None,
            has_paid_payment_row: false,
        };
        let stripe_obs = ProviderObservation {
            rail: "stripe".into(),
            state: ProviderPaymentState::Paid,
            paid_amount: Some(1_900),
            paid_currency: Some("USD".into()),
            payment_method: Some("card".into()),
            provider_transaction_id: Some("pi_test_123".into()),
            provider_request_id: Some("cs_test_123".into()),
            paid_at: None,
        };
        let stripe_decision = reconcile_order_state(&stripe_order, &stripe_obs, now);
        assert_eq!(stripe_decision.classification, ReconcileClassification::ReadyToSettle);
        assert!(stripe_decision.permits_activation);
    }

    #[test]
    fn m6_m7_expired_late_payment_hold_never_silently_activates() {
        let now = datetime!(2026-12-16 10:05:00);
        let obs = qris_paid_provider(149_000, Some("qris"));

        // 1. Already EXPIRED locally -> late payment hold even with exact amount & QRIS.
        let expired = qris_order("EXPIRED", Some(datetime!(2026-12-16 10:00:00)));
        let d1 = reconcile_order_state(&expired, &obs, now);
        assert_eq!(d1.classification, ReconcileClassification::ExpiredLatePaymentHold);
        assert!(d1.requires_operator_review);
        assert!(!d1.permits_activation);

        // 2. Already FAILED locally -> late payment hold.
        let failed = qris_order("FAILED", Some(datetime!(2026-12-16 10:00:00)));
        let d2 = reconcile_order_state(&failed, &obs, now);
        assert_eq!(d2.classification, ReconcileClassification::ExpiredLatePaymentHold);
        assert!(d2.requires_operator_review);
        assert!(!d2.permits_activation);

        // 3. Still PENDING locally, window elapsed, and provider omits paid_at -> conservative hold.
        let elapsed_pending = qris_order("PENDING", Some(datetime!(2026-12-16 10:00:00)));
        let d3 = reconcile_order_state(&elapsed_pending, &obs, now);
        assert_eq!(d3.classification, ReconcileClassification::ExpiredLatePaymentHold);
        assert!(d3.requires_operator_review);
        assert!(!d3.permits_activation);

        // 4. Still PENDING locally, exact boundary expires_at == now without paid_at -> hold.
        let at_cutoff = qris_order("PENDING", Some(now));
        let d4 = reconcile_order_state(&at_cutoff, &obs, now);
        assert_eq!(d4.classification, ReconcileClassification::ExpiredLatePaymentHold);
        assert!(!d4.permits_activation);

        // 5. Still PENDING locally, provider explicitly reports paid_at strictly after expires_at -> hold.
        let mut late_obs = obs;
        late_obs.paid_at = Some(datetime!(2026-12-16 10:00:01));
        let d5 = reconcile_order_state(&elapsed_pending, &late_obs, now);
        assert_eq!(d5.classification, ReconcileClassification::ExpiredLatePaymentHold);
        assert!(d5.requires_operator_review);
        assert!(!d5.permits_activation);
    }

    #[test]
    fn m6_m7_method_mismatch_hold_enforces_qris_only_and_rail_match() {
        let now = datetime!(2026-12-16 10:00:00);
        let pending = qris_order("PENDING", Some(datetime!(2026-12-16 11:00:00)));

        // Non-QRIS methods on QRIS rail (Q-O20).
        for method in [Some("virtual_account"), Some("bank_transfer"), Some("card"), Some("ewallet"), Some(""), None] {
            let obs = qris_paid_provider(149_000, method);
            let decision = reconcile_order_state(&pending, &obs, now);
            assert_eq!(decision.classification, ReconcileClassification::MethodMismatchHold, "method={method:?}");
            assert!(decision.requires_operator_review);
            assert!(!decision.permits_activation);
        }

        // Cross-rail mismatch (Stripe event for a QRIS order).
        let mut wrong_rail = qris_paid_provider(149_000, Some("qris"));
        wrong_rail.rail = "stripe".into();
        let d_rail = reconcile_order_state(&pending, &wrong_rail, now);
        assert_eq!(d_rail.classification, ReconcileClassification::MethodMismatchHold);
        assert!(d_rail.requires_operator_review);
        assert!(!d_rail.permits_activation);
    }

    #[test]
    fn m6_m7_amount_mismatch_hold_catches_underpay_overpay_currency_and_missing() {
        let now = datetime!(2026-12-16 10:00:00);
        let pending = qris_order("PENDING", Some(datetime!(2026-12-16 11:00:00)));

        let cases = [
            // Underpayment
            qris_paid_provider(148_999, Some("qris")),
            // Overpayment
            qris_paid_provider(150_000, Some("qris")),
            // Zero amount
            qris_paid_provider(0, Some("qris")),
            // Negative amount
            qris_paid_provider(-149_000, Some("qris")),
            // Missing amount
            ProviderObservation { paid_amount: None, ..qris_paid_provider(149_000, Some("qris")) },
            // Missing currency
            ProviderObservation { paid_currency: None, ..qris_paid_provider(149_000, Some("qris")) },
            // Wrong currency (USD instead of IDR)
            ProviderObservation { paid_currency: Some("USD".into()), ..qris_paid_provider(149_000, Some("qris")) },
            // Unsupported currency
            ProviderObservation { paid_currency: Some("EUR".into()), ..qris_paid_provider(149_000, Some("qris")) },
            // Lowercase currency rejected strictly
            ProviderObservation { paid_currency: Some("idr".into()), ..qris_paid_provider(149_000, Some("qris")) },
        ];

        for (idx, obs) in cases.iter().enumerate() {
            let decision = reconcile_order_state(&pending, obs, now);
            assert_eq!(decision.classification, ReconcileClassification::AmountMismatchHold, "case #{idx}");
            assert!(decision.requires_operator_review, "case #{idx}");
            assert!(!decision.permits_activation, "case #{idx}");
        }
    }

    #[test]
    fn m6_m7_batch_classifier_summarizes_all_six_categories() {
        let now = datetime!(2026-12-16 10:00:00);
        let items = vec![
            // already_settled
            (qris_order("PAID", Some(datetime!(2026-12-16 11:00:00))), qris_paid_provider(149_000, Some("qris"))),
            // method_mismatch_hold
            (
                qris_order("PENDING", Some(datetime!(2026-12-16 11:00:00))),
                qris_paid_provider(149_000, Some("virtual_account")),
            ),
            // amount_mismatch_hold
            (qris_order("PENDING", Some(datetime!(2026-12-16 11:00:00))), qris_paid_provider(99_000, Some("qris"))),
            // expired_late_payment_hold
            (qris_order("EXPIRED", Some(datetime!(2026-12-16 09:00:00))), qris_paid_provider(149_000, Some("qris"))),
            // still_pending
            (
                qris_order("PENDING", Some(datetime!(2026-12-16 11:00:00))),
                ProviderObservation {
                    state: ProviderPaymentState::Unpaid,
                    ..qris_paid_provider(149_000, Some("qris"))
                },
            ),
            // ready_to_settle
            (qris_order("PENDING", Some(datetime!(2026-12-16 11:00:00))), qris_paid_provider(149_000, Some("qris"))),
        ];

        let (decisions, summary) = classify_reconciliation_batch(&items, now);
        assert_eq!(decisions.len(), 6);
        assert_eq!(
            summary,
            ReconcileBatchSummary {
                total: 6,
                already_settled: 1,
                method_mismatch_hold: 1,
                amount_mismatch_hold: 1,
                expired_late_payment_hold: 1,
                still_pending: 1,
                ready_to_settle: 1,
                operator_holds: 3,
            }
        );
        // Only the single ready_to_settle decision permits activation.
        assert_eq!(decisions.iter().filter(|d| d.permits_activation).count(), 1);
    }

    #[test]
    fn m6_m7_reconcile_payload_parser_handles_valid_and_malformed_inputs() {
        let valid = json!({
            "orderId": 77,
            "provider": {
                "rail": "qris",
                "state": "paid",
                "paidAmount": 149_000,
                "paidCurrency": "IDR",
                "paymentMethod": "qris",
                "providerTransactionId": "tx_01",
                "providerRequestId": "req_01",
                "paidAt": "2026-12-16T09:45:00.000Z"
            }
        });
        let parsed = parse_order_reconcile_payload(&valid).expect("valid payload parses");
        assert_eq!(parsed.order_id, 77);
        assert_eq!(parsed.provider.state, ProviderPaymentState::Paid);
        assert_eq!(parsed.provider.paid_at, Some(datetime!(2026-12-16 09:45:00.000)));

        // Malformed paidAt instant is rejected.
        let bad_ts = json!({
            "orderId": 77,
            "provider": { "rail": "qris", "state": "paid", "paidAt": "not-a-timestamp" }
        });
        assert!(parse_order_reconcile_payload(&bad_ts).is_err());

        // Non-positive orderId or empty rail is rejected.
        assert!(
            parse_order_reconcile_payload(&json!({ "orderId": 0, "provider": { "rail": "qris", "state": "unpaid" } }))
                .is_err()
        );
        assert!(
            parse_order_reconcile_payload(&json!({ "orderId": 5, "provider": { "rail": " ", "state": "unpaid" } }))
                .is_err()
        );
    }
}

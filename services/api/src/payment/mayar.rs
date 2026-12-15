//! Mayar QRIS acquirer for the Rust domain API (Phase D, ADR-O14, Q-O20).
//!
//! Mirrors `lib/payment/mayar-acquirer.ts` and tightens Q-O20 enforcement so non-QRIS payment methods are explicitly
//! held for operator review and NEVER silently activate an invitation:
//! - one QRIS-only payment request per order for the exact IDR amount with a 60-minute window;
//! - webhooks are hints, never proof: constant-time token verification gates the handler before any JSON parse or API
//!   call, and settlement events are built strictly from Mayar's server-side API response;
//! - deterministic event IDs (`mayar:<transaction_id>:paid`) keep duplicate, late and replayed deliveries idempotent;
//! - amount/currency/reference mismatches, late payments on closed orders, and non-QRIS methods map to explicit hold
//!   outcomes for operator review rather than silent activation.

use std::collections::{BTreeMap, HashSet};
use std::fmt;

use hmac::{Hmac, KeyInit, Mac};
use serde_json::{Value, json};
use sha2::Sha256;
use time::{Duration, PrimitiveDateTime};

use super::decision::{
    Activation, Decision, EventInput, EventStatus, InvitationInput, OrderInput, Paid, decide_settlement,
    is_qris_payment_method,
};
use super::http::SettlementRequest;
use super::mayar_client::{
    CreatePaymentRequestInput, MayarApiError, MayarClient, MayarEnvironment, MayarFailure, MayarId,
    MayarPaymentRequest, MayarTransaction, MayarTransport, parse_https_url,
};

pub const MAYAR_PAYMENT_WINDOW_MINUTES: i64 = 60;
pub const MIN_WEBHOOK_TOKEN_BYTES: usize = 32;
pub const WEBHOOK_TOKEN_HEADER: &str = "x-invitesion-webhook-token";

const TOKEN_MAC_DOMAIN: &[u8] = b"invitesion:mayar:webhook-token:v1";
const PAID_STATUSES: [&str; 2] = ["paid", "settled"];

type HmacSha256 = Hmac<Sha256>;

/// Runtime configuration for the Mayar QRIS acquirer (optional in `Config` until Mayar is enabled).
#[derive(Clone, PartialEq, Eq)]
pub struct MayarConfig {
    pub environment: MayarEnvironment,
    pub api_key: String,
    pub webhook_token: String,
    pub return_to_checkout: bool,
}

impl fmt::Debug for MayarConfig {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("MayarConfig")
            .field("environment", &self.environment)
            .field("api_key", &"[redacted]")
            .field("webhook_token", &"[redacted]")
            .field("return_to_checkout", &self.return_to_checkout)
            .finish()
    }
}

/// Q-O20 channel enforcement policy for paid Mayar transactions.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum QrisChannelPolicy {
    /// Default and required for launch (Q-O20): accept only explicit QRIS payments; hold any other or missing method.
    #[default]
    StrictQrisOnly,
    /// Legacy compatibility mode for comparing against historical D-108 vector notes only.
    AllowAnyReportedMethod,
}

#[derive(Clone)]
pub struct MayarAcquirerOptions {
    pub webhook_token: String,
    pub return_to_checkout: bool,
    pub qris_policy: QrisChannelPolicy,
}

impl MayarAcquirerOptions {
    pub fn new(webhook_token: impl Into<String>) -> Self {
        Self {
            webhook_token: webhook_token.into(),
            return_to_checkout: false,
            qris_policy: QrisChannelPolicy::StrictQrisOnly,
        }
    }

    pub fn with_return_to_checkout(mut self, enabled: bool) -> Self {
        self.return_to_checkout = enabled;
        self
    }

    pub fn with_qris_policy(mut self, policy: QrisChannelPolicy) -> Self {
        self.qris_policy = policy;
        self
    }
}

impl fmt::Debug for MayarAcquirerOptions {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("MayarAcquirerOptions")
            .field("webhook_token", &"[redacted]")
            .field("return_to_checkout", &self.return_to_checkout)
            .field("qris_policy", &self.qris_policy)
            .finish()
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ResumeCharge {
    pub provider_payment_id: Option<String>,
    pub provider_request_id: Option<String>,
    pub checkout_url: Option<String>,
    pub expires_at: Option<PrimitiveDateTime>,
    pub read_only: bool,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ChargeRequest {
    pub reference: String,
    pub amount: i64,
    pub currency: String,
    pub description: String,
    pub customer_email: Option<String>,
    pub success_url: String,
    pub resume: Option<ResumeCharge>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CreatedCharge {
    pub payload: Option<String>,
    pub redirect_url: Option<String>,
    pub provider_payment_id: Option<String>,
    pub expires_at: Option<PrimitiveDateTime>,
}

#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
pub enum MayarAcquirerError {
    #[error("MAYAR_WEBHOOK_TOKEN must be at least {MIN_WEBHOOK_TOKEN_BYTES} bytes")]
    WeakWebhookToken,
    #[error("QRIS collects IDR only, got {0}")]
    InvalidCurrency(String),
    #[error("a payment request needs an amount above zero, got {0}")]
    InvalidAmount(i64),
    #[error("the payment request of this order is closed at Mayar")]
    RequestClosed,
    #[error("the payment request at Mayar holds another amount than the order (expected {expected}, got {actual:?})")]
    RequestAmountMismatch { expected: i64, actual: Option<i64> },
    #[error("webhook authentication failed: {0}")]
    WebhookAuthFailed(&'static str),
    #[error("malformed webhook payload: {0}")]
    MalformedWebhookPayload(&'static str),
    #[error("provider verification unavailable: {detail}")]
    VerificationUnavailable { detail: String, retry_after_seconds: Option<u64> },
    #[error(transparent)]
    Provider(#[from] MayarApiError),
}

/// Reason a verified provider answer cannot be settled automatically and must be held for operator review.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum MayarHoldReason {
    /// Q-O20: transaction was paid through a non-QRIS or missing payment method.
    NonQrisPaymentMethod { reported: Option<String> },
    /// Paid transaction carried no positive integer amount.
    MissingOrInvalidAmount,
    /// Paid transaction named no Invitesion order reference.
    MissingOrderReference,
    /// Payment request was marked paid but named no verifiable paid transaction.
    MissingPaidTransaction,
    /// Payment request did not exist at Mayar during a pull check.
    PaymentRequestNotFound,
    /// Payment request returned an unexpected status string.
    UnexpectedRequestStatus(String),
}

/// Result of asking Mayar directly about an order's payment request or transaction.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum MayarCheck {
    Paid(SettlementRequest),
    Unpaid,
    Closed,
    Hold(MayarHoldReason),
}

/// Result of handling an inbound Mayar webhook notification after token verification and server-side re-check.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum MayarWebhookOutcome {
    /// Verified paid QRIS transaction ready for settlement evaluation.
    Settlement(SettlementRequest),
    /// Authentic notification that pays nothing (unrelated event, unpaid/expired/unknown status, unknown id).
    Ignored,
    /// Verified paid transaction blocked by safety guards (such as Q-O20 non-QRIS method) for admin review.
    Hold(MayarHoldReason),
}

/// Explicit exception categories that prevent automatic settlement or activation and require operator review.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum MayarException {
    /// Q-O20: paid via a non-QRIS or missing payment method.
    WrongPaymentMethod { reported: Option<String> },
    /// Paid amount or currency disagreed with the stored order.
    AmountMismatch,
    /// Paid event carried no verifiable amount.
    AmountUnverifiable,
    /// Order belongs to another payment rail.
    RailMismatch,
    /// Verified transaction reference disagreed with the expected order reference.
    ReferenceMismatch { expected: String, actual: String },
    /// No local order matches the verified reference.
    UnknownOrder,
    /// Payment arrived after the order had already closed (`EXPIRED` or `FAILED`); keep order final for review.
    LateSettlement { order_status: String },
    /// Provider record was incomplete or inconsistent.
    UnresolvedProviderData(MayarHoldReason),
}

/// Combined outcome of verifying a Mayar payment event against local order state and idempotency rules.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum MayarSettlementOutcome {
    /// Safe to settle the order and apply the activation decision.
    Settle { request: SettlementRequest, activation: Activation },
    /// Duplicate delivery already recorded in `payment_events` (idempotent no-op).
    Duplicate,
    /// Order is already `PAID` (idempotent no-op).
    AlreadyPaid,
    /// Non-payment or ignored event (no-op).
    Ignored,
    /// Explicit hold/exception requiring operator review; MUST NEVER silently activate.
    Hold(MayarException),
}

/// Constant-time verification of the webhook token via HMAC-SHA256 digest comparison (leaks neither prefix nor length).
pub fn verify_webhook_token(given: Option<&str>, expected: &str) -> Result<(), MayarAcquirerError> {
    if expected.len() < MIN_WEBHOOK_TOKEN_BYTES {
        return Err(MayarAcquirerError::WeakWebhookToken);
    }
    let Some(given) = given.filter(|s| !s.is_empty()) else {
        return Err(MayarAcquirerError::WebhookAuthFailed("the notification does not carry the webhook token"));
    };
    let expected_tag = token_mac(expected.as_bytes()).finalize().into_bytes();
    let candidate = token_mac(given.as_bytes());
    if candidate.verify_slice(&expected_tag).is_ok() {
        Ok(())
    } else {
        Err(MayarAcquirerError::WebhookAuthFailed("the notification does not carry the webhook token"))
    }
}

fn token_mac(token: &[u8]) -> HmacSha256 {
    let mut mac = HmacSha256::new_from_slice(TOKEN_MAC_DOMAIN).expect("HMAC accepts any key length");
    mac.update(token);
    mac
}

/// Extracts the first Invitesion order reference (`vne_<24 lowercase hex chars>`) from a text value.
pub fn extract_order_reference(value: &str) -> Option<String> {
    const PREFIX: &[u8] = b"vne_";
    const REF_LEN: usize = 4 + 24;

    let bytes = value.as_bytes();
    if bytes.len() < REF_LEN {
        return None;
    }
    for start in 0..=bytes.len() - REF_LEN {
        if &bytes[start..start + 4] == PREFIX
            && bytes[start + 4..start + REF_LEN].iter().all(|b| matches!(b, b'0'..=b'9' | b'a'..=b'f'))
        {
            return std::str::from_utf8(&bytes[start..start + REF_LEN]).ok().map(str::to_string);
        }
    }
    None
}

/// Evaluates a verified Mayar webhook outcome against local order/invitation state and idempotency rules.
pub fn evaluate_mayar_settlement(
    outcome: MayarWebhookOutcome,
    recorded: bool,
    order: Option<&OrderInput>,
    invitation: Option<&InvitationInput>,
    expected_reference: Option<&str>,
    now: PrimitiveDateTime,
    qris_policy: QrisChannelPolicy,
) -> MayarSettlementOutcome {
    match outcome {
        MayarWebhookOutcome::Ignored => MayarSettlementOutcome::Ignored,
        MayarWebhookOutcome::Hold(MayarHoldReason::NonQrisPaymentMethod { reported }) => {
            MayarSettlementOutcome::Hold(MayarException::WrongPaymentMethod { reported })
        }
        MayarWebhookOutcome::Hold(reason) => {
            MayarSettlementOutcome::Hold(MayarException::UnresolvedProviderData(reason))
        }
        MayarWebhookOutcome::Settlement(request) => {
            if qris_policy == QrisChannelPolicy::StrictQrisOnly {
                let reported = request.raw.get("paymentMethod").and_then(Value::as_str);
                if !is_qris_payment_method(reported) {
                    return MayarSettlementOutcome::Hold(MayarException::WrongPaymentMethod {
                        reported: reported.map(str::to_string),
                    });
                }
            }
            if let Some(expected) = expected_reference
                && request.reference != expected
            {
                return MayarSettlementOutcome::Hold(MayarException::ReferenceMismatch {
                    expected: expected.to_string(),
                    actual: request.reference,
                });
            }

            let event = EventInput { rail: request.rail.clone(), status: request.status, paid: request.paid.clone() };
            match decide_settlement(recorded, &event, order, invitation, now) {
                Decision::Duplicate => MayarSettlementOutcome::Duplicate,
                Decision::UnknownOrder => MayarSettlementOutcome::Hold(MayarException::UnknownOrder),
                Decision::RailMismatch => MayarSettlementOutcome::Hold(MayarException::RailMismatch),
                Decision::AmountUnverifiable => MayarSettlementOutcome::Hold(MayarException::AmountUnverifiable),
                Decision::AmountMismatch => MayarSettlementOutcome::Hold(MayarException::AmountMismatch),
                Decision::AlreadyFinal => match order.map(|o| o.status.as_str()) {
                    Some("PAID") => MayarSettlementOutcome::AlreadyPaid,
                    Some(status) => {
                        MayarSettlementOutcome::Hold(MayarException::LateSettlement { order_status: status.into() })
                    }
                    None => MayarSettlementOutcome::Hold(MayarException::UnknownOrder),
                },
                Decision::Closed(_) => MayarSettlementOutcome::Ignored,
                Decision::Paid(activation) => MayarSettlementOutcome::Settle { request, activation },
            }
        }
    }
}

/// Mayar QRIS acquirer coordinating charge creation/resumption, webhook verification, and server-side pull checks.
pub struct MayarQrisAcquirer<T: MayarTransport> {
    client: MayarClient<T>,
    options: MayarAcquirerOptions,
}

impl<T: MayarTransport> fmt::Debug for MayarQrisAcquirer<T> {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("MayarQrisAcquirer").field("client", &self.client).field("options", &self.options).finish()
    }
}

impl<T: MayarTransport> MayarQrisAcquirer<T> {
    pub fn new(client: MayarClient<T>, options: MayarAcquirerOptions) -> Result<Self, MayarAcquirerError> {
        if options.webhook_token.len() < MIN_WEBHOOK_TOKEN_BYTES {
            return Err(MayarAcquirerError::WeakWebhookToken);
        }
        Ok(Self { client, options })
    }

    pub fn qris_policy(&self) -> QrisChannelPolicy {
        self.options.qris_policy
    }

    /// Creates or resumes one QRIS payment request for an order without ever opening a duplicate request.
    pub async fn create_qr(
        &self,
        request: &ChargeRequest,
        now: PrimitiveDateTime,
    ) -> Result<CreatedCharge, MayarAcquirerError> {
        if request.currency != "IDR" {
            return Err(MayarAcquirerError::InvalidCurrency(request.currency.clone()));
        }
        if request.amount <= 0 {
            return Err(MayarAcquirerError::InvalidAmount(request.amount));
        }

        let stored_id = request.resume.as_ref().and_then(|r| r.provider_request_id.as_deref()).and_then(MayarId::parse);
        let stored_page = request.resume.as_ref().and_then(|r| r.checkout_url.as_deref()).and_then(parse_https_url);

        if let Some(resume) = &request.resume
            && resume.read_only
        {
            return match stored_id {
                Some(id) => Ok(CreatedCharge {
                    payload: None,
                    redirect_url: stored_page,
                    provider_payment_id: Some(id.to_string()),
                    expires_at: resume.expires_at,
                }),
                None => Ok(CreatedCharge {
                    payload: None,
                    redirect_url: None,
                    provider_payment_id: None,
                    expires_at: resume.expires_at,
                }),
            };
        }

        if let Some(request_id) = stored_id {
            let expires_at = request.resume.as_ref().and_then(|r| r.expires_at);
            return self.resume(&request_id, stored_page, expires_at, request).await;
        }

        let expires_at = now + Duration::minutes(MAYAR_PAYMENT_WINDOW_MINUTES);
        let mut extra_data = BTreeMap::new();
        extra_data.insert("reference".into(), request.reference.clone());
        let redirect_url = self.options.return_to_checkout.then(|| parse_https_url(&request.success_url)).flatten();

        let input = CreatePaymentRequestInput {
            name: request.description.clone(),
            amount: request.amount,
            description: format!("Order {}", request.reference),
            expired_at: expires_at,
            email: request.customer_email.clone(),
            redirect_url,
            extra_data,
        };

        match self.client.create_payment_request(&input).await {
            Ok(created) => Ok(CreatedCharge {
                payload: None,
                redirect_url: Some(created.link),
                provider_payment_id: Some(created.id.to_string()),
                expires_at: Some(expires_at),
            }),
            Err(error) if error.kind == MayarFailure::OutcomeUnknown => {
                tracing::warn!(
                    status = ?error.status,
                    "mayar create payment request outcome is unknown; order keeps waiting"
                );
                Ok(CreatedCharge { payload: None, redirect_url: None, provider_payment_id: None, expires_at: None })
            }
            Err(error) => Err(MayarAcquirerError::Provider(error)),
        }
    }

    async fn resume(
        &self,
        request_id: &MayarId,
        stored_page: Option<String>,
        expires_at: Option<PrimitiveDateTime>,
        request: &ChargeRequest,
    ) -> Result<CreatedCharge, MayarAcquirerError> {
        let existing = match self.client.get_payment_request(request_id.as_str()).await {
            Ok(existing) => existing,
            Err(error) if error.kind == MayarFailure::Unavailable => {
                return Ok(CreatedCharge {
                    payload: None,
                    redirect_url: stored_page,
                    provider_payment_id: Some(request_id.to_string()),
                    expires_at,
                });
            }
            Err(error) => return Err(MayarAcquirerError::Provider(error)),
        };

        if existing.status == "closed" {
            return Err(MayarAcquirerError::RequestClosed);
        }
        if existing.amount != Some(request.amount) {
            return Err(MayarAcquirerError::RequestAmountMismatch {
                expected: request.amount,
                actual: existing.amount,
            });
        }
        Ok(CreatedCharge {
            payload: None,
            redirect_url: existing.link,
            provider_payment_id: Some(request_id.to_string()),
            expires_at,
        })
    }

    /// Verifies an inbound webhook notification by constant-time token check and server-side Mayar re-verification.
    ///
    /// A notification is only a hint: every settlement field (amount, status, method, reference) is read from Mayar's
    /// authenticated API response, never trusted from the webhook body.
    pub async fn verify_callback(
        &self,
        raw_body: &str,
        token: Option<&str>,
    ) -> Result<MayarWebhookOutcome, MayarAcquirerError> {
        verify_webhook_token(token, &self.options.webhook_token)?;

        let body: Value = serde_json::from_str(raw_body)
            .map_err(|_| MayarAcquirerError::MalformedWebhookPayload("the notification is not JSON"))?;
        let Some(root) = body.as_object() else {
            return Err(MayarAcquirerError::MalformedWebhookPayload("the notification has no event and data"));
        };
        let Some(event_name) = root.get("event").and_then(Value::as_str) else {
            return Err(MayarAcquirerError::MalformedWebhookPayload("the notification has no event and data"));
        };
        let Some(data) = root.get("data").and_then(Value::as_object) else {
            return Err(MayarAcquirerError::MalformedWebhookPayload("the notification has no event and data"));
        };
        if event_name != "payment.received" {
            return Ok(MayarWebhookOutcome::Ignored);
        }

        let transaction_ids = unique_mayar_ids([data.get("transactionId"), data.get("id")]);
        let request_ids = unique_mayar_ids([data.get("productId"), data.get("paymentLinkId")]);

        for id in transaction_ids {
            if let Some(check) = self.check_transaction(&id, None).await? {
                return Ok(outcome_of(check));
            }
        }
        for id in request_ids {
            let check = self.check_payment_request(id.as_str()).await?;
            if !matches!(check, MayarCheck::Hold(MayarHoldReason::PaymentRequestNotFound)) {
                return Ok(outcome_of(check));
            }
        }

        tracing::warn!("mayar notification named no payment confirmed by Mayar; nothing was written");
        Ok(MayarWebhookOutcome::Ignored)
    }

    /// Pulls the authoritative state of an order's payment request from Mayar (used by M5 expiry and M7 check).
    pub async fn check_payment_request(&self, request_id: &str) -> Result<MayarCheck, MayarAcquirerError> {
        let Some(request) = self.read(self.client.get_payment_request(request_id)).await? else {
            return Ok(MayarCheck::Hold(MayarHoldReason::PaymentRequestNotFound));
        };
        match request.status.as_str() {
            "closed" => Ok(MayarCheck::Closed),
            "unpaid" => Ok(MayarCheck::Unpaid),
            "paid" => {
                let mut first_hold: Option<MayarHoldReason> = None;
                for tx_id in &request.transaction_ids {
                    match self.check_transaction(tx_id, Some(&request)).await? {
                        Some(MayarCheck::Paid(event)) => return Ok(MayarCheck::Paid(event)),
                        Some(MayarCheck::Hold(reason)) if first_hold.is_none() => first_hold = Some(reason),
                        _ => {}
                    }
                }
                Ok(MayarCheck::Hold(first_hold.unwrap_or(MayarHoldReason::MissingPaidTransaction)))
            }
            other => Ok(MayarCheck::Hold(MayarHoldReason::UnexpectedRequestStatus(other.to_string()))),
        }
    }

    /// Closes a payment request at Mayar so it can no longer be paid.
    pub async fn close_payment_request(&self, request_id: &str) -> Result<bool, MayarAcquirerError> {
        self.client.close_payment_request(request_id).await.map_err(MayarAcquirerError::Provider)
    }

    async fn check_transaction(
        &self,
        id: &MayarId,
        known_request: Option<&MayarPaymentRequest>,
    ) -> Result<Option<MayarCheck>, MayarAcquirerError> {
        let Some(tx) = self.read(self.client.get_transaction(id.as_str())).await? else {
            return Ok(None);
        };
        if !PAID_STATUSES.contains(&tx.status.as_str()) {
            return Ok(Some(MayarCheck::Unpaid));
        }

        // Q-O20: reject/hold non-QRIS or missing payment methods for admin review; NEVER silently activate.
        if self.options.qris_policy == QrisChannelPolicy::StrictQrisOnly
            && !is_qris_payment_method(tx.payment_method.as_deref())
        {
            return Ok(Some(MayarCheck::Hold(MayarHoldReason::NonQrisPaymentMethod { reported: tx.payment_method })));
        }

        let Some(amount) = tx.amount.filter(|&a| a > 0) else {
            return Ok(Some(MayarCheck::Hold(MayarHoldReason::MissingOrInvalidAmount)));
        };

        let reference = self.resolve_order_reference(&tx, known_request).await?;
        let Some(reference) = reference else {
            return Ok(Some(MayarCheck::Hold(MayarHoldReason::MissingOrderReference)));
        };

        let request_id = tx.payment_request_id.as_ref().or_else(|| known_request.map(|r| &r.id)).map(MayarId::as_str);

        Ok(Some(MayarCheck::Paid(SettlementRequest {
            rail: "qris".into(),
            event_id: format!("mayar:{}:paid", tx.id),
            reference,
            provider_payment_id: Some(tx.id.to_string()),
            status: EventStatus::Paid,
            paid: Some(Paid { amount, currency: "IDR".into() }),
            // Identifiers and payment state only; customer PII (name, email, phone) is never copied out.
            raw: json!({
                "provider": "mayar",
                "transactionId": tx.id.as_str(),
                "paymentRequestId": request_id,
                "status": tx.status,
                "amount": amount,
                "paymentMethod": tx.payment_method,
            }),
        })))
    }

    async fn resolve_order_reference(
        &self,
        tx: &MayarTransaction,
        known_request: Option<&MayarPaymentRequest>,
    ) -> Result<Option<String>, MayarAcquirerError> {
        if let Some(reference) = tx.reference.as_deref().and_then(extract_order_reference) {
            return Ok(Some(reference));
        }
        if let Some(request_id) = &tx.payment_request_id {
            let fetched = match known_request {
                Some(known) if &known.id == request_id => Some(known.clone()),
                _ => self.read(self.client.get_payment_request(request_id.as_str())).await?,
            };
            if let Some(req) = fetched
                && let Some(reference) = reference_from_request(&req)
            {
                return Ok(Some(reference));
            }
        }
        Ok(known_request.and_then(reference_from_request))
    }

    async fn read<R>(
        &self,
        future: impl std::future::Future<Output = Result<R, MayarApiError>>,
    ) -> Result<Option<R>, MayarAcquirerError> {
        match future.await {
            Ok(value) => Ok(Some(value)),
            Err(error) if error.kind == MayarFailure::NotFound => Ok(None),
            Err(error) if error.kind == MayarFailure::Unavailable => Err(MayarAcquirerError::VerificationUnavailable {
                detail: error.to_string(),
                retry_after_seconds: error.retry_after_seconds,
            }),
            Err(error) => Err(MayarAcquirerError::Provider(error)),
        }
    }
}

fn reference_from_request(request: &MayarPaymentRequest) -> Option<String> {
    request
        .description
        .as_deref()
        .and_then(extract_order_reference)
        .or_else(|| request.name.as_deref().and_then(extract_order_reference))
}

fn unique_mayar_ids<const N: usize>(candidates: [Option<&Value>; N]) -> Vec<MayarId> {
    let mut seen = HashSet::new();
    let mut ids = Vec::new();
    for candidate in candidates {
        if let Some(id) = candidate.and_then(Value::as_str).and_then(MayarId::parse)
            && seen.insert(id.clone())
        {
            ids.push(id);
        }
    }
    ids
}

fn outcome_of(check: MayarCheck) -> MayarWebhookOutcome {
    match check {
        MayarCheck::Paid(event) => MayarWebhookOutcome::Settlement(event),
        MayarCheck::Unpaid | MayarCheck::Closed => MayarWebhookOutcome::Ignored,
        MayarCheck::Hold(reason) => {
            tracing::warn!(?reason, "mayar payment held for operator review; nothing was written");
            MayarWebhookOutcome::Hold(reason)
        }
    }
}

#[cfg(test)]
mod tests {
    use std::collections::HashMap;
    use std::sync::{Arc, Mutex};

    use serde_json::json;
    use time::macros::datetime;

    use super::*;
    use crate::payment::decision::ActivationKind;
    use crate::payment::mayar_client::{
        DEFAULT_TIMEOUT, TransportError, TransportFuture, TransportRequest, TransportResponse,
    };

    const REQUEST_ID: &str = "6f8c19ff-5b97-4792-aa89-d2a12797b356";
    const TRANSACTION_ID: &str = "a1b2c3d4-e5f6-7890-abcd-ef1234567890";
    const OTHER_ID: &str = "0d4c2a6e-1f3b-4c5d-8e7f-9a0b1c2d3e4f";
    const REFERENCE: &str = "vne_0123456789abcdef01234567";
    const LINK: &str = "https://fictional-merchant.myr.id/pl/rqp9x2k7m3a";
    const TOKEN: &str = "fictional-webhook-token-0123456789abcdef";

    fn now() -> PrimitiveDateTime {
        datetime!(2026-12-08 10:00:00)
    }

    fn window_end() -> PrimitiveDateTime {
        now() + Duration::minutes(MAYAR_PAYMENT_WINDOW_MINUTES)
    }

    #[derive(Clone)]
    enum FakeAnswer {
        Response { status: u16, body: Value, retry_after: Option<String> },
        NoAnswer,
    }

    #[derive(Clone)]
    struct FakeMayar {
        routes: Arc<Mutex<HashMap<String, Vec<FakeAnswer>>>>,
        calls: Arc<Mutex<Vec<TransportRequest>>>,
    }

    impl FakeMayar {
        fn new(entries: Vec<(String, FakeAnswer)>) -> Self {
            let mut routes: HashMap<String, Vec<FakeAnswer>> = HashMap::new();
            for (key, answer) in entries {
                routes.entry(key).or_default().push(answer);
            }
            Self { routes: Arc::new(Mutex::new(routes)), calls: Arc::new(Mutex::new(Vec::new())) }
        }

        fn calls(&self) -> Vec<TransportRequest> {
            self.calls.lock().unwrap().clone()
        }

        fn client(&self) -> MayarClient<Self> {
            MayarClient::with_transport(
                "fictional-key".into(),
                MayarEnvironment::Sandbox,
                self.clone(),
                DEFAULT_TIMEOUT,
            )
        }
    }

    impl MayarTransport for FakeMayar {
        fn send<'a>(&'a self, request: TransportRequest) -> TransportFuture<'a> {
            let path =
                request.url.strip_prefix(MayarEnvironment::Sandbox.base_url()).unwrap_or(&request.url).to_string();
            let key = format!("{} {path}", request.method.as_str());
            self.calls.lock().unwrap().push(request);
            let answer = {
                let mut routes = self.routes.lock().unwrap();
                match routes.get_mut(&key) {
                    Some(list) if list.len() > 1 => list.remove(0),
                    Some(list) if !list.is_empty() => list[0].clone(),
                    _ => FakeAnswer::Response {
                        status: 404,
                        body: json!({ "statusCode": 404, "messages": "not found" }),
                        retry_after: None,
                    },
                }
            };
            Box::pin(async move {
                match answer {
                    FakeAnswer::Response { status, body, retry_after } => {
                        Ok(TransportResponse { status, retry_after, body: body.to_string() })
                    }
                    FakeAnswer::NoAnswer => Err(TransportError),
                }
            })
        }
    }

    fn ok(data: Value) -> FakeAnswer {
        FakeAnswer::Response {
            status: 200,
            body: json!({ "statusCode": 200, "messages": "success", "data": data }),
            retry_after: None,
        }
    }

    fn created_answer() -> FakeAnswer {
        ok(json!({ "id": REQUEST_ID, "transactionId": TRANSACTION_ID, "link": LINK }))
    }

    fn payment_request_answer(overrides: Value) -> FakeAnswer {
        let mut data = json!({
            "id": REQUEST_ID,
            "type": "payment_request",
            "amount": 149_000,
            "status": "unpaid",
            "name": "Invitation activation /budi-sari",
            "description": format!("Order {REFERENCE}"),
            "transactions": [],
            "linkPayment": LINK,
        });
        merge_object(&mut data, overrides);
        ok(data)
    }

    fn transaction_answer(overrides: Value) -> FakeAnswer {
        let mut data = json!({
            "id": TRANSACTION_ID,
            "amount": 149_000,
            "status": "paid",
            "paymentMethod": "QRIS",
            "extraData": { "reference": REFERENCE },
            "paymentLink": { "id": REQUEST_ID, "amount": 149_000, "status": "active", "type": "payment_request" },
            "customer": { "name": "Budi", "email": "budi@example.com", "mobile": "081200000001" },
        });
        merge_object(&mut data, overrides);
        ok(data)
    }

    fn merge_object(base: &mut Value, overrides: Value) {
        if let (Some(base_obj), Some(over_obj)) = (base.as_object_mut(), overrides.as_object()) {
            for (k, v) in over_obj {
                base_obj.insert(k.clone(), v.clone());
            }
        }
    }

    fn charge() -> ChargeRequest {
        ChargeRequest {
            reference: REFERENCE.into(),
            amount: 149_000,
            currency: "IDR".into(),
            description: "Invitation activation /budi-sari".into(),
            customer_email: Some("budi@example.com".into()),
            success_url: "https://invitesion.com/checkout?paid=1".into(),
            resume: None,
        }
    }

    fn stored_resume() -> ResumeCharge {
        ResumeCharge {
            provider_payment_id: Some(REQUEST_ID.into()),
            provider_request_id: Some(REQUEST_ID.into()),
            checkout_url: Some(LINK.into()),
            expires_at: Some(window_end()),
            read_only: false,
        }
    }

    fn acquirer(fake: &FakeMayar) -> MayarQrisAcquirer<FakeMayar> {
        MayarQrisAcquirer::new(fake.client(), MayarAcquirerOptions::new(TOKEN)).expect("valid acquirer")
    }

    fn notification(data: Value) -> String {
        json!({ "event": "payment.received", "data": data }).to_string()
    }

    fn pending_order() -> OrderInput {
        OrderInput {
            status: "PENDING".into(),
            rail: "qris".into(),
            amount: 149_000,
            currency: "IDR".into(),
            invitation_id: Some(10),
            template_id: Some(3),
        }
    }

    fn draft_invitation() -> InvitationInput {
        InvitationInput { status: "DRAFT".into(), template_id: Some(3), published_at: None, expires_at: None }
    }

    #[tokio::test]
    async fn create_qr_creates_qris_request_and_enforces_currency_and_amount() {
        let fake = FakeMayar::new(vec![("POST /payments/create".into(), created_answer())]);
        let result = acquirer(&fake).create_qr(&charge(), now()).await.expect("created");
        assert_eq!(
            result,
            CreatedCharge {
                payload: None,
                redirect_url: Some(LINK.into()),
                provider_payment_id: Some(REQUEST_ID.into()),
                expires_at: Some(window_end()),
            }
        );

        let calls = fake.calls();
        assert_eq!(calls.len(), 1);
        let body: Value = serde_json::from_str(calls[0].body.as_deref().unwrap()).unwrap();
        assert_eq!(body["paymentMethod"], "qris");
        assert_eq!(body["amount"], 149_000);
        assert_eq!(body["description"], format!("Order {REFERENCE}"));
        assert_eq!(body["extraData"]["reference"], REFERENCE);
        assert!(body.get("redirectUrl").is_none());

        let mut usd = charge();
        usd.currency = "USD".into();
        assert!(matches!(acquirer(&fake).create_qr(&usd, now()).await, Err(MayarAcquirerError::InvalidCurrency(_))));

        let mut zero = charge();
        zero.amount = 0;
        assert!(matches!(acquirer(&fake).create_qr(&zero, now()).await, Err(MayarAcquirerError::InvalidAmount(0))));
        assert_eq!(fake.calls().len(), 1, "invalid charge requests never reach Mayar");
    }

    #[tokio::test]
    async fn create_qr_sends_redirect_url_only_when_enabled_and_https() {
        let fake_https = FakeMayar::new(vec![("POST /payments/create".into(), created_answer())]);
        let acq_https =
            MayarQrisAcquirer::new(fake_https.client(), MayarAcquirerOptions::new(TOKEN).with_return_to_checkout(true))
                .unwrap();
        acq_https.create_qr(&charge(), now()).await.unwrap();
        let body: Value = serde_json::from_str(fake_https.calls()[0].body.as_deref().unwrap()).unwrap();
        assert_eq!(body["redirectUrl"], "https://invitesion.com/checkout?paid=1");

        let fake_http = FakeMayar::new(vec![("POST /payments/create".into(), created_answer())]);
        let acq_http =
            MayarQrisAcquirer::new(fake_http.client(), MayarAcquirerOptions::new(TOKEN).with_return_to_checkout(true))
                .unwrap();
        let mut req = charge();
        req.success_url = "http://localhost:3000/checkout?paid=1".into();
        acq_http.create_qr(&req, now()).await.unwrap();
        let body: Value = serde_json::from_str(fake_http.calls()[0].body.as_deref().unwrap()).unwrap();
        assert!(body.get("redirectUrl").is_none());
    }

    #[tokio::test]
    async fn create_qr_unknown_outcome_keeps_order_waiting_while_refusal_is_raised() {
        for answer in [
            FakeAnswer::Response {
                status: 409,
                body: json!({ "statusCode": 409, "messages": "already exist" }),
                retry_after: None,
            },
            FakeAnswer::Response {
                status: 429,
                body: json!({ "statusCode": 429, "messages": "Duplicate request" }),
                retry_after: Some("60".into()),
            },
            FakeAnswer::Response { status: 502, body: json!({}), retry_after: None },
            FakeAnswer::NoAnswer,
        ] {
            let fake = FakeMayar::new(vec![("POST /payments/create".into(), answer)]);
            let waiting = acquirer(&fake).create_qr(&charge(), now()).await.expect("waiting handle");
            assert_eq!(
                waiting,
                CreatedCharge { payload: None, redirect_url: None, provider_payment_id: None, expires_at: None }
            );
        }

        for status in [400, 401, 403] {
            let fake = FakeMayar::new(vec![(
                "POST /payments/create".into(),
                FakeAnswer::Response {
                    status,
                    body: json!({ "statusCode": status, "messages": "Validation Error" }),
                    retry_after: None,
                },
            )]);
            let err = acquirer(&fake).create_qr(&charge(), now()).await.unwrap_err();
            assert!(matches!(err, MayarAcquirerError::Provider(api) if api.kind == MayarFailure::Refused));
        }
    }

    #[tokio::test]
    async fn resume_read_only_never_calls_mayar_and_submit_resume_guards_closed_or_mismatched() {
        let fake = FakeMayar::new(vec![
            (format!("GET /payments/{REQUEST_ID}"), payment_request_answer(json!({}))),
            ("POST /payments/create".into(), created_answer()),
        ]);
        let acq = acquirer(&fake);

        // Read-only view returns stored HTTPS URL and asks Mayar nothing.
        let mut req = charge();
        req.resume = Some(ResumeCharge { read_only: true, ..stored_resume() });
        let viewed = acq.create_qr(&req, now()).await.unwrap();
        assert_eq!(viewed.redirect_url.as_deref(), Some(LINK));
        assert_eq!(viewed.provider_payment_id.as_deref(), Some(REQUEST_ID));
        assert!(fake.calls().is_empty());

        // Plain HTTP or javascript: checkoutUrl is dropped on read-only view.
        req.resume =
            Some(ResumeCharge { checkout_url: Some("javascript:alert(1)".into()), read_only: true, ..stored_resume() });
        assert_eq!(acq.create_qr(&req, now()).await.unwrap().redirect_url, None);

        // provider_payment_id alone is never treated as provider_request_id.
        req.resume = Some(ResumeCharge {
            provider_payment_id: Some(TRANSACTION_ID.into()),
            provider_request_id: None,
            checkout_url: Some(LINK.into()),
            expires_at: Some(window_end()),
            read_only: true,
        });
        assert_eq!(acq.create_qr(&req, now()).await.unwrap().provider_payment_id, None);
        assert!(fake.calls().is_empty());

        // Submit resume reads Mayar and never opens a second request.
        req.resume = Some(stored_resume());
        let resumed = acq.create_qr(&req, now()).await.unwrap();
        assert_eq!(resumed.redirect_url.as_deref(), Some(LINK));
        assert_eq!(fake.calls().len(), 1);
        assert!(fake.calls()[0].url.ends_with(&format!("/payments/{REQUEST_ID}")));

        // Closed at Mayar is refused.
        let closed_fake = FakeMayar::new(vec![(
            format!("GET /payments/{REQUEST_ID}"),
            payment_request_answer(json!({ "status": "closed" })),
        )]);
        assert!(matches!(acquirer(&closed_fake).create_qr(&req, now()).await, Err(MayarAcquirerError::RequestClosed)));

        // Different amount at Mayar is refused.
        let wrong_amt = FakeMayar::new(vec![(
            format!("GET /payments/{REQUEST_ID}"),
            payment_request_answer(json!({ "amount": 1_000 })),
        )]);
        assert!(matches!(
            acquirer(&wrong_amt).create_qr(&req, now()).await,
            Err(MayarAcquirerError::RequestAmountMismatch { expected: 149_000, actual: Some(1_000) })
        ));

        // Unavailable Mayar falls back to stored HTTPS page.
        let down = FakeMayar::new(vec![(format!("GET /payments/{REQUEST_ID}"), FakeAnswer::NoAnswer)]);
        let fallback = acquirer(&down).create_qr(&req, now()).await.unwrap();
        assert_eq!(fallback.redirect_url.as_deref(), Some(LINK));
        assert_eq!(fallback.provider_payment_id.as_deref(), Some(REQUEST_ID));
    }

    #[tokio::test]
    async fn webhook_rejects_missing_wrong_tokens_and_malformed_payloads_before_calling_mayar() {
        let fake = FakeMayar::new(vec![(format!("GET /transactions/{TRANSACTION_ID}"), transaction_answer(json!({})))]);
        let acq = acquirer(&fake);
        let body = notification(json!({ "id": TRANSACTION_ID }));

        for bad_token in [None, Some(""), Some("wrong"), Some(&format!("{TOKEN}x")), Some(&TOKEN[..TOKEN.len() - 1])] {
            let err = acq.verify_callback(&body, bad_token).await.unwrap_err();
            assert!(matches!(err, MayarAcquirerError::WebhookAuthFailed(_)), "{bad_token:?}");
        }

        for malformed in [
            "not json",
            "[]",
            r#"{"event":"payment.received"}"#,
            r#"{"data":{}}"#,
            r#"{"event":"payment.received","data":"bad"}"#,
        ] {
            let err = acq.verify_callback(malformed, Some(TOKEN)).await.unwrap_err();
            assert!(matches!(err, MayarAcquirerError::MalformedWebhookPayload(_)), "{malformed}");
        }

        assert!(fake.calls().is_empty(), "failed auth or malformed JSON must never reach Mayar");
        assert!(matches!(
            MayarQrisAcquirer::new(fake.client(), MayarAcquirerOptions::new("short")),
            Err(MayarAcquirerError::WeakWebhookToken)
        ));
    }

    #[tokio::test]
    async fn webhook_re_verifies_server_side_ignores_forged_fields_and_strips_pii() {
        let fake = FakeMayar::new(vec![(format!("GET /transactions/{TRANSACTION_ID}"), transaction_answer(json!({})))]);
        let forged = notification(json!({
            "id": TRANSACTION_ID,
            "status": true,
            "amount": 1,
            "productId": OTHER_ID,
            "extraData": { "reference": "vne_ffffffffffffffffffffffff" }
        }));

        let outcome = acquirer(&fake).verify_callback(&forged, Some(TOKEN)).await.unwrap();
        let MayarWebhookOutcome::Settlement(event) = outcome else {
            panic!("expected settlement, got {outcome:?}");
        };
        assert_eq!(event.rail, "qris");
        assert_eq!(event.event_id, format!("mayar:{TRANSACTION_ID}:paid"));
        assert_eq!(event.reference, REFERENCE);
        assert_eq!(event.provider_payment_id.as_deref(), Some(TRANSACTION_ID));
        assert_eq!(event.status, EventStatus::Paid);
        assert_eq!(event.paid, Some(Paid { amount: 149_000, currency: "IDR".into() }));
        assert_eq!(event.raw["provider"], "mayar");
        assert_eq!(event.raw["paymentMethod"], "QRIS");

        let serialised = serde_json::to_string(&event).unwrap().to_ascii_lowercase();
        assert!(!serialised.contains("budi") && !serialised.contains("0812"), "no customer PII may leak");
    }

    #[tokio::test]
    async fn qris_only_channel_guard_holds_non_qris_and_missing_methods_and_never_activates() {
        for method in [json!("VIRTUAL_ACCOUNT"), json!("BANK_TRANSFER"), json!("CREDIT_CARD"), json!(""), Value::Null] {
            let fake = FakeMayar::new(vec![(
                format!("GET /transactions/{TRANSACTION_ID}"),
                transaction_answer(json!({ "paymentMethod": method })),
            )]);
            let outcome = acquirer(&fake)
                .verify_callback(&notification(json!({ "id": TRANSACTION_ID })), Some(TOKEN))
                .await
                .unwrap();
            assert!(
                matches!(outcome, MayarWebhookOutcome::Hold(MayarHoldReason::NonQrisPaymentMethod { .. })),
                "method {method} must be held under Q-O20, got {outcome:?}"
            );

            let evaluated = evaluate_mayar_settlement(
                outcome,
                true,
                Some(&pending_order()),
                Some(&draft_invitation()),
                Some(REFERENCE),
                now(),
                QrisChannelPolicy::StrictQrisOnly,
            );
            assert!(
                matches!(evaluated, MayarSettlementOutcome::Hold(MayarException::WrongPaymentMethod { .. })),
                "non-QRIS method {method} must NEVER activate"
            );
        }

        // Case-insensitive "qris" is accepted.
        let fake = FakeMayar::new(vec![(
            format!("GET /transactions/{TRANSACTION_ID}"),
            transaction_answer(json!({ "paymentMethod": "qris" })),
        )]);
        let outcome =
            acquirer(&fake).verify_callback(&notification(json!({ "id": TRANSACTION_ID })), Some(TOKEN)).await.unwrap();
        let evaluated = evaluate_mayar_settlement(
            outcome,
            true,
            Some(&pending_order()),
            Some(&draft_invitation()),
            Some(REFERENCE),
            now(),
            QrisChannelPolicy::StrictQrisOnly,
        );
        assert!(matches!(evaluated, MayarSettlementOutcome::Settle { activation: Activation::Activated { .. }, .. }));
    }

    #[tokio::test]
    async fn settlement_mapping_covers_duplicate_amount_mismatch_late_payment_and_reference_guards() {
        let fake = FakeMayar::new(vec![
            (format!("GET /transactions/{TRANSACTION_ID}"), transaction_answer(json!({}))),
            (format!("GET /transactions/{TRANSACTION_ID}"), transaction_answer(json!({ "amount": 150_500 }))),
        ]);
        let acq = acquirer(&fake);

        let first = acq.verify_callback(&notification(json!({ "id": TRANSACTION_ID })), Some(TOKEN)).await.unwrap();
        // 1. Duplicate delivery (recorded = false) -> Duplicate no-op.
        assert_eq!(
            evaluate_mayar_settlement(
                first.clone(),
                false,
                Some(&pending_order()),
                Some(&draft_invitation()),
                Some(REFERENCE),
                now(),
                QrisChannelPolicy::StrictQrisOnly,
            ),
            MayarSettlementOutcome::Duplicate
        );

        // 2. Already PAID order -> AlreadyPaid idempotent no-op.
        let mut paid_order = pending_order();
        paid_order.status = "PAID".into();
        assert_eq!(
            evaluate_mayar_settlement(
                first.clone(),
                true,
                Some(&paid_order),
                Some(&draft_invitation()),
                Some(REFERENCE),
                now(),
                QrisChannelPolicy::StrictQrisOnly,
            ),
            MayarSettlementOutcome::AlreadyPaid
        );

        // 3. Late settlement on EXPIRED or FAILED order -> explicit Hold(LateSettlement), NEVER activates.
        for closed_status in ["EXPIRED", "FAILED"] {
            let mut closed_order = pending_order();
            closed_order.status = closed_status.into();
            assert_eq!(
                evaluate_mayar_settlement(
                    first.clone(),
                    true,
                    Some(&closed_order),
                    Some(&draft_invitation()),
                    Some(REFERENCE),
                    now(),
                    QrisChannelPolicy::StrictQrisOnly,
                ),
                MayarSettlementOutcome::Hold(MayarException::LateSettlement { order_status: closed_status.into() })
            );
        }

        // 4. Reference mismatch -> explicit Hold(ReferenceMismatch).
        assert_eq!(
            evaluate_mayar_settlement(
                first.clone(),
                true,
                Some(&pending_order()),
                Some(&draft_invitation()),
                Some("vne_aaaaaaaaaaaaaaaaaaaaaaaa"),
                now(),
                QrisChannelPolicy::StrictQrisOnly,
            ),
            MayarSettlementOutcome::Hold(MayarException::ReferenceMismatch {
                expected: "vne_aaaaaaaaaaaaaaaaaaaaaaaa".into(),
                actual: REFERENCE.into(),
            })
        );

        // 5. Wrong rail or wrong currency -> explicit Hold.
        let mut stripe_order = pending_order();
        stripe_order.rail = "stripe".into();
        assert_eq!(
            evaluate_mayar_settlement(
                first.clone(),
                true,
                Some(&stripe_order),
                Some(&draft_invitation()),
                Some(REFERENCE),
                now(),
                QrisChannelPolicy::StrictQrisOnly,
            ),
            MayarSettlementOutcome::Hold(MayarException::RailMismatch)
        );

        let mut usd_order = pending_order();
        usd_order.currency = "USD".into();
        assert_eq!(
            evaluate_mayar_settlement(
                first,
                true,
                Some(&usd_order),
                Some(&draft_invitation()),
                Some(REFERENCE),
                now(),
                QrisChannelPolicy::StrictQrisOnly,
            ),
            MayarSettlementOutcome::Hold(MayarException::AmountMismatch)
        );

        // 6. Amount mismatch from Mayar -> explicit Hold(AmountMismatch).
        let mismatch_event =
            acq.verify_callback(&notification(json!({ "id": TRANSACTION_ID })), Some(TOKEN)).await.unwrap();
        assert_eq!(
            evaluate_mayar_settlement(
                mismatch_event,
                true,
                Some(&pending_order()),
                Some(&draft_invitation()),
                Some(REFERENCE),
                now(),
                QrisChannelPolicy::StrictQrisOnly,
            ),
            MayarSettlementOutcome::Hold(MayarException::AmountMismatch)
        );
    }

    #[tokio::test]
    async fn reference_falls_back_to_payment_request_when_transaction_has_no_extra_data() {
        let fake = FakeMayar::new(vec![
            (format!("GET /transactions/{TRANSACTION_ID}"), transaction_answer(json!({ "extraData": Value::Null }))),
            (format!("GET /payments/{REQUEST_ID}"), payment_request_answer(json!({ "status": "paid" }))),
        ]);
        let outcome = acquirer(&fake)
            .verify_callback(&notification(json!({ "transactionId": TRANSACTION_ID })), Some(TOKEN))
            .await
            .unwrap();
        let MayarWebhookOutcome::Settlement(event) = outcome else {
            panic!("expected settlement, got {outcome:?}");
        };
        assert_eq!(event.reference, REFERENCE);
        assert_eq!(fake.calls().len(), 2);
    }

    #[tokio::test]
    async fn unavailable_mayar_returns_retryable_error_and_traversal_ids_never_call_mayar() {
        for answer in [
            FakeAnswer::NoAnswer,
            FakeAnswer::Response { status: 429, body: json!({}), retry_after: Some("30".into()) },
            FakeAnswer::Response { status: 503, body: json!({}), retry_after: None },
        ] {
            let fake = FakeMayar::new(vec![(format!("GET /transactions/{TRANSACTION_ID}"), answer)]);
            let err = acquirer(&fake)
                .verify_callback(&notification(json!({ "id": TRANSACTION_ID })), Some(TOKEN))
                .await
                .unwrap_err();
            assert!(matches!(err, MayarAcquirerError::VerificationUnavailable { .. }), "{err}");
        }

        let fake = FakeMayar::new(vec![]);
        let bad_ids = notification(json!({
            "id": "../payments/create",
            "transactionId": format!("{TRANSACTION_ID}/close"),
            "productId": "..",
            "paymentLinkId": 7
        }));
        assert_eq!(acquirer(&fake).verify_callback(&bad_ids, Some(TOKEN)).await.unwrap(), MayarWebhookOutcome::Ignored);
        assert!(fake.calls().is_empty());
    }

    #[tokio::test]
    async fn pull_check_and_close_request_handle_every_state() {
        let unpaid = FakeMayar::new(vec![(format!("GET /payments/{REQUEST_ID}"), payment_request_answer(json!({})))]);
        assert_eq!(acquirer(&unpaid).check_payment_request(REQUEST_ID).await.unwrap(), MayarCheck::Unpaid);

        let closed = FakeMayar::new(vec![(
            format!("GET /payments/{REQUEST_ID}"),
            payment_request_answer(json!({ "status": "closed" })),
        )]);
        assert_eq!(acquirer(&closed).check_payment_request(REQUEST_ID).await.unwrap(), MayarCheck::Closed);

        let paid = FakeMayar::new(vec![
            (
                format!("GET /payments/{REQUEST_ID}"),
                payment_request_answer(json!({
                    "status": "paid",
                    "transactions": [{ "id": TRANSACTION_ID, "status": "paid" }]
                })),
            ),
            (format!("GET /transactions/{TRANSACTION_ID}"), transaction_answer(json!({ "extraData": Value::Null }))),
        ]);
        let check = acquirer(&paid).check_payment_request(REQUEST_ID).await.unwrap();
        assert!(matches!(check, MayarCheck::Paid(ref req) if req.reference == REFERENCE));
        assert_eq!(paid.calls().len(), 2, "known payment request is reused without a second GET");

        let paid_non_qris = FakeMayar::new(vec![
            (
                format!("GET /payments/{REQUEST_ID}"),
                payment_request_answer(json!({
                    "status": "paid",
                    "transactions": [{ "id": TRANSACTION_ID, "status": "paid" }]
                })),
            ),
            (
                format!("GET /transactions/{TRANSACTION_ID}"),
                transaction_answer(json!({ "paymentMethod": "VIRTUAL_ACCOUNT" })),
            ),
        ]);
        assert!(matches!(
            acquirer(&paid_non_qris).check_payment_request(REQUEST_ID).await.unwrap(),
            MayarCheck::Hold(MayarHoldReason::NonQrisPaymentMethod { .. })
        ));

        let paid_no_tx = FakeMayar::new(vec![(
            format!("GET /payments/{REQUEST_ID}"),
            payment_request_answer(json!({ "status": "paid", "transactions": [] })),
        )]);
        assert_eq!(
            acquirer(&paid_no_tx).check_payment_request(REQUEST_ID).await.unwrap(),
            MayarCheck::Hold(MayarHoldReason::MissingPaidTransaction)
        );

        let close_ok = FakeMayar::new(vec![(
            format!("POST /payments/{REQUEST_ID}/close"),
            FakeAnswer::Response {
                status: 200,
                body: json!({ "statusCode": 200, "messages": "success" }),
                retry_after: None,
            },
        )]);
        assert!(acquirer(&close_ok).close_payment_request(REQUEST_ID).await.unwrap());
    }

    #[tokio::test]
    async fn shared_fictional_vectors_match_contract_with_q_o20_tightening() {
        let vectors: Value = serde_json::from_str(include_str!("../../../../contracts/vectors/mayar-answers.json"))
            .expect("mayar-answers.json parses");
        assert_eq!(vectors["fictional"], json!(true));

        let base_data = |name: &str| vectors["answers"][name]["data"].clone();
        let cases = vectors["cases"].as_array().unwrap();
        assert!(cases.len() >= 15);

        for case in cases {
            let name = case["name"].as_str().unwrap();
            let operation = case["operation"].as_str().unwrap();
            let mut entries = Vec::new();
            for (route, spec) in case["answers"].as_object().unwrap() {
                let resolved_route =
                    route.replace("{requestId}", REQUEST_ID).replace("{transactionId}", TRANSACTION_ID);
                let answer = if spec.as_str() == Some("no answer") {
                    FakeAnswer::NoAnswer
                } else if let Some(base_name) = spec.get("base").and_then(Value::as_str) {
                    let mut data = base_data(base_name);
                    if let Some(over) = spec.get("over") {
                        merge_object(&mut data, over.clone());
                    }
                    ok(data)
                } else {
                    let status = u16::try_from(spec["status"].as_u64().unwrap()).unwrap();
                    let body = spec.get("body").cloned().unwrap_or_else(|| json!({}));
                    let retry_after = spec
                        .get("headers")
                        .and_then(|h| h.get("retry-after"))
                        .and_then(Value::as_str)
                        .map(str::to_string);
                    FakeAnswer::Response { status, body, retry_after }
                };
                entries.push((resolved_route, answer));
            }

            let fake = FakeMayar::new(entries);
            let acq = acquirer(&fake);
            let expected = &case["expect"];

            match operation {
                "create" => {
                    let res = acq.create_qr(&charge(), now()).await.unwrap();
                    if expected["outcome"] == "opened" {
                        assert_eq!(
                            res.provider_payment_id.as_deref(),
                            expected["providerPaymentId"].as_str(),
                            "{name}"
                        );
                        assert_eq!(res.redirect_url.as_deref(), expected["redirectUrl"].as_str(), "{name}");
                    } else {
                        assert_eq!(res.provider_payment_id, None, "{name}");
                        assert_eq!(res.redirect_url, None, "{name}");
                    }
                }
                "submit" => {
                    let mut req = charge();
                    req.resume = Some(stored_resume());
                    let err = acq.create_qr(&req, now()).await.unwrap_err();
                    match expected["why"].as_str().unwrap() {
                        "closed" => assert!(matches!(err, MayarAcquirerError::RequestClosed), "{name}"),
                        "another amount" => {
                            assert!(matches!(err, MayarAcquirerError::RequestAmountMismatch { .. }), "{name}")
                        }
                        other => panic!("unexpected submit refusal reason: {other}"),
                    }
                }
                "pullCheck" => {
                    let state = acq.check_payment_request(REQUEST_ID).await.unwrap();
                    match expected["state"].as_str().unwrap() {
                        "paid" => assert!(matches!(state, MayarCheck::Paid(_)), "{name}"),
                        "unpaid" => assert_eq!(state, MayarCheck::Unpaid, "{name}"),
                        "closed" => assert_eq!(state, MayarCheck::Closed, "{name}"),
                        "unresolved" => assert!(matches!(state, MayarCheck::Hold(_)), "{name}"),
                        other => panic!("unexpected pullCheck state: {other}"),
                    }
                }
                "notification" => {
                    let result = acq.verify_callback(&notification(json!({ "id": TRANSACTION_ID })), Some(TOKEN)).await;
                    if name == "another method" {
                        // Q-O20 tightens the legacy D-108 vector note: non-QRIS MUST be held, never settled.
                        assert!(
                            matches!(
                                result.unwrap(),
                                MayarWebhookOutcome::Hold(MayarHoldReason::NonQrisPaymentMethod { .. })
                            ),
                            "Q-O20 must hold non-QRIS payment method"
                        );
                    } else {
                        match expected["outcome"].as_str().unwrap() {
                            "paid" => {
                                let MayarWebhookOutcome::Settlement(ev) = result.unwrap() else {
                                    panic!("{name}: expected settlement");
                                };
                                assert_eq!(ev.paid.unwrap().amount, expected["amount"].as_i64().unwrap(), "{name}");
                                assert_eq!(ev.event_id, expected["eventId"].as_str().unwrap(), "{name}");
                                assert_eq!(ev.reference, expected["reference"].as_str().unwrap(), "{name}");
                            }
                            "nothing" => assert_eq!(result.unwrap(), MayarWebhookOutcome::Ignored, "{name}"),
                            "ask again" => {
                                assert!(
                                    matches!(result.unwrap_err(), MayarAcquirerError::VerificationUnavailable { .. }),
                                    "{name}"
                                )
                            }
                            other => panic!("unexpected notification outcome: {other}"),
                        }
                    }
                }
                other => panic!("unexpected operation: {other}"),
            }
        }
    }

    #[test]
    fn order_reference_extractor_matches_exact_hex_shape() {
        assert_eq!(extract_order_reference(&format!("Order {REFERENCE}")).as_deref(), Some(REFERENCE));
        assert_eq!(extract_order_reference("Order vne_0123456789abcdef0123456"), None);
        assert_eq!(extract_order_reference("Order vne_0123456789ABCDEF01234567"), None);
        assert_eq!(extract_order_reference("A course"), None);
    }

    #[test]
    fn activation_kind_parity_on_happy_path_settlement() {
        let fake_req = SettlementRequest {
            rail: "qris".into(),
            event_id: format!("mayar:{TRANSACTION_ID}:paid"),
            reference: REFERENCE.into(),
            provider_payment_id: Some(TRANSACTION_ID.into()),
            status: EventStatus::Paid,
            paid: Some(Paid { amount: 149_000, currency: "IDR".into() }),
            raw: json!({ "provider": "mayar", "paymentMethod": "QRIS" }),
        };
        let outcome = evaluate_mayar_settlement(
            MayarWebhookOutcome::Settlement(fake_req),
            true,
            Some(&pending_order()),
            Some(&draft_invitation()),
            Some(REFERENCE),
            now(),
            QrisChannelPolicy::StrictQrisOnly,
        );
        match outcome {
            MayarSettlementOutcome::Settle { activation, .. } => {
                assert_eq!(activation.kind(), ActivationKind::Activated);
            }
            other => panic!("expected Settle, got {other:?}"),
        }
    }
}

//! Mayar Headless API V2 client over `reqwest`, behind a mockable [`MayarTransport`] trait (Phase D, ADR-O14).
//!
//! Mirrors `lib/payment/mayar-client.ts` against Mayar's public V2 documentation without an SDK:
//! - one Bearer key per environment and two base URLs (production and sandbox; V1 is never used);
//! - every response is unwrapped from `{ statusCode, messages | message, data }`;
//! - 409/429/5xx/network failure on write yields [`MayarFailure::OutcomeUnknown`] (the request may exist);
//! - explicit request timeouts and zero `unwrap()` in production paths.
//!
//! Nothing here calls Mayar live in tests: [`MayarTransport`] keeps every test 100% offline.

use std::collections::BTreeMap;
use std::fmt;
use std::future::Future;
use std::pin::Pin;
use std::time::Duration;

use serde_json::{Map, Value};
use time::PrimitiveDateTime;
use url::Url;

pub const MAYAR_PRODUCTION_BASE_URL: &str = "https://api.mayar.id/hl/v2";
pub const MAYAR_SANDBOX_BASE_URL: &str = "https://api.mayar.io/hl/v2";
pub const DEFAULT_TIMEOUT: Duration = Duration::from_secs(10);
pub const DEFAULT_CONNECT_TIMEOUT: Duration = Duration::from_secs(5);
const MAX_ERROR_DETAIL_CHARS: usize = 120;

/// Target Mayar API environment; never guessed so a key cannot reach the wrong host.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum MayarEnvironment {
    Production,
    Sandbox,
}

impl MayarEnvironment {
    pub fn parse(value: &str) -> Option<Self> {
        match value {
            "production" => Some(Self::Production),
            "sandbox" => Some(Self::Sandbox),
            _ => None,
        }
    }

    pub fn base_url(self) -> &'static str {
        match self {
            Self::Production => MAYAR_PRODUCTION_BASE_URL,
            Self::Sandbox => MAYAR_SANDBOX_BASE_URL,
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::Production => "production",
            Self::Sandbox => "sandbox",
        }
    }
}

/// Validated UUID-shaped Mayar identifier (`8-4-4-4-12` ASCII hex).
///
/// Identifiers arrive from untrusted webhook payloads and are interpolated into URL paths, so nothing that does not
/// match the UUID shape is permitted to reach a request path.
#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub struct MayarId(String);

impl MayarId {
    pub fn parse(value: &str) -> Option<Self> {
        is_mayar_id(value).then(|| Self(value.to_string()))
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }
}

impl fmt::Display for MayarId {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}

impl AsRef<str> for MayarId {
    fn as_ref(&self) -> &str {
        &self.0
    }
}

/// Whether `value` has the exact UUID shape expected for a Mayar identifier (`8-4-4-4-12` ASCII hex).
pub fn is_mayar_id(value: &str) -> bool {
    let bytes = value.as_bytes();
    if bytes.len() != 36 {
        return false;
    }
    for (index, &byte) in bytes.iter().enumerate() {
        let is_hyphen = matches!(index, 8 | 13 | 18 | 23);
        if is_hyphen {
            if byte != b'-' {
                return false;
            }
        } else if !byte.is_ascii_hexdigit() {
            return false;
        }
    }
    true
}

/// Accepts only valid `https://` URLs with a host, rejecting plaintext HTTP, `javascript:` and malformed strings.
pub fn parse_https_url(value: &str) -> Option<String> {
    let parsed = Url::parse(value).ok()?;
    (parsed.scheme() == "https" && parsed.has_host()).then(|| value.to_string())
}

/// Classification of a Mayar API failure by what the caller may safely do next.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum MayarFailure {
    /// Mayar answered and will answer the same again (bad payload, bad key, invalid identifier).
    Refused,
    /// Mayar holds no such record (404).
    NotFound,
    /// A read got no usable answer; retrying later may succeed.
    Unavailable,
    /// A write got no usable answer or hit a duplicate response; it may have taken effect.
    OutcomeUnknown,
}

impl MayarFailure {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Refused => "refused",
            Self::NotFound => "not-found",
            Self::Unavailable => "unavailable",
            Self::OutcomeUnknown => "outcome-unknown",
        }
    }
}

impl fmt::Display for MayarFailure {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(self.as_str())
    }
}

#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
pub struct MayarApiError {
    pub operation: &'static str,
    pub kind: MayarFailure,
    pub status: Option<u16>,
    pub retry_after_seconds: Option<u64>,
    pub detail: Option<String>,
}

impl MayarApiError {
    pub fn new(
        operation: &'static str,
        kind: MayarFailure,
        status: Option<u16>,
        retry_after_seconds: Option<u64>,
        detail: Option<String>,
    ) -> Self {
        Self { operation, kind, status, retry_after_seconds, detail }
    }
}

impl fmt::Display for MayarApiError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "Mayar {}: {}", self.operation, self.kind)?;
        if let Some(status) = self.status {
            write!(f, " ({status})")?;
        }
        if let Some(detail) = &self.detail {
            write!(f, ": {detail}")?;
        }
        Ok(())
    }
}

#[derive(Debug, thiserror::Error)]
pub enum MayarClientBuildError {
    #[error("failed to build Mayar HTTP client")]
    HttpClient,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HttpMethod {
    Get,
    Post,
}

impl HttpMethod {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Get => "GET",
            Self::Post => "POST",
        }
    }

    pub fn is_write(self) -> bool {
        matches!(self, Self::Post)
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TransportRequest {
    pub method: HttpMethod,
    pub url: String,
    pub headers: Vec<(String, String)>,
    pub body: Option<String>,
    pub timeout: Duration,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TransportResponse {
    pub status: u16,
    pub retry_after: Option<String>,
    pub body: String,
}

/// Opaque transport failure; never carries request URLs, headers or bodies into logs.
#[derive(Debug, Clone, Copy, PartialEq, Eq, thiserror::Error)]
#[error("Mayar transport failed")]
pub struct TransportError;

pub type TransportFuture<'a> = Pin<Box<dyn Future<Output = Result<TransportResponse, TransportError>> + Send + 'a>>;

/// Mockable HTTP transport boundary so every Mayar client and acquirer test runs 100% offline.
pub trait MayarTransport: Send + Sync {
    fn send<'a>(&'a self, request: TransportRequest) -> TransportFuture<'a>;
}

/// Production HTTP transport backed by `reqwest`.
#[derive(Clone)]
pub struct ReqwestMayarTransport {
    client: reqwest::Client,
}

impl ReqwestMayarTransport {
    pub fn new(timeout: Duration) -> Result<Self, MayarClientBuildError> {
        let client = reqwest::Client::builder()
            .connect_timeout(DEFAULT_CONNECT_TIMEOUT)
            .timeout(timeout)
            .redirect(reqwest::redirect::Policy::none())
            .build()
            .map_err(|_| MayarClientBuildError::HttpClient)?;
        Ok(Self { client })
    }
}

impl MayarTransport for ReqwestMayarTransport {
    fn send<'a>(&'a self, request: TransportRequest) -> TransportFuture<'a> {
        Box::pin(async move {
            let mut builder = match request.method {
                HttpMethod::Get => self.client.get(&request.url),
                HttpMethod::Post => self.client.post(&request.url),
            }
            .timeout(request.timeout)
            .header(reqwest::header::CACHE_CONTROL, "no-store");

            for (name, value) in request.headers {
                builder = builder.header(&name, &value);
            }
            if let Some(body) = request.body {
                builder = builder.body(body);
            }

            let response = builder.send().await.map_err(|_| TransportError)?;
            let status = response.status().as_u16();
            let retry_after = response
                .headers()
                .get(reqwest::header::RETRY_AFTER)
                .and_then(|value| value.to_str().ok())
                .map(str::to_string);
            let body = response.text().await.map_err(|_| TransportError)?;
            Ok(TransportResponse { status, retry_after, body })
        })
    }
}

/// Input for creating a single QRIS payment request at Mayar.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CreatePaymentRequestInput {
    pub name: String,
    pub amount: i64,
    pub description: String,
    pub expired_at: PrimitiveDateTime,
    pub email: Option<String>,
    pub redirect_url: Option<String>,
    pub extra_data: BTreeMap<String, String>,
}

/// Response from `POST /payments/create`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct MayarCreatedRequest {
    pub id: MayarId,
    pub transaction_id: Option<MayarId>,
    pub link: String,
}

/// Response from `GET /payments/{id}`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct MayarPaymentRequest {
    pub id: MayarId,
    /// `unpaid`, `paid` or `closed` by Mayar's pages; lowercased; anything else is preserved.
    pub status: String,
    pub amount: Option<i64>,
    pub name: Option<String>,
    pub description: Option<String>,
    /// Hosted payment page URL (only HTTPS URLs are kept).
    pub link: Option<String>,
    /// Validated Mayar transaction identifiers associated with the payment request.
    pub transaction_ids: Vec<MayarId>,
}

/// Response from `GET /transactions/{id}`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct MayarTransaction {
    pub id: MayarId,
    /// `paid`, `unpaid`, `created` or `expired` by Mayar's pages; lowercased; anything else is preserved.
    pub status: String,
    pub amount: Option<i64>,
    pub payment_method: Option<String>,
    /// Payment request (Mayar: payment link) this transaction belongs to.
    pub payment_request_id: Option<MayarId>,
    /// `extraData.reference`, when returned by Mayar.
    pub reference: Option<String>,
}

struct Envelope {
    messages: Option<String>,
    data: Value,
}

fn non_empty_str(value: Option<&Value>) -> Option<String> {
    value.and_then(Value::as_str).filter(|s| !s.is_empty()).map(str::to_string)
}

fn integer(value: Option<&Value>) -> Option<i64> {
    value.and_then(Value::as_i64)
}

fn truncate_chars(text: &str, max_chars: usize) -> String {
    text.chars().take(max_chars).collect()
}

fn format_utc_iso(value: PrimitiveDateTime) -> String {
    format!(
        "{:04}-{:02}-{:02}T{:02}:{:02}:{:02}.{:03}Z",
        value.year(),
        u8::from(value.month()),
        value.day(),
        value.hour(),
        value.minute(),
        value.second(),
        value.millisecond()
    )
}

fn failure_for(status: u16, write: bool) -> MayarFailure {
    if status == 404 {
        return MayarFailure::NotFound;
    }
    let no_answer = status == 429 || !(300..500).contains(&status);
    if no_answer || (status == 409 && write) {
        if write { MayarFailure::OutcomeUnknown } else { MayarFailure::Unavailable }
    } else {
        MayarFailure::Refused
    }
}

fn parse_retry_after(value: Option<&str>) -> Option<u64> {
    value?.trim().parse::<u64>().ok().filter(|&seconds| seconds > 0)
}

/// HTTP client for Mayar Headless API V2.
pub struct MayarClient<T: MayarTransport = ReqwestMayarTransport> {
    base_url: &'static str,
    api_key: String,
    transport: T,
    timeout: Duration,
}

impl<T: MayarTransport> fmt::Debug for MayarClient<T> {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("MayarClient")
            .field("base_url", &self.base_url)
            .field("api_key", &"[redacted]")
            .field("timeout", &self.timeout)
            .finish()
    }
}

impl MayarClient<ReqwestMayarTransport> {
    pub fn new(api_key: String, environment: MayarEnvironment) -> Result<Self, MayarClientBuildError> {
        Self::new_with_timeout(api_key, environment, DEFAULT_TIMEOUT)
    }

    pub fn new_with_timeout(
        api_key: String,
        environment: MayarEnvironment,
        timeout: Duration,
    ) -> Result<Self, MayarClientBuildError> {
        let transport = ReqwestMayarTransport::new(timeout)?;
        Ok(Self::with_transport(api_key, environment, transport, timeout))
    }
}

impl<T: MayarTransport> MayarClient<T> {
    pub fn with_transport(api_key: String, environment: MayarEnvironment, transport: T, timeout: Duration) -> Self {
        Self { base_url: environment.base_url(), api_key, transport, timeout }
    }

    pub fn base_url(&self) -> &'static str {
        self.base_url
    }

    /// Creates one payment request for one order, restricted to QRIS (`paymentMethod: "qris"`).
    pub async fn create_payment_request(
        &self,
        input: &CreatePaymentRequestInput,
    ) -> Result<MayarCreatedRequest, MayarApiError> {
        const OPERATION: &str = "create payment request";
        let mut payload = Map::new();
        payload.insert("name".into(), Value::String(input.name.clone()));
        payload.insert("amount".into(), Value::Number(input.amount.into()));
        payload.insert("description".into(), Value::String(input.description.clone()));
        payload.insert("expiredAt".into(), Value::String(format_utc_iso(input.expired_at)));
        payload.insert("paymentMethod".into(), Value::String("qris".into()));
        if let Some(email) = input.email.as_deref().filter(|s| !s.is_empty()) {
            payload.insert("email".into(), Value::String(email.to_string()));
        }
        if let Some(redirect_url) = input.redirect_url.as_deref().filter(|s| !s.is_empty()) {
            payload.insert("redirectUrl".into(), Value::String(redirect_url.to_string()));
        }
        if !input.extra_data.is_empty() {
            let extra: Map<String, Value> =
                input.extra_data.iter().map(|(k, v)| (k.clone(), Value::String(v.clone()))).collect();
            payload.insert("extraData".into(), Value::Object(extra));
        }

        let answer = self.call(OPERATION, HttpMethod::Post, "/payments/create", Some(&Value::Object(payload))).await?;
        let data = answer.data.as_object();
        let id = data.and_then(|d| d.get("id")).and_then(Value::as_str).and_then(MayarId::parse);
        let link = data.and_then(|d| d.get("link")).and_then(Value::as_str).and_then(parse_https_url);
        let (Some(id), Some(link)) = (id, link) else {
            // Mayar returned 2xx, so a request may exist even though the response cannot be read safely.
            return Err(MayarApiError::new(
                OPERATION,
                MayarFailure::OutcomeUnknown,
                Some(200),
                None,
                Some("the answer names no request id or no link".into()),
            ));
        };
        let transaction_id = data.and_then(|d| d.get("transactionId")).and_then(Value::as_str).and_then(MayarId::parse);
        Ok(MayarCreatedRequest { id, transaction_id, link })
    }

    pub async fn get_payment_request(&self, id: &str) -> Result<MayarPaymentRequest, MayarApiError> {
        const OPERATION: &str = "read payment request";
        let id = require_id(OPERATION, id)?;
        let path = format!("/payments/{id}");
        let answer = self.call(OPERATION, HttpMethod::Get, &path, None).await?;
        let data = answer.data.as_object();
        let Some(parsed_id) = data.and_then(|d| d.get("id")).and_then(Value::as_str).and_then(MayarId::parse) else {
            return Err(MayarApiError::new(
                OPERATION,
                MayarFailure::Unavailable,
                Some(200),
                None,
                Some("the answer names no request".into()),
            ));
        };

        let status =
            non_empty_str(data.and_then(|d| d.get("status"))).unwrap_or_else(|| "unknown".into()).to_ascii_lowercase();
        let amount = integer(data.and_then(|d| d.get("amount")));
        let name = non_empty_str(data.and_then(|d| d.get("name")));
        let description = non_empty_str(data.and_then(|d| d.get("description")));
        let link = data
            .and_then(|d| d.get("linkPayment"))
            .and_then(Value::as_str)
            .and_then(parse_https_url)
            .or_else(|| data.and_then(|d| d.get("linkUrl")).and_then(Value::as_str).and_then(parse_https_url));

        let transaction_ids = data
            .and_then(|d| d.get("transactions"))
            .and_then(Value::as_array)
            .map(|items| {
                items
                    .iter()
                    .filter_map(|entry| {
                        let raw = entry.as_object().and_then(|obj| obj.get("id")).unwrap_or(entry);
                        raw.as_str().and_then(MayarId::parse)
                    })
                    .collect()
            })
            .unwrap_or_default();

        Ok(MayarPaymentRequest { id: parsed_id, status, amount, name, description, link, transaction_ids })
    }

    pub async fn get_transaction(&self, id: &str) -> Result<MayarTransaction, MayarApiError> {
        const OPERATION: &str = "read transaction";
        let id = require_id(OPERATION, id)?;
        let path = format!("/transactions/{id}");
        let answer = self.call(OPERATION, HttpMethod::Get, &path, None).await?;
        let data = answer.data.as_object();
        let Some(parsed_id) = data.and_then(|d| d.get("id")).and_then(Value::as_str).and_then(MayarId::parse) else {
            return Err(MayarApiError::new(
                OPERATION,
                MayarFailure::Unavailable,
                Some(200),
                None,
                Some("the answer names no transaction".into()),
            ));
        };

        let status =
            non_empty_str(data.and_then(|d| d.get("status"))).unwrap_or_else(|| "unknown".into()).to_ascii_lowercase();
        let amount = integer(data.and_then(|d| d.get("amount")));
        let payment_method = non_empty_str(data.and_then(|d| d.get("paymentMethod")));
        let payment_request_id = data
            .and_then(|d| d.get("paymentLink"))
            .and_then(Value::as_object)
            .and_then(|link| link.get("id"))
            .and_then(Value::as_str)
            .and_then(MayarId::parse);
        let reference = non_empty_str(
            data.and_then(|d| d.get("extraData")).and_then(Value::as_object).and_then(|extra| extra.get("reference")),
        );

        Ok(MayarTransaction { id: parsed_id, status, amount, payment_method, payment_request_id, reference })
    }

    /// Closes a payment request so it can no longer be paid. Returns `true` when Mayar confirms `"success"`.
    pub async fn close_payment_request(&self, id: &str) -> Result<bool, MayarApiError> {
        const OPERATION: &str = "close payment request";
        let id = require_id(OPERATION, id)?;
        let path = format!("/payments/{id}/close");
        let answer = self.call(OPERATION, HttpMethod::Post, &path, None).await?;
        Ok(answer.messages.as_deref() == Some("success"))
    }

    async fn call(
        &self,
        operation: &'static str,
        method: HttpMethod,
        path: &str,
        body: Option<&Value>,
    ) -> Result<Envelope, MayarApiError> {
        let write = method.is_write();
        let mut headers = vec![
            ("Authorization".into(), format!("Bearer {}", self.api_key)),
            ("Accept".into(), "application/json".into()),
        ];
        let encoded_body = match body {
            Some(value) => {
                headers.push(("Content-Type".into(), "application/json".into()));
                Some(serde_json::to_string(value).map_err(|_| {
                    MayarApiError::new(
                        operation,
                        MayarFailure::Refused,
                        None,
                        None,
                        Some("request body not serialisable".into()),
                    )
                })?)
            }
            None => None,
        };

        let response = self
            .transport
            .send(TransportRequest {
                method,
                url: format!("{}{path}", self.base_url),
                headers,
                body: encoded_body,
                timeout: self.timeout,
            })
            .await
            .map_err(|_| {
                MayarApiError::new(
                    operation,
                    if write { MayarFailure::OutcomeUnknown } else { MayarFailure::Unavailable },
                    None,
                    None,
                    None,
                )
            })?;

        let parsed: Option<Value> = serde_json::from_str(&response.body).ok();
        let envelope = parsed.as_ref().and_then(Value::as_object);
        let stated = envelope
            .and_then(|obj| obj.get("statusCode"))
            .and_then(Value::as_u64)
            .and_then(|code| u16::try_from(code).ok())
            .unwrap_or(response.status);
        // Transport status wins when it is an error; otherwise the envelope's own statusCode.
        let status = if response.status >= 400 { response.status } else { stated };
        let messages =
            envelope.and_then(|obj| non_empty_str(obj.get("messages")).or_else(|| non_empty_str(obj.get("message"))));

        if let Some(obj) = envelope
            && (200..300).contains(&status)
        {
            return Ok(Envelope { messages, data: obj.get("data").cloned().unwrap_or(Value::Null) });
        }

        Err(MayarApiError::new(
            operation,
            failure_for(status, write),
            Some(status),
            parse_retry_after(response.retry_after.as_deref()),
            messages.map(|msg| truncate_chars(&msg, MAX_ERROR_DETAIL_CHARS)),
        ))
    }
}

fn require_id(operation: &'static str, id: &str) -> Result<MayarId, MayarApiError> {
    MayarId::parse(id)
        .ok_or_else(|| MayarApiError::new(operation, MayarFailure::Refused, None, None, Some("not a Mayar id".into())))
}

#[cfg(test)]
mod tests {
    use std::collections::HashMap;
    use std::sync::{Arc, Mutex};

    use serde_json::json;
    use time::macros::datetime;

    use super::*;

    const REQUEST_ID: &str = "6f8c19ff-5b97-4792-aa89-d2a12797b356";
    const TRANSACTION_ID: &str = "a1b2c3d4-e5f6-7890-abcd-ef1234567890";
    const LINK: &str = "https://fictional-merchant.myr.id/pl/rqp9x2k7m3a";

    #[derive(Clone)]
    enum StubAnswer {
        Response(TransportResponse),
        NoAnswer,
    }

    #[derive(Clone)]
    struct StubTransport {
        base_url: &'static str,
        routes: Arc<Mutex<HashMap<String, Vec<StubAnswer>>>>,
        calls: Arc<Mutex<Vec<TransportRequest>>>,
    }

    impl StubTransport {
        fn new(environment: MayarEnvironment, entries: Vec<(&str, StubAnswer)>) -> Self {
            let mut routes: HashMap<String, Vec<StubAnswer>> = HashMap::new();
            for (key, answer) in entries {
                routes.entry(key.to_string()).or_default().push(answer);
            }
            Self {
                base_url: environment.base_url(),
                routes: Arc::new(Mutex::new(routes)),
                calls: Arc::new(Mutex::new(Vec::new())),
            }
        }

        fn calls(&self) -> Vec<TransportRequest> {
            self.calls.lock().unwrap().clone()
        }
    }

    impl MayarTransport for StubTransport {
        fn send<'a>(&'a self, request: TransportRequest) -> TransportFuture<'a> {
            let path = request.url.strip_prefix(self.base_url).unwrap_or(&request.url).to_string();
            let key = format!("{} {path}", request.method.as_str());
            self.calls.lock().unwrap().push(request);
            let answer = {
                let mut map = self.routes.lock().unwrap();
                match map.get_mut(&key) {
                    Some(list) if list.len() > 1 => list.remove(0),
                    Some(list) if !list.is_empty() => list[0].clone(),
                    _ => StubAnswer::Response(TransportResponse {
                        status: 404,
                        retry_after: None,
                        body: json!({ "statusCode": 404, "messages": "not found" }).to_string(),
                    }),
                }
            };
            Box::pin(async move {
                match answer {
                    StubAnswer::Response(resp) => Ok(resp),
                    StubAnswer::NoAnswer => Err(TransportError),
                }
            })
        }
    }

    fn ok_answer(data: Value) -> StubAnswer {
        StubAnswer::Response(TransportResponse {
            status: 200,
            retry_after: None,
            body: json!({ "statusCode": 200, "messages": "success", "data": data }).to_string(),
        })
    }

    #[test]
    fn environment_urls_and_parsing_match_v2_only() {
        assert_eq!(MayarEnvironment::Production.base_url(), "https://api.mayar.id/hl/v2");
        assert_eq!(MayarEnvironment::Sandbox.base_url(), "https://api.mayar.io/hl/v2");
        assert_eq!(MayarEnvironment::parse("sandbox"), Some(MayarEnvironment::Sandbox));
        assert_eq!(MayarEnvironment::parse("production"), Some(MayarEnvironment::Production));
        for bad in ["", "live", "Sandbox", "PRODUCTION", "dev"] {
            assert_eq!(MayarEnvironment::parse(bad), None, "{bad}");
        }
    }

    #[test]
    fn mayar_id_rejects_traversal_and_malformed_shapes() {
        assert!(is_mayar_id(REQUEST_ID));
        assert!(is_mayar_id(&REQUEST_ID.to_ascii_uppercase()));
        for bad in [
            "",
            "../payments/create",
            &format!("{TRANSACTION_ID}/close"),
            "6f8c19ff-5b97-4792-aa89-d2a12797b35",
            "6f8c19ff-5b97-4792-aa89-d2a12797b3560",
            "6f8c19ff-5b97-4792-aa89-d2a12797b35g",
            "6f8c19ff_5b97_4792_aa89_d2a12797b356",
            "a b",
        ] {
            assert!(!is_mayar_id(bad), "{bad}");
            assert!(MayarId::parse(bad).is_none(), "{bad}");
        }
    }

    #[test]
    fn https_url_guard_rejects_non_https_and_invalid_urls() {
        assert_eq!(parse_https_url(LINK).as_deref(), Some(LINK));
        for bad in ["http://fictional-merchant.myr.id/pl/abc", "javascript:alert(1)", "not a url", "https://"] {
            assert_eq!(parse_https_url(bad), None, "{bad}");
        }
    }

    #[tokio::test]
    async fn client_sends_bearer_token_to_environment_base_url() {
        let transport = StubTransport::new(
            MayarEnvironment::Production,
            vec![(
                &format!("GET /payments/{REQUEST_ID}"),
                ok_answer(json!({
                    "id": REQUEST_ID,
                    "status": "unpaid",
                    "amount": 149_000,
                    "linkPayment": LINK,
                    "transactions": []
                })),
            )],
        );
        let client = MayarClient::with_transport(
            "fictional-key".into(),
            MayarEnvironment::Production,
            transport.clone(),
            DEFAULT_TIMEOUT,
        );

        let request = client.get_payment_request(REQUEST_ID).await.expect("payment request");
        assert_eq!(request.id.as_str(), REQUEST_ID);
        assert_eq!(request.status, "unpaid");
        assert_eq!(request.amount, Some(149_000));
        assert_eq!(request.link.as_deref(), Some(LINK));

        let calls = transport.calls();
        assert_eq!(calls.len(), 1);
        assert_eq!(calls[0].url, format!("{MAYAR_PRODUCTION_BASE_URL}/payments/{REQUEST_ID}"));
        assert!(calls[0].headers.iter().any(|(k, v)| k == "Authorization" && v == "Bearer fictional-key"));
        assert!(!format!("{client:?}").contains("fictional-key"), "debug must redact api key");
    }

    #[tokio::test]
    async fn create_payment_request_restricts_to_qris_and_handles_unknown_outcomes() {
        let transport = StubTransport::new(
            MayarEnvironment::Sandbox,
            vec![(
                "POST /payments/create",
                ok_answer(json!({ "id": REQUEST_ID, "transactionId": TRANSACTION_ID, "link": LINK })),
            )],
        );
        let client =
            MayarClient::with_transport("key".into(), MayarEnvironment::Sandbox, transport.clone(), DEFAULT_TIMEOUT);

        let mut extra_data = BTreeMap::new();
        extra_data.insert("reference".into(), "vne_0123456789abcdef01234567".into());
        let created = client
            .create_payment_request(&CreatePaymentRequestInput {
                name: "Invitation activation /budi-sari".into(),
                amount: 149_000,
                description: "Order vne_0123456789abcdef01234567".into(),
                expired_at: datetime!(2026-12-08 11:00:00),
                email: Some("budi@example.com".into()),
                redirect_url: None,
                extra_data,
            })
            .await
            .expect("created");
        assert_eq!(created.id.as_str(), REQUEST_ID);
        assert_eq!(created.transaction_id.as_ref().map(MayarId::as_str), Some(TRANSACTION_ID));
        assert_eq!(created.link, LINK);

        let calls = transport.calls();
        let body: Value = serde_json::from_str(calls[0].body.as_deref().unwrap()).unwrap();
        assert_eq!(body["paymentMethod"], "qris");
        assert_eq!(body["expiredAt"], "2026-12-08T11:00:00.000Z");
        assert_eq!(body["extraData"]["reference"], "vne_0123456789abcdef01234567");
        assert!(body.get("redirectUrl").is_none());

        let unknown_answers = vec![
            StubAnswer::Response(TransportResponse {
                status: 409,
                retry_after: None,
                body: json!({ "statusCode": 409, "messages": "already exist" }).to_string(),
            }),
            StubAnswer::Response(TransportResponse {
                status: 429,
                retry_after: Some("60".into()),
                body: json!({ "statusCode": 429, "messages": "Duplicate request detected" }).to_string(),
            }),
            StubAnswer::Response(TransportResponse { status: 502, retry_after: None, body: "{}".into() }),
            StubAnswer::NoAnswer,
            ok_answer(json!({ "id": "not-an-id", "link": LINK })),
            ok_answer(json!({ "id": REQUEST_ID, "link": "http://plain.example/pay" })),
        ];

        for answer in unknown_answers {
            let t = StubTransport::new(MayarEnvironment::Sandbox, vec![("POST /payments/create", answer)]);
            let c = MayarClient::with_transport("key".into(), MayarEnvironment::Sandbox, t, DEFAULT_TIMEOUT);
            let err = c
                .create_payment_request(&CreatePaymentRequestInput {
                    name: "n".into(),
                    amount: 1,
                    description: "d".into(),
                    expired_at: datetime!(2026-12-08 10:00:00),
                    email: None,
                    redirect_url: None,
                    extra_data: BTreeMap::new(),
                })
                .await
                .unwrap_err();
            assert_eq!(err.kind, MayarFailure::OutcomeUnknown, "{err}");
        }
    }

    #[tokio::test]
    async fn invalid_ids_are_refused_before_transport_is_called() {
        let transport = StubTransport::new(MayarEnvironment::Sandbox, vec![]);
        let client =
            MayarClient::with_transport("key".into(), MayarEnvironment::Sandbox, transport.clone(), DEFAULT_TIMEOUT);

        for err in [
            client.get_payment_request("../payments/create").await.unwrap_err(),
            client.get_transaction("../payments/create").await.unwrap_err(),
            client.close_payment_request("x/close").await.unwrap_err(),
        ] {
            assert_eq!(err.kind, MayarFailure::Refused);
        }
        assert!(transport.calls().is_empty());
    }

    #[tokio::test]
    async fn read_rate_limit_preserves_retry_after_and_envelope_errors_are_truncated() {
        let long_message = "é".repeat(200);
        let transport = StubTransport::new(
            MayarEnvironment::Sandbox,
            vec![
                (
                    &format!("GET /payments/{REQUEST_ID}"),
                    StubAnswer::Response(TransportResponse {
                        status: 429,
                        retry_after: Some("42".into()),
                        body: json!({ "statusCode": 429, "messages": long_message }).to_string(),
                    }),
                ),
                (
                    &format!("POST /payments/{REQUEST_ID}/close"),
                    StubAnswer::Response(TransportResponse {
                        status: 200,
                        retry_after: None,
                        body: json!({ "statusCode": 200, "messages": "success" }).to_string(),
                    }),
                ),
            ],
        );
        let client = MayarClient::with_transport("key".into(), MayarEnvironment::Sandbox, transport, DEFAULT_TIMEOUT);

        let err = client.get_payment_request(REQUEST_ID).await.unwrap_err();
        assert_eq!(err.kind, MayarFailure::Unavailable);
        assert_eq!(err.retry_after_seconds, Some(42));
        assert_eq!(err.detail.as_deref().unwrap().chars().count(), MAX_ERROR_DETAIL_CHARS);

        assert!(client.close_payment_request(REQUEST_ID).await.unwrap());
    }
}

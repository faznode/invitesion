//! Step B.13 parity (ADR-O24; `docs/build/contracts.md` §11): the active-period vectors the TypeScript suite runs
//! (`tests/b13-active-period.test.ts`), run here against the engine's port: the strict boundary every guest write asks
//! (`active_period_over`), the period written once at the first publication (`active_period_for`) and the month rule
//! (`add_months`).

use invitesion_api::payment::decision::{ACTIVE_PERIOD_MONTHS, active_period_for, active_period_over, add_months};
use serde_json::Value;
use time::format_description::well_known::Rfc3339;
use time::{OffsetDateTime, PrimitiveDateTime};

fn vectors() -> Value {
    serde_json::from_str(include_str!("../../../contracts/vectors/active-period.json"))
        .expect("active-period.json parses")
}

/// A vector instant (UTC, milliseconds) as the engine holds it.
fn instant(raw: &str) -> PrimitiveDateTime {
    let at = OffsetDateTime::parse(raw, &Rfc3339).expect("vector time");
    PrimitiveDateTime::new(at.date(), at.time())
}

fn optional(value: &Value) -> Option<PrimitiveDateTime> {
    value.as_str().map(instant)
}

fn text<'a>(case: &'a Value, key: &str) -> &'a str {
    case[key].as_str().unwrap_or_else(|| panic!("{key} is text"))
}

#[test]
fn the_period_is_twelve_months() {
    assert_eq!(vectors()["months"].as_i64(), Some(i64::from(ACTIVE_PERIOD_MONTHS)));
}

#[test]
fn the_boundary_is_strict() {
    let vectors = vectors();
    let cases = vectors["boundary"].as_array().expect("boundary");
    assert!(cases.len() >= 6, "the vectors cover the boundary ({} cases)", cases.len());
    for case in cases {
        let name = text(case, "name");
        let over = active_period_over(optional(&case["expiresAt"]), instant(text(case, "now")));
        assert_eq!(over, case["over"].as_bool().expect("over"), "{name}");
    }
}

#[test]
fn a_publication_writes_the_period_once() {
    let vectors = vectors();
    let cases = vectors["start"].as_array().expect("start");
    assert!(cases.len() >= 6, "the vectors cover the start ({} cases)", cases.len());
    for case in cases {
        let name = text(case, "name");
        let stored = &case["stored"];
        let (published_at, expires_at) = active_period_for(
            optional(&stored["publishedAt"]),
            optional(&stored["expiresAt"]),
            instant(text(case, "now")),
        );
        assert_eq!(published_at, instant(text(&case["expect"], "publishedAt")), "{name}: publishedAt");
        assert_eq!(expires_at, instant(text(&case["expect"], "expiresAt")), "{name}: expiresAt");
    }
}

#[test]
fn months_are_whole_calendar_months() {
    let vectors = vectors();
    let cases = vectors["addMonths"].as_array().expect("addMonths");
    assert!(cases.len() >= 6);
    for case in cases {
        let from = text(case, "from");
        let months = i32::try_from(case["months"].as_i64().expect("months")).expect("months fit");
        assert_eq!(add_months(instant(from), months), instant(text(case, "to")), "{from} + {months}");
    }
}

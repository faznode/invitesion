//! AR-134 (Option B — use the configured venue clock): runs the shared contract vectors in
//! `contracts/vectors/event-time-rules.json` against the Rust engine (`invitesion_api::event_time`,
//! `invitesion_api::rsvp::js::date_parse_ms`, `invitesion_api::rsvp::rules::rsvp_deadline_passed`,
//! and `invitesion_api::content::rules::schedule_issues`).

use invitesion_api::content::rules::schedule_issues;
use invitesion_api::event_time::{VenueZone, host_time_zone, parse_indonesian_or_utc_venue, resolve_event_time};
use invitesion_api::rsvp::js::date_parse_ms;
use invitesion_api::rsvp::rules::rsvp_deadline_passed;
use serde_json::{Value, json};

fn vectors() -> Value {
    serde_json::from_str(include_str!("../../../contracts/vectors/event-time-rules.json"))
        .expect("event-time-rules.json parses")
}

fn text<'a>(object: &'a Value, key: &str) -> &'a str {
    object[key].as_str().unwrap_or_else(|| panic!("{key} must be a string"))
}

fn venue_from_vector(case: &Value) -> Option<VenueZone> {
    let raw = case["venueZone"].as_str();
    if let Some(parsed) = parse_indonesian_or_utc_venue(raw) {
        return Some(parsed);
    }
    let name = raw?.trim();
    let offset_minutes = i32::try_from(case["venueOffsetMinutes"].as_i64()?).ok()?;
    Some(VenueZone::International { iana_name: name.to_owned(), offset_minutes })
}

#[test]
fn contract_rule_is_venue_clock() {
    assert_eq!(vectors()["rule"].as_str(), Some("venue-clock"));
}

#[test]
fn resolve_vectors_match_typescript_across_all_surfaces() {
    let vectors = vectors();
    let cases = vectors["resolve"].as_array().expect("resolve array");
    assert!(cases.len() >= 20, "expected at least 20 resolve cases, got {}", cases.len());

    for case in cases {
        let name = text(case, "name");
        let stored = text(case, "stored");
        let venue = venue_from_vector(case);
        let expected = &case["expect"];

        let resolved = resolve_event_time(stored, venue.as_ref())
            .unwrap_or_else(|| panic!("{name}: expected Some(ResolvedEventTime)"));

        let expected_ms = expected["utcInstantMs"].as_i64().expect("utcInstantMs");
        let expected_offset =
            i32::try_from(expected["offsetMinutes"].as_i64().expect("offsetMinutes")).expect("offsetMinutes fits i32");

        assert_eq!(resolved.zone, text(expected, "zone"), "{name}: zone");
        assert_eq!(resolved.offset_minutes, expected_offset, "{name}: offset_minutes");
        assert_eq!(resolved.label, text(expected, "label"), "{name}: label");
        assert_eq!(resolved.local_date, text(expected, "localDate"), "{name}: local_date");
        assert_eq!(resolved.datetime_local, text(expected, "datetimeLocal"), "{name}: datetime_local");
        assert_eq!(resolved.formatted_time, text(expected, "formattedTime"), "{name}: formatted_time");
        assert_eq!(resolved.ics_utc, text(expected, "icsUtc"), "{name}: ics_utc");
        assert_eq!(resolved.utc_instant_ms, expected_ms, "{name}: utc_instant_ms");
        assert_eq!(date_parse_ms(stored), Some(expected_ms), "{name}: date_parse_ms");

        // Instant-based engine checks (RSVP deadline & schedule ordering) stay invariant under Option B.
        assert!(!rsvp_deadline_passed(Some(stored), expected_ms - 1), "{name}: before deadline");
        assert!(rsvp_deadline_passed(Some(stored), expected_ms), "{name}: at deadline");

        let valid_schedule = json!({
            "events": [{ "startAt": stored, "endAt": "2099-12-31T23:59:00Z" }]
        });
        assert!(schedule_issues(&valid_schedule, &["events".to_owned()]).is_empty(), "{name}: valid end after start");
        let invalid_schedule = json!({
            "events": [{ "startAt": stored, "endAt": stored }]
        });
        assert_eq!(schedule_issues(&invalid_schedule, &["events".to_owned()]).len(), 1, "{name}: equal end rejected");
    }
}

#[test]
fn invalid_timestamps_return_none() {
    let vectors = vectors();
    let cases = vectors["invalid"].as_array().expect("invalid array");
    assert!(cases.len() >= 4);
    let wit = parse_indonesian_or_utc_venue(Some("WIT")).expect("WIT parses");
    for case in cases {
        let raw = case.as_str().expect("invalid entry is string");
        assert_eq!(resolve_event_time(raw, Some(&wit)), None, "resolve_event_time({raw:?})");
        assert_eq!(date_parse_ms(raw), None, "date_parse_ms({raw:?})");
    }
}

#[test]
fn host_time_zone_vectors_match_host_analytics() {
    let vectors = vectors();
    let cases = vectors["hostTimeZone"].as_array().expect("hostTimeZone array");
    assert!(cases.len() >= 6);
    for case in cases {
        let name = text(case, "name");
        let venue = venue_from_vector(case);
        let starts: Vec<&str> = case["eventStarts"]
            .as_array()
            .expect("eventStarts")
            .iter()
            .map(|entry| entry.as_str().expect("event start string"))
            .collect();
        let resolved_zone = host_time_zone(venue.as_ref(), &starts);
        assert_eq!(resolved_zone, text(case, "expectZone"), "{name}: host_time_zone");

        let valid_start =
            starts.iter().copied().find(|start| date_parse_ms(start).is_some()).expect("at least one valid start");
        let resolved = resolve_event_time(valid_start, venue.as_ref()).expect("valid start resolves");
        assert_eq!(resolved.local_date, text(case, "expectReportDay"), "{name}: report day");
    }
}

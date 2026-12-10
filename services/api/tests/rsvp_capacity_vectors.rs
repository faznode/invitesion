//! Step E.4, slice 1 parity: the capacity vectors the TypeScript suite runs (`tests/e4-rsvp-capacity.test.ts`), run
//! here against the engine's port (`src/rsvp/capacity.rs`). No endpoint calls the rule yet; both suites must pass this
//! file before a reply writer does.

use invitesion_api::rsvp::capacity::{
    CAPACITY_MAX, CapacityDecision, CapacityQuestion, CapacityStanding, WhenFull, capacity_standing, decide_capacity,
    read_capacity, read_when_full, seats_taken,
};
use invitesion_api::rsvp::content::read_rsvp_config;
use serde_json::{Value, json};

fn vectors() -> Value {
    serde_json::from_str(include_str!("../../../contracts/vectors/rsvp-capacity.json"))
        .expect("rsvp-capacity.json parses")
}

fn cases<'a>(vectors: &'a Value, key: &str) -> &'a Vec<Value> {
    vectors[key].as_array().unwrap_or_else(|| panic!("{key} is a list"))
}

fn seats(case: &Value, key: &str) -> u64 {
    case[key].as_u64().unwrap_or_else(|| panic!("{key} is a number of seats"))
}

fn when_full(value: &Value) -> WhenFull {
    match value.as_str() {
        Some("queue") => WhenFull::Queue,
        Some("refuse") => WhenFull::Refuse,
        other => panic!("a vector's whenFull is one of the two words, not {other:?}"),
    }
}

/// A vector's capacity: null, or a number the vectors' own first list already proved readable.
fn capacity(value: &Value) -> Option<u32> {
    if value.is_null() { None } else { Some(read_capacity(value).expect("a vector's capacity is a capacity")) }
}

#[test]
fn a_stored_capacity_is_a_whole_number_of_seats() {
    let vectors = vectors();
    assert_eq!(vectors["capacityMax"].as_u64(), Some(u64::from(CAPACITY_MAX)));
    let list = cases(&vectors, "capacity");
    assert!(list.len() >= 12);
    for case in list {
        let expected = case["expected"].as_u64().map(|number| u32::try_from(number).expect("a capacity fits"));
        assert_eq!(read_capacity(&case["value"]), expected, "{}", case["value"]);
    }
}

#[test]
fn only_the_exact_word_opens_a_waiting_list() {
    let vectors = vectors();
    for case in cases(&vectors, "whenFull") {
        assert_eq!(read_when_full(&case["value"]), when_full(&case["expected"]), "{}", case["value"]);
    }
}

#[test]
fn only_an_attending_answer_holds_seats() {
    let vectors = vectors();
    for case in cases(&vectors, "seats") {
        let rows = case["rows"].as_array().expect("rows");
        let taken = seats_taken(
            rows.iter().map(|row| (row["rsvpStatus"].as_str().expect("a status"), row["attendingCount"].as_i64())),
        );
        assert_eq!(taken, seats(case, "expected"), "{}", case["name"]);
    }
}

#[test]
fn every_decision_of_the_vectors() {
    let vectors = vectors();
    let list = cases(&vectors, "decisions");
    assert!(list.len() >= 19);
    let mut kinds = [false; 3];
    for case in list {
        let question = CapacityQuestion {
            capacity: capacity(&case["capacity"]),
            when_full: when_full(&case["whenFull"]),
            seats_taken_by_others: seats(case, "seatsTakenByOthers"),
            seats_held: seats(case, "seatsHeld"),
            seats_asked: seats(case, "seatsAsked"),
        };
        let expected = match case["expected"]["kind"].as_str() {
            Some("accept") => CapacityDecision::Accept,
            Some("queue") => CapacityDecision::Queue,
            Some("full") => CapacityDecision::Full { seats_available: seats(&case["expected"], "seatsAvailable") },
            other => panic!("a decision is accept, full or queue, not {other:?}"),
        };
        let kind: usize = match expected {
            CapacityDecision::Accept => 0,
            CapacityDecision::Full { .. } => 1,
            CapacityDecision::Queue => 2,
        };
        kinds[kind] = true;
        assert_eq!(decide_capacity(&question), expected, "{}", case["name"]);
    }
    assert_eq!(kinds, [true; 3], "the vectors name every kind of decision");
}

#[test]
fn where_an_event_stands_for_its_host() {
    let vectors = vectors();
    for case in cases(&vectors, "standing") {
        let expected = CapacityStanding {
            seats_left: case["expected"]["seatsLeft"].as_u64(),
            seats_over: seats(&case["expected"], "seatsOver"),
        };
        assert_eq!(capacity_standing(capacity(&case["capacity"]), seats(case, "seats")), expected);
    }
}

/// Step E.4, slice 2: the setting a stored event carries, as the engine's lenient read finds it
/// (`src/rsvp/content.rs`). The TypeScript read runs the same list (`tests/e4-event-capacity-setting.test.ts`).
#[test]
fn the_setting_a_stored_event_carries() {
    let vectors = vectors();
    let list = cases(&vectors, "stored");
    assert!(list.len() >= 20);
    for case in list {
        let config = read_rsvp_config(&json!({ "events": case["events"] }));
        let found = config.events.map(|events| {
            events
                .iter()
                .map(|event| {
                    let word = match event.when_full {
                        WhenFull::Refuse => "refuse",
                        WhenFull::Queue => "queue",
                    };
                    json!({ "id": event.id, "capacity": event.capacity, "whenFull": word })
                })
                .collect::<Vec<_>>()
        });
        assert_eq!(json!(found), case["expected"], "{}", case["name"]);
    }
}

//! Step E.4 parity: the capacity vectors the TypeScript suite runs (`tests/e4-rsvp-capacity.test.ts` and the two test
//! files beside it), run here against the engine's ports (`src/rsvp/capacity.rs`, `seats.rs`, `waiting.rs`). The
//! guest's reply and the host's override call them (`src/rsvp/http.rs`, D-135), so a change to a rule starts with the
//! vectors and both suites must pass this file.

use invitesion_api::rsvp::capacity::{
    CAPACITY_MAX, CapacityDecision, CapacityQuestion, CapacityStanding, WhenFull, capacity_standing, decide_capacity,
    read_capacity, read_when_full, seats_taken,
};
use invitesion_api::rsvp::content::{EventItem, read_rsvp_config};
use invitesion_api::rsvp::decision::{HostGuestState, decide_host_rsvp};
use invitesion_api::rsvp::promotion::{PromotionRow, seat_waiting_list};
use invitesion_api::rsvp::rules::{Column, HostStatus, read_event_answers};
use invitesion_api::rsvp::seats::{SeatMode, SeatRow, SeatsDecision, SeatsQuestion, decide_seats, seats_held_at};
use invitesion_api::rsvp::waiting::{ReplyWrite, queued_reply, read_waiting, waiting_after_host_answer};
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

/// A vector's row of one guest, as the count reads it.
fn seat_row(row: &Value) -> SeatRow<'_> {
    SeatRow {
        rsvp_status: row["rsvpStatus"].as_str().expect("a status"),
        attending_count: row["attendingCount"].as_i64(),
        rsvp_event_answers: row.get("rsvpEventAnswers"),
        invited_event_ids: row.get("invitedEventIds"),
    }
}

fn seat_mode(mode: &Value) -> SeatMode {
    SeatMode {
        per_event: mode["perEvent"].as_bool().expect("perEvent is a switch"),
        invite_only: mode["inviteOnly"].as_bool().expect("inviteOnly is a switch"),
    }
}

/// A vector's events as the engine's lenient read finds them, the way an endpoint will hold them.
fn seat_events(events: &Value) -> Vec<EventItem> {
    read_rsvp_config(&json!({ "events": events })).events.expect("a vector's events pass the lenient read")
}

/// Step E.4, slice 3, part 1: the seats one stored row holds at one event (`src/rsvp/seats.rs`). The TypeScript count
/// runs the same list (`tests/e4-event-seats.test.ts`).
#[test]
fn the_seats_one_stored_row_holds_at_one_event() {
    let vectors = vectors();
    let list = cases(&vectors, "eventSeats");
    assert!(list.len() >= 21);
    for case in list {
        let events = seat_events(&json!([case["event"]]));
        let held = seats_held_at(&seat_row(&case["row"]), &events[0], seat_mode(&case["mode"]));
        assert_eq!(held, seats(case, "expected"), "{}", case["name"]);
    }
}

#[test]
fn every_write_of_the_vectors_is_accepted_refused_or_queued() {
    let vectors = vectors();
    let list = cases(&vectors, "writes");
    assert!(list.len() >= 19);
    for case in list {
        let events = seat_events(&case["events"]);
        let others: Vec<SeatRow<'_>> = case["others"].as_array().expect("others").iter().map(seat_row).collect();
        let decision = decide_seats(&SeatsQuestion {
            events: &events,
            mode: seat_mode(&case["mode"]),
            others: &others,
            stored: seat_row(&case["stored"]),
            next: seat_row(&case["next"]),
        });
        let found = match decision {
            SeatsDecision::Accept => json!({ "kind": "accept" }),
            SeatsDecision::Full(refusing) => {
                let named: Vec<Value> = refusing
                    .iter()
                    .map(|event| json!({ "eventId": event.event_id, "seatsAvailable": event.seats_available }))
                    .collect();
                json!({ "kind": "full", "events": named })
            }
            SeatsDecision::Queue(event_ids) => json!({ "kind": "queue", "eventIds": event_ids }),
        };
        assert_eq!(found, case["expected"], "{}", case["name"]);
    }
}

/// Step E.4, slice 3, part 2 (D-135): the waiting list a row stores, as the engine reads it (`src/rsvp/waiting.rs`).
/// The TypeScript read runs the same list (`tests/e4-rsvp-waiting.test.ts`).
#[test]
fn the_waiting_list_a_row_stores_is_read_entry_by_entry() {
    let vectors = vectors();
    let list = cases(&vectors, "waitingRead");
    assert!(list.len() >= 18);
    for case in list {
        assert_eq!(json!(read_waiting(Some(&case["value"]))), case["expected"], "{}", case["name"]);
    }
    assert_eq!(read_waiting(None), None, "a column that is SQL NULL is no list");
}

/// The row a queued reply stores. A write without `rsvpEventAnswers` leaves that column, null clears it, and the
/// same holds for what is expected.
#[test]
fn the_row_a_queued_reply_stores() {
    let vectors = vectors();
    let list = cases(&vectors, "queued");
    assert!(list.len() >= 15);
    for case in list {
        let write = &case["write"];
        let answers = match write.get("rsvpEventAnswers") {
            None => Column::Keep,
            Some(Value::Null) => Column::Clear,
            Some(stored) => Column::Set(read_event_answers(Some(stored))),
        };
        let asked_ids = case["asked"].as_array().expect("asked is a list of event ids");
        let asked_events = if asked_ids.is_empty() {
            Vec::new()
        } else {
            seat_events(&Value::Array(asked_ids.iter().map(|id| json!({ "id": id, "title": id })).collect()))
        };
        let asked: Vec<&EventItem> = asked_events.iter().collect();
        let event_ids: Vec<String> = case["eventIds"]
            .as_array()
            .expect("eventIds is a list")
            .iter()
            .map(|id| id.as_str().expect("an event id").to_string())
            .collect();
        let Some(HostStatus::Answer(status)) = HostStatus::parse(write["status"].as_str().expect("a status")) else {
            panic!("a vector's write carries an answer: {}", case["name"]);
        };
        let reply = queued_reply(
            &ReplyWrite { status, attending_count: write["attendingCount"].as_i64(), rsvp_event_answers: &answers },
            &event_ids,
            &asked,
            Some(&case["storedWaiting"]),
            case["now"].as_str().expect("now is an ISO instant"),
        );
        let mut found = json!({
            "rsvpStatus": reply.rsvp_status.as_str(),
            "attendingCount": reply.attending_count,
            "rsvpWaiting": reply.rsvp_waiting,
        });
        if let Some(column) = reply.rsvp_event_answers.to_json() {
            found["rsvpEventAnswers"] = column.unwrap_or(Value::Null);
        }
        assert_eq!(found, case["expected"], "{}", case["name"]);
    }
}

/// What the host's answer does to the list: without `eventId` the answer is for the whole invitation.
#[test]
fn what_the_hosts_answer_does_to_the_waiting_list() {
    let vectors = vectors();
    let list = cases(&vectors, "hostAnswer");
    assert!(list.len() >= 6);
    for case in list {
        let found = waiting_after_host_answer(Some(&case["stored"]), case.get("eventId").and_then(Value::as_str));
        assert_eq!(json!(found), case["expected"], "{}", case["name"]);
    }
}

/// Step E.4, slice 4 (D-137): the host seats a waiting party, and the seats it asked for become its count. The whole
/// decision over the columns the override reads under its lock, as `decideHostRsvp` answers it.
#[test]
fn the_host_seats_a_waiting_party_with_the_seats_it_asked_for() {
    let vectors = vectors();
    let list = cases(&vectors, "hostSeats");
    assert!(list.len() >= 14);
    let mut carried = 0;
    for case in list {
        let config = read_rsvp_config(&case["config"]);
        let guest = &case["guest"];
        let state = HostGuestState {
            invited_event_ids: guest.get("invitedEventIds"),
            rsvp_event_answers: guest.get("rsvpEventAnswers"),
            rsvp_status: guest["rsvpStatus"].as_str().expect("a status"),
            attending_count: guest["attendingCount"].as_i64(),
            rsvp_waiting: guest.get("rsvpWaiting"),
        };
        let update = decide_host_rsvp(
            &config,
            state,
            case["status"].as_str().expect("the host's status"),
            case.get("eventId").and_then(Value::as_str),
            case["flags"]["perEvent"].as_bool().expect("a flag"),
            case["flags"]["inviteOnlyEvents"].as_bool().expect("a flag"),
        );
        let actual = match update {
            None => Value::Null,
            Some(update) => {
                let mut object =
                    json!({ "rsvpStatus": update.rsvp_status.as_str(), "attendingCount": update.attending_count });
                if let Some(value) = update.event_answers.to_json() {
                    object["rsvpEventAnswers"] = value.unwrap_or(Value::Null);
                }
                object
            }
        };
        assert_eq!(actual, case["expected"], "{}", case["name"]);
        carried += usize::from(actual["attendingCount"].as_i64().is_some_and(|count| count >= 2));
    }
    // The list is not vacuous: several cases end with a party's size as the count.
    assert!(carried >= 5);
    assert_eq!(list[0]["expected"], json!({ "rsvpStatus": "CONFIRMED", "attendingCount": 3 }));
}

/// Step E.4, slice 5 (D-139; the owner's answer to Q-O28): the waiting list is seated by itself. The whole pass over a
/// stored config and every guest's row, as `seatWaitingList` answers it.
#[test]
fn the_waiting_list_is_seated_oldest_first_and_only_whole_parties() {
    let vectors = vectors();
    let list = cases(&vectors, "promotion");
    assert!(list.len() >= 23);
    let mut seated_parties = 0;
    for case in list {
        let config = read_rsvp_config(&case["config"]);
        let rows: Vec<PromotionRow> = case["rows"]
            .as_array()
            .expect("the rows")
            .iter()
            .map(|row| PromotionRow {
                id: row["id"].as_i64().expect("a guest id"),
                rsvp_status: row["rsvpStatus"].as_str().expect("a status").to_string(),
                attending_count: row["attendingCount"].as_i64(),
                rsvp_event_answers: row.get("rsvpEventAnswers").filter(|value| !value.is_null()).cloned(),
                invited_event_ids: row.get("invitedEventIds").filter(|value| !value.is_null()).cloned(),
                rsvp_waiting: row.get("rsvpWaiting").filter(|value| !value.is_null()).cloned(),
            })
            .collect();
        let found = seat_waiting_list(
            &config,
            &rows,
            case["flags"]["perEvent"].as_bool().expect("a flag"),
            case["flags"]["inviteOnlyEvents"].as_bool().expect("a flag"),
        );
        let actual: Vec<Value> = found
            .iter()
            .map(|seated| {
                let mut object = json!({
                    "guestId": seated.guest_id,
                    "eventIds": seated.event_ids,
                    "rsvpStatus": seated.rsvp_status.as_str(),
                    "attendingCount": seated.attending_count,
                    "rsvpWaiting": seated.rsvp_waiting,
                });
                if let Some(value) = seated.event_answers.to_json() {
                    object["rsvpEventAnswers"] = value.unwrap_or(Value::Null);
                }
                object
            })
            .collect();
        assert_eq!(Value::Array(actual), case["expected"], "{}", case["name"]);
        seated_parties += found.len();
    }
    // The list is not vacuous: most cases seat somebody, and the first is the owner's: a decline, then the oldest.
    assert!(seated_parties >= 18);
    assert_eq!(list[0]["expected"][0]["guestId"], json!(3));
}

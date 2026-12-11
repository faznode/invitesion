//! Step E.4, slice 3, part 2 (D-134, D-135): the waiting list as a guest's row stores it (`guests.rsvp_waiting`), and
//! the row a reply stores when `decide_seats` queues it. The engine's port of `lib/invitation/rsvp-waiting.ts`, in the
//! same order, and the lists `waitingRead`, `queued` and `hostAnswer` of `contracts/vectors/rsvp-capacity.json` decide
//! whether the two agree (`tests/rsvp_capacity_vectors.rs`).
//!
//! The owner's word: the list is a column of its own and there is no fifth reply status. A waiting party reads
//! `PENDING` in the four status words, or keeps the answers of the events that seated it.

use serde::Serialize;
use serde_json::Value;

use super::capacity::{CAPACITY_MAX, seats_taken};
use super::content::EventItem;
use super::js::{date_parse_ms, is_zod_datetime};
use super::rules::{Column, EventAnswers, HostStatus, RsvpStatus, overall_from_asked};

/// One event a party waits for, with the seats it asked for there.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct WaitingEvent {
    pub id: String,
    pub party: u64,
}

/// `joined_at` is an ISO instant: the order of the list, oldest first.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Waiting {
    pub joined_at: String,
    pub events: Vec<WaitingEvent>,
}

/// `readWaiting`: the column as stored. Each entry is read on its own, so a damaged one costs only itself; no entry
/// left = not waiting. The time joined is an ISO instant with an offset, the form both writers store.
pub fn read_waiting(raw: Option<&Value>) -> Option<Waiting> {
    let object = raw?.as_object()?;
    let joined_at = object.get("joinedAt")?.as_str()?;
    if !is_zod_datetime(joined_at) || date_parse_ms(joined_at).is_none() {
        return None;
    }
    let mut events: Vec<WaitingEvent> = Vec::new();
    for entry in object.get("events")?.as_array()? {
        let Some(entry) = entry.as_object() else { continue };
        let Some(id) = entry.get("id").and_then(Value::as_str).filter(|id| !id.is_empty()) else { continue };
        if events.iter().any(|event| event.id == id) {
            continue;
        }
        let Some(party) = entry.get("party").and_then(Value::as_f64) else { continue };
        if party.fract() != 0.0 || !(1.0..=f64::from(CAPACITY_MAX)).contains(&party) {
            continue;
        }
        events.push(WaitingEvent { id: id.to_string(), party: party as u64 });
    }
    (!events.is_empty()).then(|| Waiting { joined_at: joined_at.to_string(), events })
}

/// What the guest's reply would store if every event had room (`decide_guest_rsvp`'s write).
#[derive(Debug, Clone, Copy)]
pub struct ReplyWrite<'a> {
    pub status: RsvpStatus,
    pub attending_count: Option<i64>,
    pub rsvp_event_answers: &'a Column<EventAnswers>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct QueuedReply {
    pub rsvp_status: HostStatus,
    pub attending_count: Option<i64>,
    pub rsvp_event_answers: Column<EventAnswers>,
    pub rsvp_waiting: Waiting,
}

/// `queuedReply`: the row a queued reply stores. `event_ids` are the events `decide_seats` queued, `asked` the events
/// answered one by one (empty while the invitation asks one answer), `stored_waiting` the column as it is now, and
/// `now_iso` the instant a party that does not wait yet joins at.
///
/// One answer for the invitation: the status is `PENDING` with no count, so the party holds no seat at any event, and
/// answers per event from an earlier setting are cleared with it. An answer per event: the answers of the queued events
/// are not stored, the other events keep theirs, and the overall answer is what the remaining answers amount to. A
/// party that already waits keeps the time it joined.
pub fn queued_reply(
    write: &ReplyWrite<'_>,
    event_ids: &[String],
    asked: &[&EventItem],
    stored_waiting: Option<&Value>,
    now_iso: &str,
) -> QueuedReply {
    let joined_at = read_waiting(stored_waiting).map_or_else(|| now_iso.to_string(), |waiting| waiting.joined_at);
    if asked.is_empty() {
        let party = seats_taken([(write.status.as_str(), write.attending_count)]).max(1);
        let rsvp_event_answers = match write.rsvp_event_answers {
            Column::Keep => Column::Keep,
            Column::Clear | Column::Set(_) => Column::Clear,
        };
        let events = event_ids.iter().map(|id| WaitingEvent { id: id.clone(), party }).collect();
        return QueuedReply {
            rsvp_status: HostStatus::Pending,
            attending_count: None,
            rsvp_event_answers,
            rsvp_waiting: Waiting { joined_at, events },
        };
    }
    let none = EventAnswers::new();
    let answers = match write.rsvp_event_answers {
        Column::Set(answers) => answers,
        Column::Keep | Column::Clear => &none,
    };
    let kept: EventAnswers =
        answers.iter().filter(|(id, _)| !event_ids.contains(id)).map(|(id, answer)| (id.clone(), *answer)).collect();
    let events = event_ids
        .iter()
        .map(|id| {
            let asked_for =
                answers.get(id).map_or(0, |answer| seats_taken([(answer.status.as_str(), answer.attending)]));
            WaitingEvent { id: id.clone(), party: asked_for.max(1) }
        })
        .collect();
    let (rsvp_status, attending_count) = overall_from_asked(asked, &kept);
    QueuedReply {
        rsvp_status,
        attending_count,
        rsvp_event_answers: if kept.is_empty() { Column::Clear } else { Column::Set(kept) },
        rsvp_waiting: Waiting { joined_at, events },
    }
}

/// `waitingAfterHostAnswer`: the column after the host sets an answer through the override. An answer for the whole
/// invitation ends the wait, an answer for one event ends the wait for that event only.
pub fn waiting_after_host_answer(stored: Option<&Value>, event_id: Option<&str>) -> Option<Waiting> {
    let waiting = read_waiting(stored)?;
    let event_id = event_id?;
    let events: Vec<WaitingEvent> = waiting.events.into_iter().filter(|event| event.id != event_id).collect();
    if events.is_empty() { None } else { Some(Waiting { joined_at: waiting.joined_at, events }) }
}

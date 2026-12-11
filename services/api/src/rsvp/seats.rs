//! Step E.4, slice 3, part 1: how the seats of one event are counted from the guests' stored rows, and what a whole
//! reply meets when it is asked of every event that has a capacity. The engine's port of
//! `lib/invitation/rsvp-event-seats.ts`, in the same order, and the lists `eventSeats` and `writes` of
//! `contracts/vectors/rsvp-capacity.json` decide whether the two agree (`tests/rsvp_capacity_vectors.rs`). The guest's
//! reply (`http.rs`, `guest_rsvp`) asks it on rows read under the invitation's row lock (part 2, D-135).
//!
//! The count: a guest holds seats at an event only while the event is for them. While the invitation asks one answer,
//! that answer is the answer for every event the guest is invited to. While it asks an answer per event, only the
//! event's own answer holds seats there. An attending answer with no usable count holds one seat.

use serde_json::Value;

use super::capacity::{CapacityDecision, CapacityQuestion, decide_capacity, seats_taken};
use super::content::EventItem;
use super::rules::{Audience, event_visible_to, read_event_answers, read_invited_event_ids};

/// What the count reads of one guest's row, as stored or as a write would store it.
#[derive(Debug, Clone, Copy)]
pub struct SeatRow<'a> {
    pub rsvp_status: &'a str,
    pub attending_count: Option<i64>,
    pub rsvp_event_answers: Option<&'a Value>,
    pub invited_event_ids: Option<&'a Value>,
}

/// `per_event`: the invitation asks an answer per event (`per_event_rsvp_events` lists events). `invite_only`: the
/// invite-only switch of the deployment; off, every event is open to every guest.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct SeatMode {
    pub per_event: bool,
    pub invite_only: bool,
}

/// The seats one row holds at one event.
pub fn seats_held_at(row: &SeatRow<'_>, event: &EventItem, mode: SeatMode) -> u64 {
    let audience = Audience::Guest(read_invited_event_ids(row.invited_event_ids));
    if !event_visible_to(event.id.as_deref(), event.invite_only == Some(true), &audience, mode.invite_only) {
        return 0;
    }
    if !mode.per_event {
        return seats_taken([(row.rsvp_status, row.attending_count)]);
    }
    let answers = read_event_answers(row.rsvp_event_answers);
    event
        .id
        .as_deref()
        .and_then(|id| answers.get(id))
        .map_or(0, |answer| seats_taken([(answer.status.as_str(), answer.attending)]))
}

pub struct SeatsQuestion<'a> {
    /// The invitation's listed events, in its order.
    pub events: &'a [EventItem],
    pub mode: SeatMode,
    /// Every other guest's row of the invitation, read under the lock that also covers the write.
    pub others: &'a [SeatRow<'a>],
    /// This guest's row as stored.
    pub stored: SeatRow<'a>,
    /// This guest's row as the write would store it.
    pub next: SeatRow<'a>,
}

/// One event that refuses a reply, with the most this guest may hold there.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FullEvent {
    pub event_id: String,
    pub seats_available: u64,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum SeatsDecision {
    Accept,
    /// Nothing is written. Every event that refuses, in the invitation's order.
    Full(Vec<FullEvent>),
    /// No event refuses, and the party waits on the list of each event named.
    Queue(Vec<String>),
}

/// A reply is one write, so it is decided whole: each event with a capacity is asked `decide_capacity` on its own
/// seats, and one event that refuses refuses the reply, also when another event would have queued the party.
pub fn decide_seats(question: &SeatsQuestion<'_>) -> SeatsDecision {
    let mut full = Vec::new();
    let mut queue = Vec::new();
    for event in question.events {
        let (Some(id), Some(capacity)) = (event.id.as_deref(), event.capacity) else { continue };
        let decision = decide_capacity(&CapacityQuestion {
            capacity: Some(capacity),
            when_full: event.when_full,
            seats_taken_by_others: question.others.iter().map(|row| seats_held_at(row, event, question.mode)).sum(),
            seats_held: seats_held_at(&question.stored, event, question.mode),
            seats_asked: seats_held_at(&question.next, event, question.mode),
        });
        match decision {
            CapacityDecision::Accept => {}
            CapacityDecision::Full { seats_available } => {
                full.push(FullEvent { event_id: id.to_string(), seats_available });
            }
            CapacityDecision::Queue => queue.push(id.to_string()),
        }
    }
    if !full.is_empty() {
        return SeatsDecision::Full(full);
    }
    if queue.is_empty() { SeatsDecision::Accept } else { SeatsDecision::Queue(queue) }
}

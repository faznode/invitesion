//! Step E.4: the capacity rule of an event, the engine's port of `lib/invitation/rsvp-capacity.ts`. The functions sit
//! in the same order as the TypeScript so a reviewer can read them side by side, and
//! `contracts/vectors/rsvp-capacity.json` decides whether they agree (`tests/rsvp_capacity_vectors.rs`).
//!
//! Who calls it today (AR-86): `content.rs` reads the stored setting (`events[].capacity`, `events[].whenFull`);
//! `seats.rs` asks the rule once per listed event, for the reply writer (`http.rs`, `guest_rsvp`, under the
//! invitation's row lock since D-135) and for `promotion.rs`, which seats a party from the waiting list; `waiting.rs`
//! uses its seat count. The editor offers the setting since D-136.
//!
//! The rule: an "attending" answer holds as many seats as people it brings, and it is accepted while the seats it asks
//! for fit beside the seats the other guests hold. An answer that does not fit is refused, or the whole party waits on
//! the list, by the host's setting. A guest never loses a seat they hold, and a seated guest is never moved to the
//! list.

use serde_json::Value;

/// The largest capacity a host may set. Above it the number is no capacity at all.
pub const CAPACITY_MAX: u32 = 100_000;

/// What happens to an answer that no longer fits: it is refused, or the party waits on the list.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum WhenFull {
    Refuse,
    Queue,
}

/// A stored capacity is a whole number from 1 to `CAPACITY_MAX`. Anything else means the event has no limit. A JSON
/// number written with a fraction of zero (`50.0`) is the whole number, as JavaScript reads it.
pub fn read_capacity(value: &Value) -> Option<u32> {
    let number = value.as_f64()?;
    if number.fract() != 0.0 || !(1.0..=f64::from(CAPACITY_MAX)).contains(&number) {
        return None;
    }
    // In range and whole, so the conversion is exact.
    Some(number as u32)
}

/// Only the exact word `queue` opens a waiting list; any other stored value refuses.
pub fn read_when_full(value: &Value) -> WhenFull {
    if value.as_str() == Some("queue") { WhenFull::Queue } else { WhenFull::Refuse }
}

/// The seats stored answers hold. A CONFIRMED row holds its attending count, and one seat when no usable count is
/// stored: one is the least it can hold. Every other status holds none, a waiting guest included.
pub fn seats_taken<'a>(rows: impl IntoIterator<Item = (&'a str, Option<i64>)>) -> u64 {
    rows.into_iter()
        .filter(|(status, _)| *status == "CONFIRMED")
        .map(|(_, attending)| attending.filter(|count| *count >= 1).map_or(1, i64::unsigned_abs))
        .sum()
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct CapacityQuestion {
    pub capacity: Option<u32>,
    pub when_full: WhenFull,
    /// `seats_taken` over every row but this guest's own, read under the lock that also covers the write.
    pub seats_taken_by_others: u64,
    /// The seats this guest's stored answer holds; 0 when it holds none.
    pub seats_held: u64,
    /// The seats the new answer asks for; 0 for a decline or a "maybe".
    pub seats_asked: u64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CapacityDecision {
    Accept,
    /// Nothing is written. `seats_available` is the most this guest may hold now, never less than what they hold.
    Full {
        seats_available: u64,
    },
    /// The whole party waits on the list and holds no seat; a party is never split between seats and the list.
    Queue,
}

pub fn decide_capacity(question: &CapacityQuestion) -> CapacityDecision {
    let Some(capacity) = question.capacity else { return CapacityDecision::Accept };
    let seats_available = u64::from(capacity).saturating_sub(question.seats_taken_by_others).max(question.seats_held);
    if question.seats_asked <= seats_available {
        return CapacityDecision::Accept;
    }
    if question.when_full == WhenFull::Queue && question.seats_held == 0 {
        return CapacityDecision::Queue;
    }
    CapacityDecision::Full { seats_available }
}

/// Where an event stands for its host: the seats left (`None` without a capacity), and by how many the answers
/// exceed the capacity.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct CapacityStanding {
    pub seats_left: Option<u64>,
    pub seats_over: u64,
}

pub fn capacity_standing(capacity: Option<u32>, seats: u64) -> CapacityStanding {
    match capacity.map(u64::from) {
        None => CapacityStanding { seats_left: None, seats_over: 0 },
        Some(capacity) => CapacityStanding {
            seats_left: Some(capacity.saturating_sub(seats)),
            seats_over: seats.saturating_sub(capacity),
        },
    }
}

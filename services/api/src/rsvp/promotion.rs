//! Step E.4, slice 5 (D-139; the owner's answer to Q-O28): the waiting list is seated by itself. The port of
//! `lib/invitation/rsvp-promotion.ts`; list `promotion` of `contracts/vectors/rsvp-capacity.json` runs against both.
//!
//! The parties are asked oldest first (the time joined, ties by guest id). Seating a party is the host's "attending"
//! for it (`decide_host_rsvp`, D-137), asked of the same seat count a guest's reply is asked of (`decide_seats`): one
//! answer for the invitation seats the party everywhere at once, an answer per event seats it at each event it waits
//! for on its own. A party is seated only whole. One that does not fit keeps its row untouched, so it keeps the time it
//! joined, and the parties behind it are still asked. A party is never split.

use serde_json::Value;

use super::content::RsvpConfig;
use super::decision::{HostGuestState, decide_host_rsvp};
use super::js::date_parse_ms;
use super::rules::{Column, EventAnswers, HostStatus, per_event_rsvp_events};
use super::seats::{SeatMode, SeatRow, SeatsDecision, SeatsQuestion, decide_seats};
use super::waiting::{Waiting, read_waiting, waiting_after_host_answer};

/// One guest's row as the pass reads it.
#[derive(Debug, Clone)]
pub struct PromotionRow {
    pub id: i64,
    pub rsvp_status: String,
    pub attending_count: Option<i64>,
    pub rsvp_event_answers: Option<Value>,
    pub invited_event_ids: Option<Value>,
    pub rsvp_waiting: Option<Value>,
}

/// One seated party: the events it no longer waits for, and the columns its row stores now.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Promotion {
    pub guest_id: i64,
    pub event_ids: Vec<String>,
    pub rsvp_status: HostStatus,
    pub attending_count: Option<i64>,
    pub event_answers: Column<EventAnswers>,
    /// None once the party waits for nothing; the events still waited for otherwise, the time joined unchanged.
    pub rsvp_waiting: Option<Waiting>,
}

fn seat_row(row: &PromotionRow) -> SeatRow<'_> {
    SeatRow {
        rsvp_status: &row.rsvp_status,
        attending_count: row.attending_count,
        rsvp_event_answers: row.rsvp_event_answers.as_ref(),
        invited_event_ids: row.invited_event_ids.as_ref(),
    }
}

/// `seatWaitingList`: the seated parties in the order they were seated, oldest first.
pub fn seat_waiting_list(
    config: &RsvpConfig,
    rows: &[PromotionRow],
    per_event_flag: bool,
    invite_only_events: bool,
) -> Vec<Promotion> {
    let events = config.events.as_deref().unwrap_or_default();
    // The same reading as both reply writers: the host's switch and the deployment's flag decide how seats are counted.
    let per_event = !per_event_rsvp_events(
        config.rsvp.as_ref().and_then(|rsvp| rsvp.per_event),
        config.events.as_deref(),
        per_event_flag,
    )
    .is_empty();
    let mode = SeatMode { per_event, invite_only: invite_only_events };
    let mut working: Vec<PromotionRow> = rows.to_vec();
    let mut seated: Vec<Option<Promotion>> = vec![None; working.len()];
    let mut order: Vec<usize> = Vec::new();

    let mut parties: Vec<(i64, i64, usize, Vec<String>)> = working
        .iter()
        .enumerate()
        .filter_map(|(index, row)| {
            let waiting = read_waiting(row.rsvp_waiting.as_ref())?;
            let joined = date_parse_ms(&waiting.joined_at)?;
            Some((joined, row.id, index, waiting.events.into_iter().map(|event| event.id).collect()))
        })
        .collect();
    parties.sort_by_key(|(joined, id, _, _)| (*joined, *id));

    for (_, _, index, event_ids) in parties {
        // One answer for the invitation is asked once, for every event together; an answer per event, event by event.
        let attempts: Vec<Option<&str>> =
            if per_event { event_ids.iter().map(|id| Some(id.as_str())).collect() } else { vec![None] };
        for event_id in attempts {
            let row = &working[index];
            let Some(update) = decide_host_rsvp(
                config,
                HostGuestState {
                    invited_event_ids: row.invited_event_ids.as_ref(),
                    rsvp_event_answers: row.rsvp_event_answers.as_ref(),
                    rsvp_status: &row.rsvp_status,
                    attending_count: row.attending_count,
                    rsvp_waiting: row.rsvp_waiting.as_ref(),
                },
                "CONFIRMED",
                event_id,
                per_event_flag,
                invite_only_events,
            ) else {
                continue;
            };
            // The per-event answers as the seating would leave them: kept, cleared or set.
            let next_answers = match update.event_answers.to_json() {
                None => row.rsvp_event_answers.clone(),
                Some(set) => set,
            };
            let others: Vec<SeatRow<'_>> = working
                .iter()
                .enumerate()
                .filter(|(other, _)| *other != index)
                .map(|(_, other)| seat_row(other))
                .collect();
            let decision = decide_seats(&SeatsQuestion {
                events,
                mode,
                others: &others,
                stored: seat_row(row),
                next: SeatRow {
                    rsvp_status: update.rsvp_status.as_str(),
                    attending_count: update.attending_count,
                    rsvp_event_answers: next_answers.as_ref(),
                    invited_event_ids: row.invited_event_ids.as_ref(),
                },
            });
            if decision != SeatsDecision::Accept {
                continue;
            }

            let rsvp_waiting = waiting_after_host_answer(row.rsvp_waiting.as_ref(), event_id);
            let mut seated_events = seated[index].as_ref().map(|party| party.event_ids.clone()).unwrap_or_default();
            match event_id {
                Some(id) => seated_events.push(id.to_string()),
                None => seated_events.extend(event_ids.iter().cloned()),
            }
            let event_answers = match update.event_answers {
                Column::Keep => seated[index].as_ref().map_or(Column::Keep, |party| party.event_answers.clone()),
                set_or_clear => set_or_clear,
            };
            let guest_id = row.id;
            // The seated party holds its seats for every party asked after it.
            let row = &mut working[index];
            row.rsvp_status = update.rsvp_status.as_str().to_string();
            row.attending_count = update.attending_count;
            row.rsvp_event_answers = next_answers;
            row.rsvp_waiting = rsvp_waiting.as_ref().and_then(|waiting| serde_json::to_value(waiting).ok());
            if seated[index].is_none() {
                order.push(index);
            }
            seated[index] = Some(Promotion {
                guest_id,
                event_ids: seated_events,
                rsvp_status: update.rsvp_status,
                attending_count: update.attending_count,
                event_answers,
                rsvp_waiting,
            });
        }
    }
    order.into_iter().filter_map(|index| seated[index].take()).collect()
}

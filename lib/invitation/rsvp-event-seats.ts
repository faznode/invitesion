/**
 * Step E.4, slice 3, part 1: how the seats of one event are counted from the guests' stored rows, and what a whole
 * reply meets when it is asked of every event that has a capacity. Pure functions over plain data. Since part 2
 * the TypeScript reply writer's transaction calls them under the invitation's lock (`rsvp-commit.ts`, D-134), and the
 * engine's writer does the same since D-135 (`http.rs`, `guest_rsvp`; AR-86). The engine's port is `services/api/src/rsvp/seats.rs`, and the lists `eventSeats` and `writes` of
 * `contracts/vectors/rsvp-capacity.json` run against both, so a change to the count starts with the vectors.
 *
 * The count in one paragraph: a guest holds seats at an event only while the event is for them (an invite-only event
 * counts the guests invited to it and nobody else). While the invitation asks one answer, that answer is the answer for
 * every event the guest is invited to, so an attending party holds its seats at each of them. While the invitation asks
 * an answer per event, only the event's own answer holds seats there: a guest who has not answered that event holds
 * none, as on the host's per-event summary (`eventRsvpSummary`). An attending answer with no usable count holds one
 * seat, the least it can hold (`seatsTaken`).
 */
import { eventVisibleTo, guestAudience } from './event-eligibility';
import { capacitySettingOf, decideCapacity, seatsTaken } from './rsvp-capacity';
import { eventAnswerOf, readEventAnswers } from './rsvp-events';

/** What the count reads of one guest's row, as stored or as a write would store it. */
export type SeatRow = { rsvpStatus: string; attendingCount: number | null; rsvpEventAnswers?: unknown; invitedEventIds?: unknown };

/** What the count reads of one listed event. */
export type SeatEvent = { id: string; inviteOnly?: boolean; capacity?: unknown; whenFull?: unknown };

/**
 * `perEvent`: the invitation asks an answer per event (`perEventRsvpEvents` lists events). `inviteOnly`: the
 * invite-only switch of the deployment (`INVITE_ONLY_EVENTS`); off, every event is open to every guest.
 */
export type SeatMode = { perEvent: boolean; inviteOnly: boolean };

/** The seats one row holds at one event. */
export function seatsHeldAt(row: SeatRow, event: SeatEvent, mode: SeatMode): number {
  if (!eventVisibleTo(event, guestAudience(row), mode.inviteOnly)) return 0;
  if (!mode.perEvent) return seatsTaken([row]);
  const answer = eventAnswerOf(readEventAnswers(row.rsvpEventAnswers), event.id);
  return answer ? seatsTaken([{ rsvpStatus: answer.status, attendingCount: answer.attending }]) : 0;
}

export type SeatsQuestion = {
  /** The invitation's listed events, in its order. */
  events: readonly SeatEvent[];
  mode: SeatMode;
  /** Every other guest's row of the invitation, read under the lock that also covers the write. */
  others: readonly SeatRow[];
  /** This guest's row as stored. */
  stored: SeatRow;
  /** This guest's row as the write would store it. */
  next: SeatRow;
};

export type SeatsDecision =
  | { kind: 'accept' }
  /** Nothing is written. Every event that refuses, in the invitation's order, with the most this guest may hold there. */
  | { kind: 'full'; events: { eventId: string; seatsAvailable: number }[] }
  /** No event refuses, and the party waits on the list of each event named. */
  | { kind: 'queue'; eventIds: string[] };

/**
 * A reply is one write, so it is decided whole: each event with a capacity is asked `decideCapacity` on its own seats,
 * and one event that refuses refuses the reply, also when another event would have queued the party.
 */
export function decideSeats(question: SeatsQuestion): SeatsDecision {
  const full: { eventId: string; seatsAvailable: number }[] = [];
  const queue: string[] = [];
  for (const event of question.events) {
    const setting = capacitySettingOf(event);
    if (setting.capacity === null) continue;
    let seatsTakenByOthers = 0;
    for (const row of question.others) seatsTakenByOthers += seatsHeldAt(row, event, question.mode);
    const decision = decideCapacity({
      ...setting,
      seatsTakenByOthers,
      seatsHeld: seatsHeldAt(question.stored, event, question.mode),
      seatsAsked: seatsHeldAt(question.next, event, question.mode),
    });
    if (decision.kind === 'full') full.push({ eventId: event.id, seatsAvailable: decision.seatsAvailable });
    else if (decision.kind === 'queue') queue.push(event.id);
  }
  if (full.length) return { kind: 'full', events: full };
  return queue.length ? { kind: 'queue', eventIds: queue } : { kind: 'accept' };
}

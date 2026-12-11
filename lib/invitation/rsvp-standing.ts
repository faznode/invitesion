/**
 * Step E.4, slice 4: where each event with a seat limit stands, for the host. One reading of the guest list gives, per
 * event that stores a capacity: the seats taken, the seats left or the seats over the limit (`capacityStanding`), and
 * the parties waiting for it in the order they joined (`waitingListOf`).
 *
 * The seats are counted exactly as the reply writers count them (`seatsHeldAt`, with the mode `commitGuestRsvp` builds),
 * so the number the host reads is the number a reply is held to. A waiting party holds no seat and is not in the count.
 * An event without a capacity has no standing: it is left out, and an invitation without any gets an empty list.
 *
 * The host seats a waiting party with the override, which is not asked the capacity and ends the wait (D-134, D-135).
 * That is why an event can stand over its limit, and why the standing names it instead of hiding it.
 */
import { capacitySettingOf, capacityStanding, type WhenFull } from './rsvp-capacity';
import { seatsHeldAt, type SeatEvent, type SeatMode, type SeatRow } from './rsvp-event-seats';
import { isWaiting, readWaiting, waitingListOf } from './rsvp-waiting';

export type StandingRow = SeatRow & { id: number; name: string; rsvpWaiting?: unknown };

export type WaitingParty = { guestId: number; name: string; party: number; joinedAt: string };

export type EventStanding = {
  id: string;
  title: string;
  capacity: number;
  whenFull: WhenFull;
  seatsTaken: number;
  /** Never negative: an event over its limit has none left and names the excess in `seatsOver`. */
  seatsLeft: number;
  seatsOver: number;
  waiting: WaitingParty[];
};

export function eventStandings(
  events: readonly (SeatEvent & { title?: unknown })[],
  rows: readonly StandingRow[],
  mode: SeatMode,
): EventStanding[] {
  const standings: EventStanding[] = [];
  for (const event of events) {
    const { capacity, whenFull } = capacitySettingOf(event);
    if (capacity === null) continue;
    let seatsTaken = 0;
    for (const row of rows) seatsTaken += seatsHeldAt(row, event, mode);
    const { seatsLeft, seatsOver } = capacityStanding(capacity, seatsTaken);
    standings.push({
      id: event.id,
      title: typeof event.title === 'string' && event.title.trim() ? event.title.trim() : 'Event',
      capacity,
      whenFull,
      seatsTaken,
      seatsLeft: seatsLeft ?? 0,
      seatsOver,
      waiting: waitingListOf(rows, event.id).map(({ guest, party, joinedAt }) => ({ guestId: guest.id, name: guest.name, party, joinedAt })),
    });
  }
  return standings;
}

/** The parties waiting for one event that has no standing: it stores no capacity any more, or the schedule lost it. */
export type UnlistedWaiting = {
  eventId: string;
  /** The event's title; null when the schedule no longer has the event. */
  title: string | null;
  waiting: WaitingParty[];
};

/**
 * Slice 4 (D-138): every waiting entry no standing lists. A capacity edit never touches a guest's row (D-137), so a
 * party keeps waiting for an event whose limit was lifted or that was removed from the schedule; this is where the host
 * still finds it. Events of the schedule come first, in its order, then the events it no longer has, by id. Nothing is
 * decided here: seating stays the host's override.
 */
export function waitingWithoutStanding(events: readonly (SeatEvent & { title?: unknown })[], rows: readonly StandingRow[]): UnlistedWaiting[] {
  const limited = new Set<string>();
  const titles = new Map<string, string>();
  for (const event of events) {
    if (capacitySettingOf(event).capacity !== null) limited.add(event.id);
    titles.set(event.id, typeof event.title === 'string' && event.title.trim() ? event.title.trim() : 'Event');
  }
  const ids: string[] = [];
  for (const row of rows) {
    for (const entry of readWaiting(row.rsvpWaiting)?.events ?? []) {
      if (!limited.has(entry.id) && !ids.includes(entry.id)) ids.push(entry.id);
    }
  }
  const order = events.map((event) => event.id);
  const rank = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
  ids.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, 'en'));
  return ids.map((id) => ({
    eventId: id,
    title: titles.get(id) ?? null,
    waiting: waitingListOf(rows, id).map(({ guest, party, joinedAt }) => ({ guestId: guest.id, name: guest.name, party, joinedAt })),
  }));
}

/**
 * The two counts a dashboard needs once parties can wait. A waiting party has answered, so it is not "No reply yet",
 * although its stored status may still be PENDING (it holds no seat, and there is no fifth status: D-134). `waiting`
 * counts every party that waits for at least one event, whatever its status at the others.
 */
export function replyStanding(rows: readonly { rsvpStatus: string; rsvpWaiting?: unknown }[]): { noReply: number; waiting: number } {
  let noReply = 0;
  let waiting = 0;
  for (const row of rows) {
    if (isWaiting(row)) waiting += 1;
    else if (row.rsvpStatus === 'PENDING') noReply += 1;
  }
  return { noReply, waiting };
}

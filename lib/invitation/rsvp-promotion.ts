/**
 * Step E.4, slice 5 (D-139; the owner's answer to Q-O28): the waiting list is seated by itself. Pure functions over
 * plain data; the writers that call it are `rsvp-commit.ts` (a guest's reply and the pass after a content save) and the
 * host's override (`guests/actions.ts`). `contracts/vectors/rsvp-capacity.json`, list `promotion`, runs this rule, so
 * the engine's port answers every case alike.
 *
 * The rule. The parties are asked oldest first (the time joined, ties by guest id). Seating a party is the host's
 * "attending" for it (`decideHostRsvp`, D-137), asked of the same seat count a guest's reply is asked of (`decideSeats`):
 * one answer for the invitation seats the party everywhere at once with the largest size it asked for; an answer per
 * event seats it at each event it waits for on its own. A party is seated only when the whole party fits. One that does
 * not fit keeps its row untouched, so it keeps the time it joined and is asked first again next time, and the parties
 * behind it are still asked: a smaller party may take the seats a larger one cannot use. A party is never split.
 *
 * An event without a limit has room for everybody, so lifting a limit seats its whole list. An event that is no longer
 * asked (removed from the schedule, or no longer shown to the guest) seats nobody where each event is answered on its
 * own; that party stays listed (D-138).
 */
import type { DetailConfig } from './detail-config';
import { eventsWithIds } from './event-ids';
import { decideHostRsvp } from './rsvp-decision';
import { decideSeats, type SeatRow } from './rsvp-event-seats';
import { perEventRsvpEvents, type EventAnswers, type HostRsvpStatus } from './rsvp-events';
import { readWaiting, waitingAfterHostAnswer, type Waiting } from './rsvp-waiting';

export type PromotionRow = SeatRow & { id: number; rsvpWaiting?: unknown };

/** One seated party: the events it no longer waits for, and the columns its row stores now. */
export type Promotion = {
  guestId: number;
  eventIds: string[];
  rsvpStatus: HostRsvpStatus;
  attendingCount: number | null;
  /** Absent = leave the column as it is; null = clear it. */
  rsvpEventAnswers?: EventAnswers | null;
  /** Null once the party waits for nothing; the events still waited for otherwise, with the time joined unchanged. */
  rsvpWaiting: Waiting | null;
};

export type PromotionFlags = { perEvent: boolean; inviteOnlyEvents: boolean };

type Working = PromotionRow & { seated?: Promotion };

export function seatWaitingList(input: { config: DetailConfig; rows: readonly PromotionRow[]; flags: PromotionFlags }): Promotion[] {
  const { config, flags } = input;
  const events = eventsWithIds(config.events);
  // The same reading as both reply writers: the host's switch and the deployment's flag decide how seats are counted.
  const perEvent = perEventRsvpEvents({ perEvent: config.rsvp?.perEvent, events: config.events }, flags.perEvent).length > 0;
  const mode = { perEvent, inviteOnly: flags.inviteOnlyEvents };
  const working: Working[] = input.rows.map((row) => ({ ...row }));

  const parties = working
    .flatMap((row) => {
      const waiting = readWaiting(row.rsvpWaiting);
      return waiting ? [{ row, joinedAt: Date.parse(waiting.joinedAt), eventIds: waiting.events.map((event) => event.id) }] : [];
    })
    .sort((a, b) => a.joinedAt - b.joinedAt || a.row.id - b.row.id);

  const order: Working[] = [];
  for (const { row, eventIds } of parties) {
    // One answer for the invitation is asked once, for every event together; an answer per event, event by event.
    for (const eventId of perEvent ? eventIds : [undefined]) {
      const update = decideHostRsvp({ config, guest: { ...row, invitedEventIds: row.invitedEventIds, rsvpEventAnswers: row.rsvpEventAnswers }, status: 'CONFIRMED', eventId, flags });
      if (!update) continue;
      const next: SeatRow = {
        rsvpStatus: update.rsvpStatus,
        attendingCount: update.attendingCount,
        rsvpEventAnswers: update.rsvpEventAnswers !== undefined ? update.rsvpEventAnswers : row.rsvpEventAnswers,
        invitedEventIds: row.invitedEventIds,
      };
      const others = working.filter((other) => other !== row);
      if (decideSeats({ events, mode, others, stored: row, next }).kind !== 'accept') continue;

      const rsvpWaiting = waitingAfterHostAnswer(row.rsvpWaiting, eventId);
      const seated: Promotion = {
        guestId: row.id,
        eventIds: [...(row.seated?.eventIds ?? []), ...(eventId === undefined ? eventIds : [eventId])],
        rsvpStatus: update.rsvpStatus,
        attendingCount: update.attendingCount,
        ...(update.rsvpEventAnswers !== undefined ? { rsvpEventAnswers: update.rsvpEventAnswers } : row.seated?.rsvpEventAnswers !== undefined ? { rsvpEventAnswers: row.seated.rsvpEventAnswers } : {}),
        rsvpWaiting,
      };
      // The seated party holds its seats for every party asked after it.
      row.rsvpStatus = next.rsvpStatus;
      row.attendingCount = next.attendingCount;
      row.rsvpEventAnswers = next.rsvpEventAnswers;
      row.rsvpWaiting = rsvpWaiting;
      if (!row.seated) order.push(row);
      row.seated = seated;
    }
  }
  // In the order the parties were seated: oldest first, whatever order the rows were read in.
  return order.flatMap((row) => (row.seated ? [row.seated] : []));
}

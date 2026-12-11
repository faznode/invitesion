/**
 * Step E.4, slice 3, part 2 (D-134): the waiting list as a guest's row stores it (`guests.rsvp_waiting`), and the row
 * a reply stores when `decideSeats` queues it. Pure functions over plain data.
 *
 * The owner's word: the list is a column of its own and there is no fifth reply status. A waiting party therefore reads
 * `PENDING` in the four status words (or keeps the answers of the events that seated it), and this column is what
 * tells it from a guest who has not answered. Every reader that acts on "no answer yet" asks `isWaiting` as well: the
 * follow-up lists and their reminders (`followUpKind`) leave a waiting guest out.
 *
 * What a queued reply stores. One answer for the invitation: the status is `PENDING` with no count, so the party holds
 * no seat at any event (who attends which event is not recorded, D-133 point 2), and it waits for the events that had
 * no room. An answer per event: the answers of the queued events are not stored, so they hold no seat there, the other
 * events keep theirs, and the overall answer is what the remaining answers amount to. A party that already waits keeps
 * the time it joined, so replying again never costs it its place.
 */
import { z } from 'zod';
import { CAPACITY_MAX, seatsTaken } from './rsvp-capacity';
import { emptyEventAnswers, eventAnswerOf, overallFromAskedAnswers, storableEventAnswers, type AskedEvent, type EventAnswers, type HostRsvpStatus } from './rsvp-events';
import type { RsvpStatus } from './rsvp-rules';

/** One event a party waits for, with the seats it asked for there. */
export type WaitingEvent = { id: string; party: number };
/** `joinedAt` is an ISO instant: the order of the list, oldest first. */
export type Waiting = { joinedAt: string; events: WaitingEvent[] };

/** The form both writers store the time joined in (`toISOString()`), and the only one either reads (D-135). */
const INSTANT = z.string().datetime({ offset: true });

/**
 * The column as stored. Each entry is read on its own, so a damaged one costs only itself; no entry left = not waiting.
 * The time joined is an ISO instant with an offset: a looser date would be read by this writer's `Date.parse` and not
 * by the engine's, and the two must read one row alike (`waitingRead` of `contracts/vectors/rsvp-capacity.json`).
 */
export function readWaiting(raw: unknown): Waiting | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const { joinedAt, events } = raw as { joinedAt?: unknown; events?: unknown };
  if (typeof joinedAt !== 'string' || !INSTANT.safeParse(joinedAt).success || Number.isNaN(Date.parse(joinedAt)) || !Array.isArray(events)) return null;
  const read: WaitingEvent[] = [];
  for (const entry of events) {
    if (!entry || typeof entry !== 'object') continue;
    const { id, party } = entry as { id?: unknown; party?: unknown };
    if (typeof id !== 'string' || !id || read.some((event) => event.id === id)) continue;
    if (typeof party !== 'number' || !Number.isInteger(party) || party < 1 || party > CAPACITY_MAX) continue;
    read.push({ id, party });
  }
  return read.length ? { joinedAt, events: read } : null;
}

export const isWaiting = (row: { rsvpWaiting?: unknown }): boolean => readWaiting(row.rsvpWaiting) !== null;

/** What the guest's reply would store if every event had room (`decideGuestRsvp`'s write). */
export type ReplyWrite = { status: RsvpStatus; attendingCount: number | null; rsvpEventAnswers?: EventAnswers | null };

export type QueuedReply = {
  rsvpStatus: HostRsvpStatus;
  attendingCount: number | null;
  /** Absent = leave the column as it is; null = clear it. */
  rsvpEventAnswers?: EventAnswers | null;
  rsvpWaiting: Waiting;
};

/**
 * The row a queued reply stores. `eventIds` are the events `decideSeats` queued, `asked` the events answered one by one
 * (empty while the invitation asks one answer), `storedWaiting` the column as it is now.
 */
export function queuedReply(input: { write: ReplyWrite; eventIds: readonly string[]; asked: readonly AskedEvent[]; storedWaiting: unknown; now: Date }): QueuedReply {
  const joinedAt = readWaiting(input.storedWaiting)?.joinedAt ?? input.now.toISOString();
  if (!input.asked.length) {
    const party = seatsTaken([{ rsvpStatus: input.write.status, attendingCount: input.write.attendingCount }]) || 1;
    return {
      rsvpStatus: 'PENDING',
      attendingCount: null,
      // Answers per event from an earlier setting hold seats again if the host asks per event later: cleared with the answer.
      ...(input.write.rsvpEventAnswers !== undefined && { rsvpEventAnswers: null }),
      rsvpWaiting: { joinedAt, events: input.eventIds.map((id) => ({ id, party })) },
    };
  }
  // AR-89 (D-156): an event id is an entry of its own, so the kept answers are a map without a prototype and an
  // answer is read as the map's own entry.
  const answers = input.write.rsvpEventAnswers ?? emptyEventAnswers();
  const kept = emptyEventAnswers();
  for (const [id, answer] of Object.entries(answers)) if (!input.eventIds.includes(id)) kept[id] = answer;
  const events = input.eventIds.map((id) => {
    const answer = eventAnswerOf(answers, id);
    return { id, party: (answer ? seatsTaken([{ rsvpStatus: answer.status, attendingCount: answer.attending }]) : 0) || 1 };
  });
  return { ...overallFromAskedAnswers(input.asked, kept), rsvpEventAnswers: Object.keys(kept).length ? storableEventAnswers(kept) : null, rsvpWaiting: { joinedAt, events } };
}

/**
 * The column after the host sets an answer through the override (the promotion of slice 4 is that override): an answer
 * for the whole invitation ends the wait, an answer for one event ends the wait for that event only.
 */
export function waitingAfterHostAnswer(stored: unknown, eventId: string | undefined): Waiting | null {
  const waiting = readWaiting(stored);
  if (!waiting || eventId === undefined) return null;
  const events = waiting.events.filter((event) => event.id !== eventId);
  return events.length ? { joinedAt: waiting.joinedAt, events } : null;
}

/** The host's list for one event: the parties waiting for it, in the order they joined (ties by guest id). */
export function waitingListOf<T extends { id: number; rsvpWaiting?: unknown }>(rows: readonly T[], eventId: string): { guest: T; party: number; joinedAt: string }[] {
  const list: { guest: T; party: number; joinedAt: string }[] = [];
  for (const guest of rows) {
    const waiting = readWaiting(guest.rsvpWaiting);
    const entry = waiting?.events.find((event) => event.id === eventId);
    if (waiting && entry) list.push({ guest, party: entry.party, joinedAt: waiting.joinedAt });
  }
  return list.sort((a, b) => Date.parse(a.joinedAt) - Date.parse(b.joinedAt) || a.guest.id - b.guest.id);
}

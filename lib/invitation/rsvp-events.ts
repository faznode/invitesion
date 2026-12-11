import { z } from 'zod';
import type { DetailConfig } from './detail-config';
import { eventVisibleTo, guestAudience } from './event-eligibility';
import { EVENT_ID_PATTERN, eventsWithIds } from './event-ids';
import { isRsvpStatus, rsvpAttendance, RSVP_STATUSES, type RsvpStatus } from './rsvp-rules';

/**
 * B-027 slice 2c (D-036): an answer per event. One rule set for the form, the action, the export and the dashboard, so
 * the page never asks for an answer the action would refuse and the host never sees one the action would not store.
 *
 * Storage: `guests.rsvp_event_answers`, `{ [eventId]: { status, attending } }`, written by the same UPDATE as the overall
 * RSVP (one statement, so status, headcount and per-event answers never disagree after a write) and keyed by the durable
 * event id, never a position.
 */

export type EventAnswer = { status: RsvpStatus; attending: number | null };
export type EventAnswers = Record<string, EventAnswer>;

/**
 * AR-89 (D-157): per-event answers are a plain object whose entries are written as its own and read as its own. An event
 * id is whatever `EVENT_ID_PATTERN` accepts, `__proto__` and `constructor` included. An assignment under `__proto__`
 * sets the prototype and stores no entry, and a plain read of `constructor` for an unanswered event answers an inherited
 * function. So answers are collected as entries and made with `Object.fromEntries`, which defines each key
 * (`rsvpSubmissionFromForm` makes the submission the same way), and one event's answer is read with `eventAnswerOf`.
 * Never assign into an answers object and never index it by an event id. The engine holds the same answers in a
 * `BTreeMap` (`rules.rs`); the stored JSON is the same. A plain object is what the database layer and a Client Component
 * accept: the map without a prototype of D-156 could not be stored (job `database` found it).
 */
type EventAnswerEntry = [id: string, answer: EventAnswer];

/** One event's answer, or nothing: an entry of the object itself, never a name it inherits (AR-89). */
export function eventAnswerOf(answers: EventAnswers, id: string): EventAnswer | undefined {
  return Object.hasOwn(answers, id) ? answers[id] : undefined;
}

type ConfigEvent = NonNullable<DetailConfig['events']>[number];
export type AskedEvent = ConfigEvent & { id: string };

/** Form fields for one event's answer; the prefixes keep event ids clear of the form's own fields and of question fields. */
export const eventStatusField = (id: string) => `ev:${id}`;
export const eventCountField = (id: string) => `evn:${id}`;

/**
 * The events a guest answers one by one: the host switched per-event RSVP on and the invitation lists at least two events.
 * With one event the overall answer already is the answer for it.
 */
export function perEventRsvpEvents(input: { perEvent?: boolean; events?: readonly ConfigEvent[] }, flagOn: boolean): AskedEvent[] {
  if (!flagOn || input.perEvent !== true) return [];
  const events = eventsWithIds(input.events);
  return events.length >= 2 ? events : [];
}

const entrySchema = z
  .object({ status: z.enum(RSVP_STATUSES), attending: z.number().int().min(0).max(100_000).nullable() })
  .strict();

/** Per-event answers as stored. Each entry is read on its own, so a malformed one (a hand edit) costs only itself. */
export function readEventAnswers(raw: unknown): EventAnswers {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const entries: EventAnswerEntry[] = [];
  for (const [id, value] of Object.entries(raw)) {
    const parsed = entrySchema.safeParse(value);
    if (EVENT_ID_PATTERN.test(id) && parsed.success) entries.push([id, parsed.data]);
  }
  return Object.fromEntries(entries);
}

export type EventAnswersResult =
  | { ok: true; answers: EventAnswers; status: RsvpStatus; attendingCount: number | null }
  | { ok: false; eventId: string };

/**
 * The overall RSVP the per-event answers amount to: "attending" if any event is "attending", else "maybe" if any is "maybe",
 * else "not attending". People attending overall = the largest per-event "attending" count: the fewest distinct people the
 * answers imply (who attends which event is not recorded per person). "Maybe" never adds people.
 */
export function overallFromEvents(answers: readonly EventAnswer[]): { status: RsvpStatus; attendingCount: number | null } {
  const confirmed = answers.filter((answer) => answer.status === 'CONFIRMED');
  if (confirmed.length) return { status: 'CONFIRMED', attendingCount: Math.max(...confirmed.map((answer) => answer.attending ?? 1)) };
  if (answers.some((answer) => answer.status === 'MAYBE')) return { status: 'MAYBE', attendingCount: null };
  return { status: 'DECLINED', attendingCount: 0 };
}

/**
 * One answer for every event the form asked about, by the single RSVP's rules: "attending" stores the requested people clamped
 * to 1…allowance, "maybe" (only while its flag is on) stores no headcount, a decline stores 0. Every listed event must
 * be answered: a form rendered before the host added an event is refused naming that event, never stored half answered.
 * Fields for events no longer listed (deleted after the page was rendered) are ignored, and so are fields naming another
 * invitation's events: only this config's ids are read.
 */
export function parseEventAnswers(
  form: { get(name: string): FormDataEntryValue | null },
  events: readonly AskedEvent[],
  allowance: number,
  options: { maybe: boolean },
): EventAnswersResult {
  const entries: EventAnswerEntry[] = [];
  for (const event of events) {
    const raw = form.get(eventStatusField(event.id));
    const status = typeof raw === 'string' ? raw : '';
    if (!isRsvpStatus(status, { maybe: options.maybe })) return { ok: false, eventId: event.id };
    entries.push([event.id, { status, attending: rsvpAttendance(status, Number(form.get(eventCountField(event.id)) || 1), allowance) }]);
  }
  const answers: EventAnswers = Object.fromEntries(entries);
  return { ok: true, answers, ...overallFromEvents(Object.values(answers)) };
}

/**
 * What a per-event submission stores: the new answer for every listed event, plus what the guest said earlier about events
 * no longer listed (deleting an event never erases answers; a restore that brings its id back reattaches them).
 */
export function mergeEventAnswers(stored: EventAnswers, fresh: EventAnswers): EventAnswers {
  // Entries, not `Object.assign`: that assigns, and an assignment under `__proto__` stores nothing (AR-89).
  return Object.fromEntries([...Object.entries(stored), ...Object.entries(fresh)]);
}

/**
 * D-037: what a single answer does to the per-event answers. `listed` is the invitation's per-event list
 * (`perEventRsvpEvents`), `asked` the part of it this guest is invited to (fewer than two, or the guest would answer each).
 * Per-event RSVP not active for the invitation: as D-036, the single answer replaces earlier per-event answers (null)
 * while the flag is on; the flag off leaves the column alone (undefined). Active, and the guest is invited to exactly one
 * listed event: the single answer is that event's answer, merged with what the guest said earlier about other events, so
 * the host's per-event counts include it. Active and invited to none: there is no event to record it for (undefined).
 */
export function singleAnswerEventAnswers(input: {
  flagOn: boolean;
  listed: readonly AskedEvent[];
  asked: readonly AskedEvent[];
  stored: EventAnswers;
  answer: EventAnswer;
}): EventAnswers | null | undefined {
  if (!input.flagOn) return undefined;
  if (input.listed.length === 0) return null;
  if (input.asked.length === 1) return mergeEventAnswers(input.stored, Object.fromEntries([[input.asked[0].id, input.answer]]));
  return undefined;
}

export type HostRsvpStatus = RsvpStatus | 'PENDING';
export type HostRsvpUpdate = { rsvpStatus: HostRsvpStatus; attendingCount: number | null; rsvpEventAnswers?: EventAnswers | null };

/**
 * The overall answer a host's per-event answers amount to. Unlike a guest's submission (which answers every event), the
 * host may have set some events only: "attending" if any is "attending", else "maybe" if any is "maybe", else "not attending"
 * once every asked event is declined, else still "no answer yet". People: the largest per-event "attending" count, or
 * unknown (null) when any "attending" has no count, never guessed from the allowance (E-033).
 */
export function overallFromAskedAnswers(asked: readonly AskedEvent[], answers: EventAnswers): { rsvpStatus: HostRsvpStatus; attendingCount: number | null } {
  const given = asked.flatMap((event) => eventAnswerOf(answers, event.id) ?? []);
  const confirmed = given.filter((answer) => answer.status === 'CONFIRMED');
  if (confirmed.length) {
    const known = confirmed.flatMap((answer) => (answer.attending === null ? [] : [answer.attending]));
    return { rsvpStatus: 'CONFIRMED', attendingCount: known.length === confirmed.length ? Math.max(...known) : null };
  }
  if (given.some((answer) => answer.status === 'MAYBE')) return { rsvpStatus: 'MAYBE', attendingCount: null };
  if (asked.length > 0 && given.length === asked.length) return { rsvpStatus: 'DECLINED', attendingCount: 0 };
  return { rsvpStatus: 'PENDING', attendingCount: null };
}

/**
 * D-037: a host sets a guest's answer from the dashboard (a phone call, a reply on WhatsApp). Before this the dashboard
 * wrote the status alone, so a guest declined earlier and confirmed by the host still brought 0 people, and per-event
 * answers could contradict the overall one.
 *
 * Without per-event RSVP for this guest (`asked` empty): the status, and the people attending by the guest rules: 0 for a
 * decline, unknown for "maybe" and "no answer yet", and for "attending" the number the guest gave with an earlier "attending",
 * else unknown. Per-event answers follow D-036's single-answer rule (`singleAnswerEventAnswers` without an asked event).
 * With per-event RSVP: the answer applies to every asked event, or to `eventId` alone, keeping an "attending" count the guest
 * gave for that event; "no answer yet" removes the event's answer; the overall answer follows from the events.
 */
export function hostRsvpUpdate(input: {
  status: HostRsvpStatus;
  eventId?: string;
  flagOn: boolean;
  listed: readonly AskedEvent[];
  asked: readonly AskedEvent[];
  stored: EventAnswers;
  previous: { rsvpStatus: string; attendingCount: number | null };
  /**
   * Step E.4, slice 4 (D-137): the events this party waits for, with the seats it asked for there (the entries of
   * `guests.rsvp_waiting`); absent or empty = it does not wait. "Attending" from the host seats the party, so the seats
   * it asked for become its count: without them a party of three counted as one seat of unknown size.
   */
  waiting?: readonly { id: string; party: number }[];
}): HostRsvpUpdate | null {
  const { status, stored } = input;
  const waiting = input.waiting ?? [];
  if (input.eventId !== undefined && !input.asked.some((event) => event.id === input.eventId)) return null;
  if (!input.flagOn || input.asked.length === 0) {
    if (input.eventId !== undefined) return null;
    const keepCount = status === 'CONFIRMED' && input.previous.rsvpStatus === 'CONFIRMED' && (input.previous.attendingCount ?? 0) > 0;
    // One count for the invitation: a party that waits for several events brings the largest size it asked for.
    const party = status === 'CONFIRMED' && waiting.length ? Math.max(...waiting.map((event) => event.party)) : null;
    const attendingCount = status === 'DECLINED' ? 0 : keepCount ? input.previous.attendingCount : party;
    const eventAnswers = input.flagOn && input.listed.length === 0 ? null : undefined;
    return { rsvpStatus: status, attendingCount, ...(eventAnswers !== undefined && { rsvpEventAnswers: eventAnswers }) };
  }
  const targets = input.eventId === undefined ? input.asked : input.asked.filter((event) => event.id === input.eventId);
  // A `Map` while the answers change (any id is a key of its own there), a plain object once they are settled (AR-89).
  const next = new Map<string, EventAnswer>(Object.entries(stored));
  for (const event of targets) {
    if (status === 'PENDING') next.delete(event.id);
    else if (status === 'CONFIRMED') {
      // A count the guest gave for this event wins; else the seats the party waits for here; else unknown.
      const earlier = eventAnswerOf(stored, event.id);
      const kept = earlier?.status === 'CONFIRMED' ? earlier.attending : null;
      next.set(event.id, { status, attending: kept ?? waiting.find((entry) => entry.id === event.id)?.party ?? null });
    }
    else next.set(event.id, { status, attending: status === 'DECLINED' ? 0 : null });
  }
  const answers: EventAnswers = Object.fromEntries(next);
  return { ...overallFromAskedAnswers(input.asked, answers), rsvpEventAnswers: answers };
}

export type EventRsvpSummary = {
  id: string;
  title: string;
  counts: Record<RsvpStatus | 'PENDING', number>;
  /** People the "attending" answers for this event bring. */
  seats: number;
  /** D-037: guests this event is for (every guest unless it is invite-only). */
  invited: number;
  inviteOnly: boolean;
};

/**
 * Per-event picture for the host. A guest with no answer for an event counts as "no answer yet" for it, never as a
 * decline, including a guest who answered once for the whole invitation before per-event RSVP was switched on.
 * D-037: an invite-only event counts only the guests invited to it (pass `inviteOnlyOn`, the flag); an answer kept from
 * before a guest was uninvited stays stored and is not counted.
 */
export function eventRsvpSummary(
  rows: readonly { rsvpEventAnswers: unknown; invitedEventIds?: unknown }[],
  events: readonly AskedEvent[],
  inviteOnlyOn = false,
): EventRsvpSummary[] {
  const guests = rows.map((row) => ({ answers: readEventAnswers(row.rsvpEventAnswers), audience: guestAudience(row) }));
  return events.map((event) => {
    const counts: Record<RsvpStatus | 'PENDING', number> = { PENDING: 0, CONFIRMED: 0, DECLINED: 0, MAYBE: 0 };
    let seats = 0;
    let invited = 0;
    for (const { answers, audience } of guests) {
      if (!eventVisibleTo(event, audience, inviteOnlyOn)) continue;
      invited += 1;
      const answer = eventAnswerOf(answers, event.id);
      counts[answer?.status ?? 'PENDING'] += 1;
      if (answer?.status === 'CONFIRMED') seats += answer.attending ?? 0;
    }
    return { id: event.id, title: event.title, counts, seats, invited, inviteOnly: inviteOnlyOn && event.inviteOnly === true };
  });
}

/**
 * Events that get export columns: every listed event while per-event RSVP is on (two or more events), otherwise the listed
 * events some guest answered, so what was collected before the host switched it off is still exported. Answers to events
 * no longer listed stay stored but get no column, like answers to deleted questions (D-034).
 */
export function exportedEvents(
  config: Pick<DetailConfig, 'rsvp' | 'events'>,
  rows: readonly { rsvpEventAnswers: unknown }[],
): AskedEvent[] {
  const listed = eventsWithIds(config.events);
  if (config.rsvp?.perEvent === true && listed.length >= 2) return listed;
  const answered = new Set(rows.flatMap((row) => Object.keys(readEventAnswers(row.rsvpEventAnswers))));
  return listed.filter((event) => answered.has(event.id));
}

/** Export cells for one event: the status as stored, and the people attending (empty while unknown, 0 for a decline). */
export function eventAnswerCells(answer: EventAnswer | undefined): [string, string] {
  if (!answer) return ['', ''];
  return [answer.status, answer.attending === null ? '' : String(answer.attending)];
}

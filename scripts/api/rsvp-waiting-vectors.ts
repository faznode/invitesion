/**
 * Step E.4, slice 3, part 2 (D-135): writes the lists `waitingRead`, `queued` and `hostAnswer` of
 * `contracts/vectors/rsvp-capacity.json` from the TypeScript rule (`lib/invitation/rsvp-waiting.ts`). The cases are
 * chosen here; what each one answers is computed, never typed. Both suites then run the committed file: the TypeScript
 * rule in `tests/e4-rsvp-waiting.test.ts`, the engine's port (`services/api/src/rsvp/waiting.rs`) in
 * `services/api/tests/rsvp_capacity_vectors.rs`. A change to the rule starts here.
 *
 *   npx tsx scripts/api/rsvp-waiting-vectors.ts          # rewrite the three lists
 *   npx tsx scripts/api/rsvp-waiting-vectors.ts --check  # exit 1 when the committed lists differ
 *
 * The lists before them in the file are written by hand and are left byte for byte as they are.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { normalizeStoredConfig } from '../../lib/invitation/content-read';
import { decideHostRsvp } from '../../lib/invitation/rsvp-decision';
import type { AskedEvent } from '../../lib/invitation/rsvp-events';
import { seatWaitingList, type PromotionRow } from '../../lib/invitation/rsvp-promotion';
import { queuedReply, readWaiting, waitingAfterHostAnswer, type ReplyWrite } from '../../lib/invitation/rsvp-waiting';

const FILE = join(process.cwd(), 'contracts/vectors/rsvp-capacity.json');
const MARKER = ',\n  "waitingDescription"';

const JOINED = '2026-12-10T08:00:00.000Z';
const NOW = '2026-12-10T09:30:00.000Z';
const list = (events: unknown) => ({ joinedAt: JOINED, events });
const one = [{ id: 'gala', party: 2 }];
const two = [
  { id: 'gala', party: 2 },
  { id: 'tour', party: 2 },
];
const both = ['gala', 'tour'];
const attending = (count: number | null) => ({ status: 'CONFIRMED' as const, attending: count });

const reads: { name: string; value: unknown }[] = [
  { name: 'a stored list is read as it is', value: list([{ id: 'gala', party: 2 }, { id: 'tour', party: 1 }]) },
  { name: 'the time joined may carry an offset', value: { joinedAt: '2026-12-10T15:00:00+07:00', events: one } },
  { name: 'the largest party is the largest capacity', value: list([{ id: 'gala', party: 100000 }]) },
  { name: 'null is not a list', value: null },
  { name: 'a word is not a list', value: 'gala' },
  { name: 'a number is not a list', value: 7 },
  { name: 'an array is not a list', value: [] },
  { name: 'an empty object is not a list', value: {} },
  { name: 'a list without events', value: { joinedAt: JOINED } },
  { name: 'events that are not a list', value: { joinedAt: JOINED, events: 'gala' } },
  { name: 'no event left is not waiting', value: list([]) },
  { name: 'a time joined that is no date', value: { joinedAt: 'soon', events: one } },
  { name: 'a time joined that is a date and not an ISO instant', value: { joinedAt: 'December 10, 2026 08:00:00', events: one } },
  { name: 'a time joined without an offset', value: { joinedAt: '2026-12-10T08:00:00', events: one } },
  { name: 'a time joined that is a number', value: { joinedAt: 1796889600000, events: one } },
  { name: 'a time joined on a day that does not exist', value: { joinedAt: '2026-13-40T08:00:00.000Z', events: one } },
  {
    name: 'a damaged entry costs only itself, and a repeated event is read once',
    value: list([
      { id: 'gala', party: 0 },
      { id: '', party: 1 },
      { id: 'tour', party: 1.5 },
      null,
      'tour',
      [],
      { id: 7, party: 1 },
      { id: 'tour', party: 3 },
      { id: 'tour', party: 9 },
      { id: 'big', party: 100001 },
      { id: 'under', party: -2 },
      { id: 'text', party: '2' },
      { id: 'none' },
    ]),
  },
  { name: 'every entry damaged is not waiting', value: list([{ id: 'gala', party: 0 }]) },
];

type QueuedCase = { name: string; write: ReplyWrite; eventIds: string[]; asked: string[]; storedWaiting: unknown; now: string };
const queuedCases: QueuedCase[] = [
  { name: 'one answer: the party reads "no answer yet" and waits with its count', write: { status: 'CONFIRMED', attendingCount: 3 }, eventIds: ['gala'], asked: [], storedWaiting: null, now: NOW },
  {
    name: 'one answer: an attending answer with no usable count waits with one seat, and answers per event are cleared',
    write: { status: 'CONFIRMED', attendingCount: null, rsvpEventAnswers: { gala: attending(2) } },
    eventIds: both,
    asked: [],
    storedWaiting: null,
    now: NOW,
  },
  { name: 'one answer: a write that clears the answers per event still clears them', write: { status: 'CONFIRMED', attendingCount: 2, rsvpEventAnswers: null }, eventIds: ['gala'], asked: [], storedWaiting: null, now: NOW },
  { name: 'one answer: an answer that holds no seat waits with one', write: { status: 'DECLINED', attendingCount: 0 }, eventIds: ['gala'], asked: [], storedWaiting: null, now: NOW },
  { name: 'one answer: a party that already waits keeps the time it joined', write: { status: 'CONFIRMED', attendingCount: 4 }, eventIds: ['tour'], asked: [], storedWaiting: list(one), now: NOW },
  { name: 'one answer: a damaged stored list joins now', write: { status: 'CONFIRMED', attendingCount: 4 }, eventIds: ['tour'], asked: [], storedWaiting: { joinedAt: 'soon', events: one }, now: NOW },
  {
    name: 'per event: the queued event is not stored and the other keeps its seats',
    write: { status: 'CONFIRMED', attendingCount: 4, rsvpEventAnswers: { gala: attending(2), tour: attending(4) } },
    eventIds: ['tour'],
    asked: both,
    storedWaiting: null,
    now: NOW,
  },
  {
    name: 'per event: every event queued leaves no answer',
    write: { status: 'CONFIRMED', attendingCount: 4, rsvpEventAnswers: { gala: attending(2), tour: attending(4) } },
    eventIds: both,
    asked: both,
    storedWaiting: null,
    now: NOW,
  },
  {
    name: 'per event: a decline elsewhere and one event queued is not yet a whole answer',
    write: { status: 'CONFIRMED', attendingCount: 1, rsvpEventAnswers: { gala: { status: 'DECLINED', attending: 0 }, tour: attending(1) } },
    eventIds: ['tour'],
    asked: both,
    storedWaiting: null,
    now: NOW,
  },
  {
    name: 'per event: a maybe elsewhere is the overall answer',
    write: { status: 'CONFIRMED', attendingCount: 2, rsvpEventAnswers: { gala: { status: 'MAYBE', attending: null }, tour: attending(2) } },
    eventIds: ['tour'],
    asked: both,
    storedWaiting: null,
    now: NOW,
  },
  {
    name: 'per event: an attending answer without a count elsewhere leaves the count unknown',
    write: { status: 'CONFIRMED', attendingCount: 3, rsvpEventAnswers: { gala: attending(null), tour: attending(3) } },
    eventIds: ['tour'],
    asked: both,
    storedWaiting: null,
    now: NOW,
  },
  {
    name: 'per event: a queued event the write has no answer for waits with one seat',
    write: { status: 'CONFIRMED', attendingCount: 2, rsvpEventAnswers: { gala: attending(2) } },
    eventIds: ['tour'],
    asked: both,
    storedWaiting: null,
    now: NOW,
  },
  {
    name: 'per event: an answer for an event that is no longer asked is kept',
    write: { status: 'CONFIRMED', attendingCount: 5, rsvpEventAnswers: { gala: attending(2), tour: attending(2), old: attending(5) } },
    eventIds: ['tour'],
    asked: both,
    storedWaiting: null,
    now: NOW,
  },
  { name: 'per event: a write without answers per event stores none', write: { status: 'CONFIRMED', attendingCount: 2 }, eventIds: ['tour'], asked: both, storedWaiting: null, now: NOW },
  {
    name: 'per event: a party that already waits keeps the time it joined',
    write: { status: 'CONFIRMED', attendingCount: 4, rsvpEventAnswers: { gala: attending(2), tour: attending(4) } },
    eventIds: ['tour'],
    asked: both,
    storedWaiting: list(one),
    now: NOW,
  },
  // AR-89 (D-156): an event id is an entry of its own. These answers are JSON text on purpose: an object literal with
  // the key `__proto__` would set a prototype and hold no entry.
  {
    name: 'per event (AR-89): the answer for an event named __proto__ is kept while the party waits for the other event',
    write: { status: 'CONFIRMED', attendingCount: 4, rsvpEventAnswers: JSON.parse('{"__proto__":{"status":"CONFIRMED","attending":2},"tour":{"status":"CONFIRMED","attending":4}}') },
    eventIds: ['tour'],
    asked: ['__proto__', 'tour'],
    storedWaiting: null,
    now: NOW,
  },
  {
    name: 'per event (AR-89): a party waits for the event named __proto__ with the seats it asked for there',
    write: { status: 'CONFIRMED', attendingCount: 4, rsvpEventAnswers: JSON.parse('{"__proto__":{"status":"CONFIRMED","attending":2},"tour":{"status":"CONFIRMED","attending":4}}') },
    eventIds: ['__proto__'],
    asked: ['__proto__', 'tour'],
    storedWaiting: null,
    now: NOW,
  },
];

const hostCases: { name: string; stored: unknown; eventId?: string }[] = [
  { name: 'a guest who does not wait stays so', stored: null, eventId: 'gala' },
  { name: 'an answer for the whole invitation ends the wait', stored: list(two) },
  { name: 'an answer for one event ends the wait for that event', stored: list(two), eventId: 'gala' },
  { name: 'an answer for the last event waited for ends the wait', stored: list(one), eventId: 'gala' },
  { name: 'an answer for another event leaves the list', stored: list(one), eventId: 'tour' },
  { name: 'a damaged list is no list', stored: { joinedAt: 'soon', events: one }, eventId: 'tour' },
];

/**
 * Step E.4, slice 4 (D-137): the host seats a waiting party. Each case is the whole decision (`decideHostRsvp`, the
 * engine's `decide_host_rsvp`) over a stored config and a guest's row, so both writers answer it from the same columns
 * the override reads under its lock. `flags` are the two the override is sent.
 */
type HostSeatsCase = {
  name: string;
  config: Record<string, unknown>;
  guest: { invitedEventIds: null; rsvpEventAnswers: unknown; rsvpStatus: string; attendingCount: number | null; rsvpWaiting: unknown };
  status: string;
  eventId?: string;
  flags: { perEvent: boolean; inviteOnlyEvents: boolean };
};
const limitedGala = { id: 'gala', title: 'Gala', capacity: 2, whenFull: 'queue' };
const oneAnswer = { rsvp: { enabled: true }, events: [limitedGala, { id: 'tour', title: 'Tour', capacity: 2, whenFull: 'queue' }] };
const perEvent = { rsvp: { perEvent: true }, events: [limitedGala, { id: 'tour', title: 'Tour' }] };
const unanswered = { invitedEventIds: null, rsvpEventAnswers: null, rsvpStatus: 'PENDING', attendingCount: null };
const three = [{ id: 'gala', party: 3 }];
const flagsOff = { perEvent: false, inviteOnlyEvents: false };
const flagsOn = { perEvent: true, inviteOnlyEvents: true };

const hostSeatsCases: HostSeatsCase[] = [
  { name: 'one answer: a waiting party of three the host confirms brings three', config: oneAnswer, guest: { ...unanswered, rsvpWaiting: list(three) }, status: 'CONFIRMED', flags: flagsOff },
  { name: 'one answer, the per-event flag on: the same three, and answers per event are cleared', config: oneAnswer, guest: { ...unanswered, rsvpWaiting: list(three) }, status: 'CONFIRMED', flags: flagsOn },
  {
    name: 'one answer: a party that waits for two events brings the larger size it asked for',
    config: oneAnswer,
    guest: { ...unanswered, rsvpWaiting: list([{ id: 'gala', party: 2 }, { id: 'tour', party: 4 }]) },
    status: 'CONFIRMED',
    flags: flagsOff,
  },
  { name: 'one answer: a decline brings nobody, whatever the party waited with', config: oneAnswer, guest: { ...unanswered, rsvpWaiting: list(three) }, status: 'DECLINED', flags: flagsOff },
  { name: 'one answer: "maybe" carries no size', config: oneAnswer, guest: { ...unanswered, rsvpWaiting: list(three) }, status: 'MAYBE', flags: flagsOff },
  { name: 'one answer: "no answer yet" carries no size', config: oneAnswer, guest: { ...unanswered, rsvpWaiting: list(three) }, status: 'PENDING', flags: flagsOff },
  { name: 'one answer: a guest who does not wait is confirmed with an unknown count, as before', config: oneAnswer, guest: { ...unanswered, rsvpWaiting: null }, status: 'CONFIRMED', flags: flagsOff },
  { name: 'one answer: a damaged list is no list, so no size', config: oneAnswer, guest: { ...unanswered, rsvpWaiting: { joinedAt: 'soon', events: three } }, status: 'CONFIRMED', flags: flagsOff },
  { name: 'per event: the host confirms the event waited for, and its answer carries the party', config: perEvent, guest: { ...unanswered, rsvpWaiting: list(three) }, status: 'CONFIRMED', eventId: 'gala', flags: flagsOn },
  { name: 'per event: the host confirms another event, and no size is carried to it', config: perEvent, guest: { ...unanswered, rsvpWaiting: list(three) }, status: 'CONFIRMED', eventId: 'tour', flags: flagsOn },
  { name: 'per event: an answer for the whole invitation seats the party where it waits; the other event stays unknown', config: perEvent, guest: { ...unanswered, rsvpWaiting: list(three) }, status: 'CONFIRMED', flags: flagsOn },
  {
    name: 'per event: seated at one event with two and waiting at the other with three; the overall count is the larger',
    config: perEvent,
    guest: { invitedEventIds: null, rsvpEventAnswers: { tour: attending(2) }, rsvpStatus: 'CONFIRMED', attendingCount: 2, rsvpWaiting: list(three) },
    status: 'CONFIRMED',
    eventId: 'gala',
    flags: flagsOn,
  },
  { name: 'per event: a decline of the event waited for brings nobody', config: perEvent, guest: { ...unanswered, rsvpWaiting: list(three) }, status: 'DECLINED', eventId: 'gala', flags: flagsOn },
  {
    name: 'per event: a count the guest gave for the event wins over the list',
    config: perEvent,
    guest: { invitedEventIds: null, rsvpEventAnswers: { gala: attending(5) }, rsvpStatus: 'CONFIRMED', attendingCount: 5, rsvpWaiting: list(three) },
    status: 'CONFIRMED',
    eventId: 'gala',
    flags: flagsOn,
  },
];

/**
 * Step E.4, slice 5 (D-139; the owner's answer to Q-O28): the waiting list is seated by itself. Each case is the whole
 * pass (`seatWaitingList`, the engine's port of it) over a stored config and every guest's row of the invitation.
 */
type PromotionCase = { name: string; config: Record<string, unknown>; rows: PromotionRow[]; flags: { perEvent: boolean; inviteOnlyEvents: boolean } };
const T1 = '2026-12-10T08:00:00.000Z';
const T2 = '2026-12-10T08:05:00.000Z';
const T3 = '2026-12-10T08:10:00.000Z';
const gala = (capacity?: number) => ({ id: 'gala', title: 'Gala', ...(capacity !== undefined && { capacity, whenFull: 'queue' }) });
const tour = (capacity?: number) => ({ id: 'tour', title: 'Tour', ...(capacity !== undefined && { capacity, whenFull: 'queue' }) });
const single = (...events: unknown[]) => ({ rsvp: { enabled: true }, events });
const eventByEvent = (...events: unknown[]) => ({ rsvp: { perEvent: true }, events });
const holds = (id: number, people: number): PromotionRow => ({ id, invitedEventIds: null, rsvpEventAnswers: null, rsvpStatus: 'CONFIRMED', attendingCount: people, rsvpWaiting: null });
const declined = (id: number): PromotionRow => ({ id, invitedEventIds: null, rsvpEventAnswers: null, rsvpStatus: 'DECLINED', attendingCount: 0, rsvpWaiting: null });
const waits = (id: number, party: number, joinedAt: string, eventId = 'gala'): PromotionRow => ({ id, ...unanswered, rsvpWaiting: { joinedAt, events: [{ id: eventId, party }] } });
const answered = (id: number, answers: Record<string, { status: string; attending: number | null }>, overall: number, waiting: unknown = null): PromotionRow => ({
  id,
  invitedEventIds: null,
  rsvpEventAnswers: answers,
  rsvpStatus: 'CONFIRMED',
  attendingCount: overall,
  rsvpWaiting: waiting,
});
const no = { status: 'DECLINED', attending: 0 };
const invitedTo = (row: PromotionRow, eventIds: string[]): PromotionRow => ({ ...row, invitedEventIds: eventIds });
const closed = (event: Record<string, unknown>) => ({ ...event, inviteOnly: true });

const promotionCases: PromotionCase[] = [
  { name: 'a decline frees a seat and the oldest party takes it', config: single(gala(2)), rows: [holds(1, 1), declined(2), waits(3, 1, T1), waits(4, 1, T2)], flags: flagsOff },
  { name: 'oldest first is the time joined, not the order of the rows', config: single(gala(2)), rows: [holds(1, 1), waits(3, 1, T2), waits(4, 1, T1)], flags: flagsOff },
  { name: 'the same time joined: the lower guest id first', config: single(gala(2)), rows: [holds(1, 1), waits(9, 1, T1), waits(4, 1, T1)], flags: flagsOff },
  { name: 'a party that does not fit keeps its place, and the smaller party behind it is seated', config: single(gala(3)), rows: [holds(1, 2), waits(2, 3, T1), waits(3, 1, T2)], flags: flagsOff },
  { name: 'a party is never split: two free seats seat nobody of a party of three', config: single(gala(4)), rows: [holds(1, 2), waits(2, 3, T1)], flags: flagsOff },
  { name: 'two free seats seat two single parties in order, and the third still waits', config: single(gala(3)), rows: [holds(1, 1), waits(2, 1, T1), waits(3, 1, T2), waits(4, 1, T3)], flags: flagsOff },
  { name: 'a seated party holds its seats for the parties asked after it', config: single(gala(3)), rows: [waits(1, 2, T1), waits(2, 2, T2), waits(3, 1, T3)], flags: flagsOff },
  { name: 'a raised limit seats every whole party that fits', config: single(gala(10)), rows: [holds(1, 2), waits(2, 2, T1), waits(3, 3, T2), waits(4, 4, T3)], flags: flagsOff },
  { name: 'a lifted limit seats the whole list', config: single(gala()), rows: [holds(1, 2), waits(2, 4, T1), waits(3, 2, T2)], flags: flagsOff },
  { name: 'a full event seats nobody', config: single(gala(2)), rows: [holds(1, 2), waits(2, 1, T1)], flags: flagsOff },
  { name: 'answers over the limit seat nobody', config: single(gala(2)), rows: [holds(1, 3), waits(2, 1, T1)], flags: flagsOff },
  { name: 'nobody waits: nothing changes', config: single(gala(5)), rows: [holds(1, 2), declined(2)], flags: flagsOff },
  { name: 'a damaged list is no list', config: single(gala(5)), rows: [{ id: 2, ...unanswered, rsvpWaiting: { joinedAt: 'soon', events: three } }], flags: flagsOff },
  { name: 'one answer: the party must fit at every limited event, and the tour is full', config: single(gala(3), tour(1)), rows: [holds(1, 1), waits(2, 1, T1, 'tour')], flags: flagsOff },
  { name: 'one answer: the party fits at every limited event', config: single(gala(3), tour(2)), rows: [holds(1, 1), waits(2, 1, T1, 'tour')], flags: flagsOff },
  {
    name: 'one answer: a party that waits for two events is seated with the larger size it asked for',
    config: single(gala(10), tour(10)),
    rows: [{ id: 2, ...unanswered, rsvpWaiting: { joinedAt: T1, events: [{ id: 'gala', party: 2 }, { id: 'tour', party: 4 }] } }],
    flags: flagsOff,
  },
  { name: 'one answer: the event waited for left the schedule, and the party is seated at what remains', config: single(tour()), rows: [waits(2, 3, T1)], flags: flagsOff },
  { name: 'one answer, the per-event flag on: seated, and answers per event are cleared', config: single(gala(3)), rows: [holds(1, 1), waits(2, 2, T1)], flags: flagsOn },
  {
    name: 'per event: a declined seat goes to the party waiting for that event, which keeps its other answer',
    config: eventByEvent(gala(2), tour()),
    rows: [answered(1, { gala: no, tour: attending(2) }, 2), answered(2, { tour: attending(1) }, 1, { joinedAt: T1, events: [{ id: 'gala', party: 2 }] })],
    flags: flagsOn,
  },
  {
    name: 'per event: seated at the event with room and still waiting for the full one, with the time joined unchanged',
    config: eventByEvent(gala(2), tour(1)),
    rows: [answered(1, { gala: no, tour: attending(1) }, 1), { id: 2, ...unanswered, rsvpWaiting: { joinedAt: T1, events: [{ id: 'gala', party: 2 }, { id: 'tour', party: 1 }] } }],
    flags: flagsOn,
  },
  {
    name: 'per event: a party that does not fit at the event keeps its place there, and the next party is seated',
    config: eventByEvent(gala(3), tour()),
    rows: [answered(1, { gala: attending(2), tour: attending(2) }, 2), waits(2, 2, T1), waits(3, 1, T2)],
    flags: flagsOn,
  },
  { name: 'per event: an event that left the schedule seats nobody', config: eventByEvent(tour(), { id: 'dinner', title: 'Dinner' }), rows: [waits(2, 2, T1)], flags: flagsOn },
  { name: 'per event: a lifted limit seats the list at that event', config: eventByEvent(gala(), tour()), rows: [waits(2, 3, T1), waits(3, 2, T2)], flags: flagsOn },
  // AR-81 (fifty-first session): an invite-only event, guests invited to it or not, and each flag on without the
  // other. The pass hands a row's invited events to the host decision and to the seat count; these cases hold that
  // wiring in both ports. An invited list is read for an event marked `inviteOnly` alone; an open event asks everybody.
  {
    name: 'invite only: a guest who is not invited to the invite-only event holds no seat at it, whatever its row says, so the invited party is seated',
    config: eventByEvent(closed(gala(2)), tour()),
    rows: [invitedTo(answered(1, { gala: attending(2), tour: attending(2) }, 2), []), invitedTo(waits(2, 2, T1), ['gala'])],
    flags: flagsOn,
  },
  {
    name: 'invite only: a guest invited to the invite-only event holds its seats there, and the party behind it keeps waiting',
    config: eventByEvent(closed(gala(2)), tour()),
    rows: [invitedTo(answered(1, { gala: attending(2) }, 2), ['gala']), invitedTo(waits(2, 1, T1), ['gala'])],
    flags: flagsOn,
  },
  {
    name: 'invite only: a party that waits for an invite-only event it is no longer invited to is not seated and keeps waiting',
    config: eventByEvent(closed(gala(2)), tour()),
    rows: [invitedTo(waits(2, 1, T1), [])],
    flags: flagsOn,
  },
  {
    name: 'invite only: the open event beside it asks a guest with no invitation',
    config: eventByEvent(closed(gala(2)), tour(1)),
    rows: [invitedTo(waits(2, 1, T1, 'tour'), [])],
    flags: flagsOn,
  },
  {
    name: 'invite only, one answer for the invitation: a seated guest without the invitation, a waiting party with it',
    config: single(closed(gala(2)), tour()),
    rows: [invitedTo(holds(1, 2), []), invitedTo(waits(2, 2, T1), ['gala'])],
    flags: { perEvent: false, inviteOnlyEvents: true },
  },
  {
    name: 'the invite-only flag off, the per-event flag on: the mark and the invited lists are not read, so the stored answer holds the seats',
    config: eventByEvent(closed(gala(2)), tour()),
    rows: [invitedTo(answered(1, { gala: attending(2) }, 2), []), invitedTo(waits(2, 1, T1), [])],
    flags: { perEvent: true, inviteOnlyEvents: false },
  },
  {
    name: 'the invite-only flag on, the per-event flag off, the host switch on: the invited party takes the last seat, and the party without the invitation is seated at what remains for it',
    config: eventByEvent(closed(gala(3)), tour()),
    rows: [invitedTo(holds(1, 2), ['gala']), invitedTo(waits(2, 1, T1), ['gala']), invitedTo(waits(3, 1, T2), [])],
    flags: { perEvent: false, inviteOnlyEvents: true },
  },
];

const askedEvents = (ids: string[]) => ids.map((id) => ({ id, title: id })) as AskedEvent[];

const waitingRead = reads.map((entry) => ({ ...entry, expected: readWaiting(entry.value) }));
const queued = queuedCases.map((entry) => ({
  ...entry,
  expected: queuedReply({ write: entry.write, eventIds: entry.eventIds, asked: askedEvents(entry.asked), storedWaiting: entry.storedWaiting, now: new Date(entry.now) }),
}));
const hostAnswer = hostCases.map((entry) => ({ ...entry, expected: waitingAfterHostAnswer(entry.stored, entry.eventId) }));
const hostSeats = hostSeatsCases.map((entry) => ({
  ...entry,
  expected: decideHostRsvp({ config: normalizeStoredConfig(entry.config).config, guest: entry.guest, status: entry.status, eventId: entry.eventId, flags: entry.flags }),
}));

/** One case per line, in the style of the lists written by hand. */
function inline(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(inline).join(', ')}]`;
  if (value && typeof value === 'object') {
    const members = Object.entries(value).filter(([, member]) => member !== undefined);
    return members.length ? `{ ${members.map(([key, member]) => `${JSON.stringify(key)}: ${inline(member)}`).join(', ')} }` : '{}';
  }
  return JSON.stringify(value);
}
const rows = (cases: unknown[]) => `[\n${cases.map((entry) => `    ${inline(entry)}`).join(',\n')}\n  ]`;

const description =
  'Step E.4, slice 3, part 2 (D-134, D-135): the waiting list a row stores (waitingRead), the row a queued reply stores (queued; a write without rsvpEventAnswers leaves that column, null clears it, and the same holds for expected) and what the host\u2019s answer does to the list (hostAnswer; without eventId the answer is for the whole invitation). Written by scripts/api/rsvp-waiting-vectors.ts from lib/invitation/rsvp-waiting.ts; run against it by tests/e4-rsvp-waiting.test.ts and against the engine\u2019s port (services/api/src/rsvp/waiting.rs) by services/api/tests/rsvp_capacity_vectors.rs.';

const current = readFileSync(FILE, 'utf8');
const at = current.indexOf(MARKER);
const head = at >= 0 ? current.slice(0, at) : current.replace(/\n\}\n?$/, '');
const hostSeatsDescription =
  'Step E.4, slice 4 (D-137): the host seats a waiting party (hostSeats). Each case is a stored config, a guest\u2019s row with its rsvpWaiting column, the status the host sets, the event it is set for (absent = the whole invitation) and the two flags the override is sent; expected is the row the override stores (rsvpStatus, attendingCount, and rsvpEventAnswers: absent leaves that column, null clears it). An "attending" answer carries the seats the party asked for into the count. Run through decideHostRsvp by tests/e4-rsvp-waiting.test.ts and through the engine\u2019s decide_host_rsvp by services/api/tests/rsvp_capacity_vectors.rs.';
const promotion = promotionCases.map((entry) => ({ ...entry, expected: seatWaitingList({ config: normalizeStoredConfig(entry.config).config, rows: entry.rows, flags: entry.flags }) }));
const promotionDescription =
  'Step E.4, slice 5 (D-139; the owner\u2019s answer to Q-O28): the waiting list is seated by itself (promotion). Each case is a stored config, every guest\u2019s row of the invitation (id, the four seat columns and rsvpWaiting) and the two flags; expected is the list of seated parties in the order they were seated: guestId, the events it no longer waits for (eventIds), and the columns its row stores (rsvpStatus, attendingCount, rsvpWaiting, and rsvpEventAnswers: absent leaves that column, null clears it). The parties are asked oldest first (the time joined, then the guest id); a party is seated only whole, one that does not fit keeps its row untouched, and the parties behind it are still asked. Run through seatWaitingList by tests/e4-rsvp-waiting.test.ts; the engine\u2019s port runs the same list.';
const next = `${head}${MARKER}: ${JSON.stringify(description)},\n  "waitingRead": ${rows(waitingRead)},\n  "queued": ${rows(queued)},\n  "hostAnswer": ${rows(hostAnswer)},\n  "hostSeatsDescription": ${JSON.stringify(hostSeatsDescription)},\n  "hostSeats": ${rows(hostSeats)},\n  "promotionDescription": ${JSON.stringify(promotionDescription)},\n  "promotion": ${rows(promotion)}\n}\n`;
JSON.parse(next);

if (process.argv.includes('--check')) {
  if (next !== current) {
    console.error('rsvp-waiting-vectors: the committed lists differ from the rule; run `npx tsx scripts/api/rsvp-waiting-vectors.ts`');
    process.exit(1);
  }
  console.log(`rsvp-waiting-vectors: current (${waitingRead.length} reads, ${queued.length} queued replies, ${hostAnswer.length} host answers, ${hostSeats.length} seated parties, ${promotion.length} passes over a waiting list)`);
} else {
  writeFileSync(FILE, next);
  console.log(`rsvp-waiting-vectors: wrote ${waitingRead.length} reads, ${queued.length} queued replies, ${hostAnswer.length} host answers, ${hostSeats.length} seated parties, ${promotion.length} passes over a waiting list`);
}

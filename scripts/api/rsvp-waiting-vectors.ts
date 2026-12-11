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
import type { AskedEvent } from '../../lib/invitation/rsvp-events';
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
];

const hostCases: { name: string; stored: unknown; eventId?: string }[] = [
  { name: 'a guest who does not wait stays so', stored: null, eventId: 'gala' },
  { name: 'an answer for the whole invitation ends the wait', stored: list(two) },
  { name: 'an answer for one event ends the wait for that event', stored: list(two), eventId: 'gala' },
  { name: 'an answer for the last event waited for ends the wait', stored: list(one), eventId: 'gala' },
  { name: 'an answer for another event leaves the list', stored: list(one), eventId: 'tour' },
  { name: 'a damaged list is no list', stored: { joinedAt: 'soon', events: one }, eventId: 'tour' },
];

const askedEvents = (ids: string[]) => ids.map((id) => ({ id, title: id })) as AskedEvent[];

const waitingRead = reads.map((entry) => ({ ...entry, expected: readWaiting(entry.value) }));
const queued = queuedCases.map((entry) => ({
  ...entry,
  expected: queuedReply({ write: entry.write, eventIds: entry.eventIds, asked: askedEvents(entry.asked), storedWaiting: entry.storedWaiting, now: new Date(entry.now) }),
}));
const hostAnswer = hostCases.map((entry) => ({ ...entry, expected: waitingAfterHostAnswer(entry.stored, entry.eventId) }));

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
const next = `${head}${MARKER}: ${JSON.stringify(description)},\n  "waitingRead": ${rows(waitingRead)},\n  "queued": ${rows(queued)},\n  "hostAnswer": ${rows(hostAnswer)}\n}\n`;
JSON.parse(next);

if (process.argv.includes('--check')) {
  if (next !== current) {
    console.error('rsvp-waiting-vectors: the committed lists differ from the rule; run `npx tsx scripts/api/rsvp-waiting-vectors.ts`');
    process.exit(1);
  }
  console.log(`rsvp-waiting-vectors: current (${waitingRead.length} reads, ${queued.length} queued replies, ${hostAnswer.length} host answers)`);
} else {
  writeFileSync(FILE, next);
  console.log(`rsvp-waiting-vectors: wrote ${waitingRead.length} reads, ${queued.length} queued replies, ${hostAnswer.length} host answers`);
}

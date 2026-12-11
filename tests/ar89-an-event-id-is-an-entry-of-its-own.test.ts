// AR-89 (D-156 and D-157, the owner's words of 2026-12-11): an event id that names something every plain object inherits
// (`__proto__`, `constructor`) is an entry like any other. Per-event answers are a plain object made from entries
// (`Object.fromEntries` defines each key, so nothing is assigned under an id) and one event's answer is read as the
// object's own entry (`eventAnswerOf`). The engine holds the same answers in a `BTreeMap` and always kept them.
// `contracts/vectors/rsvp-decisions.json` carries the same ids for both suites (`tests/rsvp-decisions.test.ts` here,
// `services/api/tests/rsvp_vectors.rs` on the engine); this file pins the TypeScript rules one by one.
// `EVENT_ID_PATTERN` is not tightened: nothing a host may store changes.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { guestAnswerLines } from '../lib/invitation/answer-summary';
import { EVENT_ID_PATTERN } from '../lib/invitation/event-ids';
import { seatsHeldAt } from '../lib/invitation/rsvp-event-seats';
import {
  eventAnswerOf,
  eventRsvpSummary,
  hostRsvpUpdate,
  mergeEventAnswers,
  overallFromAskedAnswers,
  parseEventAnswers,
  readEventAnswers,
  singleAnswerEventAnswers,
  type AskedEvent,
  type EventAnswers,
} from '../lib/invitation/rsvp-events';
import { queuedReply } from '../lib/invitation/rsvp-waiting';

const PROTO = '__proto__';
const asked = [{ id: PROTO, title: 'Dinner' }, { id: 'dance', title: 'Dance' }] as AskedEvent[];
const form = (fields: Record<string, string>) => ({ get: (name: string) => (Object.hasOwn(fields, name) ? fields[name] : null) });
/** What the jsonb column does to a value on its way in and out: JSON text, parsed again. */
const throughTheColumn = (answers: EventAnswers | null | undefined): unknown => JSON.parse(JSON.stringify(answers ?? null));
const ownIds = (answers: EventAnswers) => Object.keys(answers).sort();
/** Answers as the column holds them. JSON text, because an object literal with the key `__proto__` writes no entry. */
const stored = (json: string) => readEventAnswers(JSON.parse(json));
const isPlain = (value: object) => Object.getPrototypeOf(value) === Object.prototype;

test('AR-89: the id pattern is as it was, and it accepts both names', () => {
  assert.equal(EVENT_ID_PATTERN.source, '^[a-zA-Z0-9_-]{1,80}$', 'D-156: the fix changes nothing a host may store');
  assert.ok(EVENT_ID_PATTERN.test(PROTO) && EVENT_ID_PATTERN.test('constructor'));
});

test('AR-89: an event named __proto__ answers attending with 2 people while another declines: attending with 2 people overall', () => {
  const parsed = parseEventAnswers(form({ 'ev:__proto__': 'CONFIRMED', 'evn:__proto__': '2', 'ev:dance': 'DECLINED' }), asked, 4, { maybe: true });
  if (!parsed.ok) throw new Error(`refused, naming ${parsed.eventId}`);
  assert.equal(parsed.status, 'CONFIRMED');
  assert.equal(parsed.attendingCount, 2);
  assert.deepEqual(ownIds(parsed.answers), [PROTO, 'dance'], 'both events are entries');
  assert.deepEqual(eventAnswerOf(parsed.answers, PROTO), { status: 'CONFIRMED', attending: 2 });
  assert.deepEqual(eventAnswerOf(parsed.answers, 'dance'), { status: 'DECLINED', attending: 0 });
  assert.ok(isPlain(parsed.answers), 'a plain object whose prototype was not replaced by the answer');
});

test('AR-89: an unanswered event named constructor reads as no answer, not as a function', () => {
  for (const raw of [null, undefined, 'text', [], {}, { dance: { status: 'DECLINED', attending: 0 } }]) {
    const answers = readEventAnswers(raw);
    for (const inherited of ['constructor', 'toString', PROTO]) assert.equal(eventAnswerOf(answers, inherited), undefined, `${inherited} in the read of ${JSON.stringify(raw)}`);
  }
  assert.equal(eventAnswerOf({}, 'constructor'), undefined, "a caller's plain object inherits the name; it is still no answer");

  const events = [{ id: 'constructor', title: 'Dinner' }, { id: 'dance', title: 'Dance' }] as AskedEvent[];
  const oneDecline = { dance: { status: 'DECLINED', attending: 0 } } as EventAnswers;
  assert.deepEqual(overallFromAskedAnswers(events, oneDecline), { rsvpStatus: 'PENDING', attendingCount: null }, 'one of two answered: still no answer overall');
  assert.deepEqual(overallFromAskedAnswers(events, readEventAnswers(oneDecline)), { rsvpStatus: 'PENDING', attendingCount: null });

  const [dinner] = eventRsvpSummary([{ rsvpEventAnswers: oneDecline }], events);
  assert.deepEqual(dinner.counts, { PENDING: 1, CONFIRMED: 0, DECLINED: 0, MAYBE: 0 }, 'the host sees no answer yet for it');
});

test('AR-89: an answer stored under __proto__ survives the write and the read-back', () => {
  const before = stored('{"__proto__":{"status":"CONFIRMED","attending":2},"old":{"status":"MAYBE","attending":null}}');
  assert.deepEqual(ownIds(before), [PROTO, 'old']);
  assert.deepEqual(eventAnswerOf(before, PROTO), { status: 'CONFIRMED', attending: 2 });

  const fresh = parseEventAnswers(form({ 'ev:__proto__': 'CONFIRMED', 'evn:__proto__': '3', 'ev:dance': 'DECLINED' }), asked, 4, { maybe: true });
  if (!fresh.ok) throw new Error(`refused, naming ${fresh.eventId}`);
  const written = mergeEventAnswers(before, fresh.answers);
  assert.ok(isPlain(written) && Object.hasOwn(written, PROTO));
  const readBack = readEventAnswers(throughTheColumn(written));
  assert.deepEqual(ownIds(readBack), [PROTO, 'dance', 'old'], 'the new answers, and the one for an event no longer listed');
  assert.deepEqual(eventAnswerOf(readBack, PROTO), { status: 'CONFIRMED', attending: 3 });
  assert.deepEqual(eventAnswerOf(readBack, 'old'), { status: 'MAYBE', attending: null });
});

test('AR-89: one answer for a guest invited to the event named __proto__ alone is stored and read back', () => {
  const written = singleAnswerEventAnswers({ flagOn: true, listed: asked, asked: [asked[0]], stored: readEventAnswers(null), answer: { status: 'CONFIRMED', attending: 2 } });
  assert.ok(written);
  assert.deepEqual(eventAnswerOf(readEventAnswers(throughTheColumn(written)), PROTO), { status: 'CONFIRMED', attending: 2 });
});

test('AR-89: every answers object the rules hand on is a plain object with the entry kept: the database layer refuses one without a prototype', () => {
  // drizzle's `set` asks each value for its prototype's constructor; job `database` failed on a map without a prototype.
  const previous = { rsvpStatus: 'PENDING', attendingCount: null };
  const answers = stored('{"__proto__":{"status":"CONFIRMED","attending":2},"dance":{"status":"CONFIRMED","attending":3}}');
  const reply = parseEventAnswers(form({ 'ev:__proto__': 'CONFIRMED', 'evn:__proto__': '2', 'ev:dance': 'DECLINED' }), asked, 4, { maybe: true });
  const handedOn = {
    'read from the column': answers,
    'a reply to every event': reply.ok ? mergeEventAnswers(readEventAnswers(null), reply.answers) : undefined,
    'one answer': singleAnswerEventAnswers({ flagOn: true, listed: asked, asked: [asked[0]], stored: readEventAnswers(null), answer: { status: 'CONFIRMED', attending: 2 } }),
    'the host': hostRsvpUpdate({ status: 'CONFIRMED', eventId: PROTO, flagOn: true, listed: asked, asked, stored: readEventAnswers(null), previous })?.rsvpEventAnswers,
    'a waiting party': queuedReply({ write: { status: 'CONFIRMED', attendingCount: 3, rsvpEventAnswers: answers }, eventIds: ['dance'], asked, storedWaiting: null, now: new Date('2026-11-06T10:00:00Z') }).rsvpEventAnswers,
  };
  for (const [name, value] of Object.entries(handedOn)) {
    assert.ok(value, name);
    assert.ok(isPlain(value), `${name}: a plain object`);
    assert.ok(Object.hasOwn(value, PROTO), `${name}: the entry is its own`);
    assert.match(JSON.stringify(value), /"__proto__":\{"status":"CONFIRMED"/, `${name}: the stored JSON holds it`);
  }
});

test('AR-89: the host sets and clears the answer for the event named __proto__', () => {
  const previous = { rsvpStatus: 'PENDING', attendingCount: null };
  const set = hostRsvpUpdate({ status: 'CONFIRMED', eventId: PROTO, flagOn: true, listed: asked, asked, stored: readEventAnswers(null), previous });
  assert.ok(set?.rsvpEventAnswers);
  assert.equal(set.rsvpStatus, 'CONFIRMED');
  assert.deepEqual(ownIds(set.rsvpEventAnswers), [PROTO]);
  assert.deepEqual(eventAnswerOf(set.rsvpEventAnswers, PROTO), { status: 'CONFIRMED', attending: null });

  const afterSet = readEventAnswers(throughTheColumn(set.rsvpEventAnswers));
  const declined = hostRsvpUpdate({ status: 'DECLINED', eventId: 'dance', flagOn: true, listed: asked, asked, stored: afterSet, previous });
  assert.ok(declined?.rsvpEventAnswers);
  assert.equal(declined.rsvpStatus, 'CONFIRMED', 'the answer under __proto__ still counts');
  assert.deepEqual(ownIds(declined.rsvpEventAnswers), [PROTO, 'dance']);

  const cleared = hostRsvpUpdate({ status: 'PENDING', eventId: PROTO, flagOn: true, listed: asked, asked, stored: afterSet, previous });
  assert.ok(cleared?.rsvpEventAnswers);
  assert.deepEqual(ownIds(cleared.rsvpEventAnswers), []);
  assert.equal(cleared.rsvpStatus, 'PENDING');
});

test('AR-89: a waiting party keeps its answer for the event named __proto__, and waits for it by that name', () => {
  const now = new Date('2026-11-06T10:00:00Z');
  const answers = stored('{"__proto__":{"status":"CONFIRMED","attending":2},"dance":{"status":"CONFIRMED","attending":3}}');

  const waitsForDance = queuedReply({ write: { status: 'CONFIRMED', attendingCount: 3, rsvpEventAnswers: answers }, eventIds: ['dance'], asked, storedWaiting: null, now });
  assert.ok(waitsForDance.rsvpEventAnswers);
  assert.deepEqual(ownIds(waitsForDance.rsvpEventAnswers), [PROTO], 'the seated answer is kept');
  assert.equal(waitsForDance.rsvpStatus, 'CONFIRMED');
  assert.equal(waitsForDance.attendingCount, 2);
  assert.deepEqual(waitsForDance.rsvpWaiting.events, [{ id: 'dance', party: 3 }]);

  const waitsForDinner = queuedReply({ write: { status: 'CONFIRMED', attendingCount: 3, rsvpEventAnswers: answers }, eventIds: [PROTO], asked, storedWaiting: null, now });
  assert.ok(waitsForDinner.rsvpEventAnswers);
  assert.deepEqual(ownIds(waitsForDinner.rsvpEventAnswers), ['dance']);
  assert.deepEqual(waitsForDinner.rsvpWaiting.events, [{ id: PROTO, party: 2 }], 'the party is the size it asked for there');
});

test("AR-89: the seat count and the host's list read an answer as an entry of its own", () => {
  const row = { rsvpStatus: 'CONFIRMED', attendingCount: 2, rsvpAnswers: null, rsvpEventAnswers: JSON.parse('{"__proto__":{"status":"CONFIRMED","attending":2}}') as unknown };
  const mode = { perEvent: true, inviteOnly: false };
  assert.equal(seatsHeldAt(row, { id: PROTO }, mode), 2, 'the answer under __proto__ holds its seats');
  assert.equal(seatsHeldAt(row, { id: 'constructor' }, mode), 0, 'an unanswered event named constructor holds none');

  const events = [{ id: 'constructor', title: 'Dinner' }, { id: PROTO, title: 'Dance' }] as AskedEvent[];
  assert.deepEqual(guestAnswerLines(row, [], events).map((line) => line.key), ['event:__proto__'], 'one line, for the event that was answered');
});

test('AR-89: nothing reached the prototype every object shares', () => {
  assert.equal(({} as Record<string, unknown>).status, undefined);
  assert.equal(({} as Record<string, unknown>).attending, undefined);
});

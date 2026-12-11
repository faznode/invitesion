// AR-89 (D-156, the owner's word of 2026-12-11): per-event answers are held in a map without a prototype, so an event
// id that names something every plain object inherits (`__proto__`, `constructor`) is an entry like any other. The
// engine holds the same answers in a `BTreeMap` and always kept them. `contracts/vectors/rsvp-decisions.json` carries
// the same ids for both suites (`tests/rsvp-decisions.test.ts` here, `services/api/tests/rsvp_vectors.rs` on the engine);
// this file pins the TypeScript rules one by one. `EVENT_ID_PATTERN` is not tightened: nothing a host may store changes.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EVENT_ID_PATTERN } from '../lib/invitation/event-ids';
import {
  emptyEventAnswers,
  eventAnswerOf,
  eventRsvpSummary,
  hostRsvpUpdate,
  mergeEventAnswers,
  overallFromAskedAnswers,
  parseEventAnswers,
  readEventAnswers,
  singleAnswerEventAnswers,
  storableEventAnswers,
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
  assert.equal(Object.getPrototypeOf(parsed.answers), null, 'the answers have no prototype to overwrite');
});

test('AR-89: an unanswered event named constructor reads as no answer, not as a function', () => {
  for (const raw of [null, undefined, 'text', [], {}, { dance: { status: 'DECLINED', attending: 0 } }]) {
    const answers = readEventAnswers(raw);
    assert.equal(answers['constructor'], undefined, `read of ${JSON.stringify(raw)}`);
    assert.equal(answers['toString'], undefined);
    assert.equal(eventAnswerOf(answers, 'constructor'), undefined);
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
  const column = JSON.parse('{"__proto__":{"status":"CONFIRMED","attending":2},"old":{"status":"MAYBE","attending":null}}');
  const stored = readEventAnswers(column);
  assert.deepEqual(ownIds(stored), [PROTO, 'old']);
  assert.deepEqual(eventAnswerOf(stored, PROTO), { status: 'CONFIRMED', attending: 2 });

  const fresh = parseEventAnswers(form({ 'ev:__proto__': 'CONFIRMED', 'evn:__proto__': '3', 'ev:dance': 'DECLINED' }), asked, 4, { maybe: true });
  if (!fresh.ok) throw new Error(`refused, naming ${fresh.eventId}`);
  const written = mergeEventAnswers(stored, fresh.answers);
  assert.equal(Object.getPrototypeOf(written), null);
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

test('AR-89: what leaves the rules for a writer is a plain object with the entry kept: the database layer refuses one without a prototype', () => {
  // drizzle's `set` asks each value for its prototype's constructor; job `database` failed on a map without a prototype.
  const previous = { rsvpStatus: 'PENDING', attendingCount: null };
  const answers = mergeEventAnswers(emptyEventAnswers(), JSON.parse('{"__proto__":{"status":"CONFIRMED","attending":2},"dance":{"status":"CONFIRMED","attending":3}}'));
  const leaving = {
    'one answer': singleAnswerEventAnswers({ flagOn: true, listed: asked, asked: [asked[0]], stored: readEventAnswers(null), answer: { status: 'CONFIRMED', attending: 2 } }),
    'the host': hostRsvpUpdate({ status: 'CONFIRMED', eventId: PROTO, flagOn: true, listed: asked, asked, stored: readEventAnswers(null), previous })?.rsvpEventAnswers,
    'a waiting party': queuedReply({ write: { status: 'CONFIRMED', attendingCount: 3, rsvpEventAnswers: answers }, eventIds: ['dance'], asked, storedWaiting: null, now: new Date('2026-11-06T10:00:00Z') }).rsvpEventAnswers,
    'the stored form of any map': storableEventAnswers(answers),
  };
  for (const [name, value] of Object.entries(leaving)) {
    assert.ok(value, name);
    assert.equal(Object.getPrototypeOf(value), Object.prototype, `${name}: a plain object`);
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

  const stored = readEventAnswers(throughTheColumn(set.rsvpEventAnswers));
  const declined = hostRsvpUpdate({ status: 'DECLINED', eventId: 'dance', flagOn: true, listed: asked, asked, stored, previous });
  assert.ok(declined?.rsvpEventAnswers);
  assert.equal(declined.rsvpStatus, 'CONFIRMED', 'the answer under __proto__ still counts');
  assert.deepEqual(ownIds(declined.rsvpEventAnswers), [PROTO, 'dance']);

  const cleared = hostRsvpUpdate({ status: 'PENDING', eventId: PROTO, flagOn: true, listed: asked, asked, stored, previous });
  assert.ok(cleared?.rsvpEventAnswers);
  assert.deepEqual(ownIds(cleared.rsvpEventAnswers), []);
  assert.equal(cleared.rsvpStatus, 'PENDING');
});

test('AR-89: a waiting party keeps its answer for the event named __proto__, and waits for it by that name', () => {
  const now = new Date('2026-11-06T10:00:00Z');
  const answers = mergeEventAnswers(emptyEventAnswers(), JSON.parse('{"__proto__":{"status":"CONFIRMED","attending":2},"dance":{"status":"CONFIRMED","attending":3}}'));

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

test('AR-89: nothing reached the prototype every object shares', () => {
  assert.equal(({} as Record<string, unknown>).status, undefined);
  assert.equal(({} as Record<string, unknown>).attending, undefined);
});

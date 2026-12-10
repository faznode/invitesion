// Step E.4, slice 2 (docs/build/phases.md, Phase E): the capacity an event stores, `events[].capacity` and
// `events[].whenFull`. The strict schema accepts a capacity and one of the two words; both lenient reads keep them, and
// `contracts/vectors/rsvp-capacity.json` (`stored`) holds the two reads equal: the engine runs the same list in
// `services/api/tests/rsvp_capacity_vectors.rs`. No reply writer follows the setting yet, so no screen offers it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { RENDER_CAPABILITIES } from '../lib/invitation/content-contract';
import { normalizeStoredConfig } from '../lib/invitation/content-read';
import { eventItemSchema } from '../lib/invitation/detail-config';
import { CAPACITY_MAX, WHEN_FULL, capacitySettingOf } from '../lib/invitation/rsvp-capacity';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

type Stored = { name: string; events: unknown; expected: { id: string | null; capacity: number | null; whenFull: string }[] | null };
const vectors = JSON.parse(source('contracts/vectors/rsvp-capacity.json')) as { stored: Stored[] };

test('E.4, slice 2: the strict schema takes a capacity and one of the two words, and an event needs neither', () => {
  const plain = eventItemSchema.parse({ title: 'Launch' });
  assert.equal('capacity' in plain, false, 'optional: a stored event has none');
  assert.equal('whenFull' in plain, false);

  for (const capacity of [1, 80, CAPACITY_MAX]) assert.equal(eventItemSchema.parse({ title: 'Launch', capacity }).capacity, capacity);
  for (const capacity of [0, -5, 12.5, CAPACITY_MAX + 1, '80', null, Number.NaN]) {
    assert.equal(eventItemSchema.safeParse({ title: 'Launch', capacity }).success, false, `${String(capacity)} is no capacity`);
  }
  for (const whenFull of WHEN_FULL) assert.equal(eventItemSchema.parse({ title: 'Launch', whenFull }).whenFull, whenFull);
  for (const whenFull of ['waitlist', 'Queue', '', null, true]) {
    assert.equal(eventItemSchema.safeParse({ title: 'Launch', whenFull }).success, false, `${String(whenFull)} is neither word`);
  }
});

test('E.4, slice 2: the lenient read keeps the setting of each event, and one bad value drops the section like any other', () => {
  assert.ok(vectors.stored.length >= 20);
  let kept = 0;
  for (const c of vectors.stored) {
    const events = normalizeStoredConfig({ events: c.events }).config.events;
    const found = events ? events.map((event) => ({ id: event.id ?? null, ...capacitySettingOf(event) })) : null;
    assert.deepEqual(found, c.expected, c.name);
    if (found) kept += 1;
  }
  assert.ok(kept >= 8 && vectors.stored.length - kept >= 8, 'the list holds settings that are kept and settings that fail');
});

test('E.4, slice 2: the setting of a raw event is read the lenient way', () => {
  assert.deepEqual(capacitySettingOf({}), { capacity: null, whenFull: 'refuse' });
  assert.deepEqual(capacitySettingOf({ capacity: 40, whenFull: 'queue' }), { capacity: 40, whenFull: 'queue' });
  assert.deepEqual(capacitySettingOf({ capacity: 0, whenFull: 'waitlist' }), { capacity: null, whenFull: 'refuse' });
  assert.deepEqual(capacitySettingOf({ capacity: '40' }), { capacity: null, whenFull: 'refuse' });
});

test('E.4, slice 2: the content contract keeps the setting from the guest, and no screen offers it before a writer follows it', () => {
  const events = RENDER_CAPABILITIES.events;
  for (const field of ['capacity', 'whenFull']) {
    assert.ok((events.hostOnly as readonly string[]).includes(field), `${field} is the host's`);
    assert.ok(!(events.rendered as readonly string[]).includes(field) && !(events.storedOnly as readonly string[]).includes(field));
  }
  // The editor's field arrives with the slice that makes both reply writers count seats: a limit a host can set and
  // nothing enforces would be a promise the product does not keep.
  for (const screen of ['app/(customer)/dashboard/invitations/[id]/edit/editor.tsx', 'components/invitation/guest-blocks.tsx']) {
    assert.ok(!/whenFull/.test(source(screen)), `${screen} does not name the setting yet`);
  }
});

test('E.4, slice 2: the engine judges every field of an event the schema judges (AR-78)', () => {
  const engine = source('services/api/src/rsvp/content.rs');
  const start = engine.indexOf('fn read_events(');
  const readEvents = engine.slice(start, engine.indexOf('\nfn ', start + 1));
  assert.ok(start > 0 && readEvents.includes('EventItem {'), 'the engine reads a stored event in read_events');
  // A field the schema gains and the engine's read does not name is how the two reads came apart for four sessions:
  // an event with a bad value then fails one read and passes the other. D-132, reading 6.
  const fields = Object.keys(eventItemSchema.shape);
  assert.ok(fields.length >= 12 && fields.includes('deliveryMode') && fields.includes('capacity') && fields.includes('whenFull'));
  for (const field of fields) assert.ok(readEvents.includes(`"${field}"`), `read_events judges ${field}`);
  assert.match(readEvents, /Some\("in_person" \| "virtual" \| "hybrid"\)/);
});

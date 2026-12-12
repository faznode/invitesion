// Step B.15, part 3, first item (docs/build/phases.md, B.15 item (2); CW-23, CW-29): the pair of pure functions the
// editor's two `datetime-local` pickers will stand on. The detail schema stores `rsvp.deadline` and `events[].startAt`
// as ISO strings WITH an offset; a `datetime-local` input holds a wall-clock time with none, which the schema refuses.
// 1. A stored value shows as the wall-clock time of the event's zone, whatever offset it was stored with.
// 2. What the picker holds is stored with that zone's offset, and the schema accepts it.
// 3. The zone is the one `eventOperations.timezone` names: an IANA name, or WIB, WITA or WIT as hosts write them;
//    Asia/Jakarta when it names none or one nobody knows.
// 4. An empty or unreadable value never becomes a wrong time: '' to the picker, `undefined` to the save.
// The two inputs themselves are not built yet (docs/build/progress.md §2): nothing imports the module but this test.
// Fictional data only.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
// First: the stand-ins for `server-only` and POSTGRES_URL that the invitation modules need at import.
import './support/render-guest-page';
import { DEFAULT_EVENT_ZONE, fromDateTimeLocal, localTimeChoices, pickerZone, toDateTimeLocal } from '../lib/invitation/datetime-local';
import { detailConfigSchema } from '../lib/invitation/detail-config';
import { INDONESIAN_ZONES, indonesianZoneOf } from '../lib/invitation/event-time';

const acceptsDeadline = (deadline: unknown) => detailConfigSchema.safeParse({ rsvp: { deadline } }).success;

test('the defect the pair exists for: a picker\'s raw value has no offset, and the schema refuses it', () => {
  assert.equal(acceptsDeadline('2027-06-12T10:00'), false, 'what a datetime-local input holds');
  assert.equal(acceptsDeadline('2027-06-12T10:00:00+07:00'), true, 'what the schema wants');
  const schema = readFileSync(join(process.cwd(), 'lib/invitation/detail-config.ts'), 'utf8');
  assert.match(schema, /const dateTime = z\.string\(\)\.datetime\(\{ offset: true \}\);/);
  assert.match(schema, /deadline: dateTime\.optional\(\),/, 'the RSVP deadline');
  assert.match(schema, /startAt: dateTime,/, 'and an event\'s start follow the same rule');
});

test('a stored value shows as the wall-clock time of the event\'s zone', () => {
  assert.equal(toDateTimeLocal('2027-06-12T10:00:00+07:00', 'Asia/Jakarta'), '2027-06-12T10:00');
  assert.equal(toDateTimeLocal('2027-06-12T03:00:00Z', 'Asia/Jakarta'), '2027-06-12T10:00', 'the same instant, stored as UTC');
  assert.equal(toDateTimeLocal('2027-06-12T03:00:00.000Z', 'Asia/Jakarta'), '2027-06-12T10:00');
  assert.equal(toDateTimeLocal('2027-06-12T10:00:00+07:00', 'Asia/Makassar'), '2027-06-12T11:00', 'WITA is an hour ahead of WIB');
  assert.equal(toDateTimeLocal('2027-06-12T10:00:00+07:00', 'Asia/Jayapura'), '2027-06-12T12:00');
  assert.equal(toDateTimeLocal('2027-06-12T23:30:00+07:00', 'Asia/Jayapura'), '2027-06-13T01:30', 'across midnight');
  assert.equal(toDateTimeLocal('2026-12-31T22:15:00+07:00', 'Asia/Jayapura'), '2027-01-01T00:15', 'across the year; midnight reads 00, never 24');
});

test('what the picker holds is stored with the zone\'s offset, and the schema accepts it', () => {
  const cases: [string, string, string][] = [
    ['2027-06-12T10:00', 'Asia/Jakarta', '2027-06-12T10:00:00+07:00'],
    ['2027-06-12T10:00', 'Asia/Makassar', '2027-06-12T10:00:00+08:00'],
    ['2027-06-12T10:00', 'Asia/Jayapura', '2027-06-12T10:00:00+09:00'],
    ['2027-01-15T18:00', 'America/New_York', '2027-01-15T18:00:00-05:00'],
    ['2027-07-04T18:00', 'America/New_York', '2027-07-04T18:00:00-04:00'],
    ['2027-07-04T18:00', 'Asia/Kathmandu', '2027-07-04T18:00:00+05:45'],
    ['2027-07-04T18:00', 'UTC', '2027-07-04T18:00:00+00:00'],
    ['2027-06-12T10:00:30', 'Asia/Jakarta', '2027-06-12T10:00:30+07:00'],
    ['2027-06-12T10:00:30.500', 'Asia/Jakarta', '2027-06-12T10:00:30+07:00'],
  ];
  for (const [local, zone, stored] of cases) {
    assert.equal(fromDateTimeLocal(local, zone), stored, `${local} in ${zone}`);
    assert.ok(acceptsDeadline(stored), `${stored} as the RSVP deadline`);
  }
});

test('the pair is a round trip: the picker shows again exactly what was chosen', () => {
  const zones = [...Object.keys(INDONESIAN_ZONES), 'America/New_York', 'Asia/Kathmandu', 'Europe/London'];
  const locals = ['2027-01-01T00:00', '2027-02-28T23:59', '2028-02-29T12:30', '2027-06-12T10:00', '2027-10-31T08:15', '2027-12-31T23:59'];
  for (const zone of zones) for (const local of locals) {
    const stored = fromDateTimeLocal(local, zone);
    assert.ok(stored, `${local} in ${zone}`);
    assert.equal(toDateTimeLocal(stored, zone), local, `${local} in ${zone}, stored as ${stored}`);
    assert.ok(acceptsDeadline(stored), stored);
  }
});

test('for the three Indonesian zones the stored offset is the one the guest page reads as that zone', () => {
  for (const zone of Object.keys(INDONESIAN_ZONES)) {
    assert.equal(indonesianZoneOf(fromDateTimeLocal('2027-06-12T10:00', zone)), zone, zone);
  }
});

test('the zone is the one the invitation names, and Asia/Jakarta when it names none or one nobody knows', () => {
  assert.equal(DEFAULT_EVENT_ZONE, 'Asia/Jakarta');
  assert.equal(pickerZone('Asia/Makassar'), 'Asia/Makassar');
  assert.equal(pickerZone('  Asia/Jayapura '), 'Asia/Jayapura', 'the Settings field is free text');
  assert.equal(pickerZone('America/New_York'), 'America/New_York', 'an event abroad keeps its own zone');
  assert.deepEqual(['WIB', 'wita', ' Wit '].map(pickerZone), ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'], 'the three names hosts write');
  for (const none of [undefined, null, '', '   ', 'Mars/Olympus', 'local time']) {
    assert.equal(pickerZone(none), 'Asia/Jakarta', JSON.stringify(none));
  }
  assert.equal(fromDateTimeLocal('2027-06-12T10:00'), '2027-06-12T10:00:00+07:00', 'no zone given');
  assert.equal(fromDateTimeLocal('2027-06-12T10:00', 'Mars/Olympus'), '2027-06-12T10:00:00+07:00');
  assert.equal(fromDateTimeLocal('2027-06-12T10:00', 'WITA'), '2027-06-12T10:00:00+08:00');
  assert.equal(toDateTimeLocal('2027-06-12T03:00:00Z'), '2027-06-12T10:00');
});

test('an empty or unreadable value never becomes a wrong time', () => {
  for (const nothing of [undefined, null, '', 'tomorrow morning', '2027-13-40T99:99:00+07:00']) {
    assert.equal(toDateTimeLocal(nothing, 'Asia/Jakarta'), '', JSON.stringify(nothing));
  }
  for (const nothing of [undefined, null, '', 'tomorrow morning', '2027-06-12', '10:00', '2027-02-30T10:00', '2027-13-01T10:00', '2027-06-12T24:00', '2027-06-12T10:60', '2027-06-12T10:00:00+07:00']) {
    assert.equal(fromDateTimeLocal(nothing, 'Asia/Jakarta'), undefined, JSON.stringify(nothing));
  }
});

test('a skipped local time must never turn into a different hour or day', () => {
  for (const [local, zone] of [['2027-03-14T02:30', 'America/New_York'], ['2027-10-03T02:15', 'Australia/Lord_Howe'], ['2011-12-30T12:00', 'Pacific/Apia']]) {
    assert.equal(fromDateTimeLocal(local, zone), undefined, zone);
  }
  assert.equal(fromDateTimeLocal('2027-03-14T03:00', 'America/New_York'), '2027-03-14T03:00:00-04:00');
  assert.deepEqual(localTimeChoices('2027-04-04T01:45', 'Australia/Lord_Howe'), [
    '2027-04-04T01:45:00+11:00', '2027-04-04T01:45:00+10:30',
  ]);
});

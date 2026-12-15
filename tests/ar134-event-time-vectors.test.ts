// AR-134 (Option B — use the configured venue clock): verifies the shared contract vectors in
// `contracts/vectors/event-time-rules.json` across the guest page (`event-time.ts`), editor picker
// (`datetime-local.ts`), calendar file & Google Calendar link (`calendar.ts`), and Host Insights day bucketing
// (`host-analytics.ts`), plus the full 20-venue independent probe from session 78.
process.env.TZ = 'UTC';

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { buildIcs, calendarEventsFromConfig, googleCalendarUrl, icsDateTimeUtc } from '../lib/invitation/calendar';
import { pickerZoneFor, pickerZoneLabel, toDateTimeLocal } from '../lib/invitation/datetime-local';
import {
  INDONESIAN_ZONES,
  eventDateParts,
  formatEventDate,
  formatEventTime,
  isIndonesianZone,
  resolveEventZone,
} from '../lib/invitation/event-time';
import { hostTimeZone, localDate, reportingEdges } from '../lib/invitation/host-analytics';

type ResolveVector = {
  name: string;
  stored: string;
  venueZone: string | null;
  venueOffsetMinutes: number | null;
  expect: {
    zone: string;
    offsetMinutes: number;
    label: string;
    localDate: string;
    guestDate: string;
    datetimeLocal: string;
    formattedTime: string;
    icsUtc: string;
    utcInstantMs: number;
  };
};

type HostZoneVector = {
  name: string;
  venueZone: string | null;
  venueOffsetMinutes: number | null;
  eventStarts: string[];
  expectZone: string;
  expectReportDay: string;
};

type EventTimeVectors = {
  rule: string;
  resolve: ResolveVector[];
  invalid: string[];
  hostTimeZone: HostZoneVector[];
};

const vectors = JSON.parse(
  readFileSync(join(process.cwd(), 'contracts/vectors/event-time-rules.json'), 'utf8'),
) as EventTimeVectors;

test('AR-134: shared contract vectors agree across guest page, editor picker, calendar .ics and host insights', () => {
  assert.equal(vectors.rule, 'venue-clock');
  assert.ok(vectors.resolve.length >= 20, `expected at least 20 vectors, got ${vectors.resolve.length}`);

  for (const vector of vectors.resolve) {
    const { stored, venueZone, expect: expected, name } = vector;
    const instant = new Date(stored);

    // 1. Exact UTC instant preserved everywhere.
    assert.equal(instant.getTime(), expected.utcInstantMs, `${name}: utcInstantMs`);

    // 2. Guest page (`event-time.ts`).
    assert.equal(resolveEventZone(stored, venueZone), expected.zone, `${name}: resolveEventZone`);
    assert.equal(formatEventDate(stored, venueZone), expected.guestDate, `${name}: formatEventDate`);
    assert.equal(formatEventTime(stored, venueZone), expected.formattedTime, `${name}: formatEventTime`);
    const parts = eventDateParts(stored, venueZone);
    assert.ok(parts, `${name}: eventDateParts`);
    assert.equal(parts.year, expected.localDate.slice(0, 4), `${name}: year`);
    assert.equal(parts.day.padStart(2, '0'), expected.localDate.slice(8, 10), `${name}: day`);

    // 3. Editor picker (`datetime-local.ts`) agrees 100% with the guest page.
    const pickerZone = pickerZoneFor(stored, venueZone);
    assert.equal(pickerZone, expected.zone, `${name}: pickerZoneFor`);
    assert.equal(toDateTimeLocal(stored, pickerZone), expected.datetimeLocal, `${name}: toDateTimeLocal`);
    assert.equal(
      pickerZoneLabel(pickerZone),
      isIndonesianZone(pickerZone) ? INDONESIAN_ZONES[pickerZone] : pickerZone,
      `${name}: pickerZoneLabel`,
    );

    // 4. Calendar `.ics` and Google Calendar link (`calendar.ts`) carry the exact UTC instant.
    assert.equal(icsDateTimeUtc(instant), expected.icsUtc, `${name}: icsDateTimeUtc`);
    const [calEvent] = calendarEventsFromConfig({
      slug: 'sari-budi',
      displayName: 'Sari & Budi',
      events: [{ id: 'ev-1', title: 'Ceremony', startAt: stored }],
    });
    assert.ok(calEvent, `${name}: calendar event created`);
    assert.equal(calEvent.start.getTime(), expected.utcInstantMs, `${name}: calendar start ms`);
    const ics = buildIcs([calEvent], new Date('2026-11-03T12:00:00Z'));
    assert.match(ics, new RegExp(`DTSTART:${expected.icsUtc}\\r\\n`), `${name}: ICS DTSTART`);
    const googleUrl = new URL(googleCalendarUrl(calEvent));
    assert.equal(googleUrl.searchParams.get('dates'), `${expected.icsUtc}/${expected.icsUtc}`, `${name}: Google Calendar`);

    // 5. Host Insights day bucketing (`localDate` and `reportingEdges`) brackets the exact instant in `expected.localDate`.
    assert.equal(localDate(instant, expected.zone), expected.localDate, `${name}: localDate`);
    const [dayStart, dayEnd] = reportingEdges(expected.localDate, 1, expected.zone).map(Date.parse);
    assert.ok(
      expected.utcInstantMs >= dayStart && expected.utcInstantMs < dayEnd,
      `${name}: instant ${stored} falls inside [${new Date(dayStart).toISOString()}, ${new Date(dayEnd).toISOString()})`,
    );
  }
});

test('AR-134: invalid timestamps return null or empty across all surfaces', () => {
  assert.ok(vectors.invalid.length >= 4);
  for (const raw of vectors.invalid) {
    assert.equal(formatEventDate(raw, 'WIT'), null, `formatEventDate(${JSON.stringify(raw)})`);
    assert.equal(formatEventTime(raw, 'WIT'), null, `formatEventTime(${JSON.stringify(raw)})`);
    assert.equal(eventDateParts(raw, 'WIT'), null, `eventDateParts(${JSON.stringify(raw)})`);
    assert.equal(toDateTimeLocal(raw, 'WIT'), '', `toDateTimeLocal(${JSON.stringify(raw)})`);
    assert.deepEqual(
      calendarEventsFromConfig({ slug: 'sari-budi', displayName: 'Sari & Budi', events: [{ title: 'Ceremony', startAt: raw }] }),
      [],
      `calendarEventsFromConfig(${JSON.stringify(raw)})`,
    );
  }
});

test('AR-134: Host Insights hostTimeZone vectors agree on report zone and local report day', () => {
  assert.ok(vectors.hostTimeZone.length >= 6);
  for (const vector of vectors.hostTimeZone) {
    const zone = hostTimeZone({
      eventOperations: vector.venueZone === null ? undefined : { timezone: vector.venueZone },
      events: vector.eventStarts.map((startAt) => ({ startAt })),
    });
    assert.equal(zone, vector.expectZone, `${vector.name}: hostTimeZone`);
    const validStart = vector.eventStarts.find((start) => !Number.isNaN(Date.parse(start)));
    assert.ok(validStart, `${vector.name}: has a valid event start`);
    const instant = new Date(validStart);
    assert.equal(localDate(instant, zone), vector.expectReportDay, `${vector.name}: localDate`);
    const [startEdge, endEdge] = reportingEdges(vector.expectReportDay, 1, zone).map(Date.parse);
    assert.ok(instant.getTime() >= startEdge && instant.getTime() < endEdge, `${vector.name}: reportingEdges`);
  }
});

test('AR-134: session 78 independent probe has zero disagreements across all 20 venue settings and all schema-valid offset classes', () => {
  const venues: (string | null)[] = [
    'WIT',
    ' wit ',
    'wita',
    'Asia/Ujung_Pandang',
    'asia/jakarta',
    'ASIA/JAYAPURA',
    'Asia/Calcutta',
    'Asia/Kolkata',
    'America/Buenos_Aires',
    'US/Eastern',
    'Europe/Kiev',
    'Etc/GMT-7',
    'CST',
    '-07:00',
    '+0700',
    'GMT',
    'utc',
    'Asia/Pontianak',
    '',
    null,
  ];
  const storedValues = [
    '2027-04-10T15:30:00Z',
    '2027-04-10T22:30:00+07:00',
    '2027-04-10T22:30:00+0700',
    '2027-04-10T23:30:00+08:00',
    '2027-04-11T00:30:00+09:00',
    '2027-04-10T16:59:00+00:00',
    '2027-12-31T23:30:00-03:30',
    '2026-11-21T08:00:00+05:30',
  ];

  const disagreements: string[] = [];
  for (const venue of venues) {
    for (const stored of storedValues) {
      const editorZone = pickerZoneFor(stored, venue);
      const guestZone = resolveEventZone(stored, venue);
      const editorLocal = toDateTimeLocal(stored, editorZone);
      const guestTime = formatEventTime(stored, venue);
      const guestParts = eventDateParts(stored, venue);

      if (editorZone !== guestZone) {
        disagreements.push(`zone mismatch (${JSON.stringify(venue)}, ${stored}): editor=${editorZone}, guest=${guestZone}`);
      }
      if (!guestTime || !guestParts) {
        disagreements.push(`unreadable guest format (${JSON.stringify(venue)}, ${stored})`);
        continue;
      }
      const [editorDate, editorClock] = editorLocal.split('T');
      const guestClock = guestTime.split(' ')[0];
      const expectedLocalDate = localDate(new Date(stored), guestZone);

      if (editorClock !== guestClock) {
        disagreements.push(`clock mismatch (${JSON.stringify(venue)}, ${stored}): editor=${editorClock}, guest=${guestClock}`);
      }
      if (editorDate !== expectedLocalDate) {
        disagreements.push(`date mismatch (${JSON.stringify(venue)}, ${stored}): editor=${editorDate}, localDate=${expectedLocalDate}`);
      }
      if (guestParts.year !== editorDate.slice(0, 4) || guestParts.day.padStart(2, '0') !== editorDate.slice(8, 10)) {
        disagreements.push(`parts mismatch (${JSON.stringify(venue)}, ${stored}): editor=${editorDate}, parts=${JSON.stringify(guestParts)}`);
      }
    }
  }

  assert.deepEqual(disagreements, [], `expected 0 disagreements across ${venues.length * storedValues.length} pairs`);
});

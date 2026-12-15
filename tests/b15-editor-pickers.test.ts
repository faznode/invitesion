// Step B.15, part 3 (docs/build/phases.md, B.15 item (2); CW-23, CW-29): the editor's two date fields are pickers.
// `events[].startAt` and `rsvp.deadline` were text boxes labelled "(ISO)" that a host had to fill with
// `2026-08-01T10:00:00+07:00` by hand. They are `datetime-local` pickers now, and three things must hold:
// 1. A picker works in the zone the stored value was saved in (WIB, WITA or WIT), so moving a WITA event's time does
//    not silently turn it into a WIB event; a value without an Indonesian offset, and an empty field, use the
//    invitation's zone (`eventOperations.timezone`), Asia/Jakarta when it names none.
// 2. What a picker emits is a value the strict schema accepts.
// 3. An emptied field never shows one thing and stores another. An event may have no start, and its array is replaced
//    whole, so an emptied start is removed for real. The save merge keeps every key a save leaves out, so an RSVP
//    deadline or guest limit sends an explicit `null` when emptied (AR-55), which deletes the key from stored config.
// Fictional data only.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import './support/render-guest-page';
import { DateTimeInput } from '../app/(customer)/dashboard/invitations/[id]/edit/editor-datetime';
import { fromDateTimeLocal, pickerZoneFor, pickerZoneLabel, toDateTimeLocal } from '../lib/invitation/datetime-local';
import { detailConfigSchema, mergeDetailConfig } from '../lib/invitation/detail-config';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const EDITOR = 'app/(customer)/dashboard/invitations/[id]/edit/editor.tsx';

const render = (props: { value?: string; zone?: string; note?: string; invalid?: boolean; label?: string }) =>
  renderToStaticMarkup(createElement(DateTimeInput, { label: props.label ?? 'Start time', value: props.value, zone: props.zone, note: props.note, invalid: props.invalid, onChange: () => {} }));

test('a picker works in the zone its stored value was saved in; without one, in the invitation\u2019s zone', () => {
  // The value's own Indonesian offset wins over the invitation's zone.
  assert.equal(pickerZoneFor('2026-08-01T10:00:00+08:00', 'Asia/Jakarta'), 'Asia/Makassar');
  assert.equal(pickerZoneFor('2026-08-01T10:00:00+09:00', undefined), 'Asia/Jayapura');
  assert.equal(pickerZoneFor('2026-08-01T10:00:00+07:00', 'Asia/Makassar'), 'Asia/Jakarta');
  // UTC, any other offset, and an empty or unreadable value name no Indonesian zone: the invitation's zone decides.
  assert.equal(pickerZoneFor('2026-08-01T03:00:00Z', 'Asia/Makassar'), 'Asia/Makassar');
  assert.equal(pickerZoneFor('2026-08-01T10:00:00+02:00', 'WITA'), 'Asia/Makassar');
  assert.equal(pickerZoneFor(undefined, 'Asia/Jayapura'), 'Asia/Jayapura');
  assert.equal(pickerZoneFor('', undefined), 'Asia/Jakarta');
  assert.equal(pickerZoneFor('tomorrow morning', 'Not/AZone'), 'Asia/Jakarta');

  assert.equal(pickerZoneLabel('Asia/Jakarta'), 'WIB');
  assert.equal(pickerZoneLabel('Asia/Makassar'), 'WITA');
  assert.equal(pickerZoneLabel('Asia/Jayapura'), 'WIT');
  assert.equal(pickerZoneLabel('Europe/Amsterdam'), 'Europe/Amsterdam');
});

test('moving a WITA event\u2019s time keeps it a WITA event, and the result is a value the schema accepts', () => {
  const stored = '2026-08-01T10:00:00+08:00';
  const zone = pickerZoneFor(stored, 'Asia/Jakarta');
  assert.equal(toDateTimeLocal(stored, zone), '2026-08-01T10:00', 'the host sees the time they saved, not 09:00');
  const moved = fromDateTimeLocal('2026-08-01T11:30', zone);
  assert.equal(moved, '2026-08-01T11:30:00+08:00');
  assert.equal(detailConfigSchema.partial().safeParse({ events: [{ id: 'e1', title: 'Resepsi', startAt: moved }] }).success, true);
  assert.equal(detailConfigSchema.partial().safeParse({ rsvp: { deadline: moved } }).success, true);
});

test('the field is a labelled datetime-local picker that shows the stored time and names its zone', () => {
  const wib = render({ value: '2026-08-01T10:00:00+07:00' });
  assert.match(wib, /<input [^>]*type="datetime-local"/);
  assert.match(wib, /value="2026-08-01T10:00"/);
  assert.match(wib, />Start time</);
  assert.match(wib, /\(WIB\)/);
  const id = wib.match(/<label for="([^"]+)"/)?.[1];
  assert.ok(id && wib.includes(`<input id="${id}"`), 'the label names the input');
  // The attributes, not the words: the input's class list names `aria-invalid:` as a style variant.
  assert.doesNotMatch(wib, / aria-describedby=| aria-invalid=/, 'a field with a readable value carries no note');

  // A WITA value on an invitation whose zone is Asia/Jakarta: the saved wall clock and its own zone.
  const wita = render({ value: '2026-08-01T10:00:00+08:00', zone: 'Asia/Jakarta' });
  assert.match(wita, /value="2026-08-01T10:00"/);
  assert.match(wita, /\(WITA\)/);
  // A UTC value reads in the invitation's zone.
  const utc = render({ value: '2026-08-01T03:00:00Z', zone: 'Asia/Jayapura' });
  assert.match(utc, /value="2026-08-01T12:00"/);
  assert.match(utc, /\(WIT\)/);
  // An empty field shows the zone a pick will be saved in.
  assert.match(render({ zone: 'WITA' }), /value=""[^>]*>|value=""/);
  assert.match(render({ zone: 'WITA' }), /\(WITA\)/);
});

test('a matching foreign venue keeps its name and both instances of a repeated hour remain editable', () => {
  assert.equal(pickerZoneFor('2027-07-01T09:10:00+09:00', 'Asia/Tokyo'), 'Asia/Tokyo');
  const second = render({ value: '2027-11-07T01:30:00-05:00', zone: 'America/New_York' });
  assert.match(second, /Start time occurs twice/);
  assert.match(second, /First \(UTC-04:00\)/);
  assert.match(second, /value="later" selected="">Second \(UTC-05:00\)/);
  assert.doesNotMatch(render({ value: '2027-11-07T02:30:00-05:00', zone: 'America/New_York' }), /occurs twice/);
});

test('an empty field carries a hint, or a problem where the save refuses it; an unreadable stored value says so itself', () => {
  // A field not filled in yet: a hint the input points at, and nothing marked invalid.
  const hint = render({ note: 'No time set.' });
  const hintId = hint.match(/aria-describedby="([^"]+)"/)?.[1];
  assert.ok(hintId, 'the input points at its note');
  assert.match(hint, new RegExp(`<p id="${hintId}"[^>]*>No time set\\.</p>`));
  assert.doesNotMatch(hint, / aria-invalid=/);

  // A field whose emptiness the save refuses: the same note is a problem.
  const refused = render({ note: 'Cannot clear yet.', invalid: true });
  assert.match(refused, />Cannot clear yet\.<\/p>/);
  assert.match(refused, /aria-invalid="true"/);
  // `invalid` describes the empty state only: with no note there is nothing to refuse, and a filled field is fine.
  assert.doesNotMatch(render({ invalid: true }), / aria-invalid=| aria-describedby=/);
  assert.doesNotMatch(render({ value: '2026-08-01T10:00:00+07:00', note: 'Cannot clear yet.', invalid: true }), / aria-invalid=|Cannot clear/);

  const unreadable = render({ value: '1 Agustus 2026 pukul 10' });
  assert.match(unreadable, /value=""/);
  assert.match(unreadable, /The saved time cannot be read\. Choose the time again\./);
  assert.match(unreadable, /aria-invalid="true"/);
});

test('an emptied RSVP deadline clears via explicit null while an omitted key stays preserved (AR-55)', () => {
  const stored = { rsvp: { enabled: true, deadline: '2026-07-01T23:59:00+07:00' } };
  const leftOut = mergeDetailConfig(stored, { rsvp: { enabled: true } }) as typeof stored;
  assert.equal(leftOut.rsvp.deadline, '2026-07-01T23:59:00+07:00', 'a save without the key still keeps the stored deadline');
  assert.equal(detailConfigSchema.partial().safeParse({ rsvp: { enabled: true, deadline: '' } }).success, false, 'an empty string deadline is still refused');
  assert.equal(detailConfigSchema.partial().safeParse({ rsvp: { enabled: true, deadline: null } }).success, true, 'explicit null clears the optional deadline');
  const cleared = mergeDetailConfig(stored, { rsvp: { enabled: true, deadline: null } }) as { rsvp: Record<string, unknown> };
  assert.equal('deadline' in cleared.rsvp, false, 'the cleared key is removed from the merged object');
});

test('an emptied start is removed for real: an event may have none, and a save replaces the events array whole', () => {
  assert.equal(detailConfigSchema.partial().safeParse({ events: [{ id: 'e1', title: 'New event' }] }).success, true, 'the start is optional');
  const stored = { events: [{ id: 'e1', title: 'Akad', startAt: '2026-08-01T10:00:00+07:00' }] };
  const emptied = mergeDetailConfig(stored, { events: [{ id: 'e1', title: 'Akad' }] }) as { events: { startAt?: string }[] };
  assert.equal(emptied.events[0].startAt, undefined, 'nothing of the old start is kept');
  // What the old text box sent when emptied was refused; the picker sends no key instead.
  assert.equal(detailConfigSchema.partial().safeParse({ events: [{ id: 'e1', title: 'Akad', startAt: '' }] }).success, false);
  assert.equal(fromDateTimeLocal('', 'Asia/Jakarta'), undefined);
});

test('the editor uses the picker for both fields, with the invitation\u2019s zone, and no raw ISO box is left', () => {
  const editor = source(EDITOR);
  assert.match(editor, /import \{ DateTimeInput \} from '\.\/editor-datetime';/);
  assert.doesNotMatch(editor, /\(ISO\)/, 'no field asks for an ISO string');
  assert.doesNotMatch(editor, /placeholder="2026-08-01T10:00:00\+07:00"/);

  // An event's start: an emptied picker sends none, which removes it; the empty field carries a hint, not a problem.
  assert.match(
    editor,
    /<DateTimeInput label="Start time" value=\{e\.startAt\} zone=\{zone\} note=\{e\.startAt\?undefined:START_EMPTY_NOTE\} onChange=\{\(x\?:string\)=>patch\('events',arr\.map\(\(a:any,j:number\)=>j===i\?\{\.\.\.a,startAt:x\}:a\)\)\}\/>/,
  );
  // AR-55: emptying the RSVP deadline or guest limit sends `null`, which removes the key on save.
  assert.match(
    editor,
    /<DateTimeInput label="RSVP deadline" value=\{v\.deadline\} zone=\{zone\} onChange=\{\(x\?:string\)=>patch\('rsvp',\{\.\.\.v,deadline:x\?\?null\}\)\}\/>/,
  );
  assert.match(
    editor,
    /<Input label="Max\. guests per RSVP" type="number" value=\{v\.maxGuestsPerRsvp\} onChange=\{\(x:string\)=>patch\('rsvp',\{\.\.\.v,maxGuestsPerRsvp:x\?Number\(x\):null\}\)\}\/>/,
  );
  // An event's end (ADR-O31: a guest page shows it, so the host sets it): optional, and an emptied picker removes it.
  assert.match(
    editor,
    /<DateTimeInput label="End time \(optional\)" value=\{e\.endAt\} zone=\{zone\} onChange=\{\(x\?:string\)=>patch\('events',arr\.map\(\(a:any,j:number\)=>j===i\?\{\.\.\.a,endAt:x\}:a\)\)\}\/>/,
  );
  // An end that is not after the start is told to the host on the event's card; both values are instants with an offset.
  assert.match(editor, /\{e\.startAt&&e\.endAt&&Date\.parse\(e\.endAt\)<=Date\.parse\(e\.startAt\)&&<p role="alert"[^>]*>The end time is not after the start time/);
  assert.match(editor, /const zone=section\('eventOperations'\)\.timezone;/, 'every picker reads the invitation\u2019s zone from the config the editor holds');
  assert.equal(editor.match(/<DateTimeInput /g)?.length, 3);

  const picker = source('app/(customer)/dashboard/invitations/[id]/edit/editor-datetime.tsx');
  assert.match(picker, /^'use client';/);
  assert.match(picker, /from '@\/lib\/invitation\/datetime-local'/, 'the conversion is the tested pair, not a second one');
  assert.doesNotMatch(picker, /new Date\(|toISOString|getTimezoneOffset/, 'the browser\u2019s own zone never enters the stored value');
});

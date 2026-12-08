// Step B.16, part 1 (docs/build/phases.md, B.16 item (3); CW-21, D-098): the roster can be narrowed to the guests an
// invitation was not yet marked as sent to (`Belum dikirim`: `guests.sent_at` is null) or to those it was
// (`Sudah dikirim`). Four things must hold:
// 1. `sent` is read from the address like the answer filter: `unsent` or `sent`, and anything else is no filter.
// 2. The filter composes: a guest is listed only when the answer, the sending state and the search all match.
// 3. One function builds every chip's address, so no chip drops another filter: `?rsvp=&sent=&q=`.
// 4. "Marked as sent" is the stored stamp and nothing else: a guest added a moment ago stands under `Belum dikirim`,
//    and stamping `sentAt` (what manual Mark as sent does, `tests/b15-mark-as-sent.test.ts`) moves the guest over.
// Fictional data only.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import './support/render-guest-page';
import { GuestFilters, SENT_FILTERS, filterGuests, guestFilterHref, readGuestFilter, sentCounts } from '../components/dashboard/guest-filters';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const ROSTER = 'app/(customer)/dashboard/invitations/[id]/guests/page.tsx';
const BASE = '/dashboard/invitations/7/guests';

type Row = { name: string; phone: string | null; category: string | null; rsvpStatus: string; sentAt: Date | null };
const stamp = new Date('2026-08-01T03:00:00Z');
const guest = (name: string, rsvpStatus: string, sentAt: Date | null, category: string | null = null): Row => ({ name, phone: null, category, rsvpStatus, sentAt });
const ROWS: Row[] = [
  guest('Budi Hartono', 'CONFIRMED', stamp, 'Keluarga'),
  guest('Sari Wulandari', 'CONFIRMED', null, 'Keluarga'),
  guest('Dewi Anggraini', 'PENDING', null, 'Kantor'),
  guest('Raka Pratama', 'PENDING', stamp, 'Kantor'),
  guest('Budi Santoso', 'DECLINED', null),
];
const names = (rows: { name: string }[]) => rows.map((row) => row.name);

test('`sent` is read from the address: unsent or sent, and anything else is no filter', () => {
  assert.deepEqual([...SENT_FILTERS], ['unsent', 'sent']);
  assert.equal(readGuestFilter({ sent: 'unsent' }).sent, 'unsent');
  assert.equal(readGuestFilter({ sent: 'sent' }).sent, 'sent');
  for (const value of [undefined, '', 'SENT', 'yes', 'null', 'unsent ']) assert.equal(readGuestFilter({ sent: value }).sent, null, String(value));
  // It is read beside the two filters the list already had, and changes neither.
  assert.deepEqual(readGuestFilter({ rsvp: 'CONFIRMED', sent: 'unsent', q: '  budi ' }), { rsvp: 'CONFIRMED', needle: 'budi', sent: 'unsent' });
  assert.deepEqual(readGuestFilter({ rsvp: 'nonsense', q: 'x' }), { rsvp: null, needle: 'x', sent: null });
});

test('the sending filter narrows by the stored stamp, and composes with the answer and the search', () => {
  assert.deepEqual(names(filterGuests(ROWS, null, '', 'unsent')), ['Sari Wulandari', 'Dewi Anggraini', 'Budi Santoso']);
  assert.deepEqual(names(filterGuests(ROWS, null, '', 'sent')), ['Budi Hartono', 'Raka Pratama']);
  assert.deepEqual(names(filterGuests(ROWS, null, '', null)), names(ROWS), 'no filter lists everyone');
  assert.deepEqual(names(filterGuests(ROWS, null, '')), names(ROWS), 'a caller that passes no sending filter is unchanged');
  assert.deepEqual(names(filterGuests(ROWS, 'CONFIRMED', '', 'unsent')), ['Sari Wulandari']);
  assert.deepEqual(names(filterGuests(ROWS, 'PENDING', '', 'sent')), ['Raka Pratama']);
  assert.deepEqual(names(filterGuests(ROWS, null, 'budi', 'unsent')), ['Budi Santoso']);
  assert.deepEqual(names(filterGuests(ROWS, 'CONFIRMED', 'keluarga', 'sent')), ['Budi Hartono']);
  assert.deepEqual(names(filterGuests(ROWS, 'DECLINED', 'budi', 'sent')), [], 'all three must match');
  // The two chips split the list: nobody is under both, nobody under neither.
  assert.equal(filterGuests(ROWS, null, '', 'unsent').length + filterGuests(ROWS, null, '', 'sent').length, ROWS.length);
});

test('the chips count the whole list, whatever else is filtered', () => {
  assert.deepEqual(sentCounts(ROWS), { unsent: 3, sent: 2 });
  assert.deepEqual(sentCounts([]), { unsent: 0, sent: 0 });
  assert.deepEqual(sentCounts([{ sentAt: undefined }, { sentAt: null }, {}]), { unsent: 3, sent: 0 }, 'a row without the stamp was not sent');
});

test('a guest added a moment ago stands under Belum dikirim, and the stamp Mark as sent writes moves the guest over', () => {
  const added = guest('Tamu Baru', 'PENDING', null);
  assert.deepEqual(names(filterGuests([added], null, '', 'unsent')), ['Tamu Baru']);
  assert.deepEqual(names(filterGuests([added], null, '', 'sent')), []);
  const marked = { ...added, sentAt: new Date('2026-08-02T03:00:00Z') };
  assert.deepEqual(names(filterGuests([marked], null, '', 'unsent')), []);
  assert.deepEqual(names(filterGuests([marked], null, '', 'sent')), ['Tamu Baru']);
  // Nothing but the stamp decides it: an opened invitation or an answer is not "sent" (D-098: nor is a copied link).
  const answered = { ...added, rsvpStatus: 'CONFIRMED', openedCount: 3 };
  assert.deepEqual(names(filterGuests([answered], null, '', 'sent')), []);
  assert.deepEqual(names(filterGuests([answered], null, '', 'unsent')), ['Tamu Baru']);
});

test('one function builds every chip address: rsvp, sent and q, with what the list was opened with', () => {
  assert.equal(guestFilterHref(BASE, {}, { rsvp: null, sent: null, q: '' }), BASE);
  assert.equal(guestFilterHref(BASE, {}, { rsvp: null, sent: 'unsent', q: '' }), `${BASE}?sent=unsent`);
  assert.equal(guestFilterHref(BASE, {}, { rsvp: 'CONFIRMED', sent: 'sent', q: 'budi & sari' }), `${BASE}?rsvp=CONFIRMED&sent=sent&q=budi+%26+sari`);
  assert.equal(guestFilterHref(BASE, { tab: 'x' }, { rsvp: 'MAYBE', sent: null, q: '' }), `${BASE}?tab=x&rsvp=MAYBE`);
  // What the function writes is what `readGuestFilter` reads back.
  const href = guestFilterHref(BASE, {}, { rsvp: 'PENDING', sent: 'unsent', q: 'kantor' });
  const read = new URL(href, 'https://invitesion.test').searchParams;
  assert.deepEqual(readGuestFilter({ rsvp: read.get('rsvp') ?? undefined, sent: read.get('sent') ?? undefined, q: read.get('q') ?? undefined }), { rsvp: 'PENDING', needle: 'kantor', sent: 'unsent' });
});

const render = (props: { active?: 'CONFIRMED' | null; sent?: 'unsent' | 'sent' | null; q?: string; en?: boolean; shown?: number }) =>
  renderToStaticMarkup(
    createElement(GuestFilters, {
      basePath: BASE,
      counts: { CONFIRMED: 2, MAYBE: 0, DECLINED: 1, PENDING: 2 },
      total: 5,
      active: props.active ?? null,
      q: props.q ?? '',
      shown: props.shown ?? 5,
      en: props.en ?? false,
      sent: props.sent ?? null,
      sentCounts: sentCounts(ROWS),
    }),
  );
const chip = (html: string, label: string) => html.match(new RegExp(`<a[^>]*>${label}<span[^>]*>\\d+</span></a>`))?.[0] ?? '';
const hrefOf = (anchor: string) => (anchor.match(/href="([^"]*)"/)?.[1] ?? '').replace(/&amp;/g, '&');

test('the list shows the two chips with their counts, and no chip drops another filter', () => {
  const plain = render({});
  assert.match(plain, /aria-label="Filter pengiriman"/);
  assert.equal(hrefOf(chip(plain, 'Belum dikirim')), `${BASE}?sent=unsent`);
  assert.equal(hrefOf(chip(plain, 'Sudah dikirim')), `${BASE}?sent=sent`);
  assert.match(chip(plain, 'Belum dikirim'), />3<\/span>/);
  assert.match(chip(plain, 'Sudah dikirim'), />2<\/span>/);
  assert.doesNotMatch(plain, /name="sent"/, 'no hidden field while the filter is off');
  assert.doesNotMatch(plain, /Menampilkan/);

  // With an answer chosen and a search typed, a sending chip keeps both; an answer chip keeps the sending filter.
  const narrowed = render({ active: 'CONFIRMED', sent: 'unsent', q: 'budi', shown: 1 });
  assert.equal(hrefOf(chip(narrowed, 'Sudah dikirim')), `${BASE}?rsvp=CONFIRMED&sent=sent&q=budi`);
  assert.equal(hrefOf(chip(narrowed, 'Semua')), `${BASE}?sent=unsent&q=budi`);
  // The chosen chip is marked, and choosing it again takes the filter off.
  assert.match(chip(narrowed, 'Belum dikirim'), /aria-current="true"/);
  assert.equal(hrefOf(chip(narrowed, 'Belum dikirim')), `${BASE}?rsvp=CONFIRMED&q=budi`);
  assert.doesNotMatch(chip(narrowed, 'Sudah dikirim'), /aria-current/);
  // The search form carries the sending filter, as it carries the answer.
  assert.match(narrowed, /<input type="hidden" name="sent" value="unsent"\/>/);
  assert.match(narrowed, /<input type="hidden" name="rsvp" value="CONFIRMED"\/>/);
  assert.match(narrowed, /Menampilkan 1 dari 5 tamu/);
  // The sending filter alone also says how many are shown.
  assert.match(render({ sent: 'sent', shown: 2 }), /Menampilkan 2 dari 5 tamu/);
  // English, for a host who reads it.
  const english = render({ en: true });
  assert.match(english, /aria-label="Filter by sending"/);
  assert.notEqual(chip(english, 'Not sent yet'), '');
  assert.notEqual(chip(english, 'Sent'), '');
});

test('the roster reads the filter, applies it and hands it to the chips', () => {
  const page = source(ROSTER);
  assert.match(page, /type Query=\{[^}]*\bsent\?:string[^}]*\}/, 'the address may carry sent');
  assert.match(page, /const \{rsvp:rsvpFilter,needle,sent:sentFilter\}=readGuestFilter\(q\);const visible=filterGuests\(rows,rsvpFilter,needle,sentFilter\);/);
  assert.match(page, /<GuestFilters [^>]*sent=\{sentFilter\} sentCounts=\{sentCounts\(rows\)\}[^>]*\/>/);
  // Manual Mark as sent is untouched: the filter reads the stamp, it never writes it.
  assert.match(page, /<Op id=\{id\} guest=\{g\.id\} value="sent" label=\{g\.sentAt\?'Kirim ulang':'Tandai dikirim'\}\/>/);
  // The search form is a GET to the list's own address; the module holds no action and no POST.
  const filters = source('components/dashboard/guest-filters.tsx');
  assert.doesNotMatch(filters, /'use server'|method="post"|formAction/i, 'the filters write nothing');
  assert.match(filters, /<form method="get" action=\{basePath\} role="search"/);
});

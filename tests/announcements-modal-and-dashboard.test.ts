// ADR-O40 (the owner's word, 2026-12-10): the pop-up is a modal, and the dashboard shows the announcements too, where
// a host closes them as they want.
//
// Session 37 built the pop-up as a card in the corner and showed nothing in the dashboard (D-126), and asked the owner
// about both. The owner chose the modal, and the dashboard. This file holds the two answers: the rule that lets a host
// close any strip, what the dashboard may show, and that the pop-up is the browser's modal dialog.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { openAnnouncement, type Announcement } from '../lib/announcements/rules';

const source = (file: string) => readFileSync(join(process.cwd(), file), 'utf8');
const at = new Date('2026-12-10T12:00:00Z');
const announcement = (over: Partial<Announcement>): Announcement => ({
  id: 1,
  version: 1,
  placement: 'strip',
  tone: 'info',
  title: null,
  message: 'A notice',
  cta: null,
  worlds: null,
  startsAt: null,
  endsAt: null,
  dismissible: true,
  ...over,
});

test('on the public site a pinned strip stays after a close; in the dashboard a host closes any strip', () => {
  const pinned = announcement({ id: 7, tone: 'urgent', dismissible: false });
  const everyOneWasClosed = () => true;
  assert.equal(openAnnouncement([pinned], 'strip', undefined, at, everyOneWasClosed)?.id, 7, 'the public site keeps a pinned strip');
  assert.equal(openAnnouncement([pinned], 'strip', undefined, at, everyOneWasClosed, true), null, 'the dashboard honours the close');
  assert.equal(openAnnouncement([pinned], 'strip', undefined, at, () => false, true)?.id, 7, 'before a close the dashboard shows it');
  const closable = announcement({ id: 8 });
  assert.equal(openAnnouncement([closable], 'strip', undefined, at, everyOneWasClosed), null, 'a closable one stays closed on both');
  assert.equal(openAnnouncement([closable], 'strip', undefined, at, everyOneWasClosed, true), null);
});

test('the dashboard shows what every public page shows, and nothing limited to occasion pages', () => {
  const everywhere = announcement({ id: 2 });
  const weddingsOnly = announcement({ id: 3, worlds: ['weddings'] });
  const popupEverywhere = announcement({ id: 4, placement: 'popup', title: 'An offer', tone: 'promotion' });
  assert.equal(openAnnouncement([weddingsOnly], 'strip', undefined, at, undefined, true), null);
  assert.equal(openAnnouncement([weddingsOnly, everywhere], 'strip', undefined, at, undefined, true)?.id, 2);
  assert.equal(openAnnouncement([weddingsOnly, everywhere, popupEverywhere], 'popup', undefined, at)?.id, 4);
});

test('the pop-up is the browser\u2019s modal dialog: focus moves into it, and every way of closing is one path', () => {
  const client = source('components/site/announcements.tsx');
  assert.match(client, /<dialog\s/, 'a dialog element');
  assert.doesNotMatch(client, /<aside/, 'the corner card of session 37 is gone');
  assert.match(client, /dialog\.showModal\(\)/, 'opened as a modal: the page behind it is inert and focus stays inside');
  assert.match(client, /aria-labelledby=\{titleId\}/);
  assert.match(client, /aria-describedby=\{bodyId\}/);
  assert.match(client, /dialogRef\.current\?\.close\(\);\s*close\(shown\);/, 'closing returns focus, then remembers the close');
  assert.match(client, /event\.preventDefault\(\);\s*dismiss\(\);/, 'Escape');
  assert.match(client, /if \(event\.target === event\.currentTarget\) dismiss\(\);/, 'a press on the dimmed page');
  assert.equal((client.match(/onClick=\{dismiss\}/g) ?? []).length, 3, 'the close button, the link and "Close"');
  assert.match(client, /root\.style\.overflow = 'hidden'/, 'the page behind does not scroll');
  assert.match(client, /data-lenis-prevent=""/, 'the smooth scroll leaves the modal alone');

  const css = source('components/site/announcements.module.css');
  assert.match(css, /\.modal::backdrop \{/, 'the page is dimmed');
  assert.match(css, /margin: auto;/, 'in the middle of the screen');
  assert.doesNotMatch(css, /\.popup\b/, 'no corner card is styled any more');
  assert.match(css, /:global\(\.dark\) \.modal\[data-surface='dashboard'\]/, 'the dashboard\u2019s dark mode');
  assert.match(css, /prefers-reduced-motion: reduce\) \{\s*\.modal, \.modal::backdrop \{ animation: none; \}/);
});

test('the dashboard\u2019s shell places the strip above the page and the modal beside it', () => {
  const shell = source('app/(customer)/dashboard/customer-shell.tsx');
  assert.match(
    shell,
    /<main inert=\{open\} className="min-w-0">\s*<DashboardAnnouncementStrip \/>\s*\{children\}\s*<\/main>\s*<AnnouncementPopup surface="dashboard" \/>/,
  );
  const client = source('components/site/announcements.tsx');
  assert.match(client, /useOpenAnnouncement\('strip', undefined, true\)/, 'a host closes a pinned strip too');
  const dashboardStrip = client.slice(client.indexOf('export function DashboardAnnouncementStrip'), client.indexOf('export function AnnouncementPopup'));
  assert.doesNotMatch(dashboardStrip, /shown\.dismissible/, 'its close button does not depend on the pin');
  const css = source('components/site/announcements.module.css');
  assert.match(css, /@media print \{\s*\.dashStrip \{ display: none; \}/, 'a printed dashboard page carries no announcement');
  assert.match(css, /@media print \{[^}]*\}\s*(?:\/\*[^*]*\*\/\s*)?\.modal \{ display: none; \}/, 'nor the pop-up over a printed guest list');
});

// ADR-O38 (owner, 2026-12-10): the admin console manages every announcement of the public site, and none is written in
// code. Two placements: the strip in the header area, for light information, and the pop-up card a visitor closes, for
// a discount or a new design. It replaces the list in code of D-124 (the thirty-sixth session).
//
// The rule is `lib/announcements/rules.ts`: the console's form, the public read and the browser share it. This file
// holds the rule, and reads the sources for what a unit cannot run: where the two placements sit, who may write, and
// that the public read only reads.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import {
  ANNOUNCEMENT_LIMITS,
  announcementOfRow,
  dismissalKey,
  instantOfWibInput,
  isOpen,
  openAnnouncement,
  parseAnnouncementInput,
  showsOn,
  stateOf,
  wibInputOf,
  type Announcement,
  type AnnouncementFields,
  type AnnouncementRow,
} from '../lib/announcements/rules';
import { WORLDS } from '../lib/catalog/worlds';

const worldIds = WORLDS.map((world) => world.id);
const source = (file: string) => readFileSync(join(process.cwd(), file), 'utf8');
const at = (iso: string) => new Date(iso);

const sample: Announcement = {
  id: 1,
  version: 1000,
  placement: 'strip',
  tone: 'info',
  title: null,
  message: 'A sample notice.',
  cta: null,
  worlds: null,
  startsAt: '2026-11-27T00:00:00.000Z',
  endsAt: '2026-11-30T00:00:00.000Z',
  dismissible: true,
};
const make = (over: Partial<Announcement>): Announcement => ({ ...sample, ...over });

const form: AnnouncementFields = { placement: 'strip', tone: 'info', message: 'A sample notice.', dismissible: 'on' };
const fault = (over: AnnouncementFields, worlds: string[] = []) => {
  const parsed = parseAnnouncementInput({ ...form, ...over }, worlds, worldIds);
  return parsed.ok ? null : parsed.error;
};

test('an announcement is open from its start and closed at its end; a missing bound does not limit it', () => {
  assert.equal(isOpen(sample, at('2026-11-26T23:59:59Z')), false);
  assert.equal(isOpen(sample, at('2026-11-27T00:00:00Z')), true);
  assert.equal(isOpen(sample, at('2026-11-29T23:59:59Z')), true);
  assert.equal(isOpen(sample, at('2026-11-30T00:00:00Z')), false);
  assert.equal(isOpen(make({ startsAt: null }), at('2020-01-01T00:00:00Z')), true, 'no start: from the moment it is published');
  assert.equal(isOpen(make({ endsAt: null }), at('2099-01-01T00:00:00Z')), true, 'no end: until it is switched off');
});

test('one that names occasion worlds shows on those pages only; one without shows everywhere (D-123)', () => {
  const business = make({ worlds: ['business-organizations'] });
  assert.equal(showsOn(business, 'business-organizations'), true);
  assert.equal(showsOn(business, 'weddings'), false, 'a wedding visitor is not shown a business offer');
  assert.equal(showsOn(business, undefined), false, 'nor is the homepage');
  assert.equal(showsOn(sample, 'weddings'), true);
  assert.equal(showsOn(sample, undefined), true);
});

test('a placement shows one announcement: an urgent notice first, then the one that opened last', () => {
  const now = at('2026-11-28T12:00:00Z');
  const older = make({ id: 1, startsAt: '2026-11-27T00:00:00.000Z' });
  const newer = make({ id: 2, startsAt: '2026-11-28T00:00:00.000Z' });
  const urgent = make({ id: 3, tone: 'urgent', startsAt: '2026-11-27T06:00:00.000Z' });
  const popup = make({ id: 4, placement: 'popup', title: 'A sample title' });
  const future = make({ id: 5, startsAt: '2026-11-29T00:00:00.000Z' });
  assert.equal(openAnnouncement([older, newer, popup, future], 'strip', undefined, now)?.id, 2, 'the one that opened last');
  assert.equal(openAnnouncement([older, newer, urgent, popup], 'strip', undefined, now)?.id, 3, 'an urgent notice before a newer one');
  assert.equal(openAnnouncement([older, newer, urgent, popup], 'popup', undefined, now)?.id, 4, 'each placement picks among its own');
  assert.equal(openAnnouncement([future], 'strip', undefined, now), null, 'one that has not started is not shown');
  assert.equal(openAnnouncement([], 'popup', 'weddings', now), null, 'an empty list shows nothing: no strip, no pop-up');
});

test('a closed announcement is left out, a pinned one is not, and new words are shown again', () => {
  const now = at('2026-11-28T12:00:00Z');
  const closedKeys = new Set([dismissalKey(sample)]);
  const closed = (announcement: Announcement) => closedKeys.has(dismissalKey(announcement));
  assert.equal(openAnnouncement([sample], 'strip', undefined, now, closed), null, 'closed once, it stays closed');
  assert.equal(openAnnouncement([make({ dismissible: false })], 'strip', undefined, now, closed)?.id, 1, 'a pinned notice cannot be closed away');
  assert.equal(openAnnouncement([make({ version: 2000 })], 'strip', undefined, now, closed)?.id, 1, 'edited words are a new version');
  assert.notEqual(dismissalKey(sample), dismissalKey(make({ version: 2000 })));
});

test('the console form: every fault is named', () => {
  assert.equal(fault({}), null, 'the sample form is whole');
  assert.equal(fault({ placement: 'footer' }), 'placement');
  assert.equal(fault({ tone: 'loud' }), 'tone');
  assert.equal(fault({ message: '   ' }), 'message');
  assert.equal(fault({ message: 'x'.repeat(ANNOUNCEMENT_LIMITS.stripMessage + 1) }), 'message_long');
  assert.equal(fault({ placement: 'popup', title: 'T', message: 'x'.repeat(ANNOUNCEMENT_LIMITS.stripMessage + 1) }), null, 'a pop-up holds a longer message');
  assert.equal(fault({ placement: 'popup', title: 'T', message: 'x'.repeat(ANNOUNCEMENT_LIMITS.popupMessage + 1) }), 'message_long');
  assert.equal(fault({ title: 'x'.repeat(ANNOUNCEMENT_LIMITS.title + 1) }), 'title_long');
  assert.equal(fault({ ctaLabel: 'See the designs' }), 'link', 'a label without a path');
  assert.equal(fault({ ctaHref: '/templates' }), 'link', 'a path without a label');
  assert.equal(fault({ ctaLabel: 'x'.repeat(ANNOUNCEMENT_LIMITS.linkLabel + 1), ctaHref: '/templates' }), 'link_long');
  for (const href of ['//elsewhere.example', 'https://elsewhere.example', 'javascript:alert(1)', 'templates', '/a b', '/a\\b']) {
    assert.equal(fault({ ctaLabel: 'Go', ctaHref: href }), 'link_path', `${href} is not a path of this site`);
  }
  assert.equal(fault({ ctaLabel: 'See the designs', ctaHref: '/templates?style=floral' }), null);
  assert.equal(fault({}, ['holidays']), 'worlds');
  assert.equal(fault({}, ['business-organizations']), null);
  assert.equal(fault({ startsAt: '2026-11-27' }), 'window_format');
  assert.equal(fault({ endsAt: 'tomorrow' }), 'window_format');
  assert.equal(fault({ startsAt: '2026-11-27T10:00', endsAt: '2026-11-27T10:00' }), 'window');
  assert.equal(fault({ startsAt: '2026-11-27T10:00', endsAt: '2026-11-27T10:01' }), null);
});

test('the console form: a pop-up needs a title and can always be closed; a strip has no title and can be pinned', () => {
  assert.equal(fault({ placement: 'popup' }), 'title');
  const popup = parseAnnouncementInput({ placement: 'popup', tone: 'promotion', title: '  A  sample   title ', message: 'Words.' }, [], worldIds);
  assert.ok(popup.ok);
  assert.equal(popup.value.title, 'A sample title');
  assert.equal(popup.value.dismissible, true, 'a visitor can always close a pop-up, whatever the form says');
  const strip = parseAnnouncementInput({ placement: 'strip', tone: 'urgent', title: 'ignored', message: 'Words.' }, ['weddings', 'weddings'], worldIds);
  assert.ok(strip.ok);
  assert.equal(strip.value.title, null);
  assert.equal(strip.value.dismissible, false, 'an unticked box pins the strip');
  assert.deepEqual(strip.value.worlds, ['weddings']);
  const everywhere = parseAnnouncementInput(form, [], worldIds);
  assert.ok(everywhere.ok);
  assert.equal(everywhere.value.worlds, null, 'no box ticked: every public page');
  assert.equal(everywhere.value.startsAt, null);
  assert.equal(everywhere.value.endsAt, null);
});

test('the console reads a date and time as WIB, and fills its form with the same', () => {
  const instant = instantOfWibInput('2026-11-27T00:00');
  assert.equal(instant?.toISOString(), '2026-11-26T17:00:00.000Z');
  assert.equal(wibInputOf(at('2026-11-26T17:00:00.000Z')), '2026-11-27T00:00');
  assert.equal(instantOfWibInput('2026-11-27T00:00:00Z'), null);
  assert.equal(instantOfWibInput('2026-13-40T00:00'), null);
});

test('what a visitor receives for a stored row; a row this code does not know is left out', () => {
  const row: AnnouncementRow = {
    id: 7,
    placement: 'popup',
    tone: 'release',
    title: 'A sample title',
    message: 'Words.',
    ctaLabel: 'See it',
    ctaHref: '/templates',
    worlds: [],
    startsAt: null,
    endsAt: at('2026-12-01T00:00:00.000Z'),
    dismissible: false,
    updatedAt: at('2026-11-20T00:00:00.000Z'),
  };
  assert.deepEqual(announcementOfRow(row), {
    id: 7,
    version: at('2026-11-20T00:00:00.000Z').getTime(),
    placement: 'popup',
    tone: 'release',
    title: 'A sample title',
    message: 'Words.',
    cta: { label: 'See it', href: '/templates' },
    worlds: null,
    startsAt: null,
    endsAt: '2026-12-01T00:00:00.000Z',
    dismissible: true,
  });
  assert.equal(announcementOfRow({ ...row, placement: 'footer' }), null);
  assert.equal(announcementOfRow({ ...row, tone: 'loud' }), null);
  assert.equal(announcementOfRow({ ...row, ctaHref: 'https://elsewhere.example' })?.cta, null, 'a stored link that leaves the site is not handed out');
});

test("the console's list names each row's state", () => {
  const now = at('2026-11-28T00:00:00Z');
  assert.equal(stateOf({ active: false, startsAt: null, endsAt: null }, now), 'off');
  assert.equal(stateOf({ active: true, startsAt: null, endsAt: null }, now), 'live');
  assert.equal(stateOf({ active: true, startsAt: at('2026-11-29T00:00:00Z'), endsAt: null }, now), 'scheduled');
  assert.equal(stateOf({ active: true, startsAt: null, endsAt: at('2026-11-28T00:00:00Z') }, now), 'ended');
  assert.equal(stateOf({ active: false, startsAt: null, endsAt: at('2026-11-27T00:00:00Z') }, now), 'ended');
});

function filesUnder(dir: string): string[] {
  return readdirSync(join(process.cwd(), dir), { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`;
    return entry.isDirectory() ? filesUnder(path) : /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

test('nothing a visitor reads is written in code, and the public site and the dashboard carry the announcements', () => {
  assert.equal(existsSync(join(process.cwd(), 'lib/marketing/promotions.ts')), false, 'the list in code of D-124 is gone');
  assert.equal(existsSync(join(process.cwd(), 'components/site/promo-banner.tsx')), false);

  const shell = source('components/site/site-shell.tsx');
  assert.match(shell, /banner=\{<AnnouncementStrip world=\{world\} \/>\}/, 'the strip is the header\u2019s first row');
  assert.match(shell, /<AnnouncementPopup world=\{world\} \/>/, 'the pop-up belongs to the same shell');
  const header = source('components/site/site-header.tsx');
  assert.match(header, /style=\{\{ viewTransitionName: 'site-header' \}\}\s*>\s*\{banner\}\s*<div className=\{`\$\{s\.wrap\} \$\{h\.bar\}`\}>/);

  const importers = [...filesUnder('app'), ...filesUnder('components')].filter((file) => /from '(?:@\/components\/site|\.)\/announcements'/.test(source(file)));
  // ADR-O40 (the owner's word, 2026-12-10): the dashboard shows the announcements too. A guest's page, the console,
  // the preview and the wizard carry none.
  assert.deepEqual(
    [...importers].sort(),
    ['app/(customer)/dashboard/customer-shell.tsx', 'components/site/site-shell.tsx'],
    'the public site\u2019s shell and the dashboard\u2019s shell are the two places an announcement is shown',
  );
  for (const dir of ['app/(customer)', 'app/(admin)', 'app/i', 'app/preview', 'app/create']) {
    const carriers = filesUnder(dir).filter((file) => /site-shell/.test(source(file)));
    assert.deepEqual(carriers, [], `${dir}: none of these is built on the public site\u2019s shell`);
  }

  const client = source('components/site/announcements.tsx');
  assert.match(client, /fetch\('\/api\/announcements', \{ credentials: 'omit' \}\)/, 'the browser asks the published list');
  assert.match(client, /openAnnouncement\(published, placement, world, new Date\(now\), wasClosed, everyOneCloses\)/);
  assert.equal((client.match(/aria-label="Close this announcement"/g) ?? []).length, 3, 'the strip, the dashboard\u2019s strip and the modal each have a named close button');
  assert.match(client, /onCancel=\{\(event\) => \{/, 'Escape closes the pop-up through the same path as its buttons');
});

test("the public read only reads, and each of the console's actions checks the admin first", () => {
  const route = source('app/api/announcements/route.ts');
  assert.deepEqual(route.match(/export async function (\w+)/g), ['export async function GET']);
  assert.match(route, /await publicAnnouncements\(\)/);
  assert.doesNotMatch(route, /request|searchParams|cookies\(|headers\(/, 'it takes no input');
  assert.match(route, /'Cache-Control': 'public, max-age=0, s-maxage=60'/, 'a browser asks again at every page load');
  assert.doesNotMatch(route, /'Cache-Control': '[^']*stale-while-revalidate/, 'a browser would show the old answer first: seen with an urgent notice');

  const store = source('lib/announcements/store.ts');
  assert.match(store, /eq\(siteAnnouncements\.active, true\)/, 'only published rows leave the store for a visitor');
  assert.match(store, /\.values\(\{ \.\.\.input, createdBy: adminUserId \}\)/, 'a new row takes the column\u2019s default: switched off');

  const actions = source('app/(admin)/admin/[entry]/(console)/announcements/actions.ts');
  const exported = actions.match(/export async function \w+Action/g) ?? [];
  assert.equal(exported.length, 3);
  assert.equal((actions.match(/assertAuthorizedAdmin\(await getUser\(\)\)/g) ?? []).length, exported.length, 'one admin check per action');
  const page = source('app/(admin)/admin/[entry]/(console)/announcements/page.tsx');
  assert.match(page, /assertAuthorizedAdmin\(await getUser\(\)\);\s*const feedback/);
});

// G-018 (I-31): the guest page speaks one language per invitation. English is the one set of words written in the
// repository (ADR-O25; the owner's word of 2026-12-09); a translation the owner's system produces is registered in
// `GUEST_COPY`, and only then do the invitations that chose it speak it, on every layout. Until then, and with
// `FLAG_GUEST_LANGUAGE=off`, every page speaks English. Host words are never translated. Fictional data only.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
// First: the harness installs the `server-only` and POSTGRES_URL stand-ins the renderer needs at import time.
import { fixtureGuest, fixtureInvitation, LAYOUTS, renderGuestPage, withFamily } from './support/render-guest-page';
import { GuestLanguageChoice } from '../app/(customer)/dashboard/invitations/[id]/edit/editor-language';
import { familyReviewInvitations } from '../scripts/seed-family-review';
import { RENDER_CAPABILITIES, storedOnlyNotice } from '../lib/invitation/content-contract';
import type { DetailConfig } from '../lib/invitation/detail-config';
import { FAMILY_IDS } from '../lib/invitation/families';
import { GUEST_COPY, guestCopy, guestLanguageOf, guestPageLanguage, type GuestCopy } from '../lib/invitation/guest-copy';
import { GUEST_ROUTE_HEADER, guestRouteHeaderOf, parseGuestRoute } from '../lib/invitation/guest-route';
import { invitationDisplayName } from '../lib/invitation/headline';
import { invitationShareMetadata, previewImageModel, previewImageVersion } from '../lib/invitation/preview-image';
import { catalogDefaultConfig } from '../lib/invitation/template-defaults';
import { templateEventTypes } from '../lib/invitation/template-event-types';
import { invitationTemplates } from '../lib/invitation/templates';
import { EMPTY_TRIAL_INPUT, initialDraftConfig } from '../lib/invitation/trial';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
const has = (html: string, text: string) => html.includes(escapeHtml(text));
const strings = (value: unknown): string[] =>
  typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];
const withLanguage = (config: DetailConfig, language?: string): DetailConfig => ({ ...config, settings: { ...config.settings, language: language as 'id' | 'en' | undefined } });

/** Runs `render` with FLAG_GUEST_LANGUAGE set as given, restoring the environment afterwards. */
function withFlag<T>(value: string | undefined, render: () => T): T {
  const before = process.env.FLAG_GUEST_LANGUAGE;
  if (value === undefined) delete process.env.FLAG_GUEST_LANGUAGE;
  else process.env.FLAG_GUEST_LANGUAGE = value;
  try {
    return render();
  } finally {
    if (before === undefined) delete process.env.FLAG_GUEST_LANGUAGE;
    else process.env.FLAG_GUEST_LANGUAGE = before;
  }
}

/** Every leaf of a dictionary with functions called on fixed sample arguments, keyed by path. */
const SAMPLE_ARGS: Record<string, unknown[]> = {
  'retryIn': [5],
  'rsvp.deadlinePassed': ['Senin, 1 Desember 2026'],
  'rsvp.condition': ['Coming together?', ['Yes', 'Maybe']],
  'gallery.swipe': [5],
  'people.photoOf': ['Laras'],
  'people.parentsLine': ['daughter', 'Mr Example & Ms Sample', 2],
  'profile.childNumber': [2],
  'profile.bornAt': ['Makassar', '08.15'],
  'profile.atTime': ['08.15'],
  'profile.years': [7],
  'corporate.logoOf': ['PT Sample'],
  'provenance': ['Example source', 'Pemeriksa', '2026-11-01'],
  'pass.qrAlt': ['Budi Hartono'],
};
function leaves(copy: unknown, path = ''): [string, string][] {
  if (typeof copy === 'string') return [[path, copy]];
  if (typeof copy === 'function') return [[path, String((copy as (...args: unknown[]) => unknown)(...(SAMPLE_ARGS[path] ?? [])))]];
  if (Array.isArray(copy)) return copy.flatMap((value, index) => leaves(value, `${path}[${index}]`));
  if (copy && typeof copy === 'object') return Object.entries(copy).flatMap(([key, value]) => leaves(value, path ? `${path}.${key}` : key));
  return [];
}

const INDONESIAN_WORDS = /\b(dan|yang|untuk|dari|dengan|tidak|sudah|belum|kamu|anda|undangan|acara|tamu|silakan|mohon|hadir|kirim|lihat|simpan|unduh|tutup|buka|ucapan|kado|hadiah|galeri|foto|pukul|tahun|anak|lahir|putra|putri|ke-)\b/i;

test('G-018: English is the one set written here, and a registered language must have its keys, shapes and arities', () => {
  const walk = (source: unknown, other: unknown, path: string): string[] => {
    if (typeof source !== typeof other) return [`${path}: ${typeof source} vs ${typeof other}`];
    if (typeof source === 'function') return (source as () => unknown).length === (other as () => unknown).length ? [] : [`${path}: arity`];
    if (Array.isArray(source) || Array.isArray(other)) return Array.isArray(source) && Array.isArray(other) && source.length === other.length ? [] : [`${path}: tuple length`];
    if (source && typeof source === 'object') {
      const keys = new Set([...Object.keys(source), ...Object.keys(other as object)]);
      return [...keys].flatMap((key) =>
        key in (source as object) && key in (other as object)
          ? walk((source as Record<string, unknown>)[key], (other as Record<string, unknown>)[key], path ? `${path}.${key}` : key)
          : [`${path ? `${path}.` : ''}${key}: missing in ${key in (source as object) ? 'the translation' : 'the source'}`],
      );
    }
    return [];
  };
  // ADR-O25: the repository carries the English set alone; the owner's translation system registers every other one.
  assert.deepEqual(Object.keys(GUEST_COPY), ['en']);
  for (const [language, copy] of Object.entries(GUEST_COPY)) assert.deepEqual(walk(GUEST_COPY.en, copy, ''), [], language);
  // The comparison reports what a translation leaves out or reshapes, so a registered set cannot drift unseen.
  const withoutOne: Record<string, unknown> = { ...GUEST_COPY.en };
  delete withoutOne.invitation;
  assert.deepEqual(walk(GUEST_COPY.en, withoutOne, ''), ['invitation: missing in the translation']);
  assert.deepEqual(walk(GUEST_COPY.en, { ...GUEST_COPY.en, retryIn: 'text' }, ''), ['retryIn: function vs string']);
  assert.deepEqual(walk(GUEST_COPY.en, { ...GUEST_COPY.en, retryIn: () => 'text' }, ''), ['retryIn: arity']);
  assert.ok(leaves(GUEST_COPY.en).length > 200, 'the dictionary covers the guest page, not a sample of it');
});

test('G-018: no Indonesian is left in the English set', () => {
  const indonesian = leaves(GUEST_COPY.en).filter(([path, text]) => INDONESIAN_WORDS.test(text) && !(path === 'people.parentsLine' || path.startsWith('rsvp.condition') || path === 'rsvp.deadlinePassed' || path === 'provenance'));
  assert.deepEqual(indonesian, []);
  // Functions that wrap host words keep them verbatim and translate only their own frame.
  assert.equal(GUEST_COPY.en.people.parentsLine('daughter', 'Mr Example & Ms Sample', 2), 'Second daughter of Mr Example & Ms Sample');
  assert.equal(GUEST_COPY.en.people.parentsLine('son', 'Mr Example & Ms Sample', 12), '12th son of Mr Example & Ms Sample');
  assert.equal(GUEST_COPY.en.people.parentsLine('son', 'Son of Mr Example', 1), 'Son of Mr Example');
  assert.equal(GUEST_COPY.en.rsvp.condition('Coming together?', ['Yes']), 'Answer if your answer to “Coming together?” is “Yes”.');
  assert.equal(GUEST_COPY.en.retryIn(1), 'Please try again in 1 minute.');
});

test('G-018: one resolver decides every guest surface; a page speaks English until its language is registered', () => {
  // The flag is off unless it is turned on (ADR-O33), so an unset environment reads as off.
  const on = { FLAG_GUEST_LANGUAGE: 'on' };
  const off = { FLAG_GUEST_LANGUAGE: 'off' };
  const unset = {};
  // No translation is registered (ADR-O25), so every stored choice resolves to the source language, on every layout:
  // the design families, the classic layout (no family) and a retired family id alike.
  for (const familyId of [...FAMILY_IDS, undefined, 'retired-family']) {
    for (const language of ['en', 'id', 'fr', undefined]) {
      const config = { ...(familyId ? { theme: { familyId } } : {}), settings: language ? { language } : {} };
      for (const env of [on, off]) assert.equal(guestPageLanguage(config, env), 'en', `${familyId ?? 'classic'}: ${language ?? 'unset'}`);
    }
  }
  assert.equal(guestPageLanguage(null, on), 'en');
  for (const language of ['en', 'id', 'fr', undefined, null]) assert.equal(guestLanguageOf(language, on), 'en', String(language));
  // The day a translation is registered, the invitations that chose it speak it and the others keep English; unknown
  // and unset stay English, and the flag's rollback returns every page to the source language.
  const registry: Partial<Record<'id' | 'en', GuestCopy>> = GUEST_COPY;
  registry.id = GUEST_COPY.en;
  try {
    assert.equal(guestLanguageOf('id', on), 'id');
    assert.equal(guestLanguageOf('id', unset), 'en', 'off by default: a registered language is not spoken until the flag is on');
    assert.equal(guestLanguageOf('en', on), 'en');
    assert.equal(guestLanguageOf('fr', on), 'en');
    assert.equal(guestLanguageOf(undefined, on), 'en');
    assert.equal(guestLanguageOf('id', off), 'en');
    assert.equal(guestPageLanguage({ settings: { language: 'id' } }, on), 'id', 'the classic layout follows the same rule');
    assert.equal(guestPageLanguage({ theme: { familyId: FAMILY_IDS[0] }, settings: { language: 'id' } }, on), 'id');
    assert.equal(guestPageLanguage({ theme: { familyId: FAMILY_IDS[0] }, settings: { language: 'id' } }, off), 'en');
  } finally {
    delete registry.id;
  }
  assert.deepEqual(Object.keys(GUEST_COPY), ['en']);
  // Every guest surface asks the same resolver.
  for (const file of [
    'components/invitation/public-renderer.tsx',
    'lib/invitation/guest-document-language.ts',
    'lib/invitation/preview-image.ts',
    'app/i/[slug]/page.tsx',
    'app/i/[slug]/[guestSlug]/page.tsx',
    'app/i/[slug]/[guestSlug]/pass/page.tsx',
    'app/i/[slug]/og.png/route.tsx',
    'app/i/[slug]/calendar.ics/route.ts',
  ]) {
    assert.match(source(file), /guestPageLanguage\(/, file);
    assert.doesNotMatch(source(file), /guestLanguageOf\(/, `${file} never resolves the language without the layout`);
  }
});

const reviewRows = familyReviewInvitations({ programme: true, newInvitations: true, ceremony: true, profiles: true, questions: true, musicUrl: 'https://audio.example.com/nada.mp3' });
const row = (slug: string) => {
  const found = reviewRows.find((candidate) => candidate.slug === slug);
  assert.ok(found, slug);
  return found;
};
const KEY = '0f0e0d0c-0b0a-4908-8706-050403020100';
function memorialConfig(): DetailConfig {
  const template = invitationTemplates.find((candidate) => candidate.slug === 'doa-khusyuk')!;
  const trial = { input: { ...EMPTY_TRIAL_INPUT, first: 'The late Mr Example', date: '2026-12-03', time: '19:30' }, key: KEY };
  const { config } = initialDraftConfig(catalogDefaultConfig(template), templateEventTypes[template.category], trial, {});
  // The family's own words, so the remembrance section (full name, family, message) renders.
  return {
    ...config,
    ceremonyProfile: { ...config.ceremonyProfile, honoureeName: 'The late Mr Example Sample', parents: 'Example Extended Family', ceremonyNote: 'Please remember him in your prayers.' },
  };
}

test('G-018: until a translation is registered, every stored language and the rollback render one page, in English, on every layout', (t) => {
  // One clock for every render: the countdown prints the seconds left, which would differ between two renders otherwise.
  t.mock.method(Date, 'now', () => Date.parse('2026-11-11T06:00:00Z'));
  const configs: [string, string, DetailConfig][] = [
    ['wedding', 'wedding', row('review-gapura-full').config],
    ['corporate', 'corporate', row('review-gapura-programme').config],
    ['aqiqah', 'aqiqah', row('review-gapura-aqiqah').config],
    ['memorial', 'tasyakuran', memorialConfig()],
  ];
  for (const { label, familyId } of LAYOUTS) {
    for (const [content, eventType, stored] of configs) {
      const invitation = fixtureInvitation({ eventType });
      const page = (language?: string, flag?: string) =>
        withFlag(flag, () => renderGuestPage({ config: withLanguage(withFamily(stored, familyId), language), invitation, guest: fixtureGuest() }));
      const unset = page(undefined);
      assert.equal(page('en'), unset, `${label}/${content}: explicit English`);
      assert.equal(page('id'), unset, `${label}/${content}: Indonesian is stored but not registered, so the page speaks the source language`);
      assert.equal(page('en', 'off'), unset, `${label}/${content}: flag off`);
      assert.equal(page('id', 'off'), unset, `${label}/${content}: flag off, Indonesian stored`);
      // A family names its language on the page; the classic layout's markup is frozen (D-041) and relies on the document's.
      if (familyId) assert.match(unset, /<main lang="en"/, `${label}/${content}: the page names its language`);
      else assert.doesNotMatch(unset, / lang="/, `${label}/${content}: the classic layout adds no lang attribute`);
    }
  }
});

test('G-018: every family renders its own words, dates and labels in English, wedding and non-wedding alike', () => {
  const cases: [string, string, DetailConfig][] = [
    ['wedding', 'wedding', row('review-gapura-full').config],
    ['birthday', 'birthday', row('review-gapura-birthday').config],
    ['aqiqah', 'aqiqah', row('review-gapura-aqiqah').config],
    ['khitanan', 'khitanan', row('review-gapura-khitanan').config],
    ['tasyakuran', 'tasyakuran', row('review-gapura-tasyakuran').config],
    ['corporate', 'corporate', row('review-gapura-programme').config],
    ['questions', 'wedding', row('review-gapura-questions').config],
    ['music', 'wedding', row('review-gapura-music').config],
  ];
  for (const familyId of FAMILY_IDS) {
    for (const [content, eventType, stored] of cases) {
      const config = withLanguage(withFamily(stored, familyId), 'en');
      const html = renderGuestPage({ config, invitation: fixtureInvitation({ eventType }), guest: fixtureGuest(), guestPassHref: '/i/budi-sari/budi-hartono/pass' });
      const key = `${familyId}/${content}`;
      assert.match(html, /<main lang="en"/, `${key}: the layout marks its English root`);
      // The case above holds that the product's own words carry no Indonesian. The comparison of the rendered page against
      // a second set of words went with that set (the owner's word of 2026-12-09).
    }
    const wedding = renderGuestPage({ config: withLanguage(withFamily(row('review-gapura-full').config, familyId), 'en'), invitation: fixtureInvitation(), guest: fixtureGuest() });
    // Each family greets the guest in its own voice: Riang says "For", the others "Dear".
    const greeting = familyId === 'riang' ? GUEST_COPY.en.forYou : GUEST_COPY.en.dear;
    for (const text of [greeting, GUEST_COPY.en.sections.rsvp, GUEST_COPY.en.rsvp.yes, GUEST_COPY.en.wishes.submit, GUEST_COPY.en.calendarGoogle]) {
      assert.ok(has(wedding, text), `${familyId}: "${text}"`);
    }
  }
});

test('G-018: dates read in English while the event keeps its own day and zone label', () => {
  const config: DetailConfig = {
    couple: { bride: { nickName: 'Sari' }, groom: { nickName: 'Budi' } },
    events: [{ id: 'ev-g018a', title: 'Akad Nikah', startAt: '2026-12-28T00:30:00+08:00', endAt: '2026-12-28T01:30:00+08:00', venueName: 'Example Building' }],
    settings: { language: 'en' },
  };
  for (const familyId of FAMILY_IDS) {
    const html = renderGuestPage({ config: withFamily(config, familyId) });
    assert.ok(html.includes('Monday, 28 December 2026'), `${familyId}: the event's own day in English`);
    assert.ok(html.includes('00:30 WITA'), `${familyId}: the event's zone label`);
    assert.ok(has(html, 'Akad Nikah') && has(html, 'Example Building'), `${familyId}: host words untouched`);
    assert.doesNotMatch(html, /Desember|Senin|WIB/, `${familyId}: no Indonesian date and no server-zone label`);
  }
});

test('G-018: a memorial stays sober in English and never borrows a celebration word', () => {
  const memorial = withLanguage(memorialConfig(), 'en');
  assert.ok(memorial.theme?.familyId, 'a memorial starts on a family (F-02)');
  for (const familyId of FAMILY_IDS) {
    const config = withFamily(memorial, familyId);
    const html = renderGuestPage({ config, invitation: fixtureInvitation({ eventType: 'tasyakuran' }), guest: fixtureGuest() });
    assert.ok(has(html, GUEST_COPY.en.memorial.heading), `${familyId}: "${GUEST_COPY.en.memorial.heading}"`);
    assert.ok(has(html, 'The late Mr Example'), `${familyId}: the name as the family wrote it`);
    const hostText = strings(config).join('\n');
    const words = (html.replace(/<[^>]+>/g, ' ').match(/\b(thanksgiving|celebrat\w*|party|happy|joy\w*)\b/gi) ?? []).filter((word) => !hostText.toLowerCase().includes(word.toLowerCase()));
    assert.deepEqual(words, [], `${familyId}: sober`);
  }
});

test('G-018: long names and host words are printed as written in English', () => {
  const longName = 'Raden Ayu Siti Nurhaliza Kusumawardhani Prameswari Hadiningrat binti Sample';
  const stored = row('review-gapura-full').config;
  for (const familyId of FAMILY_IDS) {
    const config = withLanguage(withFamily(stored, familyId), 'en');
    const html = renderGuestPage({ config, invitation: fixtureInvitation(), guest: fixtureGuest({ name: longName }) });
    assert.ok(has(html, longName), `${familyId}: the guest's name`);
    for (const text of [stored.settings?.openingCopy, stored.events?.[0]?.title, stored.events?.[0]?.venueName].filter((value): value is string => Boolean(value))) {
      assert.ok(has(html, text), `${familyId}: host words "${text.slice(0, 30)}"`);
    }
  }
});

test('G-018: the gift card names the account holder in the page’s words, whatever language is stored', () => {
  const config: DetailConfig = { gift: { enabled: true, accounts: [{ label: 'Example Bank', kind: 'bank', number: '1234567890', holder: 'Laras Ayuningtyas' }] } };
  for (const familyId of FAMILY_IDS) {
    for (const language of [undefined, 'id', 'en']) {
      const page = renderGuestPage({ config: withLanguage(withFamily(config, familyId), language), guest: fixtureGuest() });
      assert.ok(page.includes(`${GUEST_COPY.en.gift.holderPrefix}Laras Ayuningtyas`), `${familyId}: ${language ?? 'unset'}`);
    }
  }
});

test('G-018: the link preview speaks the page language: one card for every stored language until a translation is registered', () => {
  const base = { couple: { bride: { nickName: 'Sari' }, groom: { nickName: 'Budi' } }, events: [{ id: 'ev-a1', title: 'Akad', startAt: '2026-12-28T00:30:00+08:00' }], theme: { paletteId: 'sage' } } as DetailConfig;
  const gapura = withFamily(base, 'gapura');
  // The card's words became English with the page (the owner's word of 2026-12-09), so its version moved once, from
  // `5k07ql` to `97n0e0`, and a cached card is drawn again. From here it is one card for every stored language and layout.
  for (const config of [base, withLanguage(base, 'en'), withLanguage(base, 'id'), gapura, withLanguage(gapura, 'en'), withLanguage(gapura, 'id')]) {
    assert.equal(previewImageVersion(previewImageModel('wedding', config, true)), '97n0e0');
    assert.equal(invitationShareMetadata({ slug: 'budi-sari', eventType: 'wedding' }, config).openGraph.locale, 'en_GB');
  }
  const card = previewImageModel('wedding', withLanguage(gapura, 'id'), true);
  assert.equal(card.label, 'Wedding Invitation');
  assert.equal(card.date, 'Monday, 28 December 2026');
  for (const language of ['en', 'id'] as const) assert.equal(invitationDisplayName('birthday', {}, guestCopy(language).invitation), 'Invitation');
});

test('G-018: the document language comes from the guest route the proxy names, never from the client', () => {
  assert.equal(guestRouteHeaderOf('/i/budi-sari'), 'budi-sari');
  assert.equal(guestRouteHeaderOf('/i/budi-sari/'), 'budi-sari');
  assert.equal(guestRouteHeaderOf('/i/budi-sari/budi-hartono'), 'budi-sari/budi-hartono');
  assert.equal(guestRouteHeaderOf('/i/budi-sari/budi-hartono/pass'), 'budi-sari/budi-hartono/pass');
  // A guest whose link segment is literally "pass" is a personal page, not a pass.
  assert.equal(guestRouteHeaderOf('/i/budi-sari/pass'), 'budi-sari/pass');
  for (const path of ['/i', '/i/', '/dashboard', '/preview/12', '/i/budi-sari/budi-hartono/photo/couple', '/i/budi-sari/budi-hartono/gift/qris', '/i/budi-sari/gift/qris', '/x/i/budi-sari']) {
    assert.equal(guestRouteHeaderOf(path), null, path);
  }
  assert.deepEqual(parseGuestRoute('budi-sari'), { slug: 'budi-sari' });
  assert.deepEqual(parseGuestRoute('budi-sari/budi%20hartono'), { slug: 'budi-sari', guestSlug: 'budi hartono' });
  assert.deepEqual(parseGuestRoute('budi-sari/budi-hartono/pass'), { slug: 'budi-sari', guestSlug: 'budi-hartono', pass: true });
  assert.deepEqual(parseGuestRoute('budi-sari/pass'), { slug: 'budi-sari', guestSlug: 'pass' });
  for (const value of [null, undefined, '', 'a/b/c', '/a', 'a/', '%E0%A4%A', 'a//pass', 'a/b/pass/c', 'a/b/pass/']) assert.equal(parseGuestRoute(value), null, String(value));
  const proxy = source('proxy.ts');
  const removed = proxy.indexOf(`requestHeaders.delete(GUEST_ROUTE_HEADER)`);
  const set = proxy.indexOf(`requestHeaders.set(GUEST_ROUTE_HEADER`);
  assert.ok(removed > 0 && set > removed, 'a client copy is removed before the proxy sets its own');
  assert.equal(GUEST_ROUTE_HEADER, 'x-guest-route');
  // Every other page says the source language (ADR-O33; tests/adr-o33-one-language.test.ts).
  assert.match(source('app/layout.tsx'), /lang = \(await guestDocumentLanguage\(\)\) \?\? SOURCE_LOCALE;/);
});

test('G-018: the guest pass speaks the page language and keeps no Indonesian of its own', () => {
  const page = source('app/i/[slug]/[guestSlug]/pass/page.tsx');
  // The page's source holds none of the pass's words: each comes from the dictionary. The list is read from the one set
  // of words, so it cannot name a text that no longer exists (a negative pin on a removed text holds nothing).
  const pass = GUEST_COPY.en.pass;
  for (const text of [`'${pass.title}'`, pass.expired, pass.instructions, pass.back, pass.qrAlt('').trim(), 'lang="id"']) {
    assert.ok(text.length >= 8 && !page.includes(text), text);
  }
  for (const key of ['pass.title', 'pass.qrAlt(', 'pass.expired', 'pass.instructions', 'pass.back', 'lang={language}', ', language);']) assert.ok(page.includes(key), key);
  // The pass's own guards are unchanged (personal link, flag, opt-in and secret, now one rule), then a signed, expiring token.
  assert.match(page, /if \(!guestPassAvailable\(data\) \|\| !secret\) notFound\(\);/);
  assert.match(page, /signGuestPass\(secret, data\.guest\.passId, expiresAt\)/);
  assert.equal(GUEST_COPY.en.pass.qrAlt('Budi Hartono'), 'QR pass for Budi Hartono');
});

test('G-018: every guest 404 reads in the visitor locale (title, body and document) and says nothing about the invitation', () => {
  assert.equal(GUEST_COPY.en.notFoundTitle, 'Invitation not found', 'the Indonesian 404 title the pages always had');
  assert.equal(GUEST_COPY.en.notFoundTitle, 'Invitation not found');
  for (const page of ['app/i/[slug]/page.tsx', 'app/i/[slug]/[guestSlug]/page.tsx']) {
    assert.match(source(page), /if \(!data\) return \{ title: guestCopy\(await getLocale\(\)\)\.notFoundTitle \};/, page);
  }
  assert.match(
    source('app/i/[slug]/[guestSlug]/pass/page.tsx'),
    /title: guestPassAvailable\(data\) \? guestCopy\(guestPageLanguage\(data\.config\)\)\.pass\.title : guestCopy\(await getLocale\(\)\)\.notFoundTitle,/,
  );
  // The document follows: no invitation language for a page that answers 404, a pass that does not exist included.
  assert.match(source('lib/invitation/guest-document-language.ts'), /if \(!data \|\| \(route\.pass && !guestPassAvailable\(data\)\)\) return null;/);
  // The body is the app's own 404, in one copy (ADR-O25): it chooses no wording by the visitor's locale.
  assert.doesNotMatch(source('app/not-found.tsx'), /getLocale|\bid: \{/);
});

test('G-018: the editor offers the language beside the layout and says what guests see until a translation is registered', () => {
  const render = (value?: string, familyId?: string) => renderToStaticMarkup(createElement(GuestLanguageChoice, { value, familyId, onChange: () => {} }));
  const unset = render(undefined, 'gapura');
  const checked = (html: string) => [...html.matchAll(/<input\b[^>]*>/g)].filter(([tag]) => tag.includes('checked=""')).map(([tag]) => /value="(\w+)"/.exec(tag)?.[1]);
  assert.deepEqual(checked(unset), ['en'], 'unset reads as the source language, as the guest page reads it');
  assert.deepEqual(checked(render('id', 'gapura')), ['id']);
  assert.deepEqual(checked(render('en', 'gapura')), ['en']);
  assert.match(unset, /<legend[^>]*>Language for guests<\/legend>/);
  assert.match(unset, /<fieldset aria-describedby="[^"]+"/);
  // The panel promises no language the page cannot speak. While English is the only registered set, every layout, the
  // classic one too, reads the same true sentence; the day a translation is registered this case fails until the
  // panel's words are rewritten with it.
  assert.deepEqual(Object.keys(GUEST_COPY), ['en']);
  for (const html of [unset, render('en', undefined), render('id', 'kartu')]) {
    assert.ok(html.includes('Guest pages are shown in English for now, on every layout.'), 'what guests see today');
    assert.ok(html.includes('Not available yet. Guests see English until the translation is added.'), 'the other language is not promised');
  }
  assert.ok(!render('en', undefined).includes('always shown in Indonesian'), 'the classic layout follows the same rule');
  assert.ok(unset.includes('<span lang="en"'), 'the English option is announced in English');
  const editor = source('app/(customer)/dashboard/invitations/[id]/edit/editor.tsx');
  assert.match(editor, /patch\('settings',\{\.\.\.section\('settings'\),language:x\}\)/, 'saved through the normal settings save, other settings kept');
  assert.match(editor, /\{guestLanguage && <Card title="Guest page language"/, 'hidden with the flag off');
  assert.match(source('app/(customer)/dashboard/invitations/[id]/edit/page.tsx'), /guestLanguage=\{isFlagOn\('GUEST_LANGUAGE'\)\}/);
});

test('G-018: the content contract lists the language as rendered, so the editor no longer calls it unseen', () => {
  assert.ok((RENDER_CAPABILITIES.settings.rendered as readonly string[]).includes('language'));
  assert.ok(!(RENDER_CAPABILITIES.settings.storedOnly as readonly string[]).includes('language'));
  assert.deepEqual(storedOnlyNotice('settings')?.fields, ['font']);
});

test('G-018: the countdown, gift copy, lightbox and cover islands receive the page language as plain props', () => {
  const copy: GuestCopy = GUEST_COPY.en;
  for (const labels of [copy.countdown, copy.giftCopy, copy.lightbox, copy.cover]) {
    for (const value of Object.values(labels)) assert.equal(typeof value, 'string', 'island props cross to the browser as strings');
  }
  for (const familyId of FAMILY_IDS) {
    const file = source(`components/invitation/families/${familyId}.tsx`);
    assert.match(file, /labels=\{view\.copy\.countdown\}/, familyId);
    assert.match(file, /labels=\{view\.copy\.giftCopy\}/, familyId);
    assert.match(file, /lang=\{view\.contentLang\}/, familyId);
  }
  assert.match(source('components/invitation/gallery.tsx'), /labels=\{copy\.lightbox\}/);
  assert.match(source('components/invitation/public-renderer.tsx'), /labels=\{family \? view\.copy\.cover : undefined\}/);
});

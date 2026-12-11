// B-032 (G-060, I-13) → I-11: a memorial (tahlilan) starts sober: music, gift and countdown off, no opening words and no
// religious text. Creation and the wizard keep it sober, the guest page never borrows the thanksgiving labels, stored
// invitations render as before, and religious text reaches a page only as an approved corpus entry printed with its
// provenance (the shipped corpus is empty, so none does). Fictional data only; the corpus entries below exist only in
// this test process.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
// First: the harness installs the `server-only` and POSTGRES_URL stand-ins the renderer needs at import time.
import { fixtureGuest, fixtureInvitation, LAYOUTS, renderGuestPage, withFamily } from './support/render-guest-page';
import { buildGuestView } from '../components/invitation/guest-view';
import { isDiscoverableTemplate } from '../lib/catalog/discovery';
import { ceremonyProfileOf } from '../lib/invitation/ceremony-profile';
import { detailConfigSchema, type DetailConfig } from '../lib/invitation/detail-config';
import { defaultFamilyFor } from '../lib/invitation/families';
import { isMemorial, MEMORIAL_COPY, occasionOf, occasionOfCategory } from '../lib/invitation/occasion';
import {
  approvedCorpusOptions,
  findUnverifiedReligiousText,
  loadCorpus,
  looksReligious,
  provenanceLine,
  SHIPPED_CORPUS,
  verifiedBlockFor,
  type ReligiousTextEntry,
} from '../lib/invitation/religious-text';
import { catalogDefaultConfig } from '../lib/invitation/template-defaults';
import { templateEventTypes } from '../lib/invitation/template-event-types';
import { invitationTemplates } from '../lib/invitation/templates';
import { themeSwitchOptions } from '../lib/invitation/theme-switch';
import { EMPTY_TRIAL_INPUT, initialDraftConfig, trialFieldsFor, trialSaveIssues } from '../lib/invitation/trial';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const memorialTemplates = invitationTemplates.filter((template) => occasionOfCategory(template.category) === 'memorial');
const KEY = '0f0e0d0c-0b0a-4908-8706-050403020100';
const AHEAD = new Date(Date.now() + 40 * 86_400_000).toISOString();
const CELEBRATORY = /\b(syukur\w*|tasyakuran|thanksgiving|rayakan|merayakan|perayaan|bahagia|berbahagia|pesta|selamat|meriah|ceria|celebrat\w*|party|joy\w*|happy)\b/i;

/** Every string a value holds, depth first. */
const strings = (value: unknown): string[] =>
  typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];

const trial = { input: { ...EMPTY_TRIAL_INPUT, first: 'The late Mr Example', date: '2026-12-03', time: '19:30' }, key: KEY };

function createdFrom(slug: string, env: Record<string, string | undefined> = {}) {
  const template = invitationTemplates.find((candidate) => candidate.slug === slug)!;
  return initialDraftConfig(catalogDefaultConfig(template), templateEventTypes[template.category], trial, env);
}

/** A published memorial page as a family would draw it: a future event, plus music and gift details the host left off. */
function memorialPage(overrides: Partial<DetailConfig> = {}): DetailConfig {
  const { config } = createdFrom('doa-khusyuk');
  return detailConfigSchema.parse({
    ...config,
    events: [{ id: 'ev-memorial01', title: 'Memorial gathering', startAt: AHEAD, venueName: 'Family home', address: '1 Sample Street4' }],
    music: { enabled: false, assetUrl: 'https://audio.example.com/sample.mp3' },
    gift: { ...config.gift, enabled: false, accounts: [{ kind: 'bank', label: 'Example Bank', number: '1234567890', holder: 'Family Sample' }] },
    ...overrides,
  });
}

const memorialInvitation = fixtureInvitation({ eventType: 'tasyakuran', slug: 'sample-memorial' });

test('B-032: the registry has memorial templates, all tahlilan on the tasyakuran event type', () => {
  assert.ok(memorialTemplates.length >= 1);
  for (const template of memorialTemplates) {
    assert.equal(template.category, 'tahlilan', template.slug);
    assert.equal(templateEventTypes[template.category], 'tasyakuran', template.slug);
  }
  assert.deepEqual(
    invitationTemplates.filter((template) => template.category === 'tahlilan').map((template) => template.slug),
    memorialTemplates.map((template) => template.slug),
    'every tahlilan template is a memorial',
  );
});

test('B-032: a memorial preset starts sober: music, gift and countdown off, no opening words, no religious or celebratory text', () => {
  for (const template of memorialTemplates) {
    const preset = template.preset;
    assert.equal(preset.settings?.occasion, 'memorial', template.slug);
    assert.equal(preset.settings?.countdown, false, `${template.slug}: countdown off`);
    assert.equal(preset.settings?.openingCopy, undefined, `${template.slug}: the opening words are the family's own`);
    assert.equal(preset.music?.enabled, false, `${template.slug}: music off`);
    assert.equal(preset.gift?.enabled, false, `${template.slug}: gift off`);
    assert.equal(preset.greetings?.prayer, undefined, `${template.slug}: no prayer text`);
    assert.notEqual(preset.quote?.enabled, true, `${template.slug}: no quote`);
    assert.deepEqual(findUnverifiedReligiousText(preset), [], template.slug);
    const words = [...strings(preset), ...strings(template.sample), ...strings(template.tagline)];
    assert.deepEqual(words.filter((text) => looksReligious(text)), [], `${template.slug}: no religious wording`);
    assert.deepEqual(words.filter((text) => CELEBRATORY.test(text)), [], `${template.slug}: no celebratory wording`);
  }
});

test('B-032: creation keeps the memorial defaults and starts it on a calm family with a sober first event', () => {
  const { config, presetIssues } = createdFrom('doa-khusyuk');
  assert.deepEqual(presetIssues, []);
  assert.equal(config.settings?.occasion, 'memorial');
  assert.equal(config.settings?.countdown, false);
  assert.equal(config.settings?.openingCopy, undefined);
  assert.equal(config.music?.enabled, false);
  assert.deepEqual(config.gift, { enabled: false, personalOnly: true }, 'B-026 personal-only default, still off');
  assert.equal(config.theme?.familyId, 'gapura', 'never the bunting of Riang');
  assert.equal(config.theme?.familyId, defaultFamilyFor('tasyakuran', 'memorial'));
  assert.equal(config.events?.[0]?.title, MEMORIAL_COPY.firstEventTitle);
  assert.equal(config.ceremonyProfile?.nickName, 'The late Mr Example');
  assert.equal(createdFrom('doa-khusyuk', { FLAG_DEFAULT_FAMILY: 'off' }).config.theme?.familyId, undefined, 'flag off: legacy, as before');
});

test('B-032: a celebration on the same event type is created exactly as before', () => {
  const celebration = invitationTemplates.find((template) => template.category === 'syukuran')!;
  const { config } = createdFrom(celebration.slug);
  assert.equal(occasionOf(config), undefined);
  assert.equal(config.settings?.countdown, undefined);
  assert.equal(config.theme?.familyId, 'riang');
  assert.equal(config.events?.[0]?.title, 'Thanksgiving');
  assert.equal(defaultFamilyFor('tasyakuran'), 'riang');
});

test('B-032: the wizard asks for the one remembered and checks that name', () => {
  assert.deepEqual(trialFieldsFor('tasyakuran', 'memorial'), { first: MEMORIAL_COPY.nameField, second: null, secondRequired: false });
  assert.deepEqual(trialFieldsFor('tasyakuran'), { first: 'Host’s name', second: null, secondRequired: false }, 'celebrations unchanged');
  const [issue] = trialSaveIssues('tasyakuran', EMPTY_TRIAL_INPUT, 'memorial');
  assert.deepEqual(issue, { field: 'first', message: `${MEMORIAL_COPY.nameField} is required.` });
  const page = source('app/create/[slug]/page.tsx');
  assert.match(page, /trialFieldsFor\(eventType, occasion, template\.category\)/);
  assert.match(page, /wizardThemeOptions\(eventType, occasion, template\.category\)/);
  assert.match(page, /occasionOfCategory\(stateTemplate\.category\) === occasion/, 'typed names never carry from a celebration into a memorial');
  assert.match(source('app/create/actions.ts'), /trialSaveIssues\(creationEventType\(template\.category\)!, state, occasionOfCategory\(template\.category\), template\.category\)/);
});

test('B-032: a memorial is offered memorial themes only; celebrations keep their whole list', () => {
  // Step B.3: tahlilan is an excluded category (ADR-O22). A stored memorial keeps its own theme and is offered no other
  // excluded one; it is still never offered a celebration's theme.
  assert.ok(memorialTemplates.length > 0 && memorialTemplates.every((template) => !isDiscoverableTemplate(template)));
  for (const own of memorialTemplates) {
    const offered = themeSwitchOptions('tasyakuran', own.id, 'memorial');
    assert.equal(offered[0].id, own.id, 'a memorial keeps its own theme');
    assert.ok(offered.every((option) => memorialTemplates.some((template) => template.id === option.id)), 'and is offered no celebration');
  }
  assert.deepEqual(themeSwitchOptions('tasyakuran', undefined, 'memorial'), [], 'no memorial theme is offered to start from');
  const activeTasyakuran = invitationTemplates.filter((template) => templateEventTypes[template.category] === 'tasyakuran' && isDiscoverableTemplate(template));
  assert.equal(themeSwitchOptions('tasyakuran').length, activeTasyakuran.length, 'without an occasion the list is every active theme of the form');
  const celebration = invitationTemplates.find((template) => template.category === 'syukuran')!;
  assert.equal(themeSwitchOptions('tasyakuran', celebration.id, 'memorial')[0].id, celebration.id, 'the theme in use stays offered');
  assert.match(source('app/(customer)/dashboard/invitations/[id]/edit/page.tsx'), /themeSwitchOptions\(invitation\.eventType, [^\n]*occasionOf\(config\), ownOccasion\?\.id \?\? null\)/);
});

test('B-032: on every layout a memorial page has no countdown, music or gift, keeps the calendar links and never says thanksgiving', () => {
  const config = memorialPage();
  for (const { label, familyId } of LAYOUTS) {
    const page = renderGuestPage({ config: withFamily(config, familyId), invitation: memorialInvitation, guest: fixtureGuest() });
    assert.doesNotMatch(page, /role="timer"/, `${label}: no countdown`);
    assert.match(page, /Save to Google Calendar/, `${label}: the calendar links stay`);
    assert.doesNotMatch(page, /<audio/, `${label}: no music`);
    assert.doesNotMatch(page, /1234567890|Example Bank/, `${label}: no gift details`);
    assert.doesNotMatch(page, /Tasyakuran|syukur/i, `${label}: no thanksgiving label`);
    const counting = renderGuestPage({ config: withFamily({ ...config, settings: { ...config.settings, countdown: true } }, familyId), invitation: memorialInvitation, guest: fixtureGuest() });
    assert.match(counting, /role="timer"/, `${label}: the host can switch the countdown on`);
  }
});

test('B-032: the countdown switch decides the countdown only; an absent switch counts down as before', () => {
  const invitation = fixtureInvitation();
  const base: DetailConfig = { events: [{ id: 'ev-event01', title: 'Resepsi', startAt: AHEAD, venueName: 'Example Hall' }] };
  const view = (config: DetailConfig) => buildGuestView({ invitation, config, guest: null, media: [], messages: [], readOnly: false, status: {} });
  assert.equal(view(base).showCountdown, true);
  assert.ok(view(base).primaryCalendarEvent);
  const off = view({ ...base, settings: { countdown: false } });
  assert.equal(off.showCountdown, false);
  assert.deepEqual(off.primaryCalendarEvent, view(base).primaryCalendarEvent, 'the calendar entry is unchanged');
  assert.equal(detailConfigSchema.safeParse({ settings: { countdown: 'no' } }).success, false);
});

test('B-032: the memorial profile names who is remembered and the family, never the thanksgiving fields', () => {
  const input = {
    honoureeName: 'Soedirman Sample',
    nickName: 'The late Mr Example',
    parents: 'Extended family of Mr Example',
    ceremonyNote: 'Example family message.',
    thanksgivingCategory: 'promotion' as const,
    thanksgivingTitle: 'Sample title',
    achievement: 'Sample position',
  };
  assert.deepEqual(ceremonyProfileOf('tasyakuran', input, null, 'memorial'), {
    heading: MEMORIAL_COPY.profileHeading,
    rows: [
      { label: 'Full name', value: 'Soedirman Sample' },
      { label: 'Family', value: 'Extended family of Mr Example' },
    ],
    texts: [{ label: 'A message from the family', text: 'Example family message.' }],
  });
  assert.equal(ceremonyProfileOf('tasyakuran', input)?.heading, 'About the Thanksgiving', 'a stored celebration keeps its heading');
  const page = renderGuestPage({ config: memorialPage({ ceremonyProfile: input }), invitation: memorialInvitation, guest: fixtureGuest() });
  assert.match(page, /In Loving Memory/);
  assert.doesNotMatch(page, /Type of thanksgiving|A message of thanks|Sample position/);
});

test('B-032: stored invitations without an occasion read exactly as before; the cover gate never says thanksgiving for a memorial', () => {
  // A memorial created before B-032 kept its event type's behaviour: it is customer content and is not rewritten.
  const legacyMemorial: DetailConfig = { events: [{ id: 'ev-lama0001', title: 'Tahlil', startAt: AHEAD }], settings: { openingCopy: 'Previous family message.' } };
  const stored = buildGuestView({ invitation: memorialInvitation, config: legacyMemorial, guest: null, media: [], messages: [], readOnly: false, status: {} });
  assert.equal(stored.occasion, undefined);
  assert.equal(stored.showCountdown, true);
  const music = { enabled: true, assetUrl: 'https://audio.example.com/sample.mp3' };
  const celebrationGate = renderGuestPage({ config: { music }, invitation: memorialInvitation, guest: fixtureGuest() });
  assert.match(celebrationGate, /Thanksgiving Invitation/, 'a celebration keeps its kicker');
  const memorialGate = renderGuestPage({ config: { music, settings: { occasion: 'memorial' } }, invitation: memorialInvitation, guest: fixtureGuest() });
  assert.match(memorialGate, /Memorial Prayer Invitation/);
  assert.doesNotMatch(memorialGate, /Tasyakuran/);
  assert.equal(occasionOf({ settings: { occasion: 'wedding' } }), undefined);
  assert.equal(isMemorial(null), false);
  assert.equal(detailConfigSchema.safeParse({ settings: { occasion: 'birthday' } }).success, false, 'only declared occasions are stored');
});

test('B-032: the editor speaks of a memorial in its own words and offers the countdown switch', () => {
  const editor = source('app/(customer)/dashboard/invitations/[id]/edit/editor.tsx');
  assert.match(editor, /if\(tab==='couple' && memorial\)/, 'the memorial profile form comes before the thanksgiving one');
  assert.ok(editor.indexOf("if(tab==='couple' && memorial)") < editor.indexOf("if(tab==='couple' && eventType==='tasyakuran')"));
  assert.match(editor, /Show a countdown to the first event[^\n]*countdown:x\}/, 'the switch always sends a boolean');
  assert.match(editor, /corpusId:x\}/, "a cleared reference is sent as ''");
});

// ── I-11: verified religious text, the owner-approved corpus only ──────────────────────────────────────────────────

const ENTRY: ReligiousTextEntry = {
  id: 'sample-text-one',
  tradition: 'sample',
  kind: 'verse',
  language: 'id',
  text: 'Approved sample text.',
  citation: 'Example Book 1:1',
  source: 'Example Publisher, 2026, edition 1',
  translationEdition: 'Example Translation rev. 2',
  licence: 'Sample written permission',
  verifiedBy: 'Sample Reviewer',
  verifiedAt: '2026-11-01',
  approvedBy: 'Sample Owner',
  status: 'approved',
};
const PENDING: ReligiousTextEntry = { ...ENTRY, id: 'sample-text-two', text: 'Pending sample text.', status: 'pending', approvedBy: undefined };
const SYNTHETIC = loadCorpus({ schemaVersion: 1, entries: [ENTRY, PENDING] });

test('I-11: only an approved entry resolves, with its provenance; the shipped corpus resolves nothing', () => {
  const block = verifiedBlockFor('sample-text-one', SYNTHETIC);
  assert.deepEqual(block, {
    id: 'sample-text-one',
    text: 'Approved sample text.',
    citation: 'Example Book 1:1',
    language: 'id',
    source: 'Example Publisher, 2026, edition 1',
    translationEdition: 'Example Translation rev. 2',
    verifiedBy: 'Sample Reviewer',
    verifiedAt: '2026-11-01',
  });
  assert.equal(provenanceLine(block!), 'Source: Example Publisher, 2026, edition 1, Example Translation rev. 2. Checked by Sample Reviewer (2026-11-01).');
  for (const id of ['sample-text-two', 'not-found', '', undefined, null]) assert.equal(verifiedBlockFor(id, SYNTHETIC), null, String(id));
  assert.deepEqual(approvedCorpusOptions(SYNTHETIC), [{ id: 'sample-text-one', label: 'Example Book 1:1 (id)' }]);
  assert.deepEqual(loadCorpus().entries, [], 'the shipped corpus is empty by design (ADR-O04)');
  assert.deepEqual(approvedCorpusOptions(), []);
  assert.equal(verifiedBlockFor('sample-text-one'), null);
});

test('I-11: a reference counts as verified only while it names an approved entry; the schema takes ids or none', () => {
  assert.deepEqual(findUnverifiedReligiousText({ quote: { enabled: true, corpusId: 'sample-text-one' } }, SYNTHETIC), []);
  assert.deepEqual(findUnverifiedReligiousText({ quote: { enabled: true, corpusId: 'sample-text-two' } }, SYNTHETIC), [{ path: 'quote.corpusId', text: 'sample-text-two' }]);
  assert.equal(detailConfigSchema.safeParse({ quote: { enabled: true, corpusId: 'sample-text-one' } }).success, true);
  assert.equal(detailConfigSchema.safeParse({ quote: { enabled: true, corpusId: '' } }).success, true, "'' clears a reference");
  assert.equal(detailConfigSchema.safeParse({ quote: { enabled: true, corpusId: 'Not An Id' } }).success, false);
});

test('I-11: on the families a reference shows the approved entry with its provenance, and nothing when it is not approved', () => {
  const quoted = (corpusId: string): DetailConfig => ({ quote: { enabled: true, corpusId, text: 'Words from the host', author: 'Host' } });
  const families = LAYOUTS.filter((layout) => layout.familyId);
  // The empty, shipped corpus: a reference renders nothing, never the host's text in its place.
  for (const { label, familyId } of families) {
    const page = renderGuestPage({ config: withFamily(quoted('sample-text-one'), familyId), guest: fixtureGuest() });
    assert.doesNotMatch(page, /Words from the host|Example Book/, label);
    const own = renderGuestPage({ config: withFamily({ quote: { enabled: true, text: 'Words from the host', author: 'Host' } }, familyId), guest: fixtureGuest() });
    assert.match(own, /Words from the host/, `${label}: without a reference the host's own words show`);
    assert.doesNotMatch(own, /Source:/, `${label}: no provenance line for the host's words`);
  }
  // The corpus as the product loads it (no corpus file ships since 2026-12-04, ADR-O17), extended inside this process
  // only and restored afterwards.
  const shipped = SHIPPED_CORPUS;
  shipped.entries.push(ENTRY, PENDING);
  try {
    for (const { label, familyId } of families) {
      const page = renderGuestPage({ config: withFamily(quoted('sample-text-one'), familyId), guest: fixtureGuest() });
      assert.match(page, /Approved sample text\./, `${label}: the entry's own text`);
      assert.match(page, /Example Book 1:1/, `${label}: its citation`);
      assert.match(page, /Source: Example Publisher, 2026, edition 1, Example Translation rev\. 2\. Checked by Sample Reviewer \(2026-11-01\)\./, `${label}: its provenance`);
      assert.doesNotMatch(page, /Words from the host/, `${label}: the entry replaces the typed quote`);
      const pending = renderGuestPage({ config: withFamily(quoted('sample-text-two'), familyId), guest: fixtureGuest() });
      assert.doesNotMatch(pending, /Pending sample text|Words from the host/, `${label}: a pending entry shows nothing`);
    }
  } finally {
    shipped.entries.splice(0);
  }
  assert.deepEqual(loadCorpus().entries, []);
});

test('I-11 / D-041: the frozen legacy layout keeps showing the typed quote, never an entry, and the editor promises the entry on a family only', () => {
  const shipped = SHIPPED_CORPUS;
  shipped.entries.push(ENTRY);
  try {
    const page = renderGuestPage({ config: withFamily({ quote: { enabled: true, corpusId: 'sample-text-one', text: 'Words from the host', author: 'Host' } }), guest: fixtureGuest() });
    assert.match(page, /Words from the host/, 'legacy renders the stored quote as before');
    assert.doesNotMatch(page, /Approved sample text|Example Book|Source:/, 'legacy never renders a corpus entry or its provenance');
  } finally {
    shipped.entries.splice(0);
  }
  const editor = source('app/(customer)/dashboard/invitations/[id]/edit/editor.tsx');
  assert.match(
    editor,
    /familyOf\(section\('theme'\)\?\.familyId\)\?'The chosen text is shown[^']*in place of the quote above\.':'The classic layout does not show verified text yet/,
    'the replacement is promised only where the renderer picks a family',
  );
});

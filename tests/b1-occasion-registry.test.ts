// B.1 (D-080, proposed; LK-30, AR-49; docs/build/contracts.md §9; docs/build/category-crosswalk.md §3.1): one occasion
// registry, and every list of the same thing computed from it.
// Before the step four files each kept a list by hand: the 27 category ids and labels, category → form, the excluded
// set with the five groups, and a table joining event-type addresses to categories. That table had two defects
// (AR-49): `wedding-anniversaries` and `anniversary-parties` both named `anniversary`, and the active category
// `corporate` had no address at all.
// This file pins: (1) the computed lists equal the lists as they stood, value for value and in the same order, so no
// reader changed; (2) each list is the registry read one way; (3) the registry's own rules; (4) the page table: one
// address per occasion, none shared, a page exactly for an active one; (5) aliases: a synonym resolves to one active
// occasion and builds no page; (6) its address keeps answering, by a permanent redirect to the page of its occasion;
// (7) the four files keep no list of their own. Fictional data only.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import nextConfig from '../next.config';
import { EVENT_TYPE_CATEGORY, getMarketingPage, marketingPages, marketingTitles, slugifyMarketingTitle } from '../app/marketing-registry';
import {
  CATALOG_GROUPS,
  CONFIGURABLE_PLACEMENTS,
  EXCLUDED_CATEGORIES,
  discoverableCategories,
  groupOfCategory,
  isExcludedCategory,
} from '../lib/catalog/discovery';
import { templateEventTypes } from '../lib/invitation/template-event-types';
import { invitationTemplates, templateCategories, templateCategoryLabels } from '../lib/invitation/templates';
import {
  OCCASIONS,
  OCCASION_GROUPS,
  OCCASION_PROFILES,
  activeOccasionFor,
  excludedOccasions,
  occasionsInGroup,
} from '../lib/occasions/registry';

const ROOT = process.cwd();
const source = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** The lists as they stood before the step, in their order: id, Indonesian label, English label, form. */
const BEFORE = [
  ['wedding', 'Pernikahan', 'Wedding', 'wedding'],
  ['anniversary', 'Anniversary', 'Anniversary', 'tasyakuran'],
  ['bridal-shower', 'Bridal shower', 'Bridal shower', 'wedding'],
  ['birthday', 'Ulang tahun', 'Birthday', 'birthday'],
  ['aqiqah-khitanan', 'Aqiqah & Khitanan', 'Aqiqah & Khitanan', 'aqiqah'],
  ['syukuran', 'Syukuran', 'Thanksgiving', 'tasyakuran'],
  ['baby-shower', 'Baby shower', 'Baby shower', 'tasyakuran'],
  ['graduation', 'Wisuda', 'Graduation', 'tasyakuran'],
  ['reunion', 'Reuni', 'Reunion', 'corporate'],
  ['holiday-gathering', 'Hari raya', 'Holiday', 'tasyakuran'],
  ['corporate', 'Korporat', 'Corporate', 'corporate'],
  ['gender-reveal', 'Gender reveal', 'Gender reveal', 'tasyakuran'],
  ['tahlilan', 'Tahlilan & Doa', 'Memorial', 'tasyakuran'],
  ['retirement', 'Purnabakti', 'Retirement', 'corporate'],
  ['product-launch', 'Launching & Brand', 'Launch', 'corporate'],
  ['conference', 'Konferensi & Summit', 'Conference', 'corporate'],
  ['tradeshow', 'Pameran & Expo', 'Tradeshow', 'corporate'],
  ['sales-kickoff', 'Sales Kickoff', 'Sales kickoff', 'corporate'],
  ['workshop', 'Workshop & Training', 'Workshop', 'corporate'],
  ['networking', 'Networking', 'Networking', 'corporate'],
  ['team-building', 'Team Building', 'Team building', 'corporate'],
  ['investor-meeting', 'Investor & RUPS', 'Investor', 'corporate'],
  ['gala', 'Gala & Fundraising', 'Gala', 'corporate'],
  ['client-vip', 'Klien & VIP', 'Client & VIP', 'corporate'],
  ['employee-appreciation', 'Apresiasi Karyawan', 'Employee', 'corporate'],
  ['shows', 'Pertunjukan', 'Shows', 'corporate'],
  ['community-event', 'Komunitas', 'Community', 'tasyakuran'],
] as const;

/** The five groups as they stood: id, English label, Indonesian label, the menu in its order. */
const GROUPS_BEFORE = [
  ['weddings', 'Weddings', 'Pernikahan', ['wedding', 'anniversary', 'bridal-shower']],
  ['birthdays', 'Birthdays', 'Ulang Tahun', ['birthday']],
  ['family-private', 'Family & Private Events', 'Keluarga & Acara Pribadi', ['baby-shower', 'gender-reveal', 'graduation']],
  [
    'business-organizations',
    'Business & Organizations',
    'Bisnis & Organisasi',
    ['corporate', 'product-launch', 'conference', 'tradeshow', 'sales-kickoff', 'workshop', 'networking', 'team-building', 'investor-meeting', 'client-vip', 'employee-appreciation', 'retirement'],
  ],
  ['community-entertainment', 'Community & Entertainment', 'Komunitas & Hiburan', ['community-event', 'shows', 'reunion', 'gala']],
] as const;

/** The owner's list (ADR-O22), in the order the shared creation vectors carry it. */
const EXCLUDED_BEFORE: readonly string[] = ['aqiqah-khitanan', 'tahlilan', 'holiday-gathering', 'syukuran'];

/** One address per occasion. Against the table before the step: `corporate` is new, `anniversary` names one, not two. */
const PAGES: Record<string, string> = {
  wedding: 'weddings',
  anniversary: 'wedding-anniversaries',
  'bridal-shower': 'bridal-showers',
  birthday: 'birthdays',
  'aqiqah-khitanan': 'aqiqah-and-khitanan',
  syukuran: 'syukuran',
  'baby-shower': 'baby-showers',
  graduation: 'graduations',
  reunion: 'reunions',
  'holiday-gathering': 'holiday-gatherings',
  corporate: 'internal-meetings-and-trainings',
  'gender-reveal': 'gender-reveals',
  tahlilan: 'celebrations-of-life',
  retirement: 'retirement-parties',
  'product-launch': 'product-launches',
  conference: 'conferences',
  tradeshow: 'tradeshows-and-expos',
  'sales-kickoff': 'sales-kickoffs',
  workshop: 'workshops-and-classes',
  networking: 'networking-events',
  'team-building': 'team-building-and-offsites',
  'investor-meeting': 'investor-and-shareholder',
  gala: 'galas-and-benefit-dinners',
  'client-vip': 'client-and-vip-events',
  'employee-appreciation': 'employee-appreciation',
  shows: 'shows-and-performances',
  'community-event': 'community-events',
};

/** Every alias and the occasion it resolves to (`category-crosswalk.md` §2, §3.1 and §4). */
const ALIASES: Record<string, string> = {
  engagement: 'wedding',
  lamaran: 'wedding',
  'anniversary-parties': 'anniversary',
  'brand-activations': 'product-launch',
  'field-marketing': 'product-launch',
  'brand-activation': 'product-launch',
  'summits-and-forums': 'conference',
  summit: 'conference',
  seminar: 'conference',
  webinar: 'conference',
  class: 'workshop',
  mixer: 'networking',
  retreat: 'team-building',
  offsite: 'team-building',
  rups: 'investor-meeting',
  'customer-appreciation': 'client-vip',
  'donor-stewardship': 'community-event',
};

/** The addresses that were pages of their own before the step and are aliases now. */
const FORMER_PAGES = ['anniversary-parties', 'customer-appreciation', 'brand-activations', 'field-marketing', 'summits-and-forums', 'donor-stewardship'];

test('no reader changed: the computed lists equal the lists as they stood, value for value and in the same order', () => {
  const ids: readonly string[] = BEFORE.map(([id]) => id);
  assert.equal(ids.length, 27);
  assert.deepEqual(templateCategories, ids);
  assert.deepEqual(Object.keys(templateCategoryLabels), ids);
  for (const [id, labelId, labelEn, form] of BEFORE) {
    assert.deepEqual(templateCategoryLabels[id], { id: labelId, en: labelEn }, id);
    assert.equal(templateEventTypes[id], form, id);
  }
  assert.deepEqual(
    Object.entries(templateEventTypes),
    BEFORE.map(([id, , , form]) => [id, form]),
    'the category-to-form pairs, in the order the shared creation vectors carry them',
  );
  assert.deepEqual([...EXCLUDED_CATEGORIES], EXCLUDED_BEFORE, 'the excluded set, in the order the shared creation vectors carry it');
  assert.deepEqual(
    CATALOG_GROUPS.map((group) => [group.id, group.label.en, group.label.id, [...group.categories]]),
    GROUPS_BEFORE.map(([id, en, indonesian, categories]) => [id, en, indonesian, [...categories]]),
  );
  assert.deepEqual({ ...CONFIGURABLE_PLACEMENTS }, { reunion: 'community-entertainment', retirement: 'business-organizations', gala: 'community-entertainment' });
  assert.deepEqual(Object.keys(CONFIGURABLE_PLACEMENTS), ['reunion', 'retirement', 'gala']);
  assert.deepEqual(discoverableCategories, ids.filter((id) => !EXCLUDED_BEFORE.includes(id)));
  assert.equal(discoverableCategories.length, 23);
});

test('each list is the registry read one way', () => {
  assert.deepEqual(
    OCCASIONS.map((occasion) => [occasion.id, occasion.labels.id, occasion.labels.en, occasion.profile]),
    BEFORE.map((row) => [...row]),
  );
  assert.deepEqual(templateCategories, OCCASIONS.map((occasion) => occasion.id));
  assert.deepEqual({ ...templateCategoryLabels }, Object.fromEntries(OCCASIONS.map((occasion) => [occasion.id, { ...occasion.labels }])));
  assert.deepEqual({ ...templateEventTypes }, Object.fromEntries(OCCASIONS.map((occasion) => [occasion.id, occasion.profile])));
  assert.deepEqual([...EXCLUDED_CATEGORIES], excludedOccasions().map((occasion) => occasion.id));
  assert.deepEqual(
    CATALOG_GROUPS.map((group) => ({ id: group.id, label: { ...group.label }, categories: [...group.categories] })),
    OCCASION_GROUPS.map((group) => ({ id: group.id, label: { ...group.label }, categories: occasionsInGroup(group.id).map((occasion) => occasion.id) })),
  );
  assert.deepEqual(
    Object.entries(CONFIGURABLE_PLACEMENTS),
    OCCASIONS.filter((occasion) => occasion.reviewable).map((occasion) => [occasion.id, occasion.group]),
  );
  for (const occasion of OCCASIONS) {
    assert.equal(isExcludedCategory(occasion.id), occasion.status === 'excluded', occasion.id);
    assert.equal(groupOfCategory(occasion.id), occasion.group, occasion.id);
  }
});

test('the rules of the registry: two states, one group and one place for an active occasion, a known form', () => {
  const ids = OCCASIONS.map((occasion) => occasion.id);
  assert.equal(new Set(ids).size, ids.length, 'no id twice');
  const groupIds: readonly string[] = OCCASION_GROUPS.map((group) => group.id);
  assert.equal(new Set(groupIds).size, 5);
  const forms: readonly string[] = OCCASION_PROFILES;
  assert.deepEqual(forms, ['wedding', 'birthday', 'aqiqah', 'tasyakuran', 'khitanan', 'corporate'], 'the six forms, as they stood');

  for (const occasion of OCCASIONS) {
    assert.match(occasion.id, SLUG, occasion.id);
    assert.ok(occasion.status === 'active' || occasion.status === 'excluded', `${occasion.id}: active or excluded, no third state (ADR-O22)`);
    assert.equal(occasion.group !== null, occasion.status === 'active', `${occasion.id}: in a group exactly when it is active`);
    if (occasion.group !== null) assert.ok(groupIds.includes(occasion.group), `${occasion.id}: a real group`);
    assert.ok(forms.includes(occasion.profile), `${occasion.id}: one of the six forms`);
    assert.ok(occasion.labels.id.length > 0 && occasion.labels.en.length > 0, `${occasion.id}: both labels`);
    if (occasion.reviewable) assert.equal(occasion.status, 'active', `${occasion.id}: only a placement can be reviewed`);
  }

  // A position is a gapless 1..n inside the one list an occasion is named in: its group's menu, or the excluded list.
  const lists = [...OCCASION_GROUPS.map((group) => occasionsInGroup(group.id)), excludedOccasions()];
  for (const list of lists) {
    assert.ok(list.length > 0);
    assert.deepEqual(list.map((occasion) => occasion.position), list.map((_, index) => index + 1), list.map((occasion) => occasion.id).join(', '));
  }
  assert.equal(lists.flat().length, OCCASIONS.length, 'every occasion is in exactly one list');
  assert.equal(new Set(lists.flat().map((occasion) => occasion.id)).size, OCCASIONS.length);
  assert.equal(OCCASIONS.filter((occasion) => occasion.status === 'active').length, 23, 'the launch list (decisions.md §7)');
  assert.equal(excludedOccasions().length, 4);

  // Every template belongs to an occasion, and every occasion has a template (the mocks; ADR-O23).
  const known = new Set<string>(ids);
  for (const template of invitationTemplates) assert.ok(known.has(template.category), `${template.slug}: ${template.category}`);
  for (const occasion of OCCASIONS) assert.ok(invitationTemplates.some((template) => template.category === occasion.id), `${occasion.id} has a template`);
  assert.equal(invitationTemplates.filter((template) => !isExcludedCategory(template.category)).length, 53);
  assert.equal(invitationTemplates.filter((template) => isExcludedCategory(template.category)).length, 11);

  assert.doesNotMatch(source('lib/occasions/registry.ts'), /^import /m, 'the registry is data and imports nothing, so every layer can read it');
});

test('the page table: one address per occasion, none shared, and a page exactly for an active one (AR-49)', () => {
  assert.deepEqual(Object.fromEntries(OCCASIONS.map((occasion) => [occasion.id, occasion.pages.eventType])), PAGES);
  assert.deepEqual({ ...EVENT_TYPE_CATEGORY }, Object.fromEntries(OCCASIONS.map((occasion) => [occasion.pages.eventType, occasion.id])), 'the table is the registry read by address');

  const entries = Object.entries(EVENT_TYPE_CATEGORY);
  assert.equal(entries.length, 27);
  assert.equal(new Set(entries.map(([, category]) => category)).size, 27, 'no category is named by two addresses');
  // The two defects of AR-49.
  assert.deepEqual(entries.filter(([, category]) => category === 'anniversary').map(([slug]) => slug), ['wedding-anniversaries']);
  assert.deepEqual(entries.filter(([, category]) => category === 'corporate').map(([slug]) => slug), ['internal-meetings-and-trainings']);
  assert.equal(Object.hasOwn(EVENT_TYPE_CATEGORY, 'anniversary-parties'), false);

  const titles = marketingTitles['event-types'].map(slugifyMarketingTitle);
  const built = new Set(marketingPages['event-types'].map((page) => page.slug));
  const ids = new Map<string, string>(OCCASIONS.map((occasion) => [occasion.id, occasion.id]));
  for (const occasion of OCCASIONS) {
    const address = occasion.pages.eventType;
    assert.match(address, SLUG, occasion.id);
    assert.ok(titles.includes(address), `${occasion.id}: ${address} is generated from a title`);
    assert.equal(built.has(address), occasion.status === 'active', `${occasion.id}: ${address} is a page exactly when the occasion is active`);
    assert.equal(getMarketingPage('event-types', address) !== undefined, occasion.status === 'active', address);
    // An address that reads like an id is that occasion's own id, so a name never leads to two occasions.
    if (ids.has(address)) assert.equal(address, occasion.id, `${address} is the address of ${occasion.id}`);
  }

  assert.equal(new Set(titles).size, titles.length, 'no two titles generate one address');
  assert.equal(titles.length, 44);
  assert.equal(built.size, 40, '44 titles, less the four of the excluded categories');
  // What has no category is not an occasion: 16 audience pages (step E.6) and `holiday-parties` (step B.2, Q-O16).
  const unmapped = titles.filter((slug) => !Object.hasOwn(EVENT_TYPE_CATEGORY, slug));
  assert.equal(unmapped.length, 17);
  assert.ok(unmapped.includes('holiday-parties') && unmapped.includes('enterprise') && unmapped.includes('media-and-publishing'));
});

test('aliases: a synonym resolves to one active occasion and builds no page', () => {
  const all = OCCASIONS.flatMap((occasion) => occasion.aliases.map((alias) => [alias, occasion.id] as const));
  assert.deepEqual(Object.fromEntries(all), ALIASES);
  assert.equal(new Set(all.map(([alias]) => alias)).size, all.length, 'no alias names two occasions');

  const ids = new Set<string>(OCCASIONS.map((occasion) => occasion.id));
  const addresses = new Set<string>(OCCASIONS.map((occasion) => occasion.pages.eventType));
  const titles = new Set(marketingTitles['event-types'].map(slugifyMarketingTitle));
  for (const occasion of OCCASIONS) {
    if (occasion.status === 'excluded') assert.deepEqual([...occasion.aliases], [], `${occasion.id}: no synonym leads to an excluded occasion`);
    for (const alias of occasion.aliases) {
      assert.match(alias, SLUG, alias);
      assert.equal(ids.has(alias), false, `${alias} is not also an id`);
      assert.equal(addresses.has(alias), false, `${alias} is not also a page address`);
      assert.equal(titles.has(alias), false, `${alias} is generated from no title: an alias builds no page`);
      assert.equal(getMarketingPage('event-types', alias), undefined, alias);
      assert.equal(activeOccasionFor(alias)?.id, occasion.id, alias);
      assert.equal(activeOccasionFor(alias)?.status, 'active', alias);
    }
  }
  for (const former of FORMER_PAGES) assert.ok(Object.hasOwn(ALIASES, former), `${former} was a page and is an alias now`);

  // An id and a page address resolve too. Nothing resolves to an excluded occasion, and any other name to nothing.
  for (const occasion of OCCASIONS) {
    const expected = occasion.status === 'active' ? occasion.id : undefined;
    assert.equal(activeOccasionFor(occasion.id)?.id, expected, occasion.id);
    assert.equal(activeOccasionFor(occasion.pages.eventType)?.id, expected, occasion.pages.eventType);
  }
  assert.equal(activeOccasionFor('  Webinar ')?.id, 'conference', 'the case and the outer spaces do not matter');
  for (const other of ['', 'no-such-occasion', 'holiday-parties', 'enterprise', 'constructor', '__proto__', 'toString']) {
    assert.equal(activeOccasionFor(other), undefined, JSON.stringify(other));
  }
});

test('an alias address keeps answering: a permanent redirect to the one page of its occasion', async () => {
  const redirects = await nextConfig.redirects!();
  const bySource = (a: { source: string }, b: { source: string }) => a.source.localeCompare(b.source);
  const expected = Object.entries(ALIASES).map(([alias, id]) => ({ source: `/event-types/${alias}`, destination: `/event-types/${PAGES[id]}`, permanent: true }));
  assert.deepEqual([...redirects].sort(bySource), expected.sort(bySource), 'one redirect per alias and no other');
  assert.equal(redirects.length, 17);

  const built = new Set(marketingPages['event-types'].map((page) => page.slug));
  for (const { source, destination } of redirects) {
    assert.equal(built.has(destination.slice('/event-types/'.length)), true, `${source} leads to a page that is built`);
    assert.equal(built.has(source.slice('/event-types/'.length)), false, `${source} is not a page itself`);
  }
  // The six addresses that were pages before the step still lead somewhere, and nothing leads to an excluded occasion.
  for (const former of FORMER_PAGES) assert.ok(redirects.some((redirect) => redirect.source === `/event-types/${former}`), former);
  for (const occasion of excludedOccasions()) {
    assert.equal(redirects.some((redirect) => redirect.destination === `/event-types/${occasion.pages.eventType}`), false, occasion.id);
  }
});

test('no surface keeps a list of its own: the four files read the registry', () => {
  const templates = source('lib/invitation/templates.ts');
  assert.match(templates, /^export type TemplateCategory = OccasionId;$/m);
  assert.match(templates, /^export const templateCategoryLabels = Object\.fromEntries\($/m);
  assert.doesNotMatch(templates, /\| 'wedding'|wedding: \{ id: 'Pernikahan'/, 'neither the ids nor the labels are written here');

  const forms = source('lib/invitation/template-event-types.ts');
  assert.match(forms, /^export type CoreEventType = OccasionProfile;$/m);
  assert.match(forms, /^export const templateEventTypes = Object\.fromEntries\($/m);
  assert.doesNotMatch(forms, /'tasyakuran'/, 'no form is written here');

  const discovery = source('lib/catalog/discovery.ts');
  assert.match(discovery, /^export const EXCLUDED_CATEGORIES: readonly TemplateCategory\[\] = excludedOccasions\(\)\.map\(\(occasion\) => occasion\.id\);$/m);
  assert.match(discovery, /^export type CatalogGroupId = OccasionGroupId;$/m);
  assert.doesNotMatch(discovery, /FIXED_PLACEMENTS|GROUP_LABELS|'aqiqah-khitanan'|'weddings'|'reunion'/, 'no category id and no group id is written in the discovery rule');

  const pages = source('app/marketing-registry.ts');
  assert.match(pages, /^export const EVENT_TYPE_CATEGORY: Readonly<Record<string, TemplateCategory>> = Object\.fromEntries\($/m);
  assert.doesNotMatch(pages, /'wedding-anniversaries': 'anniversary'|weddings: 'wedding'/, 'no address is joined to a category by hand');

  for (const [path, text] of [['lib/invitation/templates.ts', templates], ['lib/invitation/template-event-types.ts', forms], ['lib/catalog/discovery.ts', discovery], ['app/marketing-registry.ts', pages]] as const) {
    assert.match(text, /from '(?:@\/lib|\.\.)\/occasions\/registry';/, `${path} reads the registry`);
  }
});

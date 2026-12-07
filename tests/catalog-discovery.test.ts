// Catalog discovery: one eligibility rule for every public listing and the six browsing groups, with shareable filter URLs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ALL_GROUP_LABEL,
  CATALOG_GROUPS,
  CONFIGURABLE_PLACEMENTS,
  EXCLUDED_CATEGORIES,
  NO_FILTERS,
  activeTemplateBySlug,
  catalogGroupCounts,
  catalogHref,
  discoverableCategories,
  discoverableTemplates,
  filterCatalog,
  groupOfCategory,
  isDiscoverableCategory,
  parseCatalogFilters,
} from '@/lib/catalog/discovery';
import { getTemplateBySlug, invitationTemplates, templateCategories } from '@/lib/invitation/templates';

const query = (search: string) => new URLSearchParams(search);

test('the four removed categories are left out of discovery and nothing else is', () => {
  assert.deepEqual([...EXCLUDED_CATEGORIES].sort(), ['aqiqah-khitanan', 'holiday-gathering', 'syukuran', 'tahlilan']);
  for (const category of EXCLUDED_CATEGORIES) assert.equal(isDiscoverableCategory(category), false, category);

  const hiddenTemplates = invitationTemplates.filter((template) => !discoverableTemplates.includes(template));
  assert.ok(hiddenTemplates.length > 0, 'the registry still holds hidden templates');
  for (const template of hiddenTemplates) {
    assert.ok((EXCLUDED_CATEGORIES as readonly string[]).includes(template.category), template.slug);
  }
  assert.equal(discoverableCategories.length, templateCategories.length - EXCLUDED_CATEGORIES.length);
});

test('an excluded template stays in the registry, so existing invitations keep resolving; it has no public page (B.12)', () => {
  for (const template of invitationTemplates.filter((entry) => !isDiscoverableCategory(entry.category))) {
    assert.equal(getTemplateBySlug(template.slug), template, template.slug);
    assert.equal(activeTemplateBySlug(template.slug), undefined, `${template.slug} is not a template a page or a creation may read`);
    assert.equal(groupOfCategory(template.category), null, `${template.slug} belongs to no browsing group`);
  }
});

test('the menu is exactly All plus five groups, in order, with English labels', () => {
  assert.equal(ALL_GROUP_LABEL.en, 'All');
  assert.deepEqual(
    CATALOG_GROUPS.map((group) => group.label.en),
    ['Weddings', 'Birthdays', 'Family & Private Events', 'Business & Organizations', 'Community & Entertainment'],
  );
});

test('every discoverable category sits in exactly one group', () => {
  const placed = CATALOG_GROUPS.flatMap((group) => group.categories);
  assert.equal(new Set(placed).size, placed.length, 'no category is listed twice');
  assert.deepEqual([...placed].sort(), [...discoverableCategories].sort());
});

test('All shows every eligible template once and the group counts add up to it', () => {
  const all = filterCatalog(NO_FILTERS);
  assert.equal(all.length, discoverableTemplates.length);
  assert.equal(new Set(all.map((template) => template.slug)).size, all.length);

  const counts = catalogGroupCounts();
  assert.equal(counts.all, all.length);
  assert.equal(CATALOG_GROUPS.reduce((sum, group) => sum + counts[group.id], 0), counts.all);
  for (const group of CATALOG_GROUPS) assert.ok(counts[group.id] > 0, `${group.id} is not empty`);
});

test('reunion, retirement and gala follow their configurable placement', () => {
  for (const [category, group] of Object.entries(CONFIGURABLE_PLACEMENTS)) {
    assert.equal(groupOfCategory(category as keyof typeof CONFIGURABLE_PLACEMENTS), group, category);
  }
});

test('a group filter only returns that group, and a category filter narrows inside it', () => {
  const weddings = filterCatalog({ ...NO_FILTERS, group: 'weddings' });
  assert.ok(weddings.every((template) => groupOfCategory(template.category) === 'weddings'));
  assert.ok(weddings.some((template) => template.category === 'anniversary'), 'related wedding subcategories are included');

  const anniversaries = filterCatalog({ ...NO_FILTERS, group: 'weddings', category: 'anniversary' });
  assert.ok(anniversaries.length > 0 && anniversaries.every((template) => template.category === 'anniversary'));
});

test('filters survive a round trip through the URL', () => {
  const filters = { group: 'weddings', category: 'anniversary', style: 'floral' } as const;
  const href = catalogHref(filters);
  assert.equal(href, '/templates?group=weddings&category=anniversary&style=floral');
  assert.deepEqual(parseCatalogFilters(query(href.split('?')[1])), filters);
  assert.equal(catalogHref(NO_FILTERS), '/templates', 'the unfiltered catalog keeps its plain URL');
});

test('unknown, hidden or inconsistent query values fall back to all instead of an empty page', () => {
  assert.deepEqual(parseCatalogFilters(query('group=nope&category=nope&style=nope')), NO_FILTERS);
  assert.deepEqual(parseCatalogFilters(query('category=tahlilan')), NO_FILTERS, 'a hidden category is not a filter');
  assert.deepEqual(parseCatalogFilters(query('group=family-private&category=syukuran')), { ...NO_FILTERS, group: 'family-private' }, 'an old syukuran link still opens its group');
  assert.deepEqual(
    parseCatalogFilters(query('group=birthdays&category=wedding')),
    { ...NO_FILTERS, group: 'birthdays' },
    'a category outside the chosen group is dropped',
  );
});

test('event-type pages follow the same rule: an excluded category has no page at all (B.12)', async () => {
  const { EVENT_TYPE_CATEGORY, getMarketingPage, marketingPages, marketingTitles, slugifyMarketingTitle } = await import('../app/marketing-registry');
  const titles = new Set(marketingTitles['event-types'].map(slugifyMarketingTitle));
  const pages = new Set(marketingPages['event-types'].map((page) => page.slug));
  for (const [slug, category] of Object.entries(EVENT_TYPE_CATEGORY)) {
    assert.ok(titles.has(slug), `${slug} is generated from a real event-type title`);
    assert.ok((templateCategories as readonly string[]).includes(category), `${slug} maps to a real category`);
    assert.equal(pages.has(slug), isDiscoverableCategory(category), `${slug}: a page exactly when its category is active`);
  }
  for (const excluded of EXCLUDED_CATEGORIES) {
    const addresses = Object.entries(EVENT_TYPE_CATEGORY).filter(([, category]) => category === excluded);
    assert.ok(addresses.length > 0, `${excluded} has an event-type address to check`);
    for (const [slug] of addresses) assert.equal(getMarketingPage('event-types', slug), undefined, `${slug} resolves to nothing`);
  }
  assert.ok(pages.has('weddings') && pages.has('birthdays'), 'active types keep their page');
  assert.equal(pages.size, titles.size - 4, 'exactly the four excluded types have no page');
  assert.equal(marketingPages.features.length, marketingTitles.features.length, 'other categories are untouched');
});

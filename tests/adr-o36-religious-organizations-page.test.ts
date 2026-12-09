// ADR-O36 (the owner, 2026-12-09, thirty-second session; closes Q-O16 (c) and LK-07): the audience page for religious
// organisations stays public. It is an audience page, like the ones for schools or nonprofits: it says who invites and
// names no rite, so it is not an occasion, it belongs to no excluded category, and it quotes no scripture. The decision
// changes nothing for the four excluded categories, which still build no page.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildMarketingPages, EVENT_TYPE_CATEGORY, EVENT_TYPE_KIND_OF, isExcludedEventType } from '../app/marketing-registry';
import { PRIVATE_PATHS, publicPagePaths, sitemapFor } from '../app/public-pages';
import { isExcludedCategory } from '../lib/catalog/discovery';
import { looksReligious } from '../lib/invitation/religious-text';

const SLUG = 'religious-organizations';
const ADDRESS = `/event-types/${SLUG}`;

test('ADR-O36: the audience page for religious organisations is built, available and offered to search engines', () => {
  const page = buildMarketingPages({})['event-types'].find((entry) => entry.slug === SLUG);
  assert.ok(page, 'the page is built');
  assert.equal(page.availability, 'available');
  assert.equal(page.status, 'available', 'with every flag at its default the page claims nothing that is switched off');
  assert.ok(publicPagePaths({}).includes(ADDRESS), 'it is one of the public pages');
  assert.ok(sitemapFor('https://invitesion.test', {}).some((entry) => entry.url === `https://invitesion.test${ADDRESS}`), 'the sitemap lists it');
  assert.ok(!PRIVATE_PATHS.some((path) => ADDRESS.startsWith(path)), 'robots.txt does not close it');
});

test('ADR-O36: it is an audience page, not an occasion, and it quotes no scripture', () => {
  assert.ok(!Object.hasOwn(EVENT_TYPE_CATEGORY, SLUG), 'no occasion owns the address');
  assert.ok(!Object.hasOwn(EVENT_TYPE_KIND_OF, SLUG), 'it is not one kind of an occasion either');
  assert.equal(isExcludedEventType(SLUG), false);
  const page = buildMarketingPages({})['event-types'].find((entry) => entry.slug === SLUG);
  assert.ok(page);
  const texts = [page.summary, ...page.highlights.flatMap((highlight) => [highlight.title, highlight.text])];
  assert.ok(texts.length >= 3, 'the page has copy to read');
  for (const text of texts) assert.equal(looksReligious(text), false, `“${text}” carries no religious wording`);
});

test('ADR-O36: the decision opens no excluded category', () => {
  const built = new Set(buildMarketingPages({})['event-types'].map((entry) => entry.slug));
  const excluded = Object.entries(EVENT_TYPE_CATEGORY).filter(([, category]) => isExcludedCategory(category));
  assert.equal(excluded.length, 4, 'four categories are excluded (ADR-O22)');
  for (const [slug] of excluded) {
    assert.equal(isExcludedEventType(slug), true, slug);
    assert.ok(!built.has(slug), `${slug} builds no page`);
    assert.ok(!publicPagePaths({}).includes(`/event-types/${slug}`), `${slug} is not a public page`);
  }
});

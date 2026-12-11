// Step E.6 (LK-31, AR-49; D-146, fifty-fourth session): every audience page is attached to active occasions.
//
// An audience page ("Healthcare", "Higher education") says who invites, not what is celebrated, so it is no occasion and
// owns no design. Until this step the 16 of them were offered to search engines with the generic copy and led nowhere.
// Each now names the active occasions such a host most often invites to, and the page leads to them. The same table is
// the build rule of step B.2 for this route: an address under `/event-types` is an occasion's own page, one kind of an
// active occasion, or an audience page attached to active occasions, and exactly one of the three; anything else throws
// when the registry is loaded, which fails the build.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  AUDIENCE_OCCASIONS,
  audienceOccasionPages,
  buildMarketingPages,
  EVENT_TYPE_CATEGORY,
  EVENT_TYPE_KIND_OF,
  eventTypePlacementIssues,
  marketingTitles,
  slugifyMarketingTitle,
} from '../app/marketing-registry';
import { publicPagePaths, sitemapFor } from '../app/public-pages';
import { isExcludedCategory } from '../lib/catalog/discovery';
import { nicheProfileOf } from '../lib/occasions/profiles';
import { OCCASIONS } from '../lib/occasions/registry';

const THE_SIXTEEN = [
  'enterprise', 'businesses', 'financial-services', 'agencies', 'nonprofits-and-foundations', 'healthcare',
  'associations-and-membership', 'government-and-ngo', 'higher-education', 'k-12-schools', 'independent-schools',
  'religious-organizations', 'hospitality-and-venues', 'bars-and-restaurants', 'real-estate', 'media-and-publishing',
];
const slugs = marketingTitles['event-types'].map(slugifyMarketingTitle);
const occasionById = new Map(OCCASIONS.map((occasion) => [occasion.id, occasion]));
const built = buildMarketingPages({})['event-types'];

test('E.6: the attached pages are exactly the 16 audience pages the crosswalk names', () => {
  assert.deepEqual(Object.keys(AUDIENCE_OCCASIONS).sort(), [...THE_SIXTEEN].sort());
  for (const slug of THE_SIXTEEN) assert.ok(slugs.includes(slug), `${slug} is a title of the route`);
});

test('E.6: each audience page names one to four active occasions, each with a niche profile and a page of its own', () => {
  for (const [slug, attached] of Object.entries(AUDIENCE_OCCASIONS)) {
    assert.ok(attached.length >= 1 && attached.length <= 4, `${slug} names ${attached.length}`);
    assert.equal(new Set(attached).size, attached.length, `${slug} names no occasion twice`);
    for (const id of attached) {
      const occasion = occasionById.get(id);
      assert.ok(occasion, `${slug}: ${id} is an occasion of the registry`);
      assert.equal(occasion.status, 'active', `${slug}: ${id} is active`);
      assert.equal(isExcludedCategory(id), false, `${slug}: ${id} is not excluded`);
      assert.ok(nicheProfileOf(occasion), `${slug}: ${id} has the niche profile that backs the page`);
      assert.ok(built.some((page) => page.slug === occasion.pages.eventType), `${slug}: ${id} has a built page to lead to`);
    }
  }
});

test('E.6 and B.2: every address of the route is placed exactly once, and the shipped tables raise no issue', () => {
  assert.deepEqual(eventTypePlacementIssues(), []);
  for (const slug of slugs) {
    const places = [Object.hasOwn(EVENT_TYPE_CATEGORY, slug), Object.hasOwn(EVENT_TYPE_KIND_OF, slug), Object.hasOwn(AUDIENCE_OCCASIONS, slug)];
    assert.equal(places.filter(Boolean).length, 1, `${slug} is an occasion's page, a kind of one, or an audience page`);
  }
});

test('E.6 and B.2: the rule fails as designed', () => {
  const issues = (audience: Record<string, readonly string[]>, extraSlugs: string[] = []) =>
    eventTypePlacementIssues([...slugs, ...extraSlugs], audience as typeof AUDIENCE_OCCASIONS);
  const shipped = AUDIENCE_OCCASIONS as Record<string, readonly string[]>;

  assert.match(issues({ ...shipped, healthcare: ['syukuran'] }).join('\n'), /healthcare.*syukuran.*excluded/, 'an excluded occasion');
  assert.match(issues({ ...shipped, healthcare: ['holiday-gathering'] }).join('\n'), /healthcare.*holiday-gathering.*excluded/, 'the excluded holiday category');
  assert.match(issues({ ...shipped, healthcare: ['no-such-occasion'] }).join('\n'), /healthcare.*no-such-occasion.*not an occasion/, 'an unknown occasion');
  assert.match(issues({ ...shipped, healthcare: [] }).join('\n'), /healthcare.*no occasion/, 'an audience page attached to nothing');
  assert.match(issues({ ...shipped, healthcare: ['conference', 'conference'] }).join('\n'), /healthcare.*twice/, 'one occasion named twice');
  assert.match(issues(shipped, ['pop-up-shops']).join('\n'), /pop-up-shops.*belongs to no occasion/, 'a title nobody placed');
  assert.match(issues({ ...shipped, weddings: ['wedding'] }).join('\n'), /weddings.*more than one/, 'an occasion page that is also an audience page');
  const { healthcare: _dropped, ...withoutOne } = shipped;
  assert.match(issues(withoutOne).join('\n'), /healthcare.*belongs to no occasion/, 'an audience page left out of the table');
  assert.match(issues({ ...shipped, 'not-a-title': ['conference'] }).join('\n'), /not-a-title.*no title/, 'an entry for a page that does not exist');
});

test('E.6: an audience page leads to the pages of its occasions, in the order the table names them', () => {
  for (const slug of THE_SIXTEEN) {
    const pages = audienceOccasionPages(slug, built);
    assert.deepEqual(pages.map((page) => EVENT_TYPE_CATEGORY[page.slug]), [...AUDIENCE_OCCASIONS[slug]], slug);
  }
  assert.deepEqual(audienceOccasionPages('weddings', built), [], 'an occasion page is no audience page');
  const detail = readFileSync(new URL('../components/site/registry/registry-pages.tsx', import.meta.url), 'utf8');
  assert.match(detail, /audienceOccasionPages\(page\.slug, marketingPages\['event-types'\]\)/, 'the detail page reads the table');
  assert.match(detail, /id="occasions-title"/, 'and shows it as a section of its own');
});

test('E.6: none of the 16 left the index, and the religious-organisations page keeps what ADR-O36 decided', () => {
  const paths = publicPagePaths({});
  const listed = new Set(sitemapFor('https://invitesion.test', {}).map((entry) => entry.url));
  for (const slug of THE_SIXTEEN) {
    const page = built.find((entry) => entry.slug === slug);
    assert.ok(page, `${slug} is built`);
    assert.equal(page.status, 'available', `${slug} is offered to search engines`);
    assert.ok(paths.includes(`/event-types/${slug}`), `${slug} is a public page`);
    assert.ok(listed.has(`https://invitesion.test/event-types/${slug}`), `${slug} is in the sitemap`);
  }
  // It says who invites and names no rite: one occasion, the community event, and none of a family's ceremonies.
  assert.deepEqual([...AUDIENCE_OCCASIONS['religious-organizations']], ['community-event']);
});

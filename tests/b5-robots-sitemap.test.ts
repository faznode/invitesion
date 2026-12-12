// Step B.5 (LK-06, AR-07, AUD-08): `robots.txt` and the sitemap are generated from the registries the pages are built
// from. The sitemap lists every page offered to search engines and no other address: no excluded occasion, no alias,
// no excluded template, no page kept out of search by its claims (B-022), no private surface. `robots.txt` disallows
// every private surface, and a top-level route added under `app/` must be classified as one or the other.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { buildMarketingPages, marketingIndexPaths, type MarketingCategory } from '../app/marketing-registry';
import { LINK_PREVIEW_AGENTS, PRIVATE_PATHS, publicPagePaths, robotsFor, sitemapFor } from '../app/public-pages';
import { discoverableTemplates, EXCLUDED_CATEGORIES } from '../lib/catalog/discovery';
import { WORLDS } from '../lib/catalog/worlds';
import { publishedHelpArticles } from '../lib/help/articles';
import { invitationTemplates } from '../lib/invitation/templates';
import { OCCASIONS } from '../lib/occasions/registry';

const ENV = {} as Record<string, string | undefined>;
const ORIGIN = 'https://invitesion.test';
const CATEGORIES: MarketingCategory[] = ['event-types', 'features', 'resources'];
const paths = publicPagePaths(ENV);
const listed = new Set(paths);
const excluded = new Set<string>(EXCLUDED_CATEGORIES);
/** `robots.txt` matches by prefix. */
const disallowed = (path: string) => PRIVATE_PATHS.some((prefix) => path.startsWith(prefix));

test('B.5: the sitemap gives each listed page one absolute address on one origin, and nothing without an origin', () => {
  assert.equal(listed.size, paths.length, 'no address twice');
  for (const path of paths) assert.match(path, /^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/, `${path} is a plain path`);
  for (const path of ['/', '/templates', '/pricing', '/resources/help-center', ...WORLDS.map((world) => world.path), ...Object.values(marketingIndexPaths)]) {
    assert.ok(listed.has(path), `${path} is listed`);
  }
  const expected = paths.map((path) => ({ url: `${ORIGIN}${path}` }));
  assert.deepEqual(sitemapFor(ORIGIN, ENV), expected);
  assert.deepEqual(sitemapFor(`${ORIGIN}//`, ENV), expected, 'a trailing slash on the origin adds none to an address');
  assert.deepEqual(sitemapFor('', ENV), [], 'a sitemap of relative addresses is not a sitemap');
});

test('B.5: an occasion is listed by its one page when it is active, and by nothing when it is excluded or an alias', () => {
  const pages = buildMarketingPages(ENV)['event-types'];
  let listedOccasions = 0;
  for (const occasion of OCCASIONS) {
    const path = `/event-types/${occasion.pages.eventType}`;
    for (const alias of occasion.aliases) assert.ok(!listed.has(`/event-types/${alias}`), `${alias} is an alias: it redirects and is not listed`);
    if (occasion.status === 'excluded') {
      assert.ok(!listed.has(path), `${occasion.id} is excluded: ${path} is not listed`);
      continue;
    }
    const page = pages.find((candidate) => candidate.slug === occasion.pages.eventType);
    assert.ok(page, `${occasion.id} is active: its page ${path} is built`);
    assert.equal(listed.has(path), page.status === 'available', `${path}: listed exactly when its claims are available`);
    if (listed.has(path)) listedOccasions += 1;
  }
  assert.ok(listedOccasions > 0 && listed.has('/event-types/weddings'), 'active occasions are listed');
});

test('B.5: every template of an active category is listed, and no template of an excluded one', () => {
  for (const template of invitationTemplates) {
    assert.equal(listed.has(`/templates/${template.slug}`), !excluded.has(template.category), `${template.slug} (${template.category})`);
  }
  const templatePages = paths.filter((path) => path.startsWith('/templates/'));
  assert.equal(templatePages.length, discoverableTemplates.length);
  // The leak sweep's rule for a listing (`scripts/discovery-leak-sweep.ts`): no address names an excluded thing at all.
  const excludedNames = new Set<string>([
    ...excluded,
    ...OCCASIONS.filter((occasion) => occasion.status === 'excluded').map((occasion) => occasion.pages.eventType),
    ...invitationTemplates.filter((template) => excluded.has(template.category)).map((template) => template.slug),
  ]);
  for (const path of paths) {
    for (const segment of path.split('/')) assert.ok(!excludedNames.has(segment), `${path} names the excluded ${segment}`);
  }
});

test('B.5: a page kept out of search by its claims (B-022) is not listed; a published help article is', () => {
  const pages = buildMarketingPages(ENV);
  for (const category of CATEGORIES) {
    for (const page of pages[category]) {
      const path = `${marketingIndexPaths[category]}/${page.slug}`;
      // `/resources/help-center` is a page of its own (G-061), listed whatever the registry says about its title.
      if (path === '/resources/help-center') continue;
      assert.equal(listed.has(path), page.status === 'available', `${path} is ${page.status}`);
    }
  }
  assert.ok(!listed.has('/features/salesforce'), 'an integration that does not exist is not offered to search engines');
  const articles = publishedHelpArticles(ENV).map((article) => `/resources/help-center/${article.slug}`);
  assert.deepEqual(paths.filter((path) => path.startsWith('/resources/help-center/')).sort(), articles.sort());
});

test('B.5: robots.txt disallows every private surface, names the sitemap, and leaves every listed page open', () => {
  const robots = robotsFor(`${ORIGIN}/`);
  const [everyone, previews] = robots.rules as Array<{ userAgent?: string | string[]; allow?: string | string[]; disallow?: string | string[] }>;
  assert.equal(everyone.userAgent, '*');
  assert.deepEqual(everyone.disallow, [...PRIVATE_PATHS]);
  for (const prefix of ['/admin', '/dashboard', '/api/', '/i/', '/create/', '/register/', '/join/', '/theme-studio']) {
    assert.ok((PRIVATE_PATHS as readonly string[]).includes(prefix), `${prefix} is private`);
  }
  assert.equal(robots.sitemap, `${ORIGIN}/sitemap.xml`);
  assert.equal(robotsFor('').sitemap, undefined, 'no origin: no sitemap line');
  for (const path of paths) assert.ok(!disallowed(path), `${path} is listed, so it is not disallowed`);
  // A fetcher that builds the preview of a shared link keeps guest links (B-010) and nothing else that is private.
  assert.deepEqual(previews.userAgent, [...LINK_PREVIEW_AGENTS]);
  assert.deepEqual(previews.disallow, PRIVATE_PATHS.filter((prefix) => prefix !== '/i/'));
  // An excluded page does not exist, so nothing about it is declared: also a `Disallow` line naming one is a listing.
  const text = JSON.stringify(robots);
  for (const category of excluded) assert.ok(!text.includes(category), `robots.txt does not name ${category}`);
});

/**
 * The first URL segment of every page and route handler under `app/`; a route group `(name)` is not a segment.
 * `app/[...missing]` is no address of its own: it answers 404 for every address no route knows (step A.7 (a)), so there
 * is nothing to list and nothing to disallow.
 */
function topLevelRoutes(): string[] {
  const found = new Set<string>();
  const walk = (dir: string, first: string | null) => {
    for (const entry of readdirSync(join(process.cwd(), dir), { withFileTypes: true })) {
      if (dir === 'app' && entry.name === '[...missing]') continue;
      if (entry.isDirectory()) walk(`${dir}/${entry.name}`, first ?? (/^\(.*\)$/.test(entry.name) ? null : entry.name));
      else if (first && /^(page|route)\.tsx?$/.test(entry.name)) found.add(first);
    }
  };
  walk('app', null);
  return [...found].sort();
}

test('B.5: every top-level route under app/ is classified: offered to search engines, or disallowed', () => {
  const routes = topLevelRoutes();
  assert.ok(routes.length >= 20, `the walk found the routes (${routes.length})`);
  const under = (candidates: readonly string[], segment: string) => candidates.some((path) => path === `/${segment}` || path.startsWith(`/${segment}/`));
  const unclassified = routes.filter((segment) => under(paths, segment) === under(PRIVATE_PATHS, segment));
  assert.deepEqual(
    unclassified,
    [],
    'a top-level route is listed in the sitemap or disallowed in robots.txt, never both and never neither: add it to app/public-pages.ts',
  );
});

test('B.5: the two metadata routes answer with these functions', () => {
  const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
  assert.match(read('app/robots.ts'), /robotsFor\(await getPublicOrigin\(\)\)/);
  assert.match(read('app/sitemap.ts'), /sitemapFor\(await getPublicOrigin\(\)\)/);
});

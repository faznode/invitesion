// B.12 (ADR-O22, D-090; docs/build/contracts.md §9; AR-39): an excluded category has no public page.
// Fifteen addresses answered 200 with `noindex` (the "hidden" state the owner removed): the 11 template pages and the
// 4 event-type pages of the four excluded categories. They now answer not found, exactly as an unknown address does, and
// none is in a route's static parameters. The workspace's theme list offers active themes only. Unchanged: a published
// invitation of an excluded category keeps answering on its guest link for its active period (ADR-O24).
// The served answers (404 for the fifteen, 200 for the guest link) are measured on a running instance by
// `scripts/discovery-leak-sweep.ts` and recorded in docs/build/leak-register.md §2. Fictional data only.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
// First: the stand-ins for `server-only` and POSTGRES_URL that the guest page's renderer needs at import.
import { fixtureInvitation, renderGuestPage } from './support/render-guest-page';
import { workspaceThemeList } from '../app/(customer)/dashboard/templates/theme-list';
import {
  EVENT_TYPE_CATEGORY,
  buildMarketingPages,
  getMarketingPage,
  isExcludedEventType,
  marketingPages,
  marketingTitles,
  slugifyMarketingTitle,
} from '../app/marketing-registry';
import { EXCLUDED_CATEGORIES, activeTemplateBySlug, creatableTemplateBySlug, isExcludedCategory } from '../lib/catalog/discovery';
import { isExcludedTemplateCategory } from '../lib/invitation/creation-rules';
import type { DetailConfig } from '../lib/invitation/detail-config';
import { catalogDefaultConfig } from '../lib/invitation/template-defaults';
import { templateEventTypes } from '../lib/invitation/template-event-types';
import { invitationTemplates } from '../lib/invitation/templates';
import { initialDraftConfig } from '../lib/invitation/trial';

const ROOT = process.cwd();
const source = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const excludedTemplates = invitationTemplates.filter((template) => isExcludedCategory(template.category));
const activeTemplates = invitationTemplates.filter((template) => !isExcludedCategory(template.category));
const excludedEventTypes = Object.entries(EVENT_TYPE_CATEGORY).filter(([, category]) => isExcludedCategory(category));
const eventTypeTitleSlugs = marketingTitles['event-types'].map(slugifyMarketingTitle);

test('the fifteen addresses: 11 template pages and 4 event-type pages of the four excluded categories', () => {
  assert.equal(excludedTemplates.length, 11);
  assert.equal(activeTemplates.length, 53);
  assert.deepEqual(
    excludedEventTypes.map(([slug, category]) => [slug, category]).sort(),
    [
      ['aqiqah-and-khitanan', 'aqiqah-khitanan'],
      ['celebrations-of-life', 'tahlilan'],
      ['holiday-gatherings', 'holiday-gathering'],
      ['syukuran', 'syukuran'],
    ],
  );
  for (const category of EXCLUDED_CATEGORIES) {
    assert.ok(excludedTemplates.some((template) => template.category === category), `${category} has a template page to refuse`);
    assert.equal(excludedEventTypes.filter(([, mapped]) => mapped === category).length, 1, `${category} has exactly one event-type address to refuse`);
  }
  // The four addresses are generated from titles the registry still holds; without that the refusal would test nothing.
  for (const [slug] of excludedEventTypes) assert.ok(eventTypeTitleSlugs.includes(slug), `${slug} is generated from a title`);
});

test('a template page exists only for a template of an active category', () => {
  for (const template of excludedTemplates) assert.equal(activeTemplateBySlug(template.slug), undefined, template.slug);
  for (const template of activeTemplates) assert.equal(activeTemplateBySlug(template.slug), template, template.slug);
  for (const unknown of ['no-such-theme', '', 'constructor', '__proto__']) assert.equal(activeTemplateBySlug(unknown), undefined, JSON.stringify(unknown));
  // One rule with creation (B.11): no page for a template that cannot be used, no use of a template without a page.
  assert.equal(creatableTemplateBySlug, activeTemplateBySlug);

  const page = source('app/templates/[slug]/page.tsx');
  assert.equal(page.match(/const template = activeTemplateBySlug\(slug\);/g)?.length, 2, 'the metadata and the page read the one lookup');
  assert.match(page, /const template = activeTemplateBySlug\(slug\);\n {2}if \(!template\) notFound\(\);/, 'not found, as for an unknown slug');
  // The preview reads no language any more (ADR-O33); the guest's name from `?to=` is the one thing of the visitor it uses.
  assert.doesNotMatch(page, /getLocale/, 'the preview is written in one language');
  const refusal = page.indexOf('if (!template) notFound();');
  assert.ok(refusal > 0 && refusal < page.indexOf('const guestName'), 'refused before anything about the visitor is used');
  assert.match(page, /if \(!template\) return \{ title: 'Design preview' \};/, 'the metadata names nothing of an excluded template');
  assert.doesNotMatch(page, /getTemplateBySlug|isDiscoverableTemplate|robots/, 'no "kept out of search but still open" state is left');
  assert.doesNotMatch(page, /generateStaticParams/, 'no template address is a static parameter');
});

test('an event type of an excluded category builds no page: absent from the registry, the index and the static parameters', () => {
  const built = new Set(marketingPages['event-types'].map((page) => page.slug));
  for (const [slug, category] of excludedEventTypes) {
    assert.equal(isExcludedEventType(slug), true, slug);
    assert.equal(built.has(slug), false, `${slug} (${category}) is not built`);
    assert.equal(getMarketingPage('event-types', slug), undefined, `${slug} resolves to nothing`);
  }
  for (const [slug, category] of Object.entries(EVENT_TYPE_CATEGORY)) {
    if (isExcludedCategory(category)) continue;
    assert.equal(isExcludedEventType(slug), false, slug);
    assert.ok(built.has(slug), `${slug} (${category}) keeps its page`);
  }
  for (const other of ['weddings', 'enterprise', 'no-such-type', '', 'constructor', '__proto__']) assert.equal(isExcludedEventType(other), false, JSON.stringify(other));
  assert.equal(built.size, eventTypeTitleSlugs.length - 4, 'exactly the four leave');
  assert.equal(built.size, 40); // 46 until step B.1 turned six titles that were other names for an occasion into aliases

  // No flag brings one back: the registry is built from the same rule under every environment.
  for (const env of [{}, { FLAG_CREATION_WIZARD: 'on', FLAG_GUEST_PASS: 'on' }, { FLAG_CREATION_WIZARD: 'off' }]) {
    const slugs = buildMarketingPages(env)['event-types'].map((page) => page.slug);
    for (const [slug] of excludedEventTypes) assert.equal(slugs.includes(slug), false, `${slug} under ${JSON.stringify(env)}`);
  }

  // The route serves the registry's pages and nothing else, and the index lists the same pages.
  const route = source('app/event-types/[slug]/page.tsx');
  assert.match(route, /export const dynamicParams = false;/, 'an address outside the static parameters answers not found');
  assert.match(route, /export function generateStaticParams\(\) \{ return marketingPages\['event-types'\]\.map\(\(\{ slug \}\) => \(\{ slug \}\)\); \}/);
  assert.match(route, /const page = getMarketingPage\('event-types', slug\);\n {2}if \(!page\) notFound\(\);/);
  assert.match(source('components/site/registry/registry-pages.tsx'), /const pages = \[\.\.\.marketingPages\[category\]\];/, 'the index lists what the registry built');
  const registry = source('app/marketing-registry.ts');
  assert.doesNotMatch(registry, /isDiscoverableMarketingPage|discoverableMarketingPages/, 'no second, per-reader filter is left to forget');
  assert.ok(registry.indexOf('export const EVENT_TYPE_CATEGORY') < registry.indexOf('export const marketingPages = buildMarketingPages();'), 'the table exists before the registry is built from it');
});

test('the workspace theme list offers active themes only, and keeps a theme that is in use', () => {
  const rows = invitationTemplates.map((template, index) => ({ id: index + 1, name: template.name, category: template.category as string }));
  const firstExcluded = rows.find((row) => isExcludedCategory(row.category))!;
  const firstActive = rows.find((row) => !isExcludedCategory(row.category))!;

  const fresh = workspaceThemeList(rows, new Set());
  assert.equal(fresh.owned.length, 0);
  assert.equal(fresh.offered, 53);
  assert.deepEqual(fresh.available.map((row) => row.id), rows.filter((row) => !isExcludedCategory(row.category)).map((row) => row.id), 'every active theme, in catalog order, and no other');

  // A host whose stored invitations use one active and one excluded theme: both stay theirs, neither is offered again.
  const host = workspaceThemeList(rows, new Set([firstActive.id, firstExcluded.id, null]));
  assert.deepEqual(host.owned.map((row) => row.id).sort((a, b) => a - b), [firstActive.id, firstExcluded.id].sort((a, b) => a - b));
  assert.equal(host.available.length, 52);
  assert.ok(host.available.every((row) => !isExcludedCategory(row.category) && row.id !== firstActive.id));
  assert.equal(host.offered, 53, 'the count of active themes does not depend on what the host uses');

  // The rule is the one the `useTemplate` action refuses with, so a row seeded before the catalog is judged the same.
  const legacy = [
    { id: 901, category: 'aqiqah' },
    { id: 902, category: 'khitanan' },
    { id: 903, category: 'tasyakuran' },
    { id: 904, category: 'wedding' },
    { id: 905, category: 'syukuran' },
  ];
  const offered = workspaceThemeList(legacy, new Set()).available.map((row) => row.id);
  assert.deepEqual(offered, [903, 904]);
  for (const row of legacy) assert.equal(offered.includes(row.id), !isExcludedTemplateCategory(row.category), row.category);

  // Two different empty states: nothing published, and everything already in use.
  assert.deepEqual(workspaceThemeList([], new Set()), { owned: [], available: [], offered: 0 });
  assert.equal(workspaceThemeList([{ id: 905, category: 'syukuran' }], new Set()).offered, 0, 'only excluded rows: nothing is published');
  const all = workspaceThemeList([{ id: 904, category: 'wedding' }], new Set([904]));
  assert.deepEqual([all.available.length, all.offered], [0, 1]);

  const page = source('app/(customer)/dashboard/templates/page.tsx');
  assert.match(page, /const \{ owned, available, offered \} = workspaceThemeList\(catalog, new Set\(mine\.map\(\(row\) => row\.templateId\)\)\);/);
  assert.match(page, /\{offered === 0\n/, 'the empty state reads the active count');
  assert.doesNotMatch(page, /catalog\.filter|catalog\.length/, 'the page keeps no list of its own');
});

test('unchanged: a published invitation of an excluded category still renders on its guest link', () => {
  for (const template of excludedTemplates) {
    const eventType = templateEventTypes[template.category];
    const config = initialDraftConfig(catalogDefaultConfig(template), eventType, null, {}).config as DetailConfig;
    const html = renderGuestPage({ config, invitation: fixtureInvitation({ slug: 'keluarga-hartono', eventType, status: 'PUBLISHED' }) });
    assert.match(html, /<main\b/, `${template.slug} renders a page`);
    assert.ok(html.length > 2000, `${template.slug} renders its content`);
  }
  // The guest link is decided by the invitation's own state, never by its category: neither reader knows the rule.
  for (const reader of ['lib/invitation/public.ts', 'app/i/[slug]/page.tsx']) {
    assert.doesNotMatch(source(reader), /EXCLUDED_CATEGORIES|isExcludedCategory|activeTemplateBySlug|isExcludedTemplateCategory|catalog\/discovery/, reader);
  }
  // The preview keeps one such record, inserted as a row and never through the creation rule, so the answer can be seen.
  const seed = source('lib/dev/fixture-seed.ts');
  assert.match(seed, /export const STORED_EXCLUDED_FIXTURE_SLUG = 'syukuran-keluarga-hartono';/);
  assert.match(seed, /slug: STORED_EXCLUDED_FIXTURE_SLUG, template: invitationTemplates\.find\(\(t\) => t\.category === 'syukuran'\)!\.slug, status: 'PUBLISHED'/);
  assert.equal(isExcludedCategory('syukuran'), true);
});

test('the leak sweep expects not found, and the console offers no link to a page that does not exist', () => {
  const sweep = source('scripts/discovery-leak-sweep.ts');
  assert.match(sweep, /const KINDS = \['LINK', 'TEXT', 'WORD', 'PAYLOAD', 'PAGE', 'LISTING'\] as const;/);
  assert.match(sweep, /if \(status !== 404\) record\('PAGE', locale, path, category, path,/, 'anything but 404 is a finding, no answer included');
  assert.doesNotMatch(sweep, /noindex['"`]?\s*\)|record\('INDEXING'/, 'the 200-with-noindex expectation is gone');

  const detail = source('app/(admin)/admin/[entry]/(console)/templates/[slug]/page.tsx');
  assert.match(detail, /const excluded = isExcludedCategory\(template\.category\);/);
  assert.match(detail, /\{excluded \? \(\n[\s\S]*?\{copy\.detail\.noPublicPage\}[\s\S]*?\) : \(\n\s+<a\n\s+href=\{`\/templates\/\$\{template\.slug\}`\}/, 'the public preview link is offered for an active template only');
});

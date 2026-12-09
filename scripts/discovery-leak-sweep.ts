/**
 * discovery-leak-sweep.ts — where do the excluded categories still show up on OUR OWN public surface?
 *
 * Research tool (not product code). It crawls our own running instance only (loopback hosts; anything else is refused),
 * takes the excluded categories from the product's single rule (`lib/catalog/discovery.ts`, `EXCLUDED_CATEGORIES`) and
 * reports every place a visitor, a crawler or a page's source can still meet them:
 *
 *   LINK      a link on a public page to an excluded template page, an excluded event-type page or an excluded catalog filter
 *   TEXT      visible text naming an excluded category or one of its templates
 *   WORD      visible text using a word that denotes an excluded category (reviewed by a person: some uses are legitimate)
 *   PAYLOAD   the same names or slugs shipped in the page source (inline data, JSON-LD, attributes) without being visible
 *   PAGE      a page of an excluded category that answers anything but 404
 *   LISTING   a robots.txt or sitemap line that names an excluded page
 *
 * A category is active or excluded (ADR-O22): an excluded category has no public page at all (step B.12), so each of its
 * template and event-type addresses is requested and must answer 404. Until B.12 this class was called INDEXING and
 * expected those pages to answer 200 with `noindex`: the hidden state the owner removed. A published invitation of an
 * excluded category is not a page of this class: its guest link (`/i/<slug>`) keeps answering for its active period
 * (ADR-O24) and guest links are not crawled. Signed-in screens are out of scope here (the editor's theme switcher is
 * AR-03, step B.3).
 *
 *   pnpm dev                                   # fixture mode, fictional data
 *   npx tsx scripts/discovery-leak-sweep.ts \
 *     [--base http://127.0.0.1:3000] [--max 700] [--locales id,en] [--out report.json] [--reviewed words.json]
 *
 * Exit code: 0 no finding, 1 findings, 2 the instance did not answer.
 *
 * As a release check (step B.9, a step of job `app`: `scripts/ci/leak-sweep.sh`) it is run with `--reviewed
 * scripts/leak-sweep-reviewed-words.json`: the five counted classes must be 0 and every WORD match must be on that
 * list, on a page it was read on (`scripts/leak-sweep-verdict.ts`). Without the option a WORD match alone exits 0.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { EVENT_TYPE_CATEGORY } from '@/app/marketing-registry';
import { EXCLUDED_CATEGORIES } from '@/lib/catalog/discovery';
import { invitationTemplates, templateCategoryLabels, type TemplateCategory } from '@/lib/invitation/templates';
import { EXCLUDED_CATEGORY_WORDS, excludedNameTerms, judgeSweep, type ReviewedWords } from './leak-sweep-verdict';

const KINDS = ['LINK', 'TEXT', 'WORD', 'PAYLOAD', 'PAGE', 'LISTING'] as const;
type Kind = (typeof KINDS)[number];
type Finding = { kind: Kind; locale: string; term: string; category: string; pages: string[]; count: number; snippet: string };
type Term = { label: string; category: string; pattern: RegExp };

const args = new Map<string, string>();
process.argv.slice(2).forEach((token, index, all) => {
  if (token.startsWith('--')) args.set(token.slice(2), all[index + 1] && !all[index + 1].startsWith('--') ? all[index + 1] : 'true');
});
const base = new URL(args.get('base') ?? 'http://127.0.0.1:3000');
const maxPages = Number(args.get('max') ?? 700);
const locales = (args.get('locales') ?? 'id,en').split(',').filter(Boolean);
if (!['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname)) {
  console.error(`refused: ${base.hostname} is not a loopback host; this tool only reads our own instance`);
  process.exit(2);
}

const excludedCategories = new Set<string>(EXCLUDED_CATEGORIES);
const excludedTemplates = invitationTemplates.filter((template) => excludedCategories.has(template.category));
const excludedEventTypes = Object.entries(EVENT_TYPE_CATEGORY).filter(([, category]) => excludedCategories.has(category));
const categoryOfSlug = new Map<string, string>([
  ...excludedTemplates.map((template) => [template.slug, template.category] as const),
  ...excludedEventTypes.map(([slug, category]) => [slug, category] as const),
]);

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const token = (value: string) => new RegExp(`(?<![a-z0-9-])${escape(value)}(?![a-z0-9-])`, 'g');
const phrase = (value: string, flags = 'g') => new RegExp(`(?<![\\p{L}])${escape(value)}(?![\\p{L}])`, `${flags}u`);

/** Names the product itself gives the excluded things: exact matches are leaks wherever they are visible. */
const nameTerms: Term[] = [
  ...excludedTemplates.map((template) => ({ label: template.name, category: template.category, pattern: phrase(template.name) })),
  // The registry holds one label, in English (ADR-O25); the Indonesian names are the sweep's own list (D-117).
  ...[...excludedCategories].flatMap((category) =>
    excludedNameTerms(category, templateCategoryLabels[category as TemplateCategory]).map((label) => ({ label, category, pattern: phrase(label, 'gi') })),
  ),
];
/** Words that denote an excluded category. A match is a pointer for review, not proof of a listing. */
const wordTerms: Term[] = EXCLUDED_CATEGORY_WORDS.flatMap(([category, words]) =>
  words.map((word) => ({ label: word, category, pattern: phrase(word, 'gi') })),
);
/** Slugs: only meaningful in addresses and page source. */
const slugTerms: Term[] = [
  ...excludedTemplates.map((template) => ({ label: template.slug, category: template.category, pattern: token(template.slug) })),
  ...excludedEventTypes.map(([slug, category]) => ({ label: slug, category, pattern: token(slug) })),
  ...[...excludedCategories].map((category) => ({ label: category, category, pattern: token(category) })),
];

const SKIP = /^\/(?:dashboard|admin|api|i|media|_next|preview|preview-access|register|join|sign-in|sign-up|login)(?:\/|$)/;

function decode(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ');
}

function visibleText(html: string): string {
  return decode(
    html
      .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
      .replace(/<template\b[\s\S]*?<\/template>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<[^>]+>/g, ' '),
  ).replace(/\s+/g, ' ');
}

function links(html: string, from: URL): URL[] {
  const found: URL[] = [];
  for (const match of html.matchAll(/<a\b[^>]*?\bhref="([^"]+)"/gi)) {
    try {
      const url = new URL(decode(match[1]), from);
      url.hash = '';
      if (url.origin === base.origin) found.push(url);
    } catch {
      // Not a URL we can resolve (mailto:, javascript:, malformed): nothing to follow.
    }
  }
  return found;
}

/** The excluded thing an address points at, or null for an address of an active category. */
function excludedTarget(url: URL): { label: string; category: string } | null {
  const [, section, slug] = url.pathname.split('/');
  if ((section === 'templates' || section === 'create' || section === 'event-types') && slug && categoryOfSlug.has(slug)) {
    return { label: url.pathname, category: categoryOfSlug.get(slug)! };
  }
  const filter = url.searchParams.get('category');
  if (filter && excludedCategories.has(filter)) return { label: `${url.pathname}?category=${filter}`, category: filter };
  return null;
}

/** Catalog filter combinations multiply quickly; one filter at a time covers every menu the pages render. */
function worthCrawling(url: URL): boolean {
  if (SKIP.test(url.pathname) || /\.[a-z0-9]{2,5}$/i.test(url.pathname)) return false;
  return [...url.searchParams.keys()].length <= 1;
}

async function get(url: URL, locale: string): Promise<{ status: number; html: string } | null> {
  try {
    const response = await fetch(url, {
      // `locale-pref` is the visitor's explicit choice and outranks the country and browser guess (`proxy.ts`).
      headers: { cookie: `locale-pref=${locale}`, 'accept-language': locale, accept: 'text/html' },
      redirect: 'manual',
      signal: AbortSignal.timeout(120_000),
    });
    const type = response.headers.get('content-type') ?? '';
    const html = type.includes('html') || type.includes('text') || type.includes('xml') ? await response.text() : '';
    return { status: response.status, html };
  } catch {
    return null;
  }
}

const findings = new Map<string, Finding>();
function record(kind: Kind, locale: string, term: string, category: string, page: string, snippet: string) {
  const key = [kind, locale, term].join('|');
  const existing = findings.get(key);
  if (existing) {
    existing.count += 1;
    // Every page is kept: the reviewed word list is held page by page (step B.9).
    if (!existing.pages.includes(page)) existing.pages.push(page);
  } else {
    findings.set(key, { kind, locale, term, category, pages: [page], count: 1, snippet });
  }
}

function around(text: string, index: number, length: number): string {
  return text.slice(Math.max(0, index - 50), index + length + 50).trim();
}

function inspect(html: string, page: URL, locale: string) {
  const path = page.pathname + page.search;
  const linked = new Set<string>();
  for (const url of links(html, page)) {
    const target = excludedTarget(url);
    if (target && !linked.has(target.label)) {
      linked.add(target.label);
      record('LINK', locale, target.label, target.category, path, '');
    }
  }
  const text = visibleText(html);
  const seen = new Set<string>();
  for (const term of nameTerms) {
    term.pattern.lastIndex = 0;
    const match = term.pattern.exec(text);
    if (match) {
      seen.add(term.label);
      record('TEXT', locale, term.label, term.category, path, around(text, match.index, match[0].length));
    }
  }
  for (const term of wordTerms) {
    term.pattern.lastIndex = 0;
    const match = term.pattern.exec(text);
    if (match) record('WORD', locale, term.label, term.category, path, around(text, match.index, match[0].length));
  }
  for (const term of [...nameTerms, ...slugTerms]) {
    if (seen.has(term.label)) continue;
    term.pattern.lastIndex = 0;
    const match = term.pattern.exec(html);
    if (!match) continue;
    // A slug inside a reported link is that link, not a second leak.
    if ([...linked].some((label) => label.includes(term.label))) continue;
    record('PAYLOAD', locale, term.label, term.category, path, around(html, match.index, match[0].length).replace(/\s+/g, ' '));
  }
}

type CrawlState = { pages: number; failures: string[]; sections: Record<string, number>; language: string };

async function crawl(locale: string): Promise<CrawlState> {
  // Since step B.5 each catalog card is a link in the server HTML, so a crawl would reach the template pages by
  // following links. Every template page of an active category is still seeded here, so that a design the catalog
  // stopped listing is swept all the same.
  const queue: URL[] = [
    ...['/', '/templates', '/weddings', '/birthdays', '/family', '/business', '/community', '/event-types', '/features', '/resources', '/resources/help-center', '/pricing', '/rsvp'],
    ...invitationTemplates.filter((template) => !excludedCategories.has(template.category)).map((template) => `/templates/${template.slug}`),
  ].map((path) => new URL(path, base));
  const queued = new Set(queue.map((url) => url.pathname + url.search));
  const failures: string[] = [];
  const sections: Record<string, number> = {};
  let language = '';
  let pages = 0;
  let active = 0;

  async function visit(url: URL) {
    const result = await get(url, locale);
    const path = url.pathname + url.search;
    if (!result) {
      failures.push(`${path} (no answer)`);
      return;
    }
    if (result.status >= 300 && result.status < 400) return;
    if (result.status !== 200) {
      failures.push(`${path} (${result.status})`);
      return;
    }
    const section = `/${url.pathname.split('/')[1] ?? ''}`;
    sections[section] = (sections[section] ?? 0) + 1;
    // The language the instance actually served for this locale request, so a report cannot claim a locale it never saw.
    language ||= /<html\b[^>]*\blang="([^"]+)"/i.exec(result.html)?.[1] ?? '';
    inspect(result.html, url, locale);
    for (const next of links(result.html, url)) {
      const nextPath = next.pathname + next.search;
      if (queued.has(nextPath) || excludedTarget(next) || !worthCrawling(next)) continue;
      queued.add(nextPath);
      queue.push(next);
    }
  }

  async function worker() {
    for (;;) {
      const url = queue.shift();
      if (!url) {
        // Another worker may still be reading a page whose links refill the queue.
        if (active === 0) return;
        await new Promise((resolve) => setTimeout(resolve, 50));
        continue;
      }
      if (pages >= maxPages) return;
      pages += 1;
      active += 1;
      try {
        await visit(url);
      } finally {
        active -= 1;
      }
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  return { pages, failures, sections, language };
}

type PageState = { path: string; status: number | null };

/** Every address of an excluded category, requested directly: each must answer 404 (B.12). Anything else is a PAGE finding. */
async function excludedPages(locale: string): Promise<PageState[]> {
  const paths = [
    ...excludedTemplates.map((template) => ({ path: `/templates/${template.slug}`, category: template.category })),
    ...excludedEventTypes.map(([slug, category]) => ({ path: `/event-types/${slug}`, category })),
  ];
  const states: PageState[] = [];
  for (const { path, category } of paths) {
    const result = await get(new URL(path, base), locale);
    const status = result?.status ?? null;
    states.push({ path, status });
    // No answer is not a pass: a page that could not be asked is reported until it is seen to answer 404.
    if (status !== 404) record('PAGE', locale, path, category, path, status === null ? 'no answer' : `answered ${status}, expected 404`);
  }
  return states;
}

async function listings() {
  const state: Record<string, number | null> = {};
  for (const path of ['/robots.txt', '/sitemap.xml']) {
    const result = await get(new URL(path, base), 'id');
    state[path] = result?.status ?? null;
    if (result?.status !== 200) continue;
    for (const term of slugTerms) {
      term.pattern.lastIndex = 0;
      const match = term.pattern.exec(result.html);
      // An excluded page does not exist, so nothing about it is declared: also a `Disallow` line naming one is a listing.
      if (match) record('LISTING', 'any', term.label, term.category, path, around(result.html, match.index, match[0].length));
    }
  }
  return state;
}

async function main() {
  const probe = await get(new URL('/', base), locales[0] ?? 'id');
  if (!probe || probe.status !== 200) {
    console.error(`no answer from ${base.origin} (start it with \`pnpm dev\`)`);
    process.exit(2);
  }
  const perLocale: Record<string, CrawlState & { excluded: PageState[] }> = {};
  for (const locale of locales) {
    const crawled = await crawl(locale);
    perLocale[locale] = { ...crawled, excluded: await excludedPages(locale) };
  }
  const listed = await listings();
  const all = [...findings.values()].sort((a, b) => a.kind.localeCompare(b.kind) || a.category.localeCompare(b.category) || a.term.localeCompare(b.term));
  const reachable = Object.fromEntries(
    Object.entries(perLocale).map(([locale, state]) => [locale, state.excluded.filter((page) => page.status !== 404).length]),
  );
  const report = {
    tool: 'discovery-leak-sweep.ts',
    observedAt: new Date().toISOString(),
    base: base.origin,
    excludedCategories: [...excludedCategories],
    excludedTemplates: excludedTemplates.map((template) => template.slug),
    excludedEventTypes: excludedEventTypes.map(([slug]) => slug),
    crawl: Object.fromEntries(
      Object.entries(perLocale).map(([locale, state]) => [
        locale,
        { pages: state.pages, servedLanguage: state.language, sections: state.sections, failures: state.failures },
      ]),
    ),
    excludedPages: Object.fromEntries(Object.entries(perLocale).map(([locale, state]) => [locale, state.excluded])),
    excludedPagesReachable: reachable,
    listings: listed,
    counts: Object.fromEntries(KINDS.map((kind) => [kind, all.filter((finding) => finding.kind === kind).length])),
    findings: all,
  };
  const out = args.get('out');
  if (out) writeFileSync(out, `${JSON.stringify(report, null, 1)}\n`);
  console.log(JSON.stringify({ crawl: report.crawl, excludedPagesReachable: reachable, listings: report.listings, counts: report.counts }, null, 1));
  for (const finding of all) {
    console.log(`${finding.kind}\t${finding.locale}\t${finding.category}\t${finding.term}\t×${finding.count}\t${finding.pages.slice(0, 3).join(' ')}`);
  }
  const reviewedPath = args.get('reviewed');
  if (reviewedPath && reviewedPath !== 'true') {
    // The release check: the reading of the WORD matches is pinned, so a new word, or a read word on a new page, fails.
    const verdict = judgeSweep(all, JSON.parse(readFileSync(reviewedPath, 'utf8')) as ReviewedWords, report.crawl);
    for (const failure of verdict.failures) console.error(`leak-sweep: ${failure}`);
    console.log(
      verdict.ok
        ? 'leak-sweep: PASS. The five counted classes are 0 and every WORD match is on the reviewed list.'
        : `leak-sweep: FAIL, ${verdict.failures.length} line(s) above.`,
    );
    process.exit(verdict.ok ? 0 : 1);
  }
  // WORD matches need a person's reading; everything else is a finding by itself.
  process.exit(all.some((finding) => finding.kind !== 'WORD') ? 1 : 0);
}

void main();

/**
 * discovery-leak-sweep.ts — where do categories removed from discovery still show up on OUR OWN public surface?
 *
 * Research tool (not product code). It crawls our own running instance only (loopback hosts; anything else is refused),
 * takes the hidden categories from the product's single rule (`lib/catalog/discovery.ts`, `HIDDEN_CATEGORIES`) and
 * reports every place a visitor, a crawler or a page's source can still meet them:
 *
 *   LINK      a link on a discoverable page to a hidden template page, a hidden event-type page or a hidden catalog filter
 *   TEXT      visible text naming a hidden category or one of its templates
 *   WORD      visible text using a word that denotes a hidden category (reviewed by a person: some uses are legitimate)
 *   PAYLOAD   the same names or slugs shipped in the page source (inline data, JSON-LD, attributes) without being visible
 *   INDEXING  a hidden page served without `noindex`
 *   LISTING   a robots.txt or sitemap entry for a hidden page
 *
 * Hidden pages keep working by direct link on purpose (ADR-O15), so they are checked for `noindex` but never crawled
 * for links. Signed-in screens are out of scope here (the editor's theme switcher is BA-006 in the audit register).
 *
 *   pnpm dev                                   # fixture mode, fictional data
 *   npx tsx invitation-research/_tools/safety/discovery-leak-sweep.ts \
 *     [--base http://127.0.0.1:3000] [--max 700] [--locales id,en] [--out report.json]
 *
 * Exit code: 0 no finding, 1 findings, 2 the instance did not answer.
 */
import { writeFileSync } from 'node:fs';
import { EVENT_TYPE_CATEGORY } from '@/app/marketing-registry';
import { HIDDEN_CATEGORIES } from '@/lib/catalog/discovery';
import { invitationTemplates, templateCategoryLabels, type TemplateCategory } from '@/lib/invitation/templates';

type Kind = 'LINK' | 'TEXT' | 'WORD' | 'PAYLOAD' | 'INDEXING' | 'LISTING';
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

const hiddenCategories = new Set<string>(HIDDEN_CATEGORIES);
const hiddenTemplates = invitationTemplates.filter((template) => hiddenCategories.has(template.category));
const hiddenEventTypes = Object.entries(EVENT_TYPE_CATEGORY).filter(([, category]) => hiddenCategories.has(category));
const categoryOfSlug = new Map<string, string>([
  ...hiddenTemplates.map((template) => [template.slug, template.category] as const),
  ...hiddenEventTypes.map(([slug, category]) => [slug, category] as const),
]);

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const token = (value: string) => new RegExp(`(?<![a-z0-9-])${escape(value)}(?![a-z0-9-])`, 'g');
const phrase = (value: string, flags = 'g') => new RegExp(`(?<![\\p{L}])${escape(value)}(?![\\p{L}])`, `${flags}u`);

/** Names the product itself gives the hidden things: exact matches are leaks wherever they are visible. */
const nameTerms: Term[] = [
  ...hiddenTemplates.map((template) => ({ label: template.name, category: template.category, pattern: phrase(template.name) })),
  ...[...hiddenCategories].flatMap((category) => {
    const labels = templateCategoryLabels[category as TemplateCategory];
    return [...new Set([labels.id, labels.en])]
      .filter((label) => label.includes(' ') || label.includes('&'))
      .map((label) => ({ label, category, pattern: phrase(label, 'gi') }));
  }),
];
/** Words that denote a hidden category. A match is a pointer for review, not proof of a listing. */
const wordTerms: Term[] = (
  [
    ['aqiqah-khitanan', ['aqiqah', 'akikah', 'khitan', 'khitanan', 'sunatan']],
    ['tahlilan', ['tahlil', 'tahlilan', 'memorial']],
    ['syukuran', ['syukuran', 'tasyakuran', 'thanksgiving']],
    ['holiday-gathering', ['hari raya', 'halal bihalal', 'halalbihalal', 'lebaran', 'natal', 'holiday', 'holidays', 'christmas']],
  ] as const
).flatMap(([category, words]) => words.map((word) => ({ label: word, category, pattern: phrase(word, 'gi') })));
/** Slugs: only meaningful in addresses and page source. */
const slugTerms: Term[] = [
  ...hiddenTemplates.map((template) => ({ label: template.slug, category: template.category, pattern: token(template.slug) })),
  ...hiddenEventTypes.map(([slug, category]) => ({ label: slug, category, pattern: token(slug) })),
  ...[...hiddenCategories].map((category) => ({ label: category, category, pattern: token(category) })),
];

const SKIP = /^\/(?:dashboard|admin|api|i|media|_next|preview|preview-access|daftar|gabung|sign-in|sign-up|login|masuk)(?:\/|$)/;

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

/** The hidden thing an address points at, or null for a discoverable address. */
function hiddenTarget(url: URL): { label: string; category: string } | null {
  const [, section, slug] = url.pathname.split('/');
  if ((section === 'templates' || section === 'buat' || section === 'event-types') && slug && categoryOfSlug.has(slug)) {
    return { label: url.pathname, category: categoryOfSlug.get(slug)! };
  }
  const filter = url.searchParams.get('category');
  if (filter && hiddenCategories.has(filter)) return { label: `${url.pathname}?category=${filter}`, category: filter };
  return null;
}

/** Catalog filter combinations multiply quickly; one filter at a time covers every menu the pages render. */
function worthCrawling(url: URL): boolean {
  if (SKIP.test(url.pathname) || /\.[a-z0-9]{2,5}$/i.test(url.pathname)) return false;
  return [...url.searchParams.keys()].length <= 1;
}

async function get(url: URL, locale: string): Promise<{ status: number; html: string; robotsHeader: string } | null> {
  try {
    const response = await fetch(url, {
      // `locale-pref` is the visitor's explicit choice and outranks the country and browser guess (`proxy.ts`).
      headers: { cookie: `locale-pref=${locale}`, 'accept-language': locale, accept: 'text/html' },
      redirect: 'manual',
      signal: AbortSignal.timeout(120_000),
    });
    const type = response.headers.get('content-type') ?? '';
    const html = type.includes('html') || type.includes('text') || type.includes('xml') ? await response.text() : '';
    return { status: response.status, html, robotsHeader: response.headers.get('x-robots-tag') ?? '' };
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
    if (existing.pages.length < 6 && !existing.pages.includes(page)) existing.pages.push(page);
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
    const target = hiddenTarget(url);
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
  // The catalog hands its cards to a client component, so the server HTML carries no link to a template page:
  // every discoverable template page is seeded here instead of being found by following links.
  const queue: URL[] = [
    ...['/', '/templates', '/weddings', '/birthdays', '/family', '/business', '/community', '/event-types', '/features', '/resources', '/resources/help-center', '/pricing', '/rsvp'],
    ...invitationTemplates.filter((template) => !hiddenCategories.has(template.category)).map((template) => `/templates/${template.slug}`),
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
      if (queued.has(nextPath) || hiddenTarget(next) || !worthCrawling(next)) continue;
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

async function hiddenPages(locale: string) {
  const paths = [
    ...hiddenTemplates.map((template) => ({ path: `/templates/${template.slug}`, category: template.category })),
    ...hiddenEventTypes.map(([slug, category]) => ({ path: `/event-types/${slug}`, category })),
  ];
  const states: { path: string; status: number | null; noindex: boolean }[] = [];
  for (const { path, category } of paths) {
    const result = await get(new URL(path, base), locale);
    const meta = result ? /<meta\b[^>]*name="robots"[^>]*content="([^"]*)"/i.exec(result.html)?.[1] ?? '' : '';
    const noindex = /noindex/i.test(meta) || /noindex/i.test(result?.robotsHeader ?? '');
    states.push({ path, status: result?.status ?? null, noindex });
    if (result?.status === 200 && !noindex) record('INDEXING', locale, path, category, path, `robots meta: "${meta}"`);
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
      // A Disallow line for a hidden page is the wanted state, not a listing.
      if (match && !/disallow[^\n]*$/i.test(result.html.slice(0, match.index).split('\n').pop() ?? '')) {
        record('LISTING', 'any', term.label, term.category, path, around(result.html, match.index, match[0].length));
      }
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
  const perLocale: Record<string, CrawlState & { hidden: { path: string; status: number | null; noindex: boolean }[] }> = {};
  for (const locale of locales) {
    const crawled = await crawl(locale);
    perLocale[locale] = { ...crawled, hidden: await hiddenPages(locale) };
  }
  const listed = await listings();
  const all = [...findings.values()].sort((a, b) => a.kind.localeCompare(b.kind) || a.category.localeCompare(b.category) || a.term.localeCompare(b.term));
  const report = {
    tool: 'discovery-leak-sweep.ts',
    observedAt: new Date().toISOString(),
    base: base.origin,
    hiddenCategories: [...hiddenCategories],
    hiddenTemplates: hiddenTemplates.map((template) => template.slug),
    hiddenEventTypes: hiddenEventTypes.map(([slug]) => slug),
    crawl: Object.fromEntries(
      Object.entries(perLocale).map(([locale, state]) => [
        locale,
        { pages: state.pages, servedLanguage: state.language, sections: state.sections, failures: state.failures },
      ]),
    ),
    hiddenPages: Object.fromEntries(Object.entries(perLocale).map(([locale, state]) => [locale, state.hidden])),
    listings: listed,
    counts: Object.fromEntries((['LINK', 'TEXT', 'WORD', 'PAYLOAD', 'INDEXING', 'LISTING'] as const).map((kind) => [kind, all.filter((finding) => finding.kind === kind).length])),
    findings: all,
  };
  const out = args.get('out');
  if (out) writeFileSync(out, `${JSON.stringify(report, null, 1)}\n`);
  console.log(JSON.stringify({ crawl: report.crawl, listings: report.listings, counts: report.counts }, null, 1));
  for (const finding of all) {
    console.log(`${finding.kind}\t${finding.locale}\t${finding.category}\t${finding.term}\t×${finding.count}\t${finding.pages.slice(0, 3).join(' ')}`);
  }
  // WORD matches need a person's reading; everything else is a finding by itself.
  process.exit(all.some((finding) => finding.kind !== 'WORD') ? 1 : 0);
}

void main();

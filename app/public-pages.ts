import type { MetadataRoute } from 'next';
import { discoverableTemplates } from '@/lib/catalog/discovery';
import { WORLDS } from '@/lib/catalog/worlds';
import { publishedHelpArticles } from '@/lib/help/articles';
import { buildMarketingPages, marketingIndexPaths, type MarketingCategory } from './marketing-registry';

/**
 * Step B.5 (LK-06, AR-07): what `robots.txt` and the sitemap say, computed from the registries the pages themselves
 * are built from. There is no second list of occasions here. An event-type page exists because the occasion registry
 * gives its occasion one address (`lib/occasions/registry.ts`, read through `./marketing-registry`), and a template
 * page because its category is active (`lib/catalog/discovery.ts`). An excluded occasion and an alias build no page,
 * so neither can be listed (ADR-O22).
 */
type Env = Record<string, string | undefined>;

/** Pages written by hand, with no registry behind them. `/resources/help-center` is a route of its own (G-061). */
const STATIC_PAGES = ['/', '/templates', '/pricing', '/resources/help-center', '/privacy', '/terms'] as const;
const MARKETING_CATEGORIES: readonly MarketingCategory[] = ['event-types', 'features', 'resources'];

/**
 * Address prefixes no crawler is offered: the signed-in surfaces, the API, guest links, creation, joining and
 * registration. `robots.txt` matches by prefix, so an entry without a trailing slash also covers the address itself.
 * `tests/b5-robots-sitemap.test.ts` reads `app/` and fails when a top-level route is neither listed nor named here.
 *
 * Disallowing is not what keeps a guest link out of a search index: those pages answer `noindex` themselves. It keeps
 * a well-behaved crawler from fetching personal data it has no reason to read.
 */
export const PRIVATE_PATHS = [
  '/admin',
  '/dashboard',
  '/api/',
  '/i/',
  '/create/',
  '/register/',
  '/join/',
  '/preview/',
  '/preview-access',
  '/theme-studio',
  '/sign-in',
  '/sign-up',
  '/media/protected/',
] as const;

const GUEST_LINKS = '/i/';

/**
 * Fetchers that build the preview of a link someone shared. Several of them obey `robots.txt`, and the preview of a
 * guest link (B-010) is part of the product, so they keep guest links and lose every other private prefix.
 */
export const LINK_PREVIEW_AGENTS = ['facebookexternalhit', 'WhatsApp', 'Twitterbot', 'LinkedInBot', 'Slackbot', 'TelegramBot', 'Discordbot'] as const;

/**
 * Every address offered to search engines, without its origin. A marketing page whose claims are not available in
 * this deployment answers `noindex` (B-022) and is left out, as is a help article that is not published.
 */
export function publicPagePaths(env: Env = process.env): string[] {
  const pages = buildMarketingPages(env);
  return [
    ...new Set<string>([
      ...STATIC_PAGES,
      ...WORLDS.map((world) => world.path),
      ...MARKETING_CATEGORIES.flatMap((category) => [
        marketingIndexPaths[category],
        ...pages[category].filter((page) => page.status === 'available').map((page) => `${marketingIndexPaths[category]}/${page.slug}`),
      ]),
      ...publishedHelpArticles(env).map((article) => `/resources/help-center/${article.slug}`),
      ...discoverableTemplates.map((template) => `/templates/${template.slug}`),
    ]),
  ];
}

const withoutTrailingSlash = (origin: string) => origin.trim().replace(/\/+$/, '');

/** A sitemap holds absolute addresses: without an origin there is none to give, and the sitemap is empty. */
export function sitemapFor(origin: string, env: Env = process.env): MetadataRoute.Sitemap {
  const base = withoutTrailingSlash(origin);
  if (!base) return [];
  return publicPagePaths(env).map((path) => ({ url: `${base}${path}` }));
}

export function robotsFor(origin: string): MetadataRoute.Robots {
  const base = withoutTrailingSlash(origin);
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: [...PRIVATE_PATHS] },
      { userAgent: [...LINK_PREVIEW_AGENTS], allow: '/', disallow: PRIVATE_PATHS.filter((prefix) => prefix !== GUEST_LINKS) },
    ],
    ...(base ? { sitemap: `${base}/sitemap.xml` } : {}),
  };
}

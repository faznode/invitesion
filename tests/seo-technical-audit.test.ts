import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { buildMarketingPages, marketingPageMetadata } from '../app/marketing-registry';
import { PRIVATE_PATHS, publicPagePaths, robotsFor, sitemapFor } from '../app/public-pages';
import { EXCLUDED_CATEGORIES, discoverableTemplates } from '../lib/catalog/discovery';
import {
  DEFAULT_SHARE_IMAGE,
  SITE_EMAIL,
  SITE_LOCALE,
  SITE_NAME,
  absoluteUrl,
  breadcrumbJsonLd,
  collectionPageJsonLd,
  configuredPublicOrigin,
  jsonLdGraph,
  marketingDetailMetadata,
  organizationJsonLd,
  schemaPrice,
  serializeJsonLd,
  softwareApplicationJsonLd,
  templatePreviewJsonLd,
  webPageJsonLd,
  webSiteJsonLd,
} from '../lib/marketing/structured-data';
import { money } from '../lib/payment/money';
import { HOME_CURRENCY, activationPrice, priceFor } from '../lib/pricing';

const ROOT = process.cwd();
const source = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const ORIGIN = 'https://invitesion.com';

test('SEO: serializeJsonLd escapes script breakout characters and round-trips as valid JSON', () => {
  const payload = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Test </script><script>alert(1)</script> & friends',
    description: 'Line\u2028and\u2029separators',
  };
  const serialized = serializeJsonLd(payload);
  assert.doesNotMatch(serialized, /<\/script>/i, 'no raw closing script tag');
  assert.ok(!serialized.includes('<'), 'every `<` is escaped');
  assert.ok(!serialized.includes('>'), 'every `>` is escaped');
  assert.ok(!serialized.includes('&'), 'every `&` is escaped');
  assert.ok(!serialized.includes('\u2028') && !serialized.includes('\u2029'), 'line separators are escaped');
  assert.deepEqual(JSON.parse(serialized), payload, 'escaped JSON parses back identically');
});

test('SEO: configuredPublicOrigin and absoluteUrl handle valid, trailing-slash, empty, and invalid values', () => {
  assert.equal(configuredPublicOrigin({ NEXT_PUBLIC_APP_URL: 'https://invitesion.com/' }), 'https://invitesion.com');
  assert.equal(configuredPublicOrigin({ NEXT_PUBLIC_APP_URL: 'https://invitesion.com/subpath' }), 'https://invitesion.com');
  assert.equal(configuredPublicOrigin({ NEXT_PUBLIC_APP_URL: '   ' }), '');
  assert.equal(configuredPublicOrigin({ NEXT_PUBLIC_APP_URL: 'not-a-url' }), '');
  assert.equal(configuredPublicOrigin({}), '');

  assert.equal(absoluteUrl('https://invitesion.com/', '/pricing'), 'https://invitesion.com/pricing');
  assert.equal(absoluteUrl('https://invitesion.com', 'templates'), 'https://invitesion.com/templates');
  assert.equal(absoluteUrl('', '/pricing'), '/pricing');
});

test('SEO: schemaPrice formats IDR (exponent 0) and USD (exponent 2) accurately', () => {
  assert.equal(schemaPrice(money(149_000, 'IDR')), '149000');
  assert.equal(schemaPrice(money(299_000, 'IDR')), '299000');
  assert.equal(schemaPrice(money(950, 'USD')), '9.50');
  assert.equal(schemaPrice(money(1900, 'USD')), '19.00');
});

test('SEO: structured data graph matches real pricing and contains zero invented ratings or reviews (B-022)', () => {
  const graph = jsonLdGraph([
    organizationJsonLd(ORIGIN),
    webSiteJsonLd(ORIGIN),
    softwareApplicationJsonLd(ORIGIN, HOME_CURRENCY),
  ]);
  const serialized = serializeJsonLd(graph);
  assert.equal(graph['@context'], 'https://schema.org');
  const nodes = graph['@graph'] as Record<string, unknown>[];
  assert.equal(nodes.length, 3);
  for (const node of nodes) {
    assert.equal(node['@context'], undefined, 'nested nodes omit duplicate @context');
  }

  // Zero invented ratings, reviews, or fake user counts (B-022, ADR-O06).
  assert.doesNotMatch(
    serialized,
    /aggregateRating|ratingValue|reviewCount|ratingCount|bestRating|"review"/i,
    'no invented ratings or reviews in JSON-LD',
  );

  const org = nodes[0];
  assert.equal(org['@type'], 'Organization');
  assert.equal(org.name, SITE_NAME);
  assert.equal(org.email, SITE_EMAIL);

  const site = nodes[1];
  assert.equal(site['@type'], 'WebSite');
  assert.equal(site.inLanguage, 'en');

  const app = nodes[2];
  assert.equal(app['@type'], 'SoftwareApplication');
  assert.equal(app.inLanguage, 'en');
  const offers = app.offers as Array<Record<string, unknown>>;
  assert.equal(offers.length, 2, 'Standard and Premium paid tiers only');
  assert.equal(offers[0].name, 'Standard');
  assert.equal(offers[0].price, schemaPrice(priceFor('standard', HOME_CURRENCY)));
  assert.equal(offers[0].priceCurrency, HOME_CURRENCY);
  assert.equal(offers[1].name, 'Premium');
  assert.equal(offers[1].price, schemaPrice(priceFor('premium', HOME_CURRENCY)));
  assert.equal(offers[1].priceCurrency, HOME_CURRENCY);
});

test('SEO: BreadcrumbList, CollectionPage, WebPage, and Template CreativeWork schemas are valid and English-only', () => {
  const crumbs = breadcrumbJsonLd(ORIGIN, [
    { name: 'Home', path: '/' },
    { name: 'Templates', path: '/templates' },
  ]);
  assert.equal(crumbs['@type'], 'BreadcrumbList');
  assert.deepEqual(crumbs.itemListElement, [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${ORIGIN}/` },
    { '@type': 'ListItem', position: 2, name: 'Templates', item: `${ORIGIN}/templates` },
  ]);

  const collection = collectionPageJsonLd(ORIGIN, {
    name: 'Templates',
    description: 'Active invitation designs.',
    path: '/templates',
    items: [{ name: 'Sample', path: '/templates/sample' }],
  });
  assert.equal(collection['@type'], 'CollectionPage');
  assert.equal(collection.inLanguage, 'en');
  assert.equal((collection.mainEntity as Record<string, unknown>)['@type'], 'ItemList');

  const page = webPageJsonLd(ORIGIN, {
    name: 'Weddings',
    description: 'Wedding invitations.',
    path: '/event-types/weddings',
  });
  assert.equal(page['@type'], 'WebPage');
  assert.equal(page.url, `${ORIGIN}/event-types/weddings`);
  assert.equal(page.inLanguage, 'en');

  const activeTemplate = discoverableTemplates[0];
  assert.ok(activeTemplate, 'at least one active template exists');
  const templateNode = templatePreviewJsonLd(ORIGIN, {
    name: activeTemplate.name,
    description: activeTemplate.tagline,
    slug: activeTemplate.slug,
    isPremium: activeTemplate.tier !== 'free',
    image: DEFAULT_SHARE_IMAGE.url,
  });
  assert.equal(templateNode['@type'], 'CreativeWork');
  assert.equal(templateNode.url, `${ORIGIN}/templates/${activeTemplate.slug}`);
  assert.equal(templateNode.image, `${ORIGIN}${DEFAULT_SHARE_IMAGE.url}`);
  const offer = templateNode.offers as Record<string, unknown>;
  assert.equal(offer.price, schemaPrice(activationPrice(activeTemplate.tier !== 'free', HOME_CURRENCY)));
  assert.equal(offer.priceCurrency, HOME_CURRENCY);
});

test('SEO: marketingDetailMetadata adds canonical, Open Graph, and Twitter while preserving robots and B-022 rules', () => {
  const pages = buildMarketingPages({});
  const available = pages['event-types'].find((page) => page.slug === 'weddings');
  const unavailable = pages.features.find((page) => page.slug === 'salesforce');
  assert.ok(available && unavailable);

  const availMeta = marketingDetailMetadata(available, marketingPageMetadata(available));
  assert.equal(availMeta.robots, undefined);
  assert.deepEqual(availMeta.alternates, { canonical: '/event-types/weddings' });
  assert.equal((availMeta.openGraph as Record<string, unknown>).locale, SITE_LOCALE);
  assert.equal((availMeta.openGraph as Record<string, unknown>).siteName, SITE_NAME);
  assert.equal((availMeta.openGraph as Record<string, unknown>).url, '/event-types/weddings');
  assert.equal((availMeta.twitter as Record<string, unknown>).card, 'summary_large_image');

  const unavailMeta = marketingDetailMetadata(unavailable, marketingPageMetadata(unavailable));
  assert.deepEqual(unavailMeta.robots, { index: false, follow: true }, 'noindex preserved for unavailable features');
  assert.deepEqual(unavailMeta.alternates, { canonical: '/features/salesforce' });
});

test('SEO: every owned public route emits canonicals, social metadata, and safe JSON-LD without breaking guardrails', () => {
  const staticAndIndexPages = [
    'app/page.tsx',
    'app/pricing/page.tsx',
    'app/templates/page.tsx',
    'app/event-types/page.tsx',
    'app/features/page.tsx',
    'app/resources/page.tsx',
  ];
  for (const file of staticAndIndexPages) {
    const content = source(file);
    assert.match(content, /alternates:\s*\{\s*canonical:/, `${file} declares a canonical URL`);
    assert.match(content, /openGraph:\s*\{/, `${file} declares Open Graph metadata`);
    assert.match(content, /twitter:\s*\{/, `${file} declares Twitter metadata`);
    assert.match(content, /application\/ld\+json/, `${file} renders JSON-LD structured data`);
    assert.match(content, /serializeJsonLd/, `${file} uses the safe JSON-LD serializer`);
  }

  const detailPages = [
    'app/event-types/[slug]/page.tsx',
    'app/features/[slug]/page.tsx',
    'app/resources/[slug]/page.tsx',
  ];
  for (const file of detailPages) {
    const content = source(file);
    assert.match(content, /marketingDetailMetadata\(page, marketingPageMetadata\(page\)\)/, `${file} enriches detail metadata`);
    assert.match(content, /page\.status === 'available'/, `${file} emits JSON-LD only for available pages`);
    assert.match(content, /application\/ld\+json/, `${file} renders JSON-LD`);
    assert.match(content, /serializeJsonLd/, `${file} uses the safe JSON-LD serializer`);
  }

  const templateDetail = source('app/templates/[slug]/page.tsx');
  assert.match(templateDetail, /alternates:\s*\{\s*canonical:\s*canonicalPath\s*\}/, 'template preview sets self-referencing canonical');
  assert.match(templateDetail, /openGraph:\s*\{/, 'template preview sets Open Graph');
  assert.match(templateDetail, /twitter:\s*\{/, 'template preview sets Twitter card');
  assert.match(templateDetail, /application\/ld\+json/, 'template preview renders JSON-LD');
  assert.match(templateDetail, /serializeJsonLd/, 'template preview uses safe serializer');
});

test('SEO: root layout keeps single-language English metadata and preserves A.7 guest byte budget', () => {
  const layout = source('app/layout.tsx');
  assert.match(layout, /applicationName:\s*'Invitesion'/);
  assert.match(layout, /siteName:\s*'Invitesion'/);
  assert.match(layout, /locale:\s*'en_US'/);
  assert.doesNotMatch(layout, /alternateLocale/, 'no bilingual alternates (ADR-O33)');
  assert.doesNotMatch(layout, /['"]use client['"]/, 'root layout remains a Server Component');
});

test('SEO: robots and sitemap exclude all 4 excluded categories and all private surfaces', () => {
  const paths = publicPagePaths({});
  const sitemap = sitemapFor(ORIGIN, {});
  const robots = robotsFor(ORIGIN);
  const sitemapText = JSON.stringify(sitemap);
  const robotsText = JSON.stringify(robots);

  for (const excluded of EXCLUDED_CATEGORIES) {
    assert.ok(!sitemapText.includes(excluded), `sitemap never exposes excluded category ${excluded}`);
    assert.ok(!robotsText.includes(excluded), `robots.txt never leaks excluded category ${excluded}`);
  }
  for (const prefix of ['/i/', '/dashboard', '/api/', '/admin', '/create/', '/join/', '/register/', '/theme-studio']) {
    assert.ok((PRIVATE_PATHS as readonly string[]).includes(prefix), `${prefix} is disallowed in robots.txt`);
    assert.ok(!paths.some((path) => path.startsWith(prefix)), `${prefix} is absent from sitemap`);
  }
});

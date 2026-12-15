import type { Metadata } from 'next';
import type { MarketingCategory, MarketingPage } from '@/app/marketing-registry';
import { exponentFor, type Currency, type Money } from '@/lib/payment/money';
import { HOME_CURRENCY, activationPrice, priceFor } from '@/lib/pricing';

/**
 * Technical SEO helpers for public marketing routes:
 * - Safe JSON-LD serialization (escapes `<`, `>`, `&`, and line separators to prevent `</script>` breakout).
 * - Schema.org builders grounded strictly in shipped product data (no invented ratings, reviews, or counts; B-022).
 * - Static-safe origin resolution from `NEXT_PUBLIC_APP_URL` so statically generated routes stay static.
 * - Consistent canonical, Open Graph, and Twitter card metadata enrichment in English only (ADR-O33).
 */

export const SITE_NAME = 'Invitesion';
export const SITE_EMAIL = 'hello@invitesion.com';
export const SITE_LOCALE = 'en_US';
export const DEFAULT_SHARE_IMAGE = {
  url: '/site/covers/wedding.webp',
  alt: 'Invitesion digital invitation showcase',
} as const;

export type JsonLdNode = Record<string, unknown>;
export type BreadcrumbItem = { name: string; path: string };

const CATEGORY_PATHS: Record<MarketingCategory, string> = {
  'event-types': '/event-types',
  features: '/features',
  resources: '/resources',
};

/** Static-safe public origin from `NEXT_PUBLIC_APP_URL` without a trailing slash, or empty string when unset/invalid. */
export function configuredPublicOrigin(env: Record<string, string | undefined> = process.env): string {
  const configured = env.NEXT_PUBLIC_APP_URL?.trim();
  if (!configured) return '';
  try {
    return new URL(configured).origin;
  } catch {
    return '';
  }
}

/** Joins a normalized origin with a root-relative path; falls back to the path when no origin is configured. */
export function absoluteUrl(origin: string, path: string): string {
  const base = origin.trim().replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return base ? `${base}${normalizedPath}` : normalizedPath;
}

/** Formats minor-unit `Money` into a Schema.org decimal price string without floating-point drift. */
export function schemaPrice(value: Money): string {
  const exponent = exponentFor(value.currency);
  if (exponent === 0) return String(value.amount);
  return (value.amount / 10 ** exponent).toFixed(exponent);
}

/**
 * Serializes a JSON-LD object safely for inline `<script type="application/ld+json">` embedding.
 * Escapes `<`, `>`, `&`, and Unicode line separators so untrusted or dynamic strings cannot break out of `<script>`.
 */
export function serializeJsonLd(data: JsonLdNode | readonly JsonLdNode[]): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/** Combines multiple Schema.org nodes into a single `@graph` document with one top-level `@context`. */
export function jsonLdGraph(nodes: readonly JsonLdNode[]): JsonLdNode {
  return {
    '@context': 'https://schema.org',
    '@graph': nodes.map((node) => {
      const rest = { ...node };
      delete rest['@context'];
      return rest;
    }),
  };
}

export function organizationJsonLd(origin: string): JsonLdNode {
  const url = absoluteUrl(origin, '/');
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${url}#organization`,
    name: SITE_NAME,
    url,
    email: SITE_EMAIL,
    description:
      'Digital invitation platform with personal guest links, RSVP tracking, and one-time pricing per invitation.',
  };
}

export function webSiteJsonLd(origin: string): JsonLdNode {
  const url = absoluteUrl(origin, '/');
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${url}#website`,
    name: SITE_NAME,
    url,
    inLanguage: 'en',
    publisher: { '@id': `${url}#organization` },
  };
}

/**
 * Schema.org `SoftwareApplication` with real paid tiers from `lib/pricing.ts`.
 * Contains no invented ratings, review counts, or unshipped features (B-022, ADR-O06).
 */
export function softwareApplicationJsonLd(origin: string, currency: Currency = HOME_CURRENCY): JsonLdNode {
  const url = absoluteUrl(origin, '/');
  const pricingUrl = absoluteUrl(origin, '/pricing');
  const standard = priceFor('standard', currency);
  const premium = priceFor('premium', currency);

  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: SITE_NAME,
    url,
    applicationCategory: 'LifestyleApplication',
    operatingSystem: 'Web',
    inLanguage: 'en',
    description:
      'Create digital invitations with personal links for every guest, live RSVP tracking, and a 12-month active period with one-time pricing.',
    offers: [
      {
        '@type': 'Offer',
        name: 'Standard',
        description: 'One Standard invitation theme, live and shareable for 12 months.',
        price: schemaPrice(standard),
        priceCurrency: standard.currency,
        availability: 'https://schema.org/InStock',
        url: pricingUrl,
      },
      {
        '@type': 'Offer',
        name: 'Premium',
        description: 'Access to every Premium invitation theme with theme switching for 12 months.',
        price: schemaPrice(premium),
        priceCurrency: premium.currency,
        availability: 'https://schema.org/InStock',
        url: pricingUrl,
      },
    ],
  };
}

export function breadcrumbJsonLd(origin: string, items: readonly BreadcrumbItem[]): JsonLdNode {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(origin, item.path),
    })),
  };
}

export function collectionPageJsonLd(
  origin: string,
  opts: {
    name: string;
    description: string;
    path: string;
    items?: readonly { name: string; path: string }[];
  },
): JsonLdNode {
  const node: JsonLdNode = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: opts.name,
    description: opts.description,
    url: absoluteUrl(origin, opts.path),
    inLanguage: 'en',
  };

  if (opts.items && opts.items.length > 0) {
    node.mainEntity = {
      '@type': 'ItemList',
      numberOfItems: opts.items.length,
      itemListElement: opts.items.map((entry, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: entry.name,
        url: absoluteUrl(origin, entry.path),
      })),
    };
  }

  return node;
}

export function webPageJsonLd(
  origin: string,
  opts: { name: string; description: string; path: string },
): JsonLdNode {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: opts.name,
    description: opts.description,
    url: absoluteUrl(origin, opts.path),
    inLanguage: 'en',
  };
}

export function templatePreviewJsonLd(
  origin: string,
  opts: {
    name: string;
    description: string;
    slug: string;
    isPremium: boolean;
    image?: string | null;
    currency?: Currency;
  },
): JsonLdNode {
  const price = activationPrice(opts.isPremium, opts.currency ?? HOME_CURRENCY);
  const url = absoluteUrl(origin, `/templates/${opts.slug}`);
  const node: JsonLdNode = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: opts.name,
    description: opts.description,
    url,
    inLanguage: 'en',
    offers: {
      '@type': 'Offer',
      name: opts.isPremium ? 'Premium' : 'Standard',
      price: schemaPrice(price),
      priceCurrency: price.currency,
      availability: 'https://schema.org/InStock',
      url,
    },
  };
  if (opts.image) {
    node.image = absoluteUrl(origin, opts.image);
  }
  return node;
}

/** Enriches `marketingPageMetadata(page)` with self-referencing canonical, Open Graph, and Twitter card fields. */
export function marketingDetailMetadata(page: MarketingPage, base: Metadata): Metadata {
  const path = `${CATEGORY_PATHS[page.category]}/${page.slug}`;
  const fullTitle = `${page.title} · ${SITE_NAME}`;
  return {
    ...base,
    alternates: { canonical: path },
    openGraph: {
      title: fullTitle,
      description: page.summary,
      url: path,
      type: 'website',
      siteName: SITE_NAME,
      locale: SITE_LOCALE,
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description: page.summary,
    },
  };
}

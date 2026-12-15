import type { Metadata } from 'next';
import { RegistryIndex } from '@/components/site/registry/registry-pages';
import {
  DEFAULT_SHARE_IMAGE,
  SITE_LOCALE,
  SITE_NAME,
  breadcrumbJsonLd,
  collectionPageJsonLd,
  configuredPublicOrigin,
  jsonLdGraph,
  serializeJsonLd,
} from '@/lib/marketing/structured-data';
import { marketingPages } from '../marketing-registry';

const TITLE = 'Features';
const DESCRIPTION = 'What Invitesion does today, what is in a limited trial, and what it does not do.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/features' },
  openGraph: {
    title: `${TITLE} · ${SITE_NAME}`,
    description: DESCRIPTION,
    url: '/features',
    type: 'website',
    siteName: SITE_NAME,
    locale: SITE_LOCALE,
    images: [DEFAULT_SHARE_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${TITLE} · ${SITE_NAME}`,
    description: DESCRIPTION,
    images: [DEFAULT_SHARE_IMAGE.url],
  },
};

export default function FeaturesPage() {
  const origin = configuredPublicOrigin();
  const availableItems = marketingPages.features
    .filter((page) => page.status === 'available')
    .map((page) => ({ name: page.title, path: `/features/${page.slug}` }));
  const structuredData = serializeJsonLd(
    jsonLdGraph([
      collectionPageJsonLd(origin, {
        name: TITLE,
        description: DESCRIPTION,
        path: '/features',
        items: availableItems,
      }),
      breadcrumbJsonLd(origin, [
        { name: 'Home', path: '/' },
        { name: TITLE, path: '/features' },
      ]),
    ]),
  );

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} />
      <RegistryIndex category="features" />
    </>
  );
}

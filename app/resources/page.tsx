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

const TITLE = 'Resources';
const DESCRIPTION = 'The help centre, privacy and security, and how to reach the Invitesion team.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/resources' },
  openGraph: {
    title: `${TITLE} · ${SITE_NAME}`,
    description: DESCRIPTION,
    url: '/resources',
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

export default function ResourcesPage() {
  const origin = configuredPublicOrigin();
  const availableItems = marketingPages.resources
    .filter((page) => page.status === 'available')
    .map((page) => ({ name: page.title, path: `/resources/${page.slug}` }));
  const structuredData = serializeJsonLd(
    jsonLdGraph([
      collectionPageJsonLd(origin, {
        name: TITLE,
        description: DESCRIPTION,
        path: '/resources',
        items: availableItems,
      }),
      breadcrumbJsonLd(origin, [
        { name: 'Home', path: '/' },
        { name: TITLE, path: '/resources' },
      ]),
    ]),
  );

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} />
      <RegistryIndex category="resources" />
    </>
  );
}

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

const TITLE = 'Event types';
const DESCRIPTION =
  'Digital invitations, personal links and RSVP for weddings, birthdays, family, business and community events.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/event-types' },
  openGraph: {
    title: `${TITLE} · ${SITE_NAME}`,
    description: DESCRIPTION,
    url: '/event-types',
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

/** Lists `marketingPages['event-types']`: the registry builds no page for an excluded category (B.12), so none appears here. */
export default function EventTypesPage() {
  const origin = configuredPublicOrigin();
  const availableItems = marketingPages['event-types']
    .filter((page) => page.status === 'available')
    .map((page) => ({ name: page.title, path: `/event-types/${page.slug}` }));
  const structuredData = serializeJsonLd(
    jsonLdGraph([
      collectionPageJsonLd(origin, {
        name: TITLE,
        description: DESCRIPTION,
        path: '/event-types',
        items: availableItems,
      }),
      breadcrumbJsonLd(origin, [
        { name: 'Home', path: '/' },
        { name: TITLE, path: '/event-types' },
      ]),
    ]),
  );

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} />
      <RegistryIndex category="event-types" />
    </>
  );
}

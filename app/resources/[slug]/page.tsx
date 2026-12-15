import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getMarketingPage, marketingPageMetadata, marketingPages } from '../../marketing-registry';
import { RegistryDetail } from '@/components/site/registry/registry-pages';
import {
  breadcrumbJsonLd,
  configuredPublicOrigin,
  jsonLdGraph,
  marketingDetailMetadata,
  serializeJsonLd,
  webPageJsonLd,
} from '@/lib/marketing/structured-data';

export const dynamicParams = false;
/** `help-center` has its own route (G-061, `app/resources/help-center`), which takes precedence over this segment. */
const OWN_ROUTES = new Set(['help-center']);
export function generateStaticParams() { return marketingPages['resources'].filter(({ slug }) => !OWN_ROUTES.has(slug)).map(({ slug }) => ({ slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const page = getMarketingPage('resources', (await params).slug);
  return page ? marketingDetailMetadata(page, marketingPageMetadata(page)) : {};
}
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = getMarketingPage('resources', slug);
  if (!page) notFound();
  const origin = configuredPublicOrigin();
  const path = `/resources/${page.slug}`;
  const structuredData =
    page.status === 'available'
      ? serializeJsonLd(
          jsonLdGraph([
            webPageJsonLd(origin, { name: page.title, description: page.summary, path }),
            breadcrumbJsonLd(origin, [
              { name: 'Home', path: '/' },
              { name: 'Resources', path: '/resources' },
              { name: page.title, path },
            ]),
          ]),
        )
      : null;

  return (
    <>
      {structuredData ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} /> : null}
      <RegistryDetail page={page} />
    </>
  );
}

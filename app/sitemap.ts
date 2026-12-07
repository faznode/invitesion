import type { MetadataRoute } from 'next';
import { getPublicOrigin } from '@/lib/invitation/public-url';
import { sitemapFor } from './public-pages';

/** `/sitemap.xml` (step B.5): every page offered to search engines, computed in `./public-pages`. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return sitemapFor(await getPublicOrigin());
}

import type { MetadataRoute } from 'next';
import { getPublicOrigin } from '@/lib/invitation/public-url';
import { robotsFor } from './public-pages';

/** `/robots.txt` (step B.5). The rules and the reasons for them are in `./public-pages`. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  return robotsFor(await getPublicOrigin());
}

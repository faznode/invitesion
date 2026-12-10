import type { Metadata } from 'next';
import { isFlagOn, type FlagName } from './flags';

/**
 * AR-74: the metadata of a page that answers not found while its flag is off.
 *
 * A route's metadata is sent with its not-found page, so a fixed `export const metadata` put a closed feature's title
 * in the browser's tab and in the response of an address that answered 404. A page that calls `notFound()` on a flag
 * names its title through this helper instead: with the flag off it answers nothing, and the address carries the
 * site's default title like any unknown address.
 *
 * `tests/ar74-closed-pages-carry-no-title.test.ts` walks every page and fails when one answers not found on a flag and
 * names a title the same flag does not guard.
 */
export function metadataBehindFlag(
  flag: FlagName,
  metadata: Metadata,
  env: Record<string, string | undefined> = process.env,
): Metadata {
  return isFlagOn(flag, env) ? metadata : {};
}

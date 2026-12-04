import { notFound } from 'next/navigation';

import { assertAuthorizedAdmin } from '@/lib/auth/admin-access';
import { getUser } from '@/lib/db/queries';

/**
 * Unknown console addresses 404 inside the console. The page checks the administrator itself, as every sibling page
 * does (W1.3), so a signed-in non-administrator gets the same private 404 whatever the layout above does (BA-001).
 */
export default async function MissingConsolePage(): Promise<never> {
  assertAuthorizedAdmin(await getUser());
  notFound();
}

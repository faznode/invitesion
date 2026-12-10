import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

/**
 * An address no route answers (step A.7 (a); owner's yes to Q-O19). It answers a real 404 (B-011) with the public
 * site's designed screen, which is this segment's boundary and no longer the root's, so no other route carries it.
 */
export default async function MissingPage(): Promise<never> {
  notFound();
}

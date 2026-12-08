import { notFound, redirect } from 'next/navigation';
import { getUser } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

/** Unknown workspace addresses 404 inside the workspace, so the host keeps their navigation instead of landing on the site. */
export default async function MissingWorkspacePage(): Promise<never> {
  if (!(await getUser())) redirect('/sign-in');
  notFound();
}

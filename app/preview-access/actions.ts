'use server';

import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { FIXTURE_ROLE_COOKIE, isFixtureMode, parseFixtureRole } from '@/lib/dev/fixture-mode';
import { getPrivateAdminPath } from '@/lib/auth/admin-access';

/**
 * Owner-review identity switch. Every action re-checks `isFixtureMode()` on the server, so a forged form post against a
 * production build answers 404 whatever it carries; the page linking here is not the boundary.
 */
export async function enterFixtureIdentity(formData: FormData) {
  if (!isFixtureMode()) notFound();
  const role = parseFixtureRole(String(formData.get('role') ?? ''));
  if (!role) notFound();
  (await cookies()).set(FIXTURE_ROLE_COOKIE, role, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 8 });
  redirect(role === 'admin' ? (getPrivateAdminPath() ?? '/preview-access') : '/dashboard');
}

export async function leaveFixtureIdentity() {
  if (!isFixtureMode()) notFound();
  (await cookies()).delete(FIXTURE_ROLE_COOKIE);
  redirect('/preview-access');
}

import { UserProfile } from '@clerk/nextjs';
import { ShieldCheck } from 'lucide-react';
import { getUser } from '@/lib/db/queries';
import { assertAuthorizedAdmin } from '@/lib/auth/admin-access';
import { isFixtureMode } from '@/lib/dev/fixture-mode';

export const dynamic = 'force-dynamic';

/**
 * Account security, now rendered by Clerk.
 *
 * This page previously hand-rolled change-password and delete-account forms. Both
 * are Clerk's responsibility since the migration, and Clerk's own component
 * brings what we never had: email verification before a change takes effect,
 * multi-factor enrolment, connected social accounts, and a list of active
 * sessions with the ability to revoke them.
 *
 * The one thing deliberately NOT here is role. Admin is granted by setting
 * `role = 'ADMIN'` on the database row, so the privilege boundary stays inside
 * our own database and a misconfigured Clerk instance cannot mint an
 * administrator.
 */
export default async function SecurityPage() {
  assertAuthorizedAdmin(await getUser());

  return (
    <section className="p-4 lg:p-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm font-medium text-brand-600">Security</p>
        <h1 className="mt-1 text-2xl font-semibold">Account &amp; security</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Password, email verification, two-factor authentication and active sessions.
        </p>

        <p className="mt-6 flex items-start gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs leading-6 text-slate-600 shadow-sm">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
          <span>
            Admin access is <strong>not</strong> set here, nor in Clerk. A role is given
            directly on the database row, so that the boundary of access stays inside our own
            system.
          </span>
        </p>

        <div className="mt-6">
          {isFixtureMode() ? (
            <p className="rounded-2xl bg-butter px-4 py-3 text-sm leading-6">
              Preview mode: there&apos;s no Clerk account behind this made-up admin, so password, two-step sign-in and
              session controls only show on a real deployment.
            </p>
          ) : (
            <UserProfile routing="hash" />
          )}
        </div>
      </div>
    </section>
  );
}

import { UserProfile } from '@clerk/nextjs';
import { ShieldCheck } from 'lucide-react';
import { getUser } from '@/lib/db/queries';
import { assertAuthorizedAdmin } from '@/lib/auth/admin-access';
import { isFixtureMode } from '@/lib/dev/fixture-mode';
import { ConsolePageHeader } from '@/components/admin/console-primitives';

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
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <ConsolePageHeader
          title="Account & security"
          description="Password, email verification, two-factor sign-in, and active sessions."
        />

        <p className="flex items-start gap-3 rounded-xl border border-border bg-card px-4 py-3.5 text-sm leading-relaxed text-muted-foreground">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-foreground" aria-hidden="true" />
          <span>
            Admin access is <strong className="font-semibold text-foreground">not</strong> set here or in Clerk. Roles
            stay on the database row so access control stays inside our own system.
          </span>
        </p>

        <div>
          {isFixtureMode() ? (
            <p className="rounded-xl border border-border bg-butter px-4 py-3.5 text-sm leading-relaxed text-foreground">
              Preview mode: there&apos;s no Clerk account behind this sample admin, so password, two-step sign-in, and
              session controls only appear on a live deployment.
            </p>
          ) : (
            <UserProfile routing="hash" />
          )}
        </div>
      </div>
    </section>
  );
}

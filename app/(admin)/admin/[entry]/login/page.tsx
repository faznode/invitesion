import { SignIn } from '@clerk/nextjs';
import { AuthShell } from '@/components/auth/auth-shell';
import { PreviewAccessPanel } from '@/components/auth/preview-access-panel';
import { assertPrivateAdminEntry } from '@/lib/auth/admin-access';
import { isFixtureMode } from '@/lib/dev/fixture-mode';

export const dynamic = 'force-dynamic';

/**
 * Sign-in reached through the private admin entry.
 *
 * The entry path is still validated here, so a guessed URL 404s before anything renders.
 *
 * Deliberately the same Clerk form as the customer sign-in: there is one identity system, and `role` on the local user
 * row is what separates an administrator from a customer. After signing in, Clerk returns to the admin entry, and the
 * admin layout rejects anyone whose local row is not ADMIN.
 */
export default async function PrivateAdminLoginPage({ params }: { params: Promise<{ entry: string }> }) {
  const { entry } = await params;
  assertPrivateAdminEntry(entry);

  if (isFixtureMode()) {
    return (
      <AuthShell title="Console sign-in" lead="Preview mode: pick the admin seat to open the console with made-up data.">
        <PreviewAccessPanel />
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Console sign-in" lead="Admins only. Your account needs the admin role.">
      {/* No sign-up link: administrators are promoted from existing accounts. */}
      <SignIn routing="hash" fallbackRedirectUrl={`/admin/${entry}`} forceRedirectUrl={`/admin/${entry}`} />
    </AuthShell>
  );
}

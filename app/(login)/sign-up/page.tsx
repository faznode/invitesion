import { SignUp } from '@clerk/nextjs';
import { AuthShell } from '@/components/auth/auth-shell';
import { PreviewAccessPanel } from '@/components/auth/preview-access-panel';
import { isFixtureMode } from '@/lib/dev/fixture-mode';

export const dynamic = 'force-dynamic';

export default function SignUpPage() {
  if (isFixtureMode()) {
    return (
      <AuthShell title="Start your first invitation." lead="This preview skips sign-up. Hop into a made-up host account and try everything.">
        <PreviewAccessPanel />
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Start your first invitation." lead="Free to draft. You only pay when you’re ready to share.">
      {/*
        Name is collected by Clerk (enable "Name" under user & authentication in the Clerk dashboard) and copied onto the
        local user row on first sight, so a new account never lands on a profile form nobody asked them to fill in.
      */}
      <SignUp routing="hash" signInUrl="/sign-in" fallbackRedirectUrl="/dashboard" />
    </AuthShell>
  );
}

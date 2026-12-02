import { SignIn } from '@clerk/nextjs';
import { AuthShell } from '@/components/auth/auth-shell';
import { PreviewAccessPanel } from '@/components/auth/preview-access-panel';
import { isFixtureMode } from '@/lib/dev/fixture-mode';

export const dynamic = 'force-dynamic';

export default function SignInPage() {
  // Owner-review preview: there is no Clerk instance, so the door is the fictional-identity picker instead.
  if (isFixtureMode()) {
    return (
      <AuthShell title="Welcome back." lead="This is a preview with made-up data, so there’s no password. Pick a seat.">
        <PreviewAccessPanel />
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Welcome back." lead="Sign in to pick up where you left off.">
      {/*
        Clerk renders the form; appearance and copy come from the ClerkProvider in the (login) layout.
        `routing="hash"` keeps every step (password reset, email code, MFA) on this same page.
      */}
      <SignIn routing="hash" signUpUrl="/sign-up" fallbackRedirectUrl="/dashboard" />
    </AuthShell>
  );
}

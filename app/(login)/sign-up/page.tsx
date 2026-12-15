import { SignUp } from '@clerk/nextjs';
import { authClerkAppearance, safeRedirectUrl, withRedirectUrl } from '@/components/auth/clerk-appearance';
import { PreviewAccessPanel } from '@/components/auth/preview-access-panel';
import { isFixtureMode } from '@/lib/dev/fixture-mode';

export const dynamic = 'force-dynamic';

type SignUpSearchParams = Promise<{ redirect_url?: string | string[] }>;

export default async function SignUpPage({ searchParams }: { searchParams: SignUpSearchParams }) {
  const params = await searchParams;
  const redirectTarget = safeRedirectUrl(params.redirect_url);
  const signInUrl = withRedirectUrl('/sign-in', params.redirect_url);
  const isDraftSave = redirectTarget === '/create/save';

  if (isFixtureMode()) {
    return (
      <section aria-labelledby="auth-title" className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 id="auth-title" className="text-balance text-3xl font-bold tracking-tight text-foreground">
            Start your first invitation.
          </h1>
          <p className="text-pretty text-base leading-relaxed text-muted-foreground">
            This preview skips sign-up. Pick a sample host account to try everything.
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-7">
          <PreviewAccessPanel />
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="auth-title" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 id="auth-title" className="text-balance text-3xl font-bold tracking-tight text-foreground">
          {isDraftSave ? 'Create an account to save your draft.' : 'Start your first invitation.'}
        </h1>
        <p className="text-pretty text-base leading-relaxed text-muted-foreground">
          {isDraftSave
            ? 'Free to draft. Once you sign up, we will take you straight back to save your page.'
            : 'Free to draft. You only pay once when you are ready to share.'}
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-6 sm:p-7">
        {/*
          Name is collected by Clerk and copied onto the local user row on first sight,
          so a new host never lands on an extra profile form.
        */}
        <SignUp
          routing="hash"
          signInUrl={signInUrl}
          fallbackRedirectUrl="/dashboard"
          appearance={authClerkAppearance}
        />
      </div>
    </section>
  );
}

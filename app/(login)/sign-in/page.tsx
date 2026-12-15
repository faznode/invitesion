import { SignIn } from '@clerk/nextjs';
import { authClerkAppearance, safeRedirectUrl, withRedirectUrl } from '@/components/auth/clerk-appearance';
import { PreviewAccessPanel } from '@/components/auth/preview-access-panel';
import { isFixtureMode } from '@/lib/dev/fixture-mode';

export const dynamic = 'force-dynamic';

type SignInSearchParams = Promise<{ redirect_url?: string | string[] }>;

export default async function SignInPage({ searchParams }: { searchParams: SignInSearchParams }) {
  const params = await searchParams;
  const redirectTarget = safeRedirectUrl(params.redirect_url);
  const signUpUrl = withRedirectUrl('/sign-up', params.redirect_url);
  const isDraftSave = redirectTarget === '/create/save';

  // Owner-review preview: there is no Clerk instance, so the door is the fictional-identity picker instead.
  if (isFixtureMode()) {
    return (
      <section aria-labelledby="auth-title" className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 id="auth-title" className="text-balance text-3xl font-bold tracking-tight text-foreground">
            Welcome back.
          </h1>
          <p className="text-pretty text-base leading-relaxed text-muted-foreground">
            This is a preview with sample data, so there is no password. Pick a seat.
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
          {isDraftSave ? 'Sign in to save your draft.' : 'Welcome back.'}
        </h1>
        <p className="text-pretty text-base leading-relaxed text-muted-foreground">
          {isDraftSave
            ? 'Your invitation draft is waiting. Sign in and we will take you straight back to save it.'
            : 'Sign in to pick up your invitations and guest list.'}
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-6 sm:p-7">
        {/*
          `routing="hash"` keeps password reset, email code and MFA inside this page.
          `fallbackRedirectUrl="/dashboard"` lets Clerk honour `?redirect_url=...` (such as E.7 `/create/save`).
        */}
        <SignIn
          routing="hash"
          signUpUrl={signUpUrl}
          fallbackRedirectUrl="/dashboard"
          appearance={authClerkAppearance}
        />
      </div>
    </section>
  );
}

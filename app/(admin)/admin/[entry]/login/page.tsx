import type { Metadata } from 'next';
import { SignIn } from '@clerk/nextjs';
import { adminClerkAppearance } from '@/components/auth/clerk-appearance';
import { PreviewAccessPanel } from '@/components/auth/preview-access-panel';
import { Wordmark } from '@/components/brand/wordmark';
import { assertPrivateAdminEntry } from '@/lib/auth/admin-access';
import { isFixtureMode } from '@/lib/dev/fixture-mode';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Console sign-in',
  robots: { index: false, follow: false },
};

/**
 * Sign-in reached through the private admin entry.
 *
 * The entry path is validated before anything renders so a guessed URL answers 404.
 * Deliberately restrained and strictly private: no public marketing links, no sign-up
 * path, and the same Clerk identity system gated by the local `ADMIN` role.
 */
export default async function PrivateAdminLoginPage({ params }: { params: Promise<{ entry: string }> }) {
  const { entry } = await params;
  assertPrivateAdminEntry(entry);

  const fixture = isFixtureMode();

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-muted/50 px-5 py-10 text-foreground sm:px-8">
      <div className="flex w-full max-w-[420px] flex-col gap-6">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <Wordmark href={null} size="sm" />
            <span className="rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Private console
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            <h1 className="text-balance text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Console sign-in
            </h1>
            <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
              {fixture
                ? 'Preview mode: pick the admin seat to open the console with sample data.'
                : 'Restricted access. Sign in with an account that holds the admin role.'}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 sm:p-7">
          {fixture ? (
            <PreviewAccessPanel />
          ) : (
            /* No sign-up link: administrators are promoted from existing local accounts. */
            <SignIn
              routing="hash"
              fallbackRedirectUrl={`/admin/${entry}`}
              forceRedirectUrl={`/admin/${entry}`}
              appearance={adminClerkAppearance}
            />
          )}
        </div>
      </div>
    </main>
  );
}

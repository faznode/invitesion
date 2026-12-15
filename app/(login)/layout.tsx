import Link from 'next/link';
import { ArrowLeft, Check } from 'lucide-react';
import { AuthProvider } from '@/components/auth/auth-provider';
import { Wordmark } from '@/components/brand/wordmark';
import { InviteCard } from '@/components/site/invite-card';

const PREVIEW_CARD = {
  photo: '/site/covers/wedding.webp',
  photoAlt: '',
  eyebrow: 'Saturday, 12 June',
  names: 'Clara & Daniel',
  date: 'Jakarta · 4:00 pm',
};

const HIGHLIGHTS = [
  'Personal link for every guest, with their name ready.',
  'Replies and wishes land in one clean list.',
  'Free to draft. Pay once when you are ready to share.',
] as const;

/**
 * Editorial split-screen layout for customer sign-in and sign-up.
 *
 * Desktop pairs a quiet brand and preview column on the left with a focused
 * auth card column on the right; mobile collapses to a single column with a
 * compact top bar and legal links at the foot.
 */
export default function LoginGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-cols-1 bg-background text-foreground lg:grid-cols-[minmax(0,1.02fr)_minmax(0,1fr)]">
      <aside className="hidden border-r border-border bg-muted lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-14">
        <div className="flex items-center justify-between gap-4">
          <Wordmark look="site" size="md" />
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to site</span>
          </Link>
        </div>

        <div className="my-auto flex flex-col gap-8 py-8">
          <div className="flex max-w-md flex-col gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Digital invitations
            </p>
            <h2 className="text-balance text-3xl font-bold tracking-tight text-foreground xl:text-4xl">
              Your guest list, without the spreadsheet.
            </h2>
            <p className="text-pretty text-base leading-relaxed text-muted-foreground">
              Build an invitation at your own pace, preview every detail, and share one calm link when the date is set.
            </p>
          </div>

          <div className="grid max-w-md grid-cols-[136px_minmax(0,1fr)] items-center gap-5 rounded-2xl border border-border bg-card p-4">
            <div aria-hidden="true" className="w-[136px] shrink-0">
              <InviteCard data={PREVIEW_CARD} sizes="136px" />
            </div>
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {HIGHLIGHTS.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm leading-snug text-foreground">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground"
                  >
                    <Check className="h-3 w-3" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 text-sm text-muted-foreground">
          <span>One-time payment. No subscription.</span>
          <nav aria-label="Legal" className="flex items-center gap-5">
            <Link
              href="/privacy"
              className="inline-flex min-h-11 items-center text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="inline-flex min-h-11 items-center text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
            >
              Terms
            </Link>
          </nav>
        </footer>
      </aside>

      <div className="flex min-h-dvh flex-col justify-between bg-background px-5 py-6 sm:px-8 lg:px-12 lg:py-10">
        <header className="flex items-center justify-between gap-4 lg:hidden">
          <Wordmark look="site" size="sm" />
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-muted px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to site</span>
          </Link>
        </header>

        <main className="mx-auto my-auto flex w-full max-w-[420px] flex-col py-8 lg:py-4">
          <AuthProvider>{children}</AuthProvider>
        </main>

        <footer className="flex items-center justify-center gap-6 border-t border-border pt-4 text-sm text-muted-foreground lg:hidden">
          <Link
            href="/privacy"
            className="inline-flex min-h-11 items-center text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
          >
            Privacy
          </Link>
          <Link
            href="/terms"
            className="inline-flex min-h-11 items-center text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
          >
            Terms
          </Link>
        </footer>
      </div>
    </div>
  );
}

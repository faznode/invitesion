import Link from 'next/link';
import { ArrowLeft, Check } from 'lucide-react';
import { AuthProvider } from '@/components/auth/auth-provider';
import { Wordmark } from '@/components/brand/wordmark';
import { InviteCard } from '@/components/site/invite-card';

const PREVIEW_CARDS = [
  {
    category: 'Wedding',
    photo: '/site/covers/wedding.webp',
    photoAlt: '',
    eyebrow: 'Saturday, 12 June',
    names: 'Clara & Daniel',
    date: 'Jakarta · 4:00 pm',
  },
  {
    category: 'Corporate',
    photo: '/site/covers/conference.webp',
    photoAlt: '',
    eyebrow: 'Annual Forum',
    names: 'Northstar Summit',
    date: 'Singapore · 9:00 am',
  },
  {
    category: 'Birthday',
    photo: '/site/covers/birthday.webp',
    photoAlt: '',
    eyebrow: 'Friday, 18 July',
    names: 'Maya Turns 30',
    date: 'Bandung · 7:00 pm',
  },
] as const;

const OCCASION_GROUPS = [
  'Weddings',
  'Birthdays',
  'Corporate & Launches',
  'Family & Milestones',
  'Community & Galas',
] as const;

const HIGHLIGHTS = [
  {
    title: 'Personal links',
    detail: 'Every guest gets their own link with their name ready.',
  },
  {
    title: 'Live RSVP & check-in',
    detail: 'Replies, meal choices, and wishes land in one clean list.',
  },
  {
    title: 'Free to draft',
    detail: 'Build at your own pace and pay once when ready to publish.',
  },
] as const;

/**
 * Editorial split-screen layout for customer sign-in and sign-up.
 *
 * Desktop pairs a balanced multi-occasion showcase on the left with a focused
 * auth card column on the right; mobile collapses to a single column with a
 * compact top bar and legal links at the foot.
 */
export default function LoginGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-cols-1 bg-background text-foreground lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)]">
      <aside className="relative hidden overflow-hidden border-r border-border bg-muted lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: [
              'radial-gradient(circle at 12% 14%, color-mix(in srgb, var(--primary) 13%, transparent) 0%, transparent 48%)',
              'radial-gradient(circle at 88% 82%, color-mix(in srgb, var(--accent) 55%, transparent) 0%, transparent 54%)',
              'radial-gradient(circle at 72% 24%, color-mix(in srgb, var(--card) 75%, transparent) 0%, transparent 42%)',
              'radial-gradient(color-mix(in srgb, var(--foreground) 9%, transparent) 1px, transparent 1px)',
            ].join(', '),
            backgroundSize: '100% 100%, 100% 100%, 100% 100%, 22px 22px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-border/60 bg-card/30 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-20 h-96 w-96 rounded-full border border-border/50 bg-accent/25 blur-3xl"
        />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <Wordmark look="site" size="md" />
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card/90 px-4 text-sm font-medium text-foreground shadow-xs backdrop-blur-sm transition-colors hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to site</span>
          </Link>
        </div>

        <div className="relative z-10 my-auto flex w-full max-w-xl flex-col gap-6 py-6">
          <div className="flex flex-col gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              One platform for every occasion
            </p>
            <h2 className="text-balance text-3xl font-bold tracking-tight text-foreground xl:text-4xl">
              Digital invitations for every event, without the spreadsheet.
            </h2>
            <p className="text-pretty text-base leading-relaxed text-muted-foreground">
              From weddings and milestone birthdays to company summits and community galas — build your page, manage guests, and share one calm link.
            </p>
          </div>

          <ul aria-label="Supported event categories" className="m-0 flex list-none flex-wrap gap-2 p-0">
            {OCCASION_GROUPS.map((group) => (
              <li
                key={group}
                className="rounded-full border border-border/80 bg-card/90 px-3 py-1 text-xs font-medium text-foreground shadow-xs backdrop-blur-sm"
              >
                {group}
              </li>
            ))}
          </ul>

          <div
            aria-hidden="true"
            className="grid grid-cols-3 gap-3.5 rounded-2xl border border-border/80 bg-card/90 p-3.5 shadow-sm backdrop-blur-sm"
          >
            {PREVIEW_CARDS.map((card) => (
              <div key={card.category} className="flex flex-col gap-2">
                <InviteCard data={card} sizes="180px" />
                <span className="text-center text-xs font-medium text-muted-foreground">{card.category}</span>
              </div>
            ))}
          </div>

          <ul className="m-0 grid list-none grid-cols-3 gap-3 p-0">
            {HIGHLIGHTS.map((item) => (
              <li
                key={item.title}
                className="flex flex-col gap-1.5 rounded-xl border border-border/80 bg-card/90 p-3.5 shadow-xs backdrop-blur-sm"
              >
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground"
                  >
                    <Check className="h-3 w-3" />
                  </span>
                  <span className="text-xs font-semibold text-foreground">{item.title}</span>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">{item.detail}</p>
              </li>
            ))}
          </ul>
        </div>

        <footer className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-t border-border/80 pt-5 text-sm text-muted-foreground">
          <span>One-time payment per event. No subscription.</span>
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

      <div className="relative flex min-h-dvh flex-col justify-between overflow-hidden bg-background px-5 py-6 sm:px-8 lg:px-12 lg:py-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 75% 45% at 50% 0%, color-mix(in srgb, var(--accent) 32%, transparent) 0%, transparent 72%)',
          }}
        />
        <header className="relative z-10 flex items-center justify-between gap-4 lg:hidden">
          <Wordmark look="site" size="sm" />
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-muted px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to site</span>
          </Link>
        </header>

        <main className="relative z-10 mx-auto my-auto flex w-full max-w-[420px] flex-col py-8 lg:py-4">
          <AuthProvider>{children}</AuthProvider>
        </main>

        <footer className="relative z-10 flex items-center justify-center gap-6 border-t border-border pt-4 text-sm text-muted-foreground lg:hidden">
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

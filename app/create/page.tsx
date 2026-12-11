import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Wordmark } from '@/components/brand/wordmark';
import { metadataBehindFlag } from '@/lib/flag-metadata';
import { isFlagOn } from '@/lib/flags';
import { QUICK_START_NAMES_PARAM, quickStartLine, withQuickStartNames } from '@/lib/invitation/quick-start';
import { designCountLabel, wizardOccasionGroups } from '@/lib/invitation/wizard-occasions';

// The flag is read when the page is asked for, like the wizard it leads to, never once at build time.
export const dynamic = 'force-dynamic';

// AR-74: the page answers not found while CREATION_WIZARD is off, and then it names no title either.
export function generateMetadata(): Metadata {
  return metadataBehindFlag('CREATION_WIZARD', {
    title: 'What are you inviting people to?',
    description: 'Pick your occasion, choose a design, type your names and see your invitation. No account needed until you save.',
    robots: { index: false, follow: true },
  });
}

/**
 * Step E.7, fourth slice (CW-26; D-149): the wizard's first step, the occasion before the design.
 *
 * A visitor with no account says why people gather; the choice opens the wizard of that occasion (`/create/<design>`),
 * where the design and the names follow. Nothing is read from a database and nothing is written: the choices are the
 * registry's active occasions that have a design (`wizardOccasionGroups`), so an excluded occasion is never offered
 * (ADR-O22). Behind `FLAG_CREATION_WIZARD` like the rest of `/create`: off, the address does not exist (404).
 */
export default async function CreateStartPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!isFlagOn('CREATION_WIZARD')) notFound();
  const groups = wizardOccasionGroups();
  // D-153: a line typed on the home page's quick start ("something else") travels on to the wizard chosen here.
  const line = quickStartLine((await searchParams)[QUICK_START_NAMES_PARAM]);

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Wordmark size="sm" />
          <Link
            href="/templates"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Browse designs instead
          </Link>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 pb-16 pt-8 lg:pt-12">
        <div className="flex max-w-2xl flex-col gap-3">
          <h1 className="text-balance font-serif text-4xl leading-tight text-foreground lg:text-5xl">What are you inviting people to?</h1>
          <p className="text-pretty leading-relaxed text-muted-foreground">
            Pick your occasion first. Then you choose a design, type your names and see your invitation. You only need an account when you save it.
          </p>
        </div>
        {groups.map((group) => (
          <section key={group.id} aria-labelledby={`occasions-${group.id}`} className="flex flex-col gap-3" data-occasion-group={group.id}>
            <h2 id={`occasions-${group.id}`} className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              {group.label}
            </h2>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {group.occasions.map((occasion) => (
                <li key={occasion.id}>
                  <Link
                    href={withQuickStartNames(occasion.href, line)}
                    data-occasion={occasion.id}
                    className="group flex min-h-16 items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span className="flex flex-col gap-0.5">
                      <span className="text-base font-medium text-foreground">{occasion.label}</span>
                      <span className="text-sm text-muted-foreground">{designCountLabel(occasion.designs)}</span>
                    </span>
                    <ArrowRight size={18} aria-hidden="true" className="shrink-0 text-muted-foreground group-hover:text-primary" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </div>
  );
}

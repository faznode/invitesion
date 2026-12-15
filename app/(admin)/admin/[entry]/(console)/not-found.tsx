'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowRight, LayoutDashboard, MailOpen, Users } from 'lucide-react';
import { ConsolePageHeader } from '@/components/admin/console-primitives';

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

const LINKS = [
  { path: '', label: 'Overview', hint: 'Today\u2019s numbers and what needs a look', icon: LayoutDashboard },
  { path: '/customers', label: 'Customers', hint: 'Find an account or an order', icon: Users },
  { path: '/invitations', label: 'Invitations', hint: 'Every invitation on the platform', icon: MailOpen },
] as const;

/**
 * Rendered inside the admin shell (see `[...missing]/page.tsx`). A not-found boundary receives no params, so the private
 * entry segment is read on the client; the layout has already verified it before anything here renders.
 */
export default function ConsoleNotFound() {
  const { entry } = useParams<{ entry: string }>();
  const base = `/admin/${entry}`;

  return (
    <section className="p-4 lg:p-8">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <ConsolePageHeader
          title="Page not found"
          description="Nothing lives at this address. The link may be old or mistyped — pick up from one of these instead."
        />

        <ul className="grid gap-3 sm:grid-cols-3">
          {LINKS.map(({ path, label, hint, icon: Icon }) => (
            <li key={label} className="flex">
              <Link
                href={`${base}${path}`}
                className={`group flex min-h-11 w-full flex-col gap-3 rounded-xl border border-border bg-card p-4 transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/25 hover:bg-muted/60 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none ${focusRing}`}
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-muted text-foreground">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="flex flex-col gap-1">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    <span>{label}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-[opacity,transform] duration-150 ease-[var(--ease-out-soft)] group-hover:translate-x-0.5 group-hover:opacity-100 motion-reduce:transition-none motion-reduce:transform-none"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="text-sm leading-5 text-muted-foreground">{hint}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

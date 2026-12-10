'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowRight, LayoutDashboard, MailOpen, Users } from 'lucide-react';

const LINKS = [
  { path: '', label: 'Overview', hint: 'Today’s numbers and what needs a look', icon: LayoutDashboard },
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
    <section className="min-h-full bg-slate-50/70 p-4 lg:p-8">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <header>
          <p className="text-sm font-semibold text-brand-700">Page not found</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 text-balance">Nothing lives at this address.</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500 text-pretty">The link may be old or mistyped. Pick up from one of these instead.</p>
        </header>
        <ul className="grid gap-3 sm:grid-cols-3">
          {LINKS.map(({ path, label, hint, icon: Icon }) => (
            <li key={label}>
              <Link
                href={`${base}${path}`}
                className="group flex h-full flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="flex flex-col gap-1">
                  <span className="flex items-center gap-1 text-sm font-semibold text-slate-900">
                    {label}
                    <ArrowRight className="h-3.5 w-3.5 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
                  </span>
                  <span className="text-sm leading-5 text-slate-500">{hint}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

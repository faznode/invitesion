import Link from 'next/link';
import { ArrowRight, Home, LayoutTemplate, MailOpen } from 'lucide-react';
import { getLocale } from '@/lib/locale-server';

const COPY = {
  en: {
    eyebrow: 'Page not found',
    title: 'That page isn’t in your workspace.',
    lead: 'It may have moved, or the link points to an invitation you no longer have access to.',
    links: [
      { href: '/dashboard', label: 'Workspace home', hint: 'What needs you today', icon: Home },
      { href: '/dashboard/invitations', label: 'Your invitations', hint: 'Edit, share and track replies', icon: MailOpen },
      { href: '/dashboard/templates', label: 'Templates', hint: 'Start a new invitation', icon: LayoutTemplate },
    ],
  },
  id: {
    eyebrow: 'Halaman tidak ditemukan',
    title: 'Halaman itu tidak ada di ruang kerja kamu.',
    lead: 'Mungkin sudah pindah, atau tautannya mengarah ke undangan yang tidak bisa kamu akses lagi.',
    links: [
      { href: '/dashboard', label: 'Beranda ruang kerja', hint: 'Yang perlu kamu urus hari ini', icon: Home },
      { href: '/dashboard/invitations', label: 'Undangan kamu', hint: 'Edit, bagikan, pantau balasan', icon: MailOpen },
      { href: '/dashboard/templates', label: 'Template', hint: 'Mulai undangan baru', icon: LayoutTemplate },
    ],
  },
} as const;

/** Rendered inside the customer shell (see `[...missing]/page.tsx`), so the sidebar and the way back stay in place. */
export default async function WorkspaceNotFound() {
  const copy = COPY[(await getLocale()) === 'id' ? 'id' : 'en'];
  return (
    <section className="min-h-full bg-slate-50/70 p-4 lg:p-8">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <header>
          <p className="text-sm font-semibold text-brand-700">{copy.eyebrow}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 text-balance">{copy.title}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500 text-pretty">{copy.lead}</p>
        </header>
        <ul className="grid gap-3 sm:grid-cols-3">
          {copy.links.map(({ href, label, hint, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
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

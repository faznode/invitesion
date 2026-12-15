import Link from 'next/link';
import { ChevronRight, Home, LayoutTemplate, MailOpen } from 'lucide-react';
import { DashboardPageHeader, DashboardStatusBadge } from '@/components/dashboard/dashboard-primitives';

const COPY = {
  title: 'That page isn’t in your workspace.',
  lead: 'It may have moved, or the link points to an invitation you no longer have access to.',
  links: [
    { href: '/dashboard', label: 'Workspace home', hint: 'See your latest invitation and replies', icon: Home },
    { href: '/dashboard/invitations', label: 'Your invitations', hint: 'Edit, share, and track replies', icon: MailOpen },
    { href: '/dashboard/templates', label: 'Themes', hint: 'Start a new invitation draft', icon: LayoutTemplate },
  ],
} as const;

/** Rendered inside the customer shell (see `[...missing]/page.tsx`), so the sidebar and the way back stay in place. */
export default async function WorkspaceNotFound() {
  return (
    <section className="min-h-full bg-muted p-4 lg:p-8">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <DashboardPageHeader
          title={COPY.title}
          description={COPY.lead}
          badge={<DashboardStatusBadge tone="neutral">Page not found</DashboardStatusBadge>}
        />
        <ul className="grid gap-3 sm:grid-cols-3">
          {COPY.links.map(({ href, label, hint, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="group flex h-full min-h-11 flex-col gap-3 rounded-xl border border-border bg-card p-4 transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted/40 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
              >
                <span className="flex items-center justify-between gap-2">
                  <Icon
                    className="h-4 w-4 shrink-0 text-muted-foreground transition-colors duration-150 group-hover:text-foreground motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-muted-foreground/70 transition-[color,transform] duration-150 ease-[var(--ease-out-soft)] group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none motion-reduce:transform-none"
                    aria-hidden="true"
                  />
                </span>
                <span className="flex flex-col gap-1">
                  <span className="text-sm font-semibold text-foreground">{label}</span>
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

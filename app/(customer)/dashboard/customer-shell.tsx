'use client';

import Link from 'next/link';
import { Wordmark } from '@/components/brand/wordmark';
import { useModalDrawer } from '@/hooks/use-modal-drawer';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Briefcase, FileText, LayoutDashboard, LogOut, Mail, Menu, Palette, ReceiptText, UserRound, Users, X, type LucideIcon } from 'lucide-react';
import { SignOutButton } from '@/components/auth/sign-out-button';
import { AnnouncementPopup, DashboardAnnouncementStrip } from '@/components/site/announcements';
import type { Locale } from '@/lib/i18n';


type CustomerShellProps = {
  children: React.ReactNode;
  locale: Locale;
  user: { name: string | null; email: string; avatarUrl: string | null } | null;
  /** G-050: `FLAG_RECEIPTS`, read on the server by the layout. */
  receiptsEnabled?: boolean;
  /** G-052: `FLAG_WORKSPACES`, read on the server by the layout. */
  workspacesEnabled?: boolean;
  /** Owner-review fixture mode (`isFixtureMode()`, read on the server): no Clerk provider is mounted. */
  fixture?: boolean;
};

export function CustomerShell({ children, locale, user, receiptsEnabled = false, workspacesEnabled = false, fixture = false }: CustomerShellProps) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const items: ReadonlyArray<readonly [string, LucideIcon, string]> = [
    ['/dashboard', LayoutDashboard, 'Overview'],
    ['/dashboard/invitations', FileText, 'My invitations'],
    ['/dashboard/guests', Users, 'Guests & RSVP'],
    ['/dashboard/templates', Palette, 'Choose a theme'],
    ...(receiptsEnabled ? [['/dashboard/receipts', ReceiptText, 'Receipts'] as const] : []),
    ...(workspacesEnabled ? [['/dashboard/workspace', Briefcase, 'Workspace'] as const] : []),
  ];
  const displayName = user?.name?.trim() || user?.email || 'Your account';
  const initials = displayName.slice(0, 1).toUpperCase();
  const profileActive = path === '/dashboard/profile';

  // Focus, Escape, the scroll lock and the page's inertness while the phone drawer is open.
  const drawer = useModalDrawer(open, setOpen);

  // Close the drawer whenever the route changes.
  useEffect(() => { setOpen(false); }, [path]);

  const avatar = (
    <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-100 text-xs font-bold text-brand-700">
      {user?.avatarUrl ? <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" /> : initials}
    </span>
  );

  const nav = (
    <nav aria-label={'Main navigation'} className="flex flex-col gap-1">
      {items.map(([href, Icon, label]) => {
        // An invitation's editor, guests or check-in keep "My invitations" lit; Overview lights only on itself.
        const active = href === '/dashboard' ? path === href : path === href || path.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={`group flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 ${active ? 'bg-brand-600 text-white dark:bg-brand-100 dark:text-brand-700' : 'text-slate-600 hover:bg-brand-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100'}`}
          >
            <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-brand-100 dark:text-brand-700' : 'text-slate-400 group-hover:text-brand-500 dark:text-slate-500 dark:group-hover:text-slate-300'}`} aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );

  const account = (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2 dark:border-slate-800 dark:bg-slate-900">
      <Link
        href="/dashboard/profile"
        aria-current={profileActive ? 'page' : undefined}
        className={`flex items-center gap-3 rounded-lg p-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 ${profileActive ? 'bg-white ring-1 ring-brand-200 dark:bg-slate-800 dark:ring-brand-800' : 'hover:bg-white dark:hover:bg-slate-800'}`}
      >
        {avatar}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{displayName}</span>
          <span className="flex items-center gap-1 truncate text-xs text-slate-500 dark:text-slate-400"><Mail className="h-3 w-3 shrink-0" aria-hidden />{'Profile & account'}</span>
        </span>
        <UserRound className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
      </Link>
      {/* Clerk clears its own session (`redirectUrl` lets it finish teardown); fixture mode clears the preview cookie. */}
      <SignOutButton
        fixture={fixture}
        redirectUrl="/sign-in"
        className="mt-1 flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left text-sm font-medium text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700 dark:text-slate-400 dark:hover:bg-red-950/50 dark:hover:text-red-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
      >
        <LogOut className="h-4 w-4" aria-hidden />
        Sign out
      </SignOutButton>
    </div>
  );

  const brand = (
    <Link href="/dashboard" className="flex min-h-11 items-center gap-2.5 rounded-lg px-1 py-1 text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 lg:px-2 lg:py-1.5">
      <Wordmark href={null} size="sm" />
    </Link>
  );

  return (
    <div data-app-shell="customer" className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] print:block print:min-h-0 print:bg-white">
      {/* Mobile top bar with burger */}
      <header inert={open} className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 py-2.5 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95 lg:hidden print:hidden">
        <button
          ref={drawer.triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-label={'Open menu'}
          aria-expanded={open}
          className="grid h-11 w-11 place-items-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
        >
          <Menu className="h-5 w-5" aria-hidden />
        </button>
        <span aria-hidden className="flex-1" />
        <Link href="/dashboard/profile" aria-label={'Profile & account'} className="grid h-11 w-11 place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
          {avatar}
        </Link>
      </header>

      {/* Desktop sidebar */}
      <aside inert={open} className="hidden min-h-dvh flex-col border-r border-slate-200 bg-white px-4 py-5 dark:border-slate-800 dark:bg-slate-950 lg:flex print:hidden">
        <div className="mb-8">{brand}</div>
        {nav}
        <div className="mt-auto border-t border-slate-100 pt-4 dark:border-slate-800">{account}</div>
      </aside>

      {/* Mobile drawer */}
      {/* Closed, the drawer is inert: aria-hidden alone left its links in the tab order (axe aria-hidden-focus, s34). */}
      <div className={`fixed inset-0 z-40 lg:hidden print:hidden ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open} inert={!open}>
        <div
          onClick={drawer.close}
          className={`absolute inset-0 bg-slate-900/40 transition-opacity duration-200 ${open ? 'opacity-100' : 'opacity-0'}`}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label={'Menu'}
          className={`absolute inset-y-0 left-0 flex w-[17rem] max-w-[82%] flex-col border-r border-slate-200 bg-white px-4 py-4 shadow-xl transition-transform duration-200 ease-out dark:border-slate-800 dark:bg-slate-950 ${open ? 'translate-x-0' : '-translate-x-full'}`}
        >
          <div className="mb-6 flex items-center justify-between">
            {brand}
            <button
              ref={drawer.initialFocusRef}
              type="button"
              onClick={drawer.close}
              aria-label={'Close menu'}
              className="grid h-11 w-11 place-items-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
          {nav}
          <div className="mt-auto border-t border-slate-100 pt-4 dark:border-slate-800">{account}</div>
        </div>
      </div>

      {/* Announcements of the console (ADR-O40): the strip above the page, the pop-up as a modal; a host closes either. */}
      <main inert={open} className="min-w-0">
        <DashboardAnnouncementStrip />
        {children}
      </main>
      <AnnouncementPopup surface="dashboard" />
    </div>
  );
}

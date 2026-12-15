'use client';

import Link from 'next/link';
import { Wordmark } from '@/components/brand/wordmark';
import { useModalDrawer } from '@/hooks/use-modal-drawer';
import { usePathname } from 'next/navigation';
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

export function CustomerShell({ children, locale: _locale, user, receiptsEnabled = false, workspacesEnabled = false, fixture = false }: CustomerShellProps) {
  const path = usePathname();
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
    <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full border border-janur/35 bg-accent text-xs font-bold text-accent-foreground">
      {user?.avatarUrl ? <img src={user.avatarUrl} alt="" width={36} height={36} className="h-full w-full object-cover" /> : initials}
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
            className={`group relative flex min-h-11 items-center gap-3 rounded-lg pl-4 pr-3 text-sm transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-soft)] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none ${
              active
                ? 'bg-muted font-semibold text-foreground'
                : 'font-medium text-muted-foreground hover:bg-muted/65 hover:text-foreground'
            }`}
          >
            <span
              aria-hidden="true"
              className={`absolute left-1.5 top-2.5 bottom-2.5 w-1 origin-center rounded-full bg-janur transition-[opacity,transform] duration-200 ease-[var(--ease-spring)] motion-reduce:transition-none motion-reduce:transform-none ${
                active ? 'scale-y-100 opacity-100' : 'scale-y-0 opacity-0'
              }`}
            />
            <Icon
              className={`h-4 w-4 shrink-0 transition-colors duration-150 motion-reduce:transition-none ${
                active ? 'text-foreground' : 'text-muted-foreground group-hover:text-foreground'
              }`}
              aria-hidden="true"
            />
            <span className="truncate">{label}</span>
          </Link>
        );
      })}
    </nav>
  );

  const account = (
    <div className="rounded-xl border border-border bg-muted/55 p-2">
      <Link
        href="/dashboard/profile"
        aria-current={profileActive ? 'page' : undefined}
        className={`flex min-h-11 items-center gap-3 rounded-lg p-2 transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none ${
          profileActive ? 'bg-card ring-1 ring-border' : 'hover:bg-card'
        }`}
      >
        {avatar}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-foreground" dir="auto">{displayName}</span>
          <span className="flex items-center gap-1 truncate text-xs text-muted-foreground">
            <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
            {'Profile & account'}
          </span>
        </span>
        <UserRound className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </Link>
      {/* Clerk clears its own session (`redirectUrl` lets it finish teardown); fixture mode clears the preview cookie. */}
      <SignOutButton
        fixture={fixture}
        redirectUrl="/sign-in"
        className="mt-1 flex min-h-11 w-full items-center gap-3 rounded-lg px-2.5 text-left text-sm font-medium text-muted-foreground transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-blush/50 hover:text-destructive active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
      >
        <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
        Sign out
      </SignOutButton>
    </div>
  );

  const brand = (
    <Link href="/dashboard" className="flex min-h-11 items-center gap-2.5 rounded-lg px-1.5 py-1 text-sm font-bold tracking-tight text-foreground transition-opacity duration-150 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none lg:px-2 lg:py-1.5">
      <Wordmark href={null} size="sm" />
    </Link>
  );

  return (
    <div data-app-shell="customer" className="min-h-dvh bg-muted text-foreground lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] print:block print:min-h-0 print:bg-background">
      <a
        href="#dashboard-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-lg focus:bg-primary focus:px-4 focus:text-sm focus:font-semibold focus:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Skip to content
      </a>

      {/* Mobile top bar with menu button */}
      <header inert={open} className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-border bg-card px-3 py-2 lg:hidden print:hidden">
        <button
          ref={drawer.triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-label={'Open menu'}
          aria-expanded={open}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-border bg-card text-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        {brand}
        <Link
          href="/dashboard/profile"
          aria-label={'Profile & account'}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full transition-transform duration-150 ease-[var(--ease-out-soft)] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
        >
          {avatar}
        </Link>
      </header>

      {/* Desktop sidebar */}
      <aside inert={open} className="hidden min-h-dvh flex-col border-r border-border bg-card px-3.5 py-5 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:overflow-y-auto print:hidden">
        <div className="mb-7">{brand}</div>
        {nav}
        <div className="mt-auto border-t border-border pt-4">{account}</div>
      </aside>

      {/* Mobile drawer */}
      {/* Closed, the drawer is inert: aria-hidden alone left its links in the tab order (axe aria-hidden-focus, s34). */}
      <div className={`fixed inset-0 z-40 lg:hidden print:hidden ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open} inert={!open}>
        <div
          onClick={drawer.close}
          className={`absolute inset-0 bg-foreground/35 transition-opacity duration-200 ease-[var(--ease-out-soft)] motion-reduce:transition-none ${open ? 'opacity-100' : 'opacity-0'}`}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label={'Menu'}
          className={`absolute inset-y-0 left-0 flex w-[17.5rem] max-w-[85%] flex-col border-r border-border bg-card px-4 py-4 shadow-xl transition-transform duration-200 ease-[var(--ease-out-soft)] motion-reduce:transition-none ${open ? 'translate-x-0' : '-translate-x-full'}`}
        >
          <div className="mb-6 flex items-center justify-between gap-2">
            {brand}
            <button
              ref={drawer.initialFocusRef}
              type="button"
              onClick={drawer.close}
              aria-label={'Close menu'}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-border bg-card text-muted-foreground transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted hover:text-foreground active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          {nav}
          <div className="mt-auto border-t border-border pt-4">{account}</div>
        </div>
      </div>

      {/* Announcements of the console (ADR-O40): the strip above the page, the pop-up as a modal; a host closes either. */}
      <span id="dashboard-content" tabIndex={-1} className="sr-only" />
      <main inert={open} className="min-w-0">
        <DashboardAnnouncementStrip />
        {children}
      </main>
      <AnnouncementPopup surface="dashboard" />
    </div>
  );
}

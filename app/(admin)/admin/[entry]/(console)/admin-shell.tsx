'use client';

import Link from 'next/link';
import { Wordmark } from '@/components/brand/wordmark';
import { useModalDrawer } from '@/hooks/use-modal-drawer';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  Activity, FileText, LayoutDashboard, LogOut, Megaphone, Menu, Palette, ReceiptText,
  Settings, ShieldCheck, TicketPercent, UserRound, Users, X, type LucideIcon,
} from 'lucide-react';
import { SignOutButton } from '@/components/auth/sign-out-button';
import type { Locale } from '@/lib/i18n';

type NavLink = readonly [suffix: string, icon: LucideIcon, label: string];

/** `fixture`: owner-review fixture mode, read on the server; no Clerk provider is mounted there. */
type AdminShellProps = { entry: string; children: React.ReactNode; locale: Locale; fixture?: boolean };

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const tactile = 'transition-[background-color,color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none';

export function AdminShell({ entry, children, locale, fixture = false }: AdminShellProps) {
  void locale;
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const base = `/admin/${entry}`;
  // Every console route has a way in; Activity had a page but no menu entry.
  const navigation: ReadonlyArray<readonly [string, ReadonlyArray<NavLink>]> = [
    ['Operations', [
      ['', LayoutDashboard, 'Overview'],
      ['/invitations', FileText, 'Invitations'],
      ['/customers', Users, 'Customers'],
      ['/orders', ReceiptText, 'Orders'],
      ['/coupons', TicketPercent, 'Coupons'],
      ['/announcements', Megaphone, 'Announcements'],
    ]],
    ['Catalog', [['/templates', Palette, 'Themes']]],
    ['System', [
      ['/activity', Activity, 'Activity'],
      ['/security', ShieldCheck, 'Security'],
      ['/general', Settings, 'Account'],
    ]],
  ];

  // Focus, Escape, the scroll lock and the page's inertness while the phone drawer is open.
  const drawer = useModalDrawer(open, setOpen);

  useEffect(() => { setOpen(false); }, [pathname]);

  const brand = (
    <Link
      href={base}
      className={`inline-flex min-h-11 items-center gap-2.5 rounded-lg px-2 text-sm font-semibold tracking-tight text-foreground hover:bg-muted/70 ${tactile} ${focusRing}`}
    >
      <Wordmark href={null} size="sm" />
      <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">Console</span>
    </Link>
  );

  const nav = (
    <nav aria-label={'Admin navigation'} className="flex flex-col gap-5">
      {navigation.map(([group, links]) => (
        <div key={group} className="flex flex-col gap-1">
          <p className="mb-1 px-3 text-xs font-medium text-muted-foreground">{group}</p>
          {links.map(([suffix, Icon, label]) => {
            const href = `${base}${suffix}`;
            // A detail page (one template, say) keeps its section lit.
            const active = suffix ? pathname === href || pathname.startsWith(`${href}/`) : pathname === base;
            return (
              <Link
                key={suffix || 'home'}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`group relative flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm ${tactile} ${focusRing} ${
                  active
                    ? 'bg-muted font-semibold text-foreground ring-1 ring-border'
                    : 'font-medium text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-janur transition-[opacity,transform] duration-200 ease-[var(--ease-spring)] motion-reduce:transition-none motion-reduce:transform-none ${
                    active ? 'scale-y-100 opacity-100' : 'scale-y-50 opacity-0'
                  }`}
                />
                <Icon
                  className={`h-4 w-4 shrink-0 transition-[color,transform] duration-150 ease-[var(--ease-out-soft)] motion-reduce:transition-none motion-reduce:transform-none ${
                    active ? 'text-foreground' : 'text-muted-foreground group-hover:translate-x-0.5 group-hover:text-foreground'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );

  const account = (
    <div className="rounded-xl border border-border bg-muted p-1.5">
      <Link
        href={`${base}/general`}
        className={`flex min-h-11 items-center gap-3 rounded-lg px-2 text-sm font-semibold text-foreground hover:bg-card ${tactile} ${focusRing}`}
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border bg-accent text-xs font-semibold text-accent-foreground">
          A
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate">Admin</span>
          <span className="block truncate text-xs font-normal text-muted-foreground">Account settings</span>
        </span>
        <UserRound className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </Link>
      <SignOutButton
        fixture={fixture}
        redirectUrl="/sign-in"
        className={`mt-1 flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left text-sm font-medium text-muted-foreground hover:bg-card hover:text-destructive ${tactile} ${focusRing}`}
      >
        <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
        Sign out
      </SignOutButton>
    </div>
  );

  return (
    <div data-app-shell="admin" className="min-h-dvh bg-muted text-foreground lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <a
        href="#admin-main"
        inert={open}
        className={`sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-lg focus:bg-primary focus:px-4 focus:text-sm focus:font-semibold focus:text-primary-foreground ${focusRing}`}
      >
        Skip to content
      </a>

      <header inert={open} className="sticky top-0 z-30 flex min-h-14 items-center justify-between gap-2 border-b border-border bg-card px-3 py-2 lg:hidden">
        <button
          ref={drawer.triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-label={'Open menu'}
          aria-expanded={open}
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-border bg-card text-foreground hover:bg-muted ${tactile} ${focusRing}`}
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <Link
          href={base}
          className={`inline-flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-lg px-2 text-sm font-semibold tracking-tight text-foreground hover:bg-muted/70 ${tactile} ${focusRing}`}
        >
          <span className="truncate">Invitesion Console</span>
        </Link>
        <Link
          href={`${base}/general`}
          aria-label={'Account settings'}
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border border-border bg-accent text-xs font-semibold text-accent-foreground hover:opacity-90 ${tactile} ${focusRing}`}
        >
          A
        </Link>
      </header>

      <aside inert={open} className="hidden flex-col border-r border-border bg-card px-3.5 py-5 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:overflow-y-auto">
        <div className="mb-6">{brand}</div>
        {nav}
        <div className="mt-auto border-t border-border pt-4">{account}</div>
      </aside>

      {/* Closed, the drawer is inert: aria-hidden alone left its links in the tab order (axe aria-hidden-focus, s34). */}
      <div className={`fixed inset-0 z-40 lg:hidden ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open} inert={!open}>
        {/* The dialog's own close button is the keyboard path; this backdrop only takes the pointer, so it is never a tab stop outside the dialog. */}
        <button
          type="button"
          tabIndex={-1}
          aria-label={'Close menu'}
          onClick={drawer.close}
          className={`absolute inset-0 bg-foreground/40 transition-opacity duration-200 ease-[var(--ease-out-soft)] motion-reduce:transition-none ${open ? 'opacity-100' : 'opacity-0'}`}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label={'Admin menu'}
          className={`absolute inset-y-0 left-0 flex w-[17rem] max-w-[82%] flex-col overflow-y-auto border-r border-border bg-card px-3.5 py-4 shadow-xl transition-transform duration-200 ease-[var(--ease-out-soft)] motion-reduce:transition-none ${open ? 'translate-x-0' : '-translate-x-full'}`}
        >
          <div className="mb-6 flex items-center justify-between gap-2">
            {brand}
            <button
              ref={drawer.initialFocusRef}
              type="button"
              onClick={drawer.close}
              aria-label={'Close menu'}
              className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground ${tactile} ${focusRing}`}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          {nav}
          <div className="mt-auto border-t border-border pt-4">{account}</div>
        </div>
      </div>

      <main inert={open} id="admin-main" tabIndex={-1} className="min-w-0 overflow-x-clip focus:outline-none">
        {children}
      </main>
    </div>
  );
}

'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, Menu, X } from 'lucide-react';
import { Wordmark } from '@/components/brand/wordmark';
import { useModalDrawer } from '@/hooks/use-modal-drawer';
import { OccasionIcon, type OccasionGlyph } from './occasion-icon';
import h from './header.module.css';
import s from './site.module.css';

export type HeaderCategory = { id: string; label: string; href: string; count: number };
export type HeaderWorld = {
  id: OccasionGlyph;
  path: string;
  label: string;
  blurb: string;
  cover: string;
  count: number;
  /** The occasion's DNA colours (`lib/catalog/dna.ts`), so each column of the menu already looks like its world. */
  ground: string;
  ink: string;
  inkSoft: string;
  categories: HeaderCategory[];
};

/** Shortcuts in the tray: each occasion's busiest category first, taken in turns so no single occasion crowds the rest. */
const QUICK_SHOWN = 8;

type QuickPick = HeaderCategory & { world: HeaderWorld };

function quickPicks(worlds: HeaderWorld[]): QuickPick[] {
  const ranked = worlds.map((entry) =>
    entry.categories
      .filter((category) => category.count > 0)
      .sort((a, b) => b.count - a.count)
      .map((category) => ({ ...category, world: entry })),
  );
  const picks: QuickPick[] = [];
  for (let round = 0; picks.length < QUICK_SHOWN && ranked.some((list) => list.length > round); round += 1) {
    for (const list of ranked) {
      if (list[round] && picks.length < QUICK_SHOWN) picks.push(list[round]);
    }
  }
  return picks;
}

const worldColours = (entry: HeaderWorld) =>
  ({ '--col-ground': entry.ground, '--col-ink': entry.ink, '--col-ink-2': entry.inkSoft }) as React.CSSProperties;

const LINKS = [
  { href: '/templates', label: 'Templates' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/resources/help-center', label: 'Help' },
] as const;

/** Inset of the marker from a link's padding, so it sits under the word rather than under the whole hit area. */
const MARKER_INSET = 13;

export type HeaderStyle = { id: string; label: string };

export function SiteHeader({
  worlds,
  total,
  styles,
  banner,
  startHref,
}: {
  worlds: HeaderWorld[];
  total: number;
  styles: HeaderStyle[];
  /** The announcement strip (`announcements.tsx`): the header's first row, so it stays and hides with the bar. */
  banner?: React.ReactNode;
  /** Where "Start free" leads (`startDraftHref`, D-153). The shell reads it on the server: the browser has no flag. */
  startHref: string;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const menuId = useId();
  const headerRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const drawer = useModalDrawer(sheetOpen, setSheetOpen);
  const quick = useMemo(() => quickPicks(worlds), [worlds]);

  const inWorld = worlds.some((entry) => pathname === entry.path);
  const isCurrent = (href: string) => pathname === href || (href !== '/' && pathname.startsWith(`${href}/`));

  useEffect(() => {
    setMenuOpen(false);
    setSheetOpen(false);
  }, [pathname]);

  // Shadow once the page moves; slide away while reading down, come back the moment the visitor scrolls up.
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let last = window.scrollY;
    let queued = false;
    const update = () => {
      queued = false;
      const y = window.scrollY;
      setScrolled(y > 8);
      const delta = y - last;
      if (Math.abs(delta) > 6) {
        setHidden(!reduced.matches && delta > 0 && y > 180);
        last = y;
      }
    };
    const onScroll = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // The marker: follows the pointer or keyboard focus, rests under the current page, hides when there is none.
  const placeMarker = useCallback((target: HTMLElement | null) => {
    const nav = navRef.current;
    if (!nav) return;
    if (!target) {
      nav.style.setProperty('--mo', '0');
      return;
    }
    nav.style.setProperty('--mx', `${target.offsetLeft + MARKER_INSET}px`);
    nav.style.setProperty('--ms', `${Math.max(0.2, (target.offsetWidth - MARKER_INSET * 2) / 100)}`);
    nav.style.setProperty('--mo', '1');
  }, []);
  const restMarker = useCallback(() => {
    placeMarker(navRef.current?.querySelector<HTMLElement>('[data-nav][aria-current="page"]') ?? null);
  }, [placeMarker]);

  useEffect(() => {
    restMarker();
    const nav = navRef.current;
    if (!nav || !('ResizeObserver' in window)) return;
    // Web fonts swap in after first paint and change every link's width; re-measure when they do.
    const observer = new ResizeObserver(() => restMarker());
    observer.observe(nav);
    return () => observer.disconnect();
  }, [pathname, restMarker]);

  // The tray closes on Escape (focus returns to its trigger) and on a press anywhere outside the header.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      triggerRef.current?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
    };
  }, [menuOpen]);

  const navProps = (current: boolean) => ({
    'data-nav': '',
    'aria-current': current ? ('page' as const) : undefined,
    onPointerEnter: (event: React.PointerEvent<HTMLElement>) => placeMarker(event.currentTarget),
    onFocus: (event: React.FocusEvent<HTMLElement>) => placeMarker(event.currentTarget),
  });

  return (
    <header
      ref={headerRef}
      className={h.header}
      data-scrolled={scrolled}
      data-hidden={hidden && !menuOpen}
      inert={sheetOpen}
      style={{ viewTransitionName: 'site-header' }}
    >
      {banner}
      <div className={`${s.wrap} ${h.bar}`}>
        <span className={h.brand}>
          <Wordmark look="site" size="md" />
        </span>

        <nav aria-label="Main">
          <div ref={navRef} className={h.nav} onPointerLeave={restMarker} onBlur={restMarker}>
            <span className={h.marker} aria-hidden="true" />
            <button
              ref={triggerRef}
              type="button"
              className={h.navLink}
              aria-expanded={menuOpen}
              aria-controls={menuId}
              onClick={() => setMenuOpen((open) => !open)}
              {...navProps(inWorld)}
            >
              Occasions <ChevronDown aria-hidden="true" />
            </button>
            {LINKS.map((link) => (
              <Link key={link.href} href={link.href} className={h.navLink} {...navProps(isCurrent(link.href))}>
                {link.label}
              </Link>
            ))}
          </div>
        </nav>

        <div className={h.actions}>
          <Link href="/sign-in" className={h.signIn}>
            Sign in
          </Link>
          <Link href={startHref} className={`${s.btn} ${s.btnSm}`}>
            Start free <ArrowRight aria-hidden="true" />
          </Link>
          <button
            ref={drawer.triggerRef}
            type="button"
            className={`${s.iconBtn} ${h.menuBtn}`}
            aria-label="Open menu"
            aria-expanded={sheetOpen}
            onClick={() => setSheetOpen(true)}
          >
            <Menu aria-hidden="true" />
          </button>
        </div>
      </div>

      <div id={menuId} className={h.panel} data-open={menuOpen} inert={!menuOpen}>
        <div className={s.wrap}>
          <div className={h.sheet}>
            <ul className={h.list} aria-label="Occasions">
              {worlds.map((entry, index) => (
                <li key={entry.id} className={h.item} style={{ ...worldColours(entry), '--i': index } as React.CSSProperties}>
                  <Link href={entry.path} className={h.row} aria-current={pathname === entry.path ? 'page' : undefined}>
                    <span className={h.rowThumb} aria-hidden="true">
                      <Image src={entry.cover || '/placeholder.svg'} alt="" fill sizes="52px" className="object-cover" />
                    </span>
                    <span className={h.rowText}>
                      <span className={h.rowTitle}>{entry.label}</span>
                      <span className={h.rowBlurb}>{entry.blurb}</span>
                    </span>
                    <span className={h.rowCount}>{entry.count} designs</span>
                    <ArrowRight aria-hidden="true" className={h.rowArrow} />
                  </Link>
                </li>
              ))}
            </ul>
            <div className={h.aside}>
              {quick.length > 0 ? (
                <div className={h.asideGroup}>
                  <p className={h.asideLabel}>Jump straight to</p>
                  <ul className={h.quick} aria-label="Popular occasions">
                    {quick.map((category) => (
                      <li key={category.href}>
                        <Link href={category.href} style={worldColours(category.world)}>
                          <span className={h.quickDot} aria-hidden="true" />
                          {category.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <div className={h.asideGroup}>
                <p className={h.asideLabel}>Or start from a look</p>
                <ul className={h.styles} aria-label="Browse by style">
                  {styles.map((style) => (
                    <li key={style.id}>
                      <Link href={`/templates?style=${style.id}`}>{style.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
              <Link href="/templates" className={`${s.btn} ${s.btnSm} ${h.asideCta}`}>
                See all {total} designs <ArrowRight aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {sheetOpen ? (
        <div className={h.phone} role="dialog" aria-modal="true" aria-label="Menu">
          <div className={h.phoneTop}>
            <Wordmark look="site" size="md" />
            <button ref={drawer.initialFocusRef} type="button" className={s.iconBtn} aria-label="Close menu" onClick={drawer.close}>
              <X aria-hidden="true" />
            </button>
          </div>
          <p className={h.phoneLabel}>Occasions</p>
          <ul className={h.phoneGrid}>
            {worlds.map((entry, index) => (
              <li key={entry.id}>
                <Link href={entry.path} className={h.phoneTile} style={{ ...worldColours(entry), '--i': index } as React.CSSProperties}>
                  <OccasionIcon glyph={entry.id} size={26} />
                  <span>
                    <b>{entry.label}</b>
                    <small>{entry.count} designs</small>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <nav aria-label="Main" className={h.phoneLinks}>
            {LINKS.map((link) => (
              <Link key={link.href} href={link.href}>
                {link.label} <ArrowRight aria-hidden="true" />
              </Link>
            ))}
            <Link href="/sign-in">
              Sign in <ArrowRight aria-hidden="true" />
            </Link>
          </nav>
          <Link href={startHref} className={`${s.btn} ${s.btnLg} mt-auto w-full`}>
            Start your free draft
          </Link>
        </div>
      ) : null}
    </header>
  );
}

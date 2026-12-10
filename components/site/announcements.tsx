'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { dismissalKey, openAnnouncement, type Announcement, type Placement } from '@/lib/announcements/rules';
import a from './announcements.module.css';
import h from './header.module.css';
import s from './site.module.css';

/**
 * Where an announcement of the console is shown (`lib/announcements/rules.ts`): the strip, the first row of the site
 * header; the pop-up, a modal a reader closes; and, since the owner's word of 2026-12-10 (ADR-O40), both of them
 * inside the dashboard, where a signed-in host can close either one.
 *
 * A public page is rendered ahead of its visit and holds no announcement. The browser asks `/api/announcements` once
 * per page load, shared by every placement, and decides by its own clock which one is open; the server's render and
 * the first paint are the same for every visitor.
 */

const NONE: readonly Announcement[] = [];
let published: readonly Announcement[] = NONE;
let revision = 0;
let requested = false;
const closedHere = new Set<string>();
const listeners = new Set<() => void>();

function changed() {
  revision += 1;
  for (const listener of listeners) listener();
}

function request() {
  if (requested) return;
  requested = true;
  fetch('/api/announcements', { credentials: 'omit' })
    .then((response) => (response.ok ? response.json() : null))
    .then((body: { announcements?: Announcement[] } | null) => {
      published = Array.isArray(body?.announcements) ? body.announcements : NONE;
      changed();
    })
    .catch(() => {
      // The site works without announcements.
    });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  request();
  return () => {
    listeners.delete(listener);
  };
}

const currentRevision = () => revision;
const serverRevision = () => 0;

function wasClosed(announcement: Announcement): boolean {
  const key = dismissalKey(announcement);
  if (closedHere.has(key)) return true;
  try {
    return window.localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
}

function close(announcement: Announcement) {
  const key = dismissalKey(announcement);
  closedHere.add(key);
  try {
    window.localStorage.setItem(key, '1');
  } catch {
    // Storage can be refused (private mode): the announcement still closes for this page.
  }
  changed();
}

/** `everyOneCloses`: the dashboard's rule, where a reader's close is honoured for a pinned strip too. */
function useOpenAnnouncement(placement: Placement, world: string | undefined, everyOneCloses = false): Announcement | null {
  useSyncExternalStore(subscribe, currentRevision, serverRevision);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return now === null ? null : openAnnouncement(published, placement, world, new Date(now), wasClosed, everyOneCloses);
}

/** The strip: one line in the header area, for light information. It stays and hides with the bar. */
export function AnnouncementStrip({ world }: { world?: string }) {
  const shown = useOpenAnnouncement('strip', world);
  if (!shown) return null;
  return (
    <div className={h.promo} role="region" aria-label="Announcement" aria-live={shown.tone === 'urgent' ? 'polite' : undefined} data-announcement={shown.id} data-tone={shown.tone}>
      <div className={`${s.wrap} ${h.promoRow}`}>
        <p className={h.promoText}>
          {shown.message}
          {shown.cta ? (
            <Link href={shown.cta.href} className={h.promoLink}>
              {shown.cta.label} <ArrowRight aria-hidden="true" />
            </Link>
          ) : null}
        </p>
        {shown.dismissible ? (
          <button type="button" className={h.promoClose} aria-label="Close this announcement" onClick={() => close(shown)}>
            <X aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </div>
  );
}

/**
 * The strip inside the dashboard (ADR-O40): the announcement every public page shows, above the page a host is
 * working on. A host can always close it, a pinned one too: the dashboard is a place of work, and the owner's word is
 * that the user closes it as they want. One limited to occasion pages belongs to those pages and is not shown here.
 */
export function DashboardAnnouncementStrip() {
  const shown = useOpenAnnouncement('strip', undefined, true);
  if (!shown) return null;
  return (
    <div className={a.dashStrip} role="region" aria-label="Announcement" aria-live={shown.tone === 'urgent' ? 'polite' : undefined} data-announcement={shown.id} data-tone={shown.tone}>
      <p className={a.dashStripText}>
        {shown.message}
        {shown.cta ? (
          <Link href={shown.cta.href} className={a.dashStripLink}>
            {shown.cta.label} <ArrowRight aria-hidden="true" />
          </Link>
        ) : null}
      </p>
      <button type="button" className={a.dashStripClose} aria-label="Close this announcement" onClick={() => close(shown)}>
        <X aria-hidden="true" />
      </button>
    </div>
  );
}

/**
 * The pop-up: a modal in the middle of the screen over a dimmed page (the owner's choice, 2026-12-10; ADR-O40), for a
 * discount or a new design. It is the browser's own modal dialog, so the keyboard's focus moves into it and stays
 * there, the page behind it is inert, and focus returns to where it was once it closes. A reader closes it with its
 * button, with "Close", with Escape, or with a press on the dimmed page. It arrives after the page has settled, and
 * closed once it stays closed in that browser, on the site and in the dashboard, until its words change.
 */
export function AnnouncementPopup({ world, surface = 'site' }: { world?: string; surface?: 'site' | 'dashboard' }) {
  const shown = useOpenAnnouncement('popup', world);
  const shownKey = shown ? dismissalKey(shown) : null;
  const [settled, setSettled] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const bodyId = useId();
  const visible = shown !== null && settled === shownKey;

  useEffect(() => {
    if (shownKey === null) return;
    const timer = window.setTimeout(() => setSettled(shownKey), 1200);
    return () => window.clearTimeout(timer);
  }, [shownKey]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!visible || !dialog) return;
    if (!dialog.open) dialog.showModal();
    // The page behind a modal does not scroll; the scrollbar's width is kept so nothing shifts sideways.
    const root = document.documentElement;
    const before = { overflow: root.style.overflow, paddingRight: root.style.paddingRight };
    const gutter = window.innerWidth - root.clientWidth;
    root.style.overflow = 'hidden';
    if (gutter > 0) root.style.paddingRight = `${gutter}px`;
    return () => {
      root.style.overflow = before.overflow;
      root.style.paddingRight = before.paddingRight;
      if (dialog.open) dialog.close();
    };
  }, [visible]);

  if (!shown || !visible) return null;
  // Closing the dialog first lets the browser return focus to the element that had it before the modal opened.
  const dismiss = () => {
    dialogRef.current?.close();
    close(shown);
  };
  return (
    <dialog
      ref={dialogRef}
      className={a.modal}
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      data-announcement={shown.id}
      data-tone={shown.tone}
      data-surface={surface}
      data-lenis-prevent=""
      onCancel={(event) => {
        // Escape: closed through the same path as the buttons, so it is remembered.
        event.preventDefault();
        dismiss();
      }}
      onClick={(event) => {
        // A press on the dimmed page lands on the dialog itself; one inside the card lands on the card.
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <div className={a.card}>
        <button type="button" className={a.close} aria-label="Close this announcement" onClick={dismiss}>
          <X aria-hidden="true" />
        </button>
        <h2 id={titleId} className={a.title}>
          {shown.title}
        </h2>
        <p id={bodyId} className={a.body}>
          {shown.message}
        </p>
        <div className={a.actions}>
          {shown.cta ? (
            <Link href={shown.cta.href} className={a.cta} onClick={dismiss}>
              {shown.cta.label} <ArrowRight aria-hidden="true" />
            </Link>
          ) : null}
          <button type="button" className={a.dismiss} onClick={dismiss}>
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}

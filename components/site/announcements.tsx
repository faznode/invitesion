'use client';

import Link from 'next/link';
import { useEffect, useId, useState, useSyncExternalStore } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { dismissalKey, openAnnouncement, type Announcement, type Placement } from '@/lib/announcements/rules';
import a from './announcements.module.css';
import h from './header.module.css';
import s from './site.module.css';

/**
 * The two places an announcement of the console is shown on the public site (`lib/announcements/rules.ts`): the
 * strip, the first row of the site header, and the pop-up card.
 *
 * A public page is rendered ahead of its visit and holds no announcement. The browser asks `/api/announcements` once
 * per page load, shared by both placements, and decides by its own clock which one is open; the server's render and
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

function useOpenAnnouncement(placement: Placement, world: string | undefined): Announcement | null {
  useSyncExternalStore(subscribe, currentRevision, serverRevision);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return now === null ? null : openAnnouncement(published, placement, world, new Date(now), wasClosed);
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
 * The pop-up: a card in the corner (a sheet along the bottom edge on a phone), for a discount or a new design. It is
 * not a modal: the page behind it stays usable, it arrives after the page has settled, and a visitor closes it with
 * its button or with Escape. Closed once, it stays closed in that browser until its words change.
 */
export function AnnouncementPopup({ world }: { world?: string }) {
  const shown = useOpenAnnouncement('popup', world);
  const shownKey = shown ? dismissalKey(shown) : null;
  const [settled, setSettled] = useState<string | null>(null);
  const titleId = useId();

  useEffect(() => {
    if (shownKey === null) return;
    const timer = window.setTimeout(() => setSettled(shownKey), 1200);
    return () => window.clearTimeout(timer);
  }, [shownKey]);

  useEffect(() => {
    if (!shown || settled !== shownKey) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close(shown);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shown, settled, shownKey]);

  if (!shown || settled !== shownKey) return null;
  return (
    <aside className={a.popup} aria-labelledby={titleId} data-announcement={shown.id} data-tone={shown.tone}>
      <button type="button" className={a.close} aria-label="Close this announcement" onClick={() => close(shown)}>
        <X aria-hidden="true" />
      </button>
      <h2 id={titleId} className={a.title}>
        {shown.title}
      </h2>
      <p className={a.body}>{shown.message}</p>
      {shown.cta ? (
        <Link href={shown.cta.href} className={a.cta} onClick={() => close(shown)}>
          {shown.cta.label} <ArrowRight aria-hidden="true" />
        </Link>
      ) : null}
    </aside>
  );
}

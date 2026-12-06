'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import s from '@/components/site/site.module.css';
import { Stage } from '@/components/three/stage';
import x from '../shared/heroes.module.css';

const GUESTS = [
  ['Rina Marlina', 'Bank Sejahtera'],
  ['Agus Pratama', 'Nusantara Logistik'],
  ['Maya Anggraini', 'Studio Rupa'],
  ['Hendra Gunawan', 'Kopi Senja'],
  ['Putri Ayuningtyas', 'Media Kota'],
  ['Yoga Prasetyo', 'Arunika Ventures'],
  ['Indah Permata', 'Sinar Retail'],
  ['Bayu Saputra', 'Kopi Senja'],
] as const;

/** The room's seats, as drawn by the seats scene (`components/three/scenes/seats.tsx`, 12 + 14 + 16 + 16 + 18 + 18 + 18). */
const CAPACITY = 112;
const START = 42;
const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2);

/**
 * The business world opens on the organiser's view: the room from above, every seat lighting up as a guest checks in,
 * front rows first, in step with the arrivals beside it. Exact, on the grid, no bounce. The field is cobalt, with
 * satin ribbons turning over behind it like the one cut on launch night.
 *
 * `living` is the world's scene, rendered by the page so the DNA registry stays out of this client bundle.
 */
export function BusinessHero({ count, checkInLabel, living }: { count: number; checkInLabel: string | null; living: React.ReactNode }) {
  const [arrived, setArrived] = useState(START);
  const [rows, setRows] = useState(() => GUESTS.slice(0, 3).map((guest, index) => ({ guest, time: `18:${String(52 - index * 3).padStart(2, '0')}`, id: index })));

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let tick = 3;
    let minute = 53;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      const guest = GUESTS[tick % GUESTS.length];
      minute = minute >= 59 ? 0 : minute + 1;
      const time = `${minute === 0 ? 19 : 18}:${String(minute).padStart(2, '0')}`;
      setRows((current) => [{ guest, time, id: tick }, ...current].slice(0, 3));
      setArrived((n) => (n >= CAPACITY - 4 ? START : n + 1));
      tick += 1;
    }, 1900);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className={`${x.living} ${x.venue}`} aria-labelledby="world-title">
      {living}
      <div className={`${s.wrap} ${x.inner} ${x.venueGrid}`}>
        <div className={x.venueText}>
          <h1 id="world-title" className={`${s.h1} ${x.venueTitle}`}>
            Launch nights to boardrooms.
          </h1>
          <p className={`${s.lead} ${x.venueLead}`}>A programme, your own registration questions and a live list of who’s in the room.</p>
          <div className={x.actions}>
            <Link href="#designs" className={`${s.btn} ${s.btnLg} ${x.fieldBtn}`}>
              Compare {count} designs <ArrowRight aria-hidden="true" />
            </Link>
            <Link href="/sign-up?event=business" className={`${s.btnQuiet} ${x.fieldQuiet}`}>
              Set up your event
            </Link>
          </div>
          <dl className={x.kpis} aria-label="Sample event at a glance">
            <div className={x.kpi}>
              <dt>Checked in</dt>
              <dd aria-live="off">{arrived}</dd>
            </div>
            <div className={x.kpi}>
              <dt>Seats</dt>
              <dd>{CAPACITY}</dd>
            </div>
            <div className={x.kpi}>
              <dt>Doors</dt>
              <dd>18:30</dd>
            </div>
          </dl>
        </div>

        <div className={`${x.venuePanel} ${x.paper}`} data-ui="">
          <div className={x.venueHead}>
            <span>
              <b>Kopi Senja launch night</b>
              <small>Thursday 22 April, doors 18:30</small>
            </span>
            <span className={`${s.tag} ${s.tagYes}`}>Doors open</span>
          </div>
          <Stage
            scene="seats"
            eager
            className={x.seatsStage}
            props={{ filled: arrived }}
            poster={<Image src="/site/stickers/badge.webp" alt="" width={200} height={200} className={x.posterImage} />}
          />
          <ul className={x.venueFoot} aria-label="Latest arrivals">
            {rows.map((row) => (
              <li key={row.id} className={x.arrival}>
                <span className={x.initials} aria-hidden="true">
                  {initials(row.guest[0])}
                </span>
                <span>
                  <b>{row.guest[0]}</b>
                  <small>
                    {row.guest[1]}, {row.time}
                  </small>
                </span>
              </li>
            ))}
          </ul>
          <p className={x.trial}>Sample guests. Door check-in with QR passes{checkInLabel ? ` is in ${checkInLabel.toLowerCase()}` : ' is included'}.</p>
        </div>
      </div>
    </section>
  );
}

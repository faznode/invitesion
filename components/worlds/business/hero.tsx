'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import s from '@/components/site/site.module.css';
import v from '../shared/worlds.module.css';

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

const TOTAL = 120;
const initials = (name: string) => name.split(' ').map((part) => part[0]).join('').slice(0, 2);

/** The business world opens on its working surface: guests arriving at the door, one row at a time. */
export function BusinessHero({ count, checkInLabel }: { count: number; checkInLabel: string | null }) {
  const [arrived, setArrived] = useState(42);
  const [rows, setRows] = useState(() => GUESTS.slice(0, 4).map((guest, index) => ({ guest, time: `18:${String(52 - index * 3).padStart(2, '0')}`, id: index })));

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let tick = 4;
    let minute = 53;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      const guest = GUESTS[tick % GUESTS.length];
      minute = minute >= 59 ? 0 : minute + 1;
      const time = `${minute === 0 ? 19 : 18}:${String(minute).padStart(2, '0')}`;
      setRows((current) => [{ guest, time, id: tick }, ...current].slice(0, 4));
      setArrived((n) => (n >= TOTAL - 1 ? 42 : n + 1));
      tick += 1;
    }, 2200);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className={`${s.wrap} ${v.heroWrap}`} aria-labelledby="world-title">
      <div className={`${v.heroField} ${s.fieldSky} ${v.heroSplit}`}>
        <div className={v.heroText}>
          <h1 id="world-title" className={`${s.h1} ${v.heroTitle}`}>
            Launch nights to boardrooms.
          </h1>
          <p className={s.lead}>A programme, your own registration questions and a list of who’s coming.</p>
          <div className={v.heroActions}>
            <Link href="#designs" className={`${s.btn} ${s.btnLg}`}>
              Compare {count} designs <ArrowRight aria-hidden="true" />
            </Link>
            <Link href="/sign-up?event=business" className={s.btnQuiet}>
              Set up your event
            </Link>
          </div>
        </div>
        <div className="relative">
          <Image src="/site/stickers/ticket.webp" alt="" width={150} height={150} className={`${s.sticker} ${v.boardSticker}`} />
          <div className={v.board} data-ui="">
            <div className={v.boardHead}>
              <span>
                <b>Kopi Senja launch night</b>
                <small>Thursday 22 April, doors 18:30</small>
              </span>
              <span className={`${s.tag} ${s.tagYes}`}>Doors open</span>
            </div>
            <div>
              <p className={v.counter} aria-live="off">
                <strong>{arrived}</strong>
                <span>of {TOTAL} guests checked in</span>
              </p>
              <div className={v.bar} role="progressbar" aria-valuemin={0} aria-valuemax={TOTAL} aria-valuenow={arrived} aria-label="Guests checked in">
                <div className={v.barFill} style={{ '--p': arrived / TOTAL } as React.CSSProperties} />
              </div>
            </div>
            <ul className={v.arrivals} aria-label="Latest arrivals">
              {rows.map((row) => (
                <li key={row.id} className={v.arrival}>
                  <span className={`${s.avatarDot} bg-sky`}>{initials(row.guest[0])}</span>
                  <span>
                    <b>{row.guest[0]}</b>
                    <small>{row.guest[1]}</small>
                  </span>
                  <time>{row.time}</time>
                </li>
              ))}
            </ul>
            <p className={v.boardTrial}>Sample guests. Door check-in with QR passes{checkInLabel ? ` is in ${checkInLabel.toLowerCase()}` : ''}.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

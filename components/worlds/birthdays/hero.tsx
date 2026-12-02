'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, Wind } from 'lucide-react';
import { InviteCard } from '@/components/site/invite-card';
import s from '@/components/site/site.module.css';
import v from '../shared/worlds.module.css';

const COLORS = ['var(--janur)', 'var(--blush)', 'var(--mint)', 'var(--sky)', 'var(--peach)', 'var(--ink)'];
const PIECES = Array.from({ length: 28 }, (_, index) => {
  const angle = (index / 28) * Math.PI * 2;
  const distance = 140 + ((index * 37) % 110);
  return {
    x: `${Math.round(Math.cos(angle) * distance)}px`,
    y: `${Math.round(Math.sin(angle) * distance * 0.8 + 60)}px`,
    r: `${(index * 97) % 540}deg`,
    c: COLORS[index % COLORS.length],
    delay: `${(index % 5) * 30}ms`,
  };
});

/** The birthday world's live thing: blow out the candles, get the confetti. */
export function BirthdaysHero({ count }: { count: number }) {
  const [out, setOut] = useState(false);
  const [round, setRound] = useState(0);
  const blow = () => {
    if (out) {
      setOut(false);
      return;
    }
    setOut(true);
    setRound((n) => n + 1);
  };
  return (
    <section className={`${s.wrap} ${v.heroWrap}`} aria-labelledby="world-title">
      <div className={`${v.heroField} ${s.fieldPeach} ${v.heroSplit}`}>
        <div className={v.heroText}>
          <h1 id="world-title" className={`${s.h1} ${v.heroTitle}`}>
            Parties with a headcount.
          </h1>
          <p className={s.lead}>The time, the address and who’s coming, from first candles to seventeen.</p>
          <div className={v.heroActions}>
            <Link href="#designs" className={`${s.btn} ${s.btnLg}`}>
              See {count} party designs <ArrowRight aria-hidden="true" />
            </Link>
            <Link href="/sign-up?event=birthday" className={s.btnQuiet}>
              Make one now
            </Link>
          </div>
        </div>
        <div className={`${v.cakeStage} ${out ? v.out : ''} ${out ? v.burst : ''}`}>
          <Image src="/site/stickers/balloons.webp" alt="" width={130} height={150} className={`${s.sticker} ${v.balloonSticker}`} />
          <div className={v.cakeCard}>
            <div className={v.candles} aria-hidden="true">
              {[0, 1, 2].map((index) => (
                <span key={index} className={v.candle}>
                  <span className={v.flame} style={{ '--d': `${index * -0.4}s` } as React.CSSProperties} />
                  <span key={`smoke-${round}`} className={v.smoke} />
                </span>
              ))}
            </div>
            <InviteCard
              priority
              sizes="330px"
              data={{ photo: '/site/covers/birthday.webp', photoAlt: 'A pastel birthday cake with candles', eyebrow: 'You’re invited', names: 'Raka turns 7', date: 'Sunday 14 March, 3 pm', place: 'Surabaya' }}
            />
            <span className={v.confetti} aria-hidden="true" key={`confetti-${round}`}>
              {PIECES.map((piece, index) => (
                <i key={index} style={{ '--x': piece.x, '--y': piece.y, '--r': piece.r, '--c': piece.c, '--delay': piece.delay } as React.CSSProperties} />
              ))}
            </span>
          </div>
          <button type="button" className={`${s.btn} ${v.wishBtn}`} onClick={blow} aria-pressed={out}>
            <Wind aria-hidden="true" /> {out ? 'Light them again' : 'Blow out the candles'}
          </button>
          <p className="sr-only" role="status">
            {out ? 'Wish made. The candles are out.' : ''}
          </p>
        </div>
      </div>
    </section>
  );
}

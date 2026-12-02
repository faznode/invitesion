'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { InviteCard } from '@/components/site/invite-card';
import { Note } from '@/components/site/marks';
import s from '@/components/site/site.module.css';
import v from '../shared/worlds.module.css';

/** The wedding world opens on its object: the seal lifts, the flap opens, the invitation rises and the suite fans out. */
export function WeddingsHero({ count }: { count: number }) {
  const [round, setRound] = useState(0);
  return (
    <section className={`${s.wrap} ${v.heroWrap}`} aria-labelledby="world-title">
      <div className={`${v.heroField} ${s.fieldBlush} ${v.heroCenter}`}>
        <div className={v.heroText}>
          <h1 id="world-title" className={`${s.h1} ${v.heroTitle}`}>
            Your wedding, in every guest’s hand.
          </h1>
          <p className={s.lead}>One page for akad and resepsi, with a reply card for everyone you invite.</p>
          <div className={v.heroActions}>
            <Link href="#designs" className={`${s.btn} ${s.btnLg}`}>
              See {count} wedding designs <ArrowRight aria-hidden="true" />
            </Link>
            <Link href="/sign-up?event=wedding" className={s.btnQuiet}>
              Start yours, free
            </Link>
          </div>
        </div>

        <div className={v.envStage}>
          <button type="button" className={`${s.iconBtn} ${v.envReplay}`} onClick={() => setRound((n) => n + 1)} aria-label="Open the envelope again">
            <RotateCcw aria-hidden="true" />
          </button>
          <div key={round} className={`${v.envelope} ${v.envPlay}`}>
            <div className={v.envBack}>
              <div className={v.envLiner} />
            </div>
            <div className={`${v.envSide} ${v.envSideLeft}`} aria-hidden="true">
              <div className={v.sideCard}>
                <b>Kindly reply</b>
                <span>by Saturday 22 May</span>
                <span className={v.sideChips}>
                  <i>Yes</i>
                  <i>Maybe</i>
                  <i>No</i>
                </span>
              </div>
            </div>
            <div className={`${v.envSide} ${v.envSideRight}`} aria-hidden="true">
              <div className={v.sideCard}>
                <b>Akad &amp; resepsi</b>
                <span>Akad 08:00, Masjid Raya</span>
                <span>Resepsi 11:00, Gedung Sate</span>
              </div>
            </div>
            <div className={v.envCard}>
              <InviteCard
                priority
                sizes="290px"
                data={{ photo: '/site/covers/wedding.webp', photoAlt: 'Hands holding jasmine and blush roses', eyebrow: 'The wedding of', names: 'Sari & Raka', date: 'Saturday 12 June 2027', place: 'Bandung' }}
              />
            </div>
            <div className={v.envFront} aria-hidden="true" />
            <div className={v.envFlap} aria-hidden="true">
              <span className={v.seal}>S&amp;R</span>
            </div>
          </div>
        </div>
        <Note arrow="up-right" arrowFirst>
          a sample suite, the names are made up
        </Note>
      </div>
    </section>
  );
}

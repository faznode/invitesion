'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { InviteCard } from '@/components/site/invite-card';
import s from '@/components/site/site.module.css';
import { Stage } from '@/components/three/stage';
import x from '../shared/heroes.module.css';

/**
 * The birthday world is a party poster on a tangerine table: the loudest type on the site, a bunch of balloons tied to
 * the invitation, streamers unrolling from the top and confetti in the air. The streamers and confetti behind play on
 * their own like a looping backdrop (hovering never steers them); only a deliberate tap on a balloon (or the button,
 * from the keyboard) pops one.
 *
 * `living` is the world's scene, rendered by the page (a server component) so the DNA registry stays out of this
 * client bundle.
 */
export function BirthdaysHero({ count, living }: { count: number; living: React.ReactNode }) {
  const [signal, setSignal] = useState(0);
  const [popped, setPopped] = useState(0);
  return (
    <section className={`${x.living} ${x.party}`} aria-labelledby="world-title">
      {living}
      <div className={`${s.wrap} ${x.inner} ${x.partyGrid}`}>
        <div className={x.partyText}>
          <h1 id="world-title" className={`${s.h1} ${x.partyTitle}`}>
            Parties with a headcount.
          </h1>
          <p className={`${s.lead} ${x.partyLead}`}>The time, the address and who’s coming, from first candles to seventeen.</p>
          <div className={x.actions}>
            <Link href="#designs" className={`${s.btn} ${s.btnLg} ${x.fieldBtn}`}>
              See {count} party designs <ArrowRight aria-hidden="true" />
            </Link>
            <Link href="/sign-up?event=birthday" className={`${s.btnQuiet} ${x.fieldQuiet}`}>
              Make one now
            </Link>
          </div>
        </div>

        <div className={`${x.partyStage} ${s.heroDrift}`}>
          <Stage
            scene="balloons"
            eager
            interactive
            className={x.balloonStage}
            props={{ popSignal: signal, onPop: setPopped }}
            poster={<Image src="/site/stickers/balloons.webp" alt="" width={260} height={300} className={x.posterImage} priority />}
          />
          <InviteCard
            priority
            sizes="240px"
            className={`${x.partyCard} ${x.paper}`}
            data={{ photo: '/site/covers/birthday.webp', photoAlt: 'A pastel birthday cake with lit candles', eyebrow: 'You’re invited', names: 'Raka turns 7', date: 'Sunday 14 March, 3 pm', place: 'Surabaya' }}
          />
          <button type="button" className={`${s.chip} ${x.popBtn}`} onClick={() => setSignal((n) => n + 1)}>
            Pop a balloon
          </button>
          <p className="sr-only" role="status">
            {popped ? `Pop! ${popped} ${popped === 1 ? 'balloon' : 'balloons'} popped so far.` : ''}
          </p>
        </div>
      </div>
    </section>
  );
}

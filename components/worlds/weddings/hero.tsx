import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Note } from '@/components/site/marks';
import s from '@/components/site/site.module.css';
import { Stage } from '@/components/three/stage';
import x from '../shared/heroes.module.css';

/**
 * The wedding world is laid out like the card it sells: the names at the top, the rings in an arch at the centre with
 * the reply card and the order of the day on either side, and the details underneath. Everything is centred and
 * symmetrical, and nothing hurries.
 */
export function WeddingsHero({ count }: { count: number }) {
  return (
    <section className={x.wed} aria-labelledby="world-title">
      <div className={`${s.wrap} ${x.wedInner}`}>
        <h1 id="world-title" className={`${s.h1} ${x.wedTitle}`}>
          Your wedding, in every guest’s hand.
        </h1>

        <div className={`${x.altar} ${s.heroDrift}`}>
          <div className={`${x.sideCard} ${x.sideLeft}`} aria-hidden="true">
            <b>Kindly reply</b>
            <span>by Saturday 22 May</span>
            <span className={x.sideChips}>
              <i>Yes</i>
              <i>Maybe</i>
              <i>No</i>
            </span>
          </div>
          <div className={x.arch}>
            <Stage
              scene="rings"
              eager
              interactive
              className={x.archStage}
              poster={<Image src="/site/stickers/rings.webp" alt="" width={240} height={240} className={x.posterImage} priority />}
            />
          </div>
          <div className={`${x.sideCard} ${x.sideRight}`} aria-hidden="true">
            <b>Akad &amp; resepsi</b>
            <span>Akad 08:00, Masjid Raya</span>
            <span>Resepsi 11:00, Gedung Sate</span>
          </div>
        </div>

        <p className={`${s.lead} ${x.wedLead}`}>One page for akad and resepsi, with a reply card for everyone you invite.</p>
        <div className={`${x.actions} ${x.wedActions}`}>
          <Link href="#designs" className={`${s.btn} ${s.btnLg}`}>
            See {count} wedding designs <ArrowRight aria-hidden="true" />
          </Link>
          <Link href="/sign-up?event=wedding" className={s.btnQuiet}>
            Start yours, free
          </Link>
        </div>
        <Note arrow="up-right" arrowFirst>
          drag the rings to turn them
        </Note>
      </div>
    </section>
  );
}

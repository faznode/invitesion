import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Note } from '@/components/site/marks';
import s from '@/components/site/site.module.css';
import { Stage } from '@/components/three/stage';
import x from '../shared/heroes.module.css';
import { WorldAmbient } from '../shared/world-ambient';

/**
 * The wedding world is laid out like the card it sells: the names at the top, the rings in an arch at the centre with
 * the reply card and the order of the day on either side, and the details underneath. The field is merah marun, and a
 * garden grows round the altar as the page opens: roses and peonies unfold in the corners, jasmine strings hang from
 * the top, vines climb the sides and petals drift across.
 */
export function WeddingsHero({ count }: { count: number }) {
  return (
    <section className={`${x.living} ${x.fill} ${x.wed}`} aria-labelledby="world-title">
      <WorldAmbient world="weddings" layout="frame" className={x.ambient} />
      <div className={`${s.wrap} ${x.inner} ${x.wedInner}`}>
        <h1 id="world-title" className={`${s.h1} ${x.wedTitle}`}>
          Your wedding, in every guest’s hand.
        </h1>

        <div className={`${x.altar} ${s.heroDrift}`}>
          <div className={`${x.sideCard} ${x.sideLeft} ${x.paper}`} aria-hidden="true">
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
          <div className={`${x.sideCard} ${x.sideRight} ${x.paper}`} aria-hidden="true">
            <b>Akad &amp; resepsi</b>
            <span>Akad 08:00, Masjid Raya</span>
            <span>Resepsi 11:00, Gedung Sate</span>
          </div>
        </div>

        <p className={`${s.lead} ${x.wedLead}`}>One page for akad and resepsi, with a reply card for everyone you invite.</p>
        <div className={`${x.actions} ${x.wedActions}`}>
          <Link href="#designs" className={`${s.btn} ${s.btnLg} ${x.fieldBtn}`}>
            See {count} wedding designs <ArrowRight aria-hidden="true" />
          </Link>
          <Link href="/sign-up?event=wedding" className={`${s.btnQuiet} ${x.fieldQuiet}`}>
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

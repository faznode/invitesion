import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import s from '@/components/site/site.module.css';
import { Stage } from '@/components/three/stage';
import x from '../shared/heroes.module.css';
import { WorldAmbient } from '../shared/world-ambient';

/**
 * The family world is the quietest page on the site: a nursery mobile hangs into a sage garden, turning on its thread,
 * while branches grow in from the corners, leaf out and blossom, and a butterfly or two wanders past. The words sit low
 * and unhurried, a size larger so every generation at the table can read them.
 */
export function FamilyHero({ count }: { count: number }) {
  return (
    <section className={`${x.living} ${x.nursery}`} aria-labelledby="world-title">
      <WorldAmbient world="family-private" layout="split" className={x.ambient} />
      <div className={`${s.wrap} ${x.inner} ${x.nurseryGrid}`}>
        <div className={x.nurseryText}>
          <h1 id="world-title" className={`${s.h1} ${x.nurseryTitle}`}>
            For the gatherings that feel like home.
          </h1>
          <p className={`${s.lead} ${x.nurseryLead}`}>Baby showers, gender reveals and graduations. Easy for Eyang to read, easy for the cousins to share.</p>
          <div className={x.actions}>
            <Link href="#designs" className={`${s.btn} ${s.btnLg} ${x.fieldBtn}`}>
              Open the album of {count} <ArrowRight aria-hidden="true" />
            </Link>
            <Link href="/sign-up?event=family" className={`${s.btnQuiet} ${x.fieldQuiet}`}>
              Start a family invite
            </Link>
          </div>
        </div>
        <Stage
          scene="mobile"
          eager
          interactive
          className={`${x.mobileStage} ${s.heroDrift}`}
          poster={<Image src="/site/stickers/house.webp" alt="" width={240} height={240} className={x.posterImage} priority />}
        />
      </div>
    </section>
  );
}

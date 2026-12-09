import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import s from '@/components/site/site.module.css';
import { world } from '@/lib/catalog/worlds';
import x from '../shared/heroes.module.css';
import { WorldAmbient } from '../shared/world-ambient';

const family = world('family-private');

/**
 * The family world is the quietest page on the site: a family tree grows in from the corners round a window onto the
 * table, leafs out and blossoms, and a butterfly or two wanders past. The window holds a real photograph, not a hanging
 * ornament, and the words sit low and unhurried, a size larger so every generation at the table can read them.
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
          <p className={`${s.lead} ${x.nurseryLead}`}>Baby showers, gender reveals and graduations. Easy for Grandma to read, easy for the cousins to share.</p>
          <div className={x.actions}>
            <Link href="#designs" className={`${s.btn} ${s.btnLg} ${x.fieldBtn}`}>
              Open the album of {count} <ArrowRight aria-hidden="true" />
            </Link>
            <Link href="/sign-up?event=family" className={`${s.btnQuiet} ${x.fieldQuiet}`}>
              Start a family invite
            </Link>
          </div>
        </div>
        <figure className={`${x.nurseryWindow} ${s.heroDrift}`}>
          <Image
            src={family.cover || '/placeholder.svg'}
            alt={family.coverAlt}
            fill
            priority
            sizes="(min-width: 960px) 460px, 90vw"
            className={x.nurseryPhoto}
          />
        </figure>
      </div>
    </section>
  );
}

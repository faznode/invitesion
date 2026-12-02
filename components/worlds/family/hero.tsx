import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Note } from '@/components/site/marks';
import s from '@/components/site/site.module.css';
import v from '../shared/worlds.module.css';

const SNAPS = [
  { photo: '/site/covers/baby-shower.webp', alt: 'Knitted baby booties on a mint blanket', caption: 'Nadia’s shower', r: '-5deg' },
  { photo: '/site/covers/family.webp', alt: 'Three generations laughing around a dinner table', caption: 'Sunday lunch', r: '3deg' },
  { photo: '/site/covers/graduation.webp', alt: 'Graduation caps in the air', caption: 'Ayu graduates', r: '-2deg' },
  { photo: '/site/covers/anniversary.webp', alt: 'Two glasses raised at golden hour', caption: 'Thirty years', r: '5deg' },
];

/** The family world is an album: four snapshots drop onto the page and settle under tape. */
export function FamilyHero({ count }: { count: number }) {
  return (
    <section className={`${s.wrap} ${v.heroWrap}`} aria-labelledby="world-title">
      <div className={`${v.heroField} ${s.fieldMint} ${v.heroCenter}`}>
        <div className={v.heroText}>
          <h1 id="world-title" className={`${s.h1} ${v.heroTitle}`}>
            For the gatherings that feel like home.
          </h1>
          <p className={s.lead}>Baby showers, gender reveals, graduations and anniversaries. Easy for Eyang to read, easy for cousins to share.</p>
          <div className={v.heroActions}>
            <Link href="#designs" className={`${s.btn} ${s.btnLg}`}>
              Open the album <ArrowRight aria-hidden="true" />
            </Link>
            <Link href="/sign-up?event=family" className={s.btnQuiet}>
              Start a family invite
            </Link>
          </div>
        </div>
        <ul className={v.albumStage} aria-label="Sample invitations">
          {SNAPS.map((snap, index) => (
            <li key={snap.caption} className={v.snap} style={{ '--r': snap.r, '--i': index } as React.CSSProperties}>
              <span className={v.snapTape} aria-hidden="true" />
              <span className={v.snapPhoto}>
                <Image src={snap.photo || '/placeholder.svg'} alt={snap.alt} fill sizes="230px" className="object-cover" priority={index < 2} />
              </span>
              <span className={v.snapCaption}>{snap.caption}</span>
            </li>
          ))}
        </ul>
        <Note arrow="up-right" arrowFirst>
          sample snapshots, every family here is made up
        </Note>
      </div>
    </section>
  );
}

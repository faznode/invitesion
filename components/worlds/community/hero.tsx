import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import s from '@/components/site/site.module.css';
import { Stage } from '@/components/three/stage';
import v from '../shared/worlds.module.css';
import x from '../shared/heroes.module.css';
import { WorldAmbient } from '../shared/world-ambient';

const BULBS = 22;

/** The string of lights drawn flat: the still picture before (and instead of) the lit 3D one. */
function StillLights() {
  return (
    <>
      <svg className={x.wire} viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 40 Q 500 150 1000 40" />
      </svg>
      {Array.from({ length: BULBS }, (_, index) => {
        const t = (index + 0.5) / BULBS;
        return <span key={index} className={x.bulb} style={{ left: `${t * 100}%`, top: `${20 + 4 * t * (1 - t) * 34}%` }} />;
      })}
    </>
  );
}

/**
 * The community world happens after dark: a deep teal evening, festoon lights strung across the top, sky lanterns
 * rising behind the words, fireworks opening over the far side, a poster pinned up and ticket stubs swinging beside it.
 * The bulbs come on one after another as the page opens; a tap on the empty sky sends a firework up.
 */
export function CommunityHero({ count }: { count: number }) {
  return (
    <section className={`${x.living} ${x.night}`} aria-labelledby="world-title">
      <WorldAmbient world="community-entertainment" layout="split" variant="no-lights" />
      <Stage scene="festoon" eager className={`${x.festoonStage} ${s.heroDrift}`} poster={<StillLights />} />
      <div className={`${s.wrap} ${x.inner} ${x.nightGrid}`}>
        <div className={x.nightText}>
          <h1 id="world-title" className={`${s.h1} ${x.nightTitle}`}>
            Fill the hall, the street.
          </h1>
          <p className={s.lead}>One page to pass round the group chat, and personal links for the guests you’re counting on.</p>
          <div className={x.actions}>
            <Link href="#designs" className={`${s.btn} ${s.btnLg} ${x.nightBtn}`}>
              See all {count} on the poster wall <ArrowRight aria-hidden="true" />
            </Link>
            <Link href="/sign-up?event=community" className={`${s.btnQuiet} ${x.fieldQuiet}`}>
              Start a free page
            </Link>
          </div>
        </div>
        <div className={`${v.wall} ${x.paper}`}>
          <div className={v.posterBig}>
            <Image src="/site/covers/festival.webp" alt="String lights over a neighbourhood festival street" fill sizes="340px" className="object-cover" priority />
            <div className={v.posterBigSheet}>
              <b>Kampung Fest</b>
              <span>Sunday 25 July, from 9 am, Denpasar</span>
            </div>
          </div>
          <div className={v.stubs} aria-hidden="true">
            {[
              ['Main stage', 'Sun 25 July, 7 pm', 'A1'],
              ['Food street', 'All day', 'B4'],
              ['Kids’ corner', 'Sun 25 July, 10 am', 'C2'],
            ].map(([title, when, code], index) => (
              <span key={title} className={`${v.stub} ${s.notched}`} style={{ '--d': `${index * -1.3}s` } as React.CSSProperties}>
                <span>
                  <b>{title}</b>
                  <small>{when}</small>
                </span>
                <em>{code}</em>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

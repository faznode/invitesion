import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import s from '@/components/site/site.module.css';
import v from '../shared/worlds.module.css';

const BULBS = 22;
const SAG = 70;

/** The community world is a wall: a festival poster pinned under a string of lights, ticket stubs swinging beside it. */
export function CommunityHero({ count }: { count: number }) {
  return (
    <section className={`${s.wrap} ${v.heroWrap}`} aria-labelledby="world-title">
      <div className={`${v.heroField} ${s.fieldButter}`}>
        <div className={v.lights} aria-hidden="true">
          <svg className={v.wire} viewBox="0 0 1000 120" preserveAspectRatio="none">
            <path d={`M0 8 Q 500 ${8 + SAG * 2} 1000 8`} />
          </svg>
          {Array.from({ length: BULBS }, (_, index) => {
            const t = (index + 0.5) / BULBS;
            const y = 8 + SAG * 4 * t * (1 - t) * 0.5 + 2;
            return <span key={index} className={v.bulb} style={{ left: `${t * 100}%`, top: `${y}%`, '--d': `${(index % 7) * -0.37}s` } as React.CSSProperties} />;
          })}
        </div>
        <div className={v.heroSplit}>
          <div className={v.heroText}>
            <h1 id="world-title" className={`${s.h1} ${v.heroTitle}`}>
              Fill the hall, the street.
            </h1>
            <p className={s.lead}>One page to pass around the group chat, personal links for the guests you count.</p>
            <div className={v.heroActions}>
              <Link href="#designs" className={`${s.btn} ${s.btnLg}`}>
                See the poster wall <ArrowRight aria-hidden="true" />
              </Link>
              <Link href="/sign-up?event=community" className={s.btnQuiet}>
                Start a free page
              </Link>
            </div>
          </div>
          <div className={v.wall}>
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
      </div>
    </section>
  );
}

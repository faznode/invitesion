import { SectionHead } from './marks';
import p from './page.module.css';
import s from './site.module.css';

export type PageTint = 'blush' | 'butter' | 'mint' | 'sky' | 'peach' | 'mist';

const TINT: Record<PageTint, string> = {
  blush: s.fieldBlush,
  butter: s.fieldButter,
  mint: s.fieldMint,
  sky: s.fieldSky,
  peach: s.fieldPeach,
  mist: s.fieldMist,
};

/**
 * The first screen of a secondary platform page: the page's one h1 and a sentence on a flat field, its actions under
 * them, and the page's own piece of stationery beside them so the field never sits half empty.
 */
export function PageHero({
  title,
  lead,
  tint = 'mist',
  aside,
  children,
}: {
  title: React.ReactNode;
  lead?: React.ReactNode;
  tint?: PageTint;
  aside?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section className={`${s.wrap} ${p.hero}`} aria-labelledby="page-title">
      <div className={`${s.field} ${TINT[tint]} ${p.heroField}`}>
        <div className={p.heroText}>
          <SectionHead as="h1" id="page-title" title={title} lead={lead} />
          {children ? <div className={p.heroActions}>{children}</div> : null}
        </div>
        {aside ? <div className={p.heroAside}>{aside}</div> : null}
      </div>
    </section>
  );
}

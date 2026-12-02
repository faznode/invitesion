'use client';

import Image from 'next/image';
import Link from 'next/link';
import { addTransitionType, startTransition, useState, ViewTransition } from 'react';
import { ArrowRight } from 'lucide-react';
import { InviteCard } from '@/components/site/invite-card';
import { Spark } from '@/components/site/marks';
import { OccasionIcon, type OccasionGlyph } from '@/components/site/occasion-icon';
import s from '@/components/site/site.module.css';
import m from './home.module.css';

export type ShowcaseWorld = {
  id: OccasionGlyph;
  path: string;
  label: string;
  tint: string;
  cover: string;
  coverAlt: string;
  description: string;
  count: number;
  catalogHref: string;
  sample: { eyebrow: string; names: string; date: string };
};

const TINT: Record<string, string> = {
  blush: s.fieldBlush,
  butter: s.fieldButter,
  mint: s.fieldMint,
  sky: s.fieldSky,
  peach: s.fieldPeach,
  janur: s.fieldJanur,
};

/** Direction-aware slides for the switcher's photo, card and copy (styled in app/globals.css). */
const SLIDE = { 'slide-forward': 'slide-forward', 'slide-back': 'slide-back', default: 'none' };

/**
 * Six occasions on one plate. Picking a tab recolours the field and slides the photograph, the sample card and the copy
 * in the direction you moved, through React view transitions; browsers without them simply swap.
 */
export function OccasionShowcase({ worlds }: { worlds: ShowcaseWorld[] }) {
  const [index, setIndex] = useState(0);
  const current = worlds[index];

  const choose = (next: number) => {
    if (next === index) return;
    startTransition(() => {
      addTransitionType(next > index ? 'slide-forward' : 'slide-back');
      setIndex(next);
    });
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (!(event.key in keys)) return;
    event.preventDefault();
    const next = (index + keys[event.key] + worlds.length) % worlds.length;
    choose(next);
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  };

  return (
    <section className={s.wrap} aria-labelledby="occasions-title">
      <div className={`${s.field} ${s.settle} ${TINT[current.tint]} ${m.showcase}`}>
        <div className={m.plateWrap}>
          <ViewTransition key={current.id} enter={SLIDE} exit={SLIDE} default="none">
            <div className={m.plateStack}>
              <div className={m.plate}>
                <Image src={current.cover || '/placeholder.svg'} alt={current.coverAlt} fill sizes="(min-width: 960px) 560px, 92vw" className="object-cover" />
              </div>
              <InviteCard
                className={m.plateCard}
                sizes="200px"
                data={{ photo: current.cover, photoAlt: '', eyebrow: current.sample.eyebrow, names: current.sample.names, date: current.sample.date }}
              />
            </div>
          </ViewTransition>
        </div>
        <div className={m.showcaseText}>
          <div className="flex flex-col gap-5">
            <div className={s.headRow}>
              <Spark className="-mt-2 shrink-0" />
              <h2 id="occasions-title" className={s.h2}>
                A world for every occasion
              </h2>
            </div>
            <div className={m.tabs} role="tablist" aria-label="Occasions" onKeyDown={onKeyDown}>
              {worlds.map((entry, tabIndex) => (
                <button
                  key={entry.id}
                  type="button"
                  role="tab"
                  id={`occasion-tab-${entry.id}`}
                  aria-selected={tabIndex === index}
                  aria-controls="occasion-panel"
                  tabIndex={tabIndex === index ? 0 : -1}
                  className={`${s.chip} ${m.tab}`}
                  onClick={() => choose(tabIndex)}
                >
                  <OccasionIcon glyph={entry.id} size={18} />
                  {entry.label}
                </button>
              ))}
            </div>
          </div>
          <ViewTransition key={current.id} enter={SLIDE} exit={SLIDE} default="none">
            <div id="occasion-panel" role="tabpanel" aria-labelledby={`occasion-tab-${current.id}`} className={m.showTitle}>
              <h3>{current.label}</h3>
              <p className={s.lead}>{current.description}</p>
            </div>
          </ViewTransition>
          <div className={m.cells}>
            <Link href={current.path} className={`${m.cell} ${m.cellInk}`}>
              Visit {current.label} <ArrowRight aria-hidden="true" />
            </Link>
            <Link href={current.catalogHref} className={`${m.cell} ${m.cellTone}`}>
              {current.count} designs <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

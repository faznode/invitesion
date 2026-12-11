'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Pause, Play } from 'lucide-react';
import { Ambient } from '@/components/ambient/ambient';
import { InviteCard } from '@/components/site/invite-card';
import { OccasionIcon, type OccasionGlyph } from '@/components/site/occasion-icon';
import s from '@/components/site/site.module.css';
import type { FanCard } from '@/components/three/scenes/occasion-fan';
import { Stage } from '@/components/three/stage';
import { useReducedMotion } from '@/components/three/use-stage';
import type { DnaAmbient, DnaPalette } from '@/lib/catalog/dna';
import h from './hero.module.css';

export type HeroOccasion = {
  id: OccasionGlyph;
  label: string;
  short: string;
  path: string;
  register: string;
  mood: string;
  count: number;
  hero: DnaPalette['hero'];
  ambient: DnaAmbient;
};

/** Long enough for a world to grow in and be looked at before the next one takes the field. */
const AUTOPLAY_MS = 7400;
/** How long the outgoing world stays mounted while the incoming one fades in over it. */
const CROSSFADE_MS = 1100;

/** The still fan: the chosen invitation in front, its neighbours tilted behind. Shown before and instead of 3D. */
function FanPoster({ cards, active }: { cards: FanCard[]; active: number }) {
  const at = (offset: number) => cards[(active + offset + cards.length) % cards.length];
  const card = (entry: FanCard, className: string, priority = false) => (
    <InviteCard
      key={`${entry.id}-${className}`}
      className={`${h.posterCard} ${className}`}
      sizes="230px"
      priority={priority}
      data={{ photo: entry.photo, photoAlt: '', eyebrow: entry.eyebrow, names: entry.names, date: entry.date, place: entry.place }}
    />
  );
  return (
    <div className={h.poster}>
      {card(at(-1), h.posterLeft)}
      {card(at(1), h.posterRight)}
      {card(at(0), h.posterCentre, true)}
    </div>
  );
}

/**
 * The homepage opens on the idea the whole site is built on: every occasion has its own character. The first screen
 * is one living field. Pick an occasion and the field takes its colour, the fan of invitations turns to it, and its
 * world grows in from nothing behind the words: roses open for a wedding, balloons rise for a birthday, a family tree
 * leafs out, ribbons unfurl for a launch, lanterns go up over a night market, paper planes carry the replies. Left
 * alone it leafs through them by itself, slowly, and stops for good the moment the visitor chooses.
 */
export function HomeHero({ cards, occasions, total, startHref }: { cards: FanCard[]; occasions: HeroOccasion[]; total: number; /** `startDraftHref`, read by the page on the server (D-153). */ startHref: string }) {
  const hovering = useRef(false);
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [layers, setLayers] = useState<number[]>([0]);
  const [playing, setPlaying] = useState(true);
  const [chosen, setChosen] = useState(false);
  const current = occasions[active];
  const autoplay = playing && !chosen && !reduced;

  useEffect(() => {
    if (!autoplay) return;
    const timer = window.setInterval(() => {
      if (hovering.current || document.visibilityState !== 'visible') return;
      setActive((index) => (index + 1) % occasions.length);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [autoplay, occasions.length]);

  // The outgoing world stays a moment under the incoming one, then leaves; only these two are ever drawn.
  useEffect(() => {
    setLayers((shown) => (shown[shown.length - 1] === active ? shown : [shown[shown.length - 1], active]));
    const timer = window.setTimeout(() => setLayers([active]), CROSSFADE_MS);
    return () => window.clearTimeout(timer);
  }, [active]);

  const choose = (index: number) => {
    setActive(index);
    setChosen(true);
  };

  const field = {
    '--field': current.hero.ground,
    '--field-ink': current.hero.ink,
    '--field-ink-2': current.hero.inkSoft,
  } as React.CSSProperties;

  return (
    <section
      className={h.hero}
      aria-labelledby="hero-title"
      onPointerEnter={() => {
        hovering.current = true;
      }}
      onPointerLeave={() => {
        hovering.current = false;
      }}
    >
      <div className={h.field} style={field} data-dark={current.hero.dark}>
        {layers.map((index) => {
          const occasion = occasions[index];
          return (
            <div key={occasion.id} className={h.layer} data-on={index === active}>
              <Ambient scene={occasion.ambient.scene} colors={occasion.ambient.colors} layout="split" seed={index + 3} />
            </div>
          );
        })}

        <div className={h.grid}>
          <div className={h.copy}>
            <h1 id="hero-title" className={h.title}>
              Invitations with a sense of occasion.
            </h1>
            <p className={`${s.lead} ${h.lead}`}>Design it, send each guest their own link, watch the replies land.</p>
            <div className={h.actions}>
              <Link href={startHref} className={`${s.btn} ${s.btnLg} ${h.primary}`}>
                Start a free draft <ArrowRight aria-hidden="true" />
              </Link>
              <Link href="/templates" className={h.quiet}>
                Browse all {total} designs
              </Link>
            </div>
          </div>

          <div className={h.picker}>
            <div className={h.pickerHead}>
              <p id="occasion-picker" className={h.pickerLabel}>
                Try an occasion
              </p>
              {reduced ? null : (
                <button
                  type="button"
                  className={h.pause}
                  onClick={() => {
                    if (autoplay) setPlaying(false);
                    else {
                      setChosen(false);
                      setPlaying(true);
                    }
                  }}
                  aria-label={autoplay ? 'Pause the preview' : 'Play the preview'}
                >
                  {autoplay ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
                </button>
              )}
            </div>
            <ul className={h.options} aria-labelledby="occasion-picker">
              {occasions.map((occasion, index) => (
                <li key={occasion.id}>
                  <button
                    type="button"
                    className={h.option}
                    aria-pressed={index === active}
                    onClick={() => choose(index)}
                    style={{ '--dot': occasion.hero.ground } as React.CSSProperties}
                  >
                    <OccasionIcon glyph={occasion.id} size={20} />
                    <span className={h.optionLabel}>{occasion.short}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className={`${h.stageCol} ${s.heroDrift}`}>
            <Stage
              scene="fan"
              eager
              interactive
              className={h.stage}
              props={{ cards, active, onSelect: choose }}
              poster={<FanPoster cards={cards} active={active} />}
            />
            <div className={h.caption}>
              <Link href={current.path} className={h.upClose}>
                {current.label}, up close <ArrowRight aria-hidden="true" />
              </Link>
            </div>
            <p className="sr-only" role="status">
              {chosen ? `${current.label}. ${current.mood}` : ''}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

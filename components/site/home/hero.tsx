'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Pause, Play } from 'lucide-react';
import { InviteCard } from '@/components/site/invite-card';
import { OccasionIcon, type OccasionGlyph } from '@/components/site/occasion-icon';
import s from '@/components/site/site.module.css';
import type { FanCard } from '@/components/three/scenes/occasion-fan';
import { Stage } from '@/components/three/stage';
import { useReducedMotion } from '@/components/three/use-stage';
import h from './hero.module.css';

export type HeroOccasion = { id: OccasionGlyph; label: string; short: string; path: string; register: string; mood: string; ground: string; count: number };

const AUTOPLAY_MS = 5200;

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
 * The homepage opens on the idea the whole site is built on: every occasion has its own character. Pick one and the
 * fan of invitations turns to it, and the first screen (header included) takes that occasion's ground. Left alone it
 * leafs through them by itself, slowly, and stops for good the moment the visitor chooses.
 */
export function HomeHero({ cards, occasions, total }: { cards: FanCard[]; occasions: HeroOccasion[]; total: number }) {
  const heroRef = useRef<HTMLElement>(null);
  const hovering = useRef(false);
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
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

  // The sticky header sits on the same ground as the hero while the page is at the top.
  useEffect(() => {
    heroRef.current?.closest<HTMLElement>('[data-site-shell]')?.style.setProperty('--top-ground', current.ground);
  }, [current.ground]);

  const choose = (index: number) => {
    setActive(index);
    setChosen(true);
  };

  return (
    <section
      ref={heroRef}
      className={h.hero}
      style={{ '--hero-ground': current.ground } as React.CSSProperties}
      aria-labelledby="hero-title"
      onPointerEnter={() => {
        hovering.current = true;
      }}
      onPointerLeave={() => {
        hovering.current = false;
      }}
    >
      <div className={`${s.wrap} ${h.grid}`}>
        <div className={h.copy}>
          <h1 id="hero-title" className={h.title}>
            Invitations with a sense of occasion.
          </h1>
          <p className={`${s.lead} ${h.lead}`}>Design it, send each guest their own link, watch the replies land.</p>
          <div className={h.actions}>
            <Link href="/sign-up" className={`${s.btn} ${s.btnLg}`}>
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
                <button type="button" className={h.option} aria-pressed={index === active} onClick={() => choose(index)}>
                  <OccasionIcon glyph={occasion.id} size={20} />
                  <span className={h.optionLabel}>{occasion.short}</span>
                  <span className={h.optionRegister}>{occasion.register}</span>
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
            <p className={`${s.note} ${h.mood}`}>{current.mood}</p>
            <Link href={current.path} className={s.link}>
              {current.label}, up close
            </Link>
          </div>
          <p className="sr-only" role="status">
            {chosen ? `${current.label}. ${current.mood}` : ''}
          </p>
        </div>
      </div>
    </section>
  );
}

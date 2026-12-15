'use client';

import Image from 'next/image';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { progress, smooth } from '@/components/ambient/kit';
import { subscribe } from '@/components/ambient/ticker';
import c from '../../invite-card.module.css';
import { Note, SectionHead } from '../../marks';
import s from '../../site.module.css';
import f from './full-house.module.css';
import { createNightScene, type NightColors, type NightRect, type NightScene, type NightStory } from './night-scene';

export type HouseRow = { text: string; value: string; note?: string };
export type HousePhase = { id: 'tonight' | 'weekend' | 'day'; label: string; rows: HouseRow[] };

/** Seconds into the story where each phase starts and ends; the house is full at the last mark. */
const SPANS: [number, number][] = [
  [0, 3.8],
  [3.8, 7.6],
  [7.6, 11.8],
];
const FINALE = 11.8;
/* The sample event on the card: fictional names, a believable guest count. */
const NAMES = 'Sari & Raka';
const GUESTS = 120;

const COLOR_TOKENS: Record<Exclude<keyof NightColors, 'fireworks'>, string> = {
  skyTop: '--sky-top',
  skyMid: '--sky-mid',
  skyLow: '--sky-low',
  dusk: '--dusk',
  hillFar: '--hill-far',
  hillNear: '--hill-near',
  ground: '--ground',
  silhouette: '--silhouette',
  window: '--window',
  glow: '--glow',
  bulb: '--bulb',
  moon: '--moon',
  star: '--star',
  spark: '--spark',
};
const FIREWORK_TOKENS = ['--fw-1', '--fw-2', '--fw-3', '--fw-4', '--fw-5', '--spark'];

/** A press here belongs to the page, never to the sky behind it. */
const INTERACTIVE = 'a, button, input, select, textarea, label, [role="button"]';

function storyAt(time: number): NightStory {
  return {
    night: smooth(progress(time, 0, 2.6)),
    lamp: smooth(progress(time, 0.5, 0.8)),
    opened: smooth(progress(time, 4.5, 2.9)),
    replies: progress(time, 7.9, 3.7),
    finale: time >= FINALE,
  };
}

function cardStep(time: number) {
  if (time < 0.9) return 'blank';
  if (time < 1.8) return 'template';
  if (time < 2.9) return 'names';
  if (time < 3.9) return 'details';
  if (time < 4.6) return 'published';
  return 'sent';
}

function tagText(time: number) {
  if (time < 3.9) return 'Draft';
  if (time < 4.8) return 'Published';
  if (time < 7.9) return `Sent to ${Math.round(smooth(progress(time, 4.8, 2.6)) * GUESTS)} guests`;
  if (time < FINALE) return `${Math.round(progress(time, 7.9, 3.7) * GUESTS)} of ${GUESTS} replied`;
  return 'Full house';
}

const phaseAt = (time: number) => (time >= FINALE ? 3 : SPANS.findIndex(([, end]) => time < end));

type Mode = 'static' | 'live' | 'still';

/**
 * From blank page to a full house, told as one evening in light. A blank card designs itself and is stamped published;
 * windows light across the village as the links are opened; every reply switches on a bulb along the festoon and
 * brings a guest into the pavilion; and once the house is full, fireworks go up over it. A tap on the sky sends one up.
 *
 * It plays once by itself the first time it is mostly on screen, and runs only while it is visible and the tab is in
 * front. Each phase can be jumped to, and it pauses. Visitors who prefer reduced motion get the finished night as a
 * still, and the phase buttons show each step as a still too. Without script, the steps read as a plain list.
 */
export function FullHouse({ phases, result }: { phases: HousePhase[]; result: { text: string; value: string } }) {
  const fieldRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const zoneRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const namesRef = useRef<HTMLSpanElement>(null);
  const tagRef = useRef<HTMLSpanElement>(null);
  const fillRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const [mode, setMode] = useState<Mode>('static');
  const [active, setActive] = useState(3);
  const [playing, setPlaying] = useState(false);
  const [finished, setFinished] = useState(true);

  const engine = useRef({
    scene: null as NightScene | null,
    context: null as CanvasRenderingContext2D | null,
    story: FINALE + 2,
    clock: 0,
    playing: false,
    visible: false,
    started: false,
    still: false,
    stop: null as (() => void) | null,
    last: 0,
    active: 3,
    finished: true,
    step: '',
    tag: '',
    typed: -1,
  });

  /** Mirrors the story onto the page: the phase buttons, the card, its tag. Only what changed is written. */
  const sync = useCallback((time: number) => {
    const state = engine.current;
    const now = phaseAt(time);
    if (now !== state.active) {
      state.active = now;
      setActive(now);
    }
    const done = time >= FINALE;
    if (done !== state.finished) {
      state.finished = done;
      setFinished(done);
    }
    SPANS.forEach(([start, end], index) => {
      fillRefs.current[index]?.style.setProperty('--p', String(Math.min(1, Math.max(0, (time - start) / (end - start)))));
    });
    const card = cardRef.current;
    const step = cardStep(time);
    if (card && step !== state.step) {
      state.step = step;
      card.dataset.step = step;
      card.dataset.at = time < 4.6 ? 'stage' : 'corner';
    }
    const typed = Math.round(Math.min(1, Math.max(0, (time - 1.8) / 1)) * NAMES.length);
    if (namesRef.current && typed !== state.typed) {
      state.typed = typed;
      namesRef.current.textContent = NAMES.slice(0, typed);
    }
    const tag = tagText(time);
    if (tagRef.current && tag !== state.tag) {
      state.tag = tag;
      tagRef.current.textContent = tag;
    }
  }, []);

  const paint = useCallback(
    (dt: number, live: boolean) => {
      const state = engine.current;
      if (!state.scene || !state.context) return;
      state.scene.draw(state.context, state.clock, dt, storyAt(state.story), live);
      sync(state.story);
    },
    [sync],
  );

  const tick = useCallback(
    (now: number) => {
      const state = engine.current;
      const dt = state.last ? Math.min(0.05, (now - state.last) / 1000) : 1 / 60;
      state.last = now;
      state.clock += dt;
      state.story += dt;
      paint(dt, true);
    },
    [paint],
  );

  /** The clock runs only when there is something to watch: on screen, tab in front, not paused, motion allowed. */
  const run = useCallback(() => {
    const state = engine.current;
    const go = !state.still && state.playing && state.visible && document.visibilityState === 'visible' && state.scene !== null;
    if (go && !state.stop) {
      state.last = 0;
      state.stop = subscribe(tick);
    } else if (!go && state.stop) {
      state.stop();
      state.stop = null;
      paint(0, false);
    }
  }, [paint, tick]);

  const setPlay = useCallback(
    (next: boolean) => {
      engine.current.playing = next;
      setPlaying(next);
      run();
    },
    [run],
  );

  const seek = useCallback(
    (index: number) => {
      const state = engine.current;
      state.started = true;
      state.scene?.reset();
      if (state.still) {
        // A still for each step: how things stand at the end of it.
        state.story = index >= SPANS.length ? FINALE : SPANS[index][1] - 0.01;
        if (state.story >= FINALE) state.scene?.freeze();
        paint(0, false);
        return;
      }
      state.story = index >= SPANS.length ? 0 : SPANS[index][0];
      setPlay(true);
      paint(0, false);
    },
    [paint, setPlay],
  );

  useEffect(() => {
    const field = fieldRef.current;
    const canvas = canvasRef.current;
    const zoneEl = zoneRef.current;
    if (!field || !canvas || !zoneEl) return;
    const state = engine.current;
    state.still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    state.context = canvas.getContext('2d');
    if (state.still) {
      setMode('still');
      state.story = FINALE;
    } else {
      setMode('live');
      state.story = 0;
      state.finished = false;
      setFinished(false);
    }

    const tokens = getComputedStyle(field);
    const read = (name: string) => tokens.getPropertyValue(name).trim();
    const colors = Object.fromEntries(Object.entries(COLOR_TOKENS).map(([key, name]) => [key, read(name)])) as Omit<NightColors, 'fireworks'>;
    const palette: NightColors = { ...colors, fireworks: FIREWORK_TOKENS.map(read).filter((value) => value.startsWith('#')) };

    const rectOf = (element: HTMLElement | null): NightRect | null => {
      if (!element) return null;
      const box = element.getBoundingClientRect();
      const origin = field.getBoundingClientRect();
      return { x: box.left - origin.left, y: box.top - origin.top, w: box.width, h: box.height };
    };

    /** The card waits at the middle of the scene while it is being designed, then steps aside to its corner. */
    const placeCard = () => {
      const card = cardRef.current;
      if (!card) return;
      const zw = zoneEl.offsetWidth;
      const zh = zoneEl.offsetHeight;
      card.style.setProperty('--to-x', `${(zw / 2 - (card.offsetLeft + card.offsetWidth / 2)).toFixed(1)}px`);
      card.style.setProperty('--to-y', `${(zh * 0.46 - (card.offsetTop + card.offsetHeight / 2)).toFixed(1)}px`);
    };

    let pending = 0;
    const build = () => {
      pending = 0;
      const box = field.getBoundingClientRect();
      const width = Math.round(box.width);
      const height = Math.round(box.height);
      const zone = rectOf(zoneEl);
      if (width < 2 || height < 2 || !zone) return;
      const dpr = Math.min(window.devicePixelRatio || 1, width * height > 1_100_000 ? 1.5 : 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const head = rectOf(headRef.current);
      const panel = rectOf(panelRef.current);
      const words = [head, panel].filter((rect): rect is NightRect => rect !== null);
      const clear = words.length
        ? words.reduce((all, rect) => {
            const x = Math.min(all.x, rect.x);
            const y = Math.min(all.y, rect.y);
            return { x, y, w: Math.max(all.x + all.w, rect.x + rect.w) - x, h: Math.max(all.y + all.h, rect.y + rect.h) - y };
          })
        : null;
      state.scene = createNightScene({ width, height, dpr, colors: palette, zone, clear, seed: 7 });
      if (state.still) state.scene.freeze();
      placeCard();
      state.step = '';
      paint(0, false);
      run();
    };
    const schedule = () => {
      if (!pending) pending = requestAnimationFrame(build);
    };

    const resize = new ResizeObserver(schedule);
    resize.observe(field);
    const watch = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        state.visible = entry.isIntersecting;
        // It plays by itself once, the first time most of it is in view.
        if (!state.started && !state.still && entry.intersectionRatio >= 0.45) {
          state.started = true;
          state.playing = true;
          setPlaying(true);
        }
        run();
      },
      { threshold: [0, 0.45] },
    );
    watch.observe(field);
    document.addEventListener('visibilitychange', run);

    const onDown = (event: PointerEvent) => {
      if (state.still || !state.scene || !state.playing) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest(INTERACTIVE)) return;
      const box = field.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      if (x < 0 || y < 0 || x > box.width || y > box.height) return;
      state.scene.launch(x, y);
    };
    field.addEventListener('pointerdown', onDown);

    return () => {
      if (pending) cancelAnimationFrame(pending);
      resize.disconnect();
      watch.disconnect();
      document.removeEventListener('visibilitychange', run);
      field.removeEventListener('pointerdown', onDown);
      state.stop?.();
      state.stop = null;
      state.scene = null;
    };
  }, [paint, run]);

  const live = mode === 'live';
  const lit = mode !== 'live' || finished;

  return (
    <section className={s.section} aria-labelledby="itinerary-title">
      <div className={s.wrap}>
        <div ref={fieldRef} className={`${s.field} ${f.night}`} data-mode={mode} data-finale={live && finished ? 'true' : undefined}>
          <canvas ref={canvasRef} className={f.canvas} aria-hidden="true" />
          <div className={f.inner}>
            <div ref={headRef} className={f.head}>
              <SectionHead
                id="itinerary-title"
                title="From blank page to a full house"
                lead="Most hosts draft in an evening and share by the weekend. Nothing is charged until guests can see it."
                className={f.headText}
              />
            </div>

            <div ref={zoneRef} className={f.zone}>
              <div ref={cardRef} className={f.card} data-step="sent" data-at="corner" aria-hidden="true">
                <div className={c.card}>
                  <div className={`${c.sheet} ${f.cardSheet}`}>
                    <div className={`${c.plate} ${f.plate}`}>
                      <Image src="/site/covers/anniversary.webp" alt="" fill sizes="(min-width: 1024px) 200px, 34vw" className={c.photo} />
                    </div>
                    <div className={c.text}>
                      <span className={`${c.eyebrow} ${f.later}`}>The wedding of</span>
                      <span className={c.names}>
                        <span ref={namesRef}>{NAMES}</span>
                        <span className={f.caret} />
                      </span>
                      <span className={`${c.date} ${f.last}`}>Saturday 12 June 2027</span>
                      <span className={`${c.place} ${f.last}`}>Bandung</span>
                    </div>
                  </div>
                  <span className={f.foil}>
                    <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
                      <path d="M6.5 12.6l3.4 3.3 7.6-8.2" />
                    </svg>
                  </span>
                </div>
                <span ref={tagRef} className={f.tag}>
                  Full house
                </span>
              </div>
              <span className={f.skyNote} aria-hidden="true">
                <Note>tap the sky</Note>
              </span>
            </div>

            <div ref={panelRef} className={f.panel}>
              <div className={f.tabs} role="group" aria-label="Play the story from">
                {phases.map((phase, index) => (
                  <button
                    key={phase.id}
                    type="button"
                    className={f.tab}
                    aria-pressed={active === index}
                    aria-label={`${phase.label}, show this step`}
                    data-done={active > index ? 'true' : undefined}
                    onClick={() => seek(index)}
                  >
                    <span className={f.tabLabel}>{phase.label}</span>
                    <span
                      className={f.tabFill}
                      aria-hidden="true"
                      ref={(element) => {
                        fillRefs.current[index] = element;
                      }}
                    />
                  </button>
                ))}
              </div>

              <div className={f.sheets}>
                {phases.map((phase, index) => (
                  <div key={phase.id} className={f.sheet} data-active={active === index || (active === 3 && index === 2) ? 'true' : undefined}>
                    <h3 className={f.sheetTitle}>{phase.label}</h3>
                    <ul className={f.rows}>
                      {phase.rows.map((row) => (
                        <li key={row.text} className={f.row}>
                          <span>{row.text}</span>
                          <span className={f.value}>
                            {row.value}
                            {row.note ? <small className={f.rowNote}>{row.note}</small> : null}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <p className={f.result} data-lit={lit ? 'true' : undefined}>
                <span>{result.text}</span>
                <span>{result.value}</span>
              </p>

              <div className={f.controls}>
                {live ? (
                  <button type="button" className={f.control} onClick={() => setPlay(!playing)} aria-label={playing ? 'Pause the story' : 'Play the story'}>
                    {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
                  </button>
                ) : null}
                {live && finished ? (
                  <button type="button" className={f.replay} onClick={() => seek(0)}>
                    <RotateCcw aria-hidden="true" />
                    Watch again
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

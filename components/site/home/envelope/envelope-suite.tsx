'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Note, SectionHead } from '../../marks';
import s from '../../site.module.css';
import { createConfetti, type ConfettiField } from './confetti';
import e from './envelope.module.css';
import { CsvNote, GiftCard, GuestClipboard, GuestPass, InvitationCard, PlannerNote, RsvpCard, type CardLanguage } from './pieces';
import { STATUS_TEXT, type QrMatrix, type SuiteItem } from './suite-data';

/**
 * Where the envelope is in its life. `open` is the resting state and the server's, so the table is complete without
 * script. `closed` is set once, before the table scrolls into view; the rest are the steps of opening and closing.
 */
type Envelope = 'open' | 'closed' | 'rising' | 'gathering' | 'sinking' | 'shutting';

/** From breaking the seal to the cards starting their spread: the flap swings, then every card has cleared the pocket. */
const RISE_MS = 1240;
/** Cards fly back above the pocket before they drop in. */
const GATHER_MS = 820;
const SINK_MS = 480;

const SEALED: readonly Envelope[] = ['closed', 'shutting', 'sinking', 'gathering'];

const CONFETTI_TOKENS = ['--c1', '--c2', '--c3', '--c4', '--c5', '--c6'];

type Props = {
  guests: SuiteItem[];
  hosts: SuiteItem[];
  giftQr: QrMatrix;
  passQr: QrMatrix;
  bilingual: boolean;
};

/**
 * What's in the envelope, shown by opening one. A lined envelope sealed in wax waits on the table; as it comes into
 * view the seal lifts, the flap swings up, foil confetti pops out, and the suite a guest receives slides out of the
 * pocket and settles across the table beside the host's clipboard. The seal closes it again and opens it once more.
 *
 * Every card rises out of the pocket behind its front, and only once clear of it does it come forward and fly to its
 * place. Positions are measured from the laid-out table, so the same choreography fits the wide, tablet and phone
 * arrangements. Visitors who prefer reduced motion get the open table, with the seal still working as a switch.
 */
export function EnvelopeSuite({ guests, hosts, giftQr, passQr, bilingual }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const pocketRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const confetti = useRef<ConfettiField | null>(null);
  const timers = useRef<number[]>([]);
  const still = useRef(false);
  const stateRef = useRef<Envelope>('open');
  const [state, setState] = useState<Envelope>('open');
  const [played, setPlayed] = useState(false);
  const [language, setLanguage] = useState<CardLanguage>('en');

  const go = useCallback((next: Envelope) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const clearTimers = useCallback(() => {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
  }, []);

  const later = useCallback((ms: number, run: () => void) => {
    timers.current.push(window.setTimeout(run, ms));
  }, []);

  /** For every card that travels: the offset into the pocket, the scale that fits it inside, and the rise that clears it. */
  const measure = useCallback(() => {
    const stage = stageRef.current;
    const pocket = pocketRef.current;
    if (!stage || !pocket) return;
    const pw = pocket.offsetWidth;
    const ph = pocket.offsetHeight;
    const px = pocket.offsetLeft + pw / 2;
    const py = pocket.offsetTop + ph * 0.56;
    for (const card of stage.querySelectorAll<HTMLElement>('[data-travel]')) {
      const w = card.offsetWidth;
      const h = card.offsetHeight;
      if (!w || !h) continue;
      const fit = Math.min(1, (pw * 0.8) / w, (ph * 0.78) / h);
      card.style.setProperty('--dx', `${(px - (card.offsetLeft + w / 2)).toFixed(1)}px`);
      card.style.setProperty('--dy', `${(py - (card.offsetTop + h / 2)).toFixed(1)}px`);
      card.style.setProperty('--fit', fit.toFixed(3));
      card.style.setProperty('--rise', `${(ph * 0.56 + (h * fit) / 2 + 14).toFixed(1)}px`);
    }
  }, []);

  const mouth = useCallback(() => {
    const pocket = pocketRef.current;
    return pocket ? { x: pocket.offsetLeft + pocket.offsetWidth / 2, y: pocket.offsetTop + pocket.offsetHeight * 0.18 } : null;
  }, []);

  const open = useCallback(() => {
    clearTimers();
    measure();
    setPlayed(true);
    go('rising');
    later(470, () => {
      const at = mouth();
      if (at) confetti.current?.burst(at.x, at.y);
    });
    later(RISE_MS, () => go('open'));
  }, [clearTimers, go, later, measure, mouth]);

  const close = useCallback(() => {
    clearTimers();
    measure();
    confetti.current?.clear();
    go('gathering');
    later(GATHER_MS, () => go('sinking'));
    later(GATHER_MS + SINK_MS, () => go('shutting'));
  }, [clearTimers, go, later, measure]);

  const toggle = () => {
    const opening = SEALED.includes(stateRef.current);
    if (still.current) {
      clearTimers();
      if (opening) {
        go('open');
        confetti.current?.settle();
      } else {
        measure();
        go('closed');
        confetti.current?.clear();
      }
      return;
    }
    if (opening) open();
    else close();
  };

  useEffect(() => {
    const stage = stageRef.current;
    const pocket = pocketRef.current;
    const canvas = canvasRef.current;
    if (!stage || !pocket || !canvas) return;
    still.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tokens = getComputedStyle(stage);
    const colors = CONFETTI_TOKENS.map((name) => tokens.getPropertyValue(name).trim()).filter((value) => value.startsWith('#'));
    const field = createConfetti(canvas, colors, { still: still.current });
    confetti.current = field;

    // Already on screen (a reload halfway down the page) or no motion wanted: the table stays open and settled.
    const box = pocket.getBoundingClientRect();
    const onScreen = box.top < window.innerHeight && box.bottom > 0;
    let watcher: IntersectionObserver | null = null;
    if (still.current || onScreen) {
      field.settle();
    } else {
      measure();
      go('closed');
      watcher = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          watcher?.disconnect();
          open();
        },
        { threshold: 0.6 },
      );
      watcher.observe(pocket);
    }

    const resize = new ResizeObserver(() => {
      field.resize();
      if (stateRef.current === 'closed' || stateRef.current === 'shutting') measure();
    });
    resize.observe(stage);

    return () => {
      watcher?.disconnect();
      resize.disconnect();
      clearTimers();
      field.dispose();
      confetti.current = null;
    };
  }, [clearTimers, go, measure, open]);

  const sealed = SEALED.includes(state);

  return (
    <section aria-labelledby="menu-title" className={s.wrap}>
      <div className={`${s.field} ${e.table}`}>
        <SectionHead
          id="menu-title"
          title="What’s in the envelope"
          lead="The same kit for a wedding of four hundred and a birthday of fourteen."
          className={e.head}
        />

        <div ref={stageRef} className={e.stage} data-state={state} data-played={played ? '' : undefined}>
          <div ref={pocketRef} className={`${e.at} ${e.env} ${e.envBack}`} aria-hidden="true" />
          <div className={`${e.at} ${e.envFlap}`} aria-hidden="true">
            <span className={e.flapOuter}>
              <span />
            </span>
            <span className={e.flapInner}>
              <span />
            </span>
          </div>
          <div className={`${e.at} ${e.env} ${e.envFront}`} aria-hidden="true">
            <span className={e.foldSides}>
              <span className={e.foldLeft} />
              <span className={e.foldRight} />
            </span>
            <span className={e.foldBottom}>
              <span />
            </span>
          </div>
          <button type="button" className={`${e.at} ${e.seal}`} onClick={toggle} aria-label={sealed ? 'Open the envelope' : 'Close the envelope'}>
            <span className={e.sealFace}>
              <span>S&R</span>
            </span>
          </button>

          <canvas ref={canvasRef} className={e.confetti} aria-hidden="true" />

          <div className={`${e.at} ${e.piece} ${e.host} ${e.pClipboard}`} data-piece="clipboard">
            <GuestClipboard />
          </div>
          <div className={`${e.at} ${e.piece} ${e.host} ${e.pPlanner}`} data-piece="planner">
            <PlannerNote />
          </div>
          <div className={`${e.at} ${e.piece} ${e.host} ${e.pCsv}`} data-piece="csv">
            <CsvNote />
          </div>

          <div className={`${e.at} ${e.piece} ${e.travel} ${e.pPass}`} data-travel="" data-piece="pass" style={{ '--i': 3 } as React.CSSProperties} inert={sealed}>
            <GuestPass qr={passQr} />
          </div>
          <div className={`${e.at} ${e.piece} ${e.travel} ${e.pGift}`} data-travel="" data-piece="gift" style={{ '--i': 2 } as React.CSSProperties} inert={sealed}>
            <GiftCard qr={giftQr} />
          </div>
          <div className={`${e.at} ${e.piece} ${e.travel} ${e.pRsvp}`} data-travel="" data-piece="rsvp" style={{ '--i': 1 } as React.CSSProperties} inert={sealed}>
            <RsvpCard />
          </div>
          <div className={`${e.at} ${e.piece} ${e.travel} ${e.pInvite}`} data-travel="" data-piece="invite" style={{ '--i': 0 } as React.CSSProperties} inert={sealed}>
            <InvitationCard language={language} onLanguage={setLanguage} bilingual={bilingual} />
          </div>

          <span className={`${e.at} ${e.sealNote}`} aria-hidden="true">
            <Note arrow="up-left" arrowFirst className={e.noteNarrow}>
              {sealed ? 'break the seal' : 'tap the seal'}
            </Note>
            <Note arrow="up-right" className={e.noteWide}>
              {sealed ? 'break the seal' : 'tap the seal'}
            </Note>
          </span>
        </div>

        <div className={e.legend}>
          {[
            { title: 'For your guests', items: guests },
            { title: 'For you', items: hosts },
          ].map((group) => (
            <div key={group.title} className={e.legendGroup}>
              <h3 className={e.legendTitle}>{group.title}</h3>
              <ul className={e.legendList}>
                {group.items.map((item) => (
                  <li key={item.name} className={e.legendItem} data-for={item.piece}>
                    {item.name}
                    {item.status !== 'available' ? (
                      <small className={e.legendStatus} data-status={item.status}>
                        {STATUS_TEXT[item.status]}
                      </small>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

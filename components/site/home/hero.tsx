'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, ChevronRight, MessageCircle, Pause, Play } from 'lucide-react';
import { InviteCard, type InviteCardData } from '@/components/site/invite-card';
import { Note, Spark } from '@/components/site/marks';
import s from '@/components/site/site.module.css';
import h from './hero.module.css';

type HeroCard = InviteCardData & { question: string; tag: string; going: number };
type Answer = 'yes' | 'maybe' | 'no';

/** Sample invitations. Every name, place and count is invented. */
const CARDS: HeroCard[] = [
  { photo: '/site/covers/wedding.webp', photoAlt: 'Hands holding a jasmine bouquet', eyebrow: 'The wedding of', names: 'Sari & Raka', date: 'Sat 12 June 2027', place: 'Bandung', question: 'Sari & Raka’s wedding', tag: 'going', going: 214 },
  { photo: '/site/covers/birthday.webp', photoAlt: 'A birthday cake with candles', eyebrow: 'You’re invited', names: 'Raka turns 7', date: 'Sun 14 March, 3 pm', place: 'Surabaya', question: 'Raka’s seventh birthday', tag: 'going', going: 23 },
  { photo: '/site/covers/baby-shower.webp', photoAlt: 'Knitted baby booties and white flowers', eyebrow: 'A baby shower for', names: 'Nadia', date: 'Sat 8 May, 11 am', place: 'Yogyakarta', question: 'Nadia’s baby shower', tag: 'going', going: 31 },
  { photo: '/site/covers/launch.webp', photoAlt: 'A small stage under warm spotlights', eyebrow: 'Launch night', names: 'Kopi Senja', date: 'Thu 22 April, 7 pm', place: 'Jakarta', question: 'the Kopi Senja launch', tag: 'on the list', going: 118 },
  { photo: '/site/covers/festival.webp', photoAlt: 'String lights over a festival street', eyebrow: 'Neighbourhood festival', names: 'Kampung Fest', date: 'Sun 25 July, 9 am', place: 'Denpasar', question: 'Kampung Fest', tag: 'going', going: 342 },
  { photo: '/site/covers/graduation.webp', photoAlt: 'Graduation caps thrown into the sky', eyebrow: 'Class of 2027', names: 'Ayu graduates', date: 'Sat 19 June, 4 pm', place: 'Malang', question: 'Ayu’s graduation party', tag: 'going', going: 46 },
  { photo: '/site/covers/family.webp', photoAlt: 'A family laughing around a dinner table', eyebrow: 'Come meet', names: 'Baby Alya', date: 'Sun 6 June, noon', place: 'Bogor', question: 'lunch to meet baby Alya', tag: 'going', going: 58 },
  { photo: '/site/covers/gala.webp', photoAlt: 'A candlelit gala table', eyebrow: 'A charity evening', names: 'Velvet Night', date: 'Fri 3 Sept, 7 pm', place: 'Jakarta', question: 'Velvet Night', tag: 'seated', going: 160 },
  { photo: '/site/covers/anniversary.webp', photoAlt: 'Two champagne glasses at golden hour', eyebrow: 'Thirty years of', names: 'Mama & Papa', date: 'Sat 30 Oct, 6 pm', place: 'Semarang', question: 'Mama & Papa’s anniversary', tag: 'going', going: 72 },
  { photo: '/site/covers/reunion.webp', photoAlt: 'Friends laughing at a café table', eyebrow: 'Class of 2012', names: 'Ten years on', date: 'Sat 27 Nov, 5 pm', place: 'Medan', question: 'the class of 2012 reunion', tag: 'going', going: 64 },
];

const ANSWERS: { id: Answer; label: string; stamp: string }[] = [
  { id: 'yes', label: 'Yes', stamp: 'Coming' },
  { id: 'maybe', label: 'Maybe', stamp: 'Maybe' },
  { id: 'no', label: 'Can’t come', stamp: 'Sending love' },
];

const HEADLINE = ['Every', 'guest,', 'one', 'tap', 'from', 'yes.'];

export function HomeHero() {
  const heroRef = useRef<HTMLElement>(null);
  const arcRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [lastReply, setLastReply] = useState<string>('Dewi said yes');
  const motion = useRef({
    pos: 0,
    target: 0,
    rendered: Number.NaN,
    dragging: false,
    moved: 0,
    startX: 0,
    startPos: 0,
    lastX: 0,
    lastT: 0,
    velocity: 0,
    hover: false,
    visible: true,
    reduced: false,
    playing: true,
    lastAuto: 0,
    holdUntil: 0,
    pxPerSlot: 240,
  });

  useEffect(() => {
    motion.current.playing = playing;
  }, [playing]);

  useEffect(() => {
    const st = motion.current;
    const hero = heroRef.current;
    const arc = arcRef.current;
    if (!hero || !arc) return;
    const n = CARDS.length;
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    st.reduced = reducedQuery.matches;
    if (st.reduced) setPlaying(false);

    let geometry = { step: 12.5, radius: 1180, span: 3.6 };
    const measure = () => {
      const width = window.innerWidth;
      geometry = width < 640 ? { step: 17, radius: 760, span: 2.5 } : width < 1024 ? { step: 14, radius: 980, span: 3.1 } : { step: 12.5, radius: 1180, span: 3.6 };
      arc.style.setProperty('--radius', `${geometry.radius}px`);
      st.pxPerSlot = 2 * geometry.radius * Math.sin(((geometry.step / 2) * Math.PI) / 180);
      st.rendered = Number.NaN;
    };
    measure();

    const render = () => {
      if (st.rendered === st.pos) return;
      st.rendered = st.pos;
      for (let i = 0; i < n; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        let slot = (((i - st.pos) % n) + n) % n;
        if (slot > n / 2) slot -= n;
        const distance = Math.abs(slot);
        const near = Math.max(0, 1 - distance);
        const opacity = distance > geometry.span ? 0 : Math.min(1, geometry.span - distance + 0.15);
        el.style.setProperty('--a', `${(slot * geometry.step).toFixed(3)}deg`);
        el.style.setProperty('--o', opacity.toFixed(3));
        el.style.setProperty('--sc', (1 + near * 0.07).toFixed(4));
        el.style.setProperty('--lift', `${(-near * 22).toFixed(2)}px`);
        el.style.zIndex = String(100 - Math.round(distance * 10));
        el.style.visibility = opacity <= 0.02 ? 'hidden' : 'visible';
        el.toggleAttribute('data-active', distance < 0.5);
      }
      const index = ((Math.round(st.pos) % n) + n) % n;
      if (index !== activeRef.current) {
        activeRef.current = index;
        setActive(index);
      }
    };

    let raf = 0;
    const tick = (time: number) => {
      if (!st.dragging) {
        const autoplay = st.playing && !st.reduced && !st.hover && st.visible && time > st.holdUntil;
        if (autoplay && time - st.lastAuto > 3400) {
          st.target += 1;
          st.lastAuto = time;
        }
        if (!autoplay) st.lastAuto = time;
        const delta = st.target - st.pos;
        st.pos = Math.abs(delta) < 0.0006 ? st.target : st.pos + delta * (st.reduced ? 1 : 0.075);
      }
      render();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    // Scroll: the arc drifts up a little slower than the page, the stickers a little faster.
    const onScroll = () => {
      if (st.reduced) return;
      const y = Math.min(window.scrollY, 900);
      hero.style.setProperty('--scroll', `${y}`);
    };
    // Pointer: the stickers lean away from the cursor.
    const onPointer = (event: PointerEvent) => {
      if (st.reduced || event.pointerType !== 'mouse') return;
      const rect = hero.getBoundingClientRect();
      hero.style.setProperty('--px', ((event.clientX - rect.left) / rect.width - 0.5).toFixed(3));
      hero.style.setProperty('--py', ((event.clientY - rect.top) / rect.height - 0.5).toFixed(3));
    };
    const visibility = new IntersectionObserver(([entry]) => {
      st.visible = entry.isIntersecting && document.visibilityState === 'visible';
    });
    visibility.observe(arc);
    const onVisibility = () => {
      st.visible = document.visibilityState === 'visible';
    };
    const onMotionPref = () => {
      st.reduced = reducedQuery.matches;
      if (st.reduced) setPlaying(false);
    };

    window.addEventListener('resize', measure);
    window.addEventListener('scroll', onScroll, { passive: true });
    hero.addEventListener('pointermove', onPointer);
    document.addEventListener('visibilitychange', onVisibility);
    reducedQuery.addEventListener('change', onMotionPref);
    return () => {
      cancelAnimationFrame(raf);
      visibility.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', onScroll);
      hero.removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', onVisibility);
      reducedQuery.removeEventListener('change', onMotionPref);
    };
  }, []);

  const go = useCallback((delta: number) => {
    const st = motion.current;
    st.target = Math.round(st.target) + delta;
    st.holdUntil = performance.now() + 5000;
  }, []);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button')) return;
    const st = motion.current;
    st.dragging = true;
    st.moved = 0;
    st.startX = st.lastX = event.clientX;
    st.lastT = performance.now();
    st.startPos = st.pos;
    st.velocity = 0;
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const st = motion.current;
    if (!st.dragging) return;
    const now = performance.now();
    const dx = event.clientX - st.startX;
    st.moved = Math.max(st.moved, Math.abs(dx));
    st.velocity = (event.clientX - st.lastX) / Math.max(1, now - st.lastT);
    st.lastX = event.clientX;
    st.lastT = now;
    st.pos = st.startPos - dx / st.pxPerSlot;
    st.target = st.pos;
  };
  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const st = motion.current;
    if (!st.dragging) return;
    st.dragging = false;
    const fling = -st.velocity * 4;
    st.target = Math.round(st.pos + Math.max(-2, Math.min(2, fling)));
    st.holdUntil = performance.now() + 5000;
    if (st.moved < 6) {
      // A tap on a side card brings it to the centre.
      const cardEl = (event.target as HTMLElement).closest<HTMLElement>('[data-card]');
      if (cardEl) {
        const index = Number(cardEl.dataset.card);
        const n = CARDS.length;
        let slot = (((index - st.pos) % n) + n) % n;
        if (slot > n / 2) slot -= n;
        st.target = Math.round(st.pos + slot);
      }
    }
  };

  const answer = (choice: Answer) => {
    const index = activeRef.current;
    setAnswers((current) => ({ ...current, [index]: choice }));
    setLastReply(choice === 'yes' ? 'You said yes' : choice === 'maybe' ? 'You said maybe' : 'You sent your regrets');
    motion.current.holdUntil = performance.now() + 6000;
  };

  const card = CARDS[active];
  const chosen = answers[active];

  return (
    <section ref={heroRef} className={h.hero} aria-labelledby="hero-title">
      <div className={`${s.wrap} ${h.top}`}>
        <div className={h.titleRow}>
          <Spark className={h.spark} />
          <h1 id="hero-title" className={`${s.h1} ${h.title}`}>
            {HEADLINE.map((word, index) => (
              <span key={word} className={h.word} style={{ '--w': index } as React.CSSProperties}>
                {word}
                {index < HEADLINE.length - 1 ? ' ' : ''}
              </span>
            ))}
          </h1>
        </div>
        <p className={`${s.lead} ${h.lead}`}>Design it, send each guest a personal link, and watch every RSVP land in one list.</p>
        <div className={h.actions}>
          <Link href="/sign-up" className={`${s.btn} ${s.btnLg}`}>
            Start a free draft <ArrowRight aria-hidden="true" />
          </Link>
          <Link href="/templates" className={s.btnQuiet}>
            Browse templates
          </Link>
        </div>

        <Image src="/site/stickers/envelope.webp" alt="" width={150} height={120} className={`${s.sticker} ${h.stickerEnvelope}`} priority />
        <Image src="/site/stickers/popper.webp" alt="" width={120} height={170} className={`${s.sticker} ${h.stickerPopper}`} style={{ '--delay': '-2.4s' } as React.CSSProperties} />
        <span className={`${s.floatPill} ${h.pillLeft}`} aria-hidden="true">
          <span className={`${s.avatarDot} bg-mint`}>
            <MessageCircle />
          </span>
          Sent on WhatsApp
        </span>
        <span className={`${s.floatPill} ${h.pillRight}`} aria-hidden="true" key={lastReply}>
          <span className={h.avatarStack}>
            <span className={`${s.avatarDot} bg-blush`}>DL</span>
            <span className={`${s.avatarDot} bg-sky`}>BS</span>
            <span className={`${s.avatarDot} bg-butter`}>RM</span>
          </span>
          {lastReply}
        </span>
      </div>

      <div
        className={h.stage}
        role="region"
        aria-roledescription="carousel"
        aria-label="Sample invitations"
        onMouseEnter={() => (motion.current.hover = true)}
        onMouseLeave={() => (motion.current.hover = false)}
        onFocus={() => (motion.current.hover = true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) motion.current.hover = false;
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') go(1);
          if (event.key === 'ArrowLeft') go(-1);
        }}
      >
        <div
          ref={arcRef}
          className={h.arc}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          {CARDS.map((entry, index) => {
            const answered = answers[index];
            return (
              <div
                key={entry.names}
                ref={(el) => {
                  cardRefs.current[index] = el;
                }}
                data-card={index}
                className={h.slot}
                style={{ '--k': Math.min(index, CARDS.length - index) } as React.CSSProperties}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${CARDS.length}: ${entry.names}`}
                aria-hidden={index !== active}
              >
                <InviteCard data={entry} priority={index < 2} sizes="(min-width: 1024px) 250px, 160px" className={h.card}>
                  <span className={h.cardTag}>
                    <span className={h.dot} aria-hidden="true" />
                    {entry.going + (answered === 'yes' ? 1 : 0)} {entry.tag}
                  </span>
                  {answered ? (
                    <span className={h.stamp} data-answer={answered} key={answered}>
                      {ANSWERS.find((a) => a.id === answered)!.stamp}
                    </span>
                  ) : null}
                </InviteCard>
              </div>
            );
          })}
        </div>

        <div className={h.reply}>
          <div className={h.replyBar}>
            <p className={h.replyQuestion} id="reply-question">
              {chosen ? (
                <span className={h.saved} role="status">
                  <Check aria-hidden="true" /> Saved. That’s all a guest has to do.
                </span>
              ) : (
                <>
                  Coming to <strong>{card.question}</strong>?
                </>
              )}
            </p>
            <div className={h.replyButtons} role="group" aria-labelledby="reply-question">
              {ANSWERS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={s.chip}
                  aria-pressed={chosen === option.id}
                  onClick={() => answer(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <div className={h.controls}>
            <button type="button" className={s.iconBtn} onClick={() => go(-1)} aria-label="Previous invitation">
              <ChevronLeft aria-hidden="true" />
            </button>
            <button
              type="button"
              className={s.iconBtn}
              onClick={() => setPlaying((value) => !value)}
              aria-label={playing ? 'Pause the carousel' : 'Play the carousel'}
              aria-pressed={!playing}
            >
              {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            </button>
            <button type="button" className={s.iconBtn} onClick={() => go(1)} aria-label="Next invitation">
              <ChevronRight aria-hidden="true" />
            </button>
          </div>
          <Note arrow="up-right" arrowFirst className={h.sampleNote}>
            sample invitations, every name made up
          </Note>
        </div>
      </div>
    </section>
  );
}

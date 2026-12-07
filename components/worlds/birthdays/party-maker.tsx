'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useId, useState } from 'react';
import { ArrowRight, Minus, Plus } from 'lucide-react';
import { SectionHead } from '@/components/site/marks';
import s from '@/components/site/site.module.css';
import st from '../shared/stories.module.css';

const TINTS = [
  { id: 'peach', label: 'Peach', bg: 'bg-peach' },
  { id: 'mint', label: 'Mint', bg: 'bg-mint' },
  { id: 'sky', label: 'Sky', bg: 'bg-sky' },
  { id: 'butter', label: 'Butter', bg: 'bg-butter' },
  { id: 'blush', label: 'Blush', bg: 'bg-blush' },
] as const;

type Tint = (typeof TINTS)[number]['id'];

const MIN_AGE = 1;
const MAX_AGE = 99;

/**
 * The birthday world's live thing: type a name, step the age, pick a colour, and the card in the middle of the party
 * follows along. Its button carries the same details into sign-up, so nothing typed here is wasted.
 */
export function PartyMaker() {
  const id = useId();
  const [name, setName] = useState('Raka');
  const [age, setAge] = useState(7);
  const [tint, setTint] = useState<Tint>('peach');
  const shown = name.trim() || 'Your star';
  const title = `${shown} turns ${age}`;

  const onSwatchKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = TINTS.findIndex((entry) => entry.id === tint);
    const next = TINTS[(index + step + TINTS.length) % TINTS.length];
    setTint(next.id);
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-tint="${next.id}"]`)?.focus();
  };

  return (
    <section className={`${s.section} ${s.wrap}`} aria-labelledby="maker-title">
      <div className={`${st.maker} ${s.settle}`}>
        <div className={st.makerForm}>
          <SectionHead id="maker-title" title="Make it theirs" lead="Type a name, pick the age, try a colour. The card keeps up." />
          <div>
            <label className={st.label} htmlFor={`${id}-name`}>
              Whose party is it?
            </label>
            <input
              id={`${id}-name`}
              className={st.input}
              value={name}
              maxLength={24}
              autoComplete="off"
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div>
            <span className={st.label} id={`${id}-age`}>
              Turning
            </span>
            <div className={st.stepper} role="group" aria-labelledby={`${id}-age`}>
              <button type="button" onClick={() => setAge((n) => Math.max(MIN_AGE, n - 1))} disabled={age <= MIN_AGE} aria-label="One year younger">
                <Minus aria-hidden="true" />
              </button>
              <output aria-live="polite">{age}</output>
              <button type="button" onClick={() => setAge((n) => Math.min(MAX_AGE, n + 1))} disabled={age >= MAX_AGE} aria-label="One year older">
                <Plus aria-hidden="true" />
              </button>
            </div>
          </div>
          <div>
            <span className={st.label} id={`${id}-tint`}>
              Colour
            </span>
            <div className={st.swatches} role="radiogroup" aria-labelledby={`${id}-tint`} onKeyDown={onSwatchKey}>
              {TINTS.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  role="radio"
                  data-tint={entry.id}
                  aria-checked={tint === entry.id}
                  aria-label={entry.label}
                  tabIndex={tint === entry.id ? 0 : -1}
                  className={`${st.swatch} ${entry.bg}`}
                  onClick={() => setTint(entry.id)}
                />
              ))}
            </div>
          </div>
          <Link href={`/sign-up?event=birthday&name=${encodeURIComponent(title)}`} className={`${s.btn} ${s.btnLg} self-start`}>
            Start with this card <ArrowRight aria-hidden="true" />
          </Link>
        </div>

        <div className={st.makerStage} style={{ '--tile': `var(--${tint})` } as React.CSSProperties} aria-label={`Preview: ${title}`} role="img">
          <Image src="/site/stickers/party-hat.webp" alt="" width={120} height={180} className={st.makerHat} />
          <div className={st.makerCard} aria-hidden="true">
            <span key={age} className={`${st.balloon} ${st.balloonPop}`}>
              {age}
            </span>
            <span className={st.makerKicker}>You’re invited!</span>
            <span className={st.makerName}>{title}</span>
            <span className={st.makerWhen}>Sunday, 3 pm, Taman Bungkul</span>
            <span className={st.makerChips}>
              <span>I’m in</span>
              <span>Can’t make it</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

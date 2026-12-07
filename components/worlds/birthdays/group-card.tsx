'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import r from '../shared/reply.module.css';

type Signature = { id: number; text: string; from: string; tone: number; tilt: number };

const SAMPLE: Signature[] = [
  { id: 1, text: 'Happy 7th, Raka! Save me the blue cupcake.', from: 'Dio', tone: 0, tilt: -3 },
  { id: 2, text: 'Seven is the best age. Have the best day!', from: 'Tante Mira', tone: 1, tilt: 2 },
  { id: 3, text: 'Selamat ulang tahun, jagoan!', from: 'Om Bayu', tone: 2, tilt: -1.5 },
  { id: 4, text: 'See you at the bouncy castle!!', from: 'Kayla & Nino', tone: 1, tilt: 3 },
];
const TILTS = [-2.5, 2, -1, 3, -3, 1.5];
const SHOWN = 7;

/**
 * The card the whole class signs, as a digital group card: the cover on one side, messages in the guests' own words on
 * the other, each landing at its own slant. Signing adds yours on the spot. A sample: nothing leaves the page.
 */
export function BirthdayGroupCard() {
  const [signatures, setSignatures] = useState<Signature[]>(SAMPLE);
  const [text, setText] = useState('');
  const [from, setFrom] = useState('');
  const [error, setError] = useState('');
  const next = useRef(SAMPLE.length + 1);

  const sign = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!text.trim() || !from.trim()) return setError('Write a message and sign your name.');
    const id = next.current++;
    setSignatures((current) =>
      [...current, { id, text: text.trim(), from: from.trim(), tone: id % 3, tilt: TILTS[id % TILTS.length] }].slice(-SHOWN),
    );
    setText('');
    setError('');
  };

  return (
    <div className={r.gcWrap}>
      <div className={r.gcCard}>
        <div className={r.gcCover}>
          <Image src="/site/covers/birthday.webp" alt="" fill sizes="(min-width: 640px) 260px, 90vw" />
          <p className={r.gcHello}>Happy 7th, Raka!</p>
        </div>
        <ul className={r.gcInside} aria-label="Messages on Raka’s card" aria-live="polite">
          {signatures.map((signature) => (
            <li
              key={signature.id}
              className={r.gcSig}
              data-tone={signature.tone}
              style={{ '--tilt': `${signature.tilt}deg` } as React.CSSProperties}
            >
              <p>{signature.text}</p>
              <span>{signature.from}</span>
            </li>
          ))}
        </ul>
      </div>
      <form className={r.gcForm} onSubmit={sign} noValidate>
        <label className={r.label}>
          Your message
          <input className={r.input} value={text} onChange={(event) => setText(event.target.value)} maxLength={80} placeholder="Happy birthday, Raka!" />
        </label>
        <label className={r.label}>
          Signed
          <input className={r.input} value={from} onChange={(event) => setFrom(event.target.value)} maxLength={24} placeholder="Your name" autoComplete="given-name" />
        </label>
        <button type="submit" className={`${r.bdSend} ${r.gcSign}`}>
          Sign the card
        </button>
        {error ? (
          <p className={`${r.error} ${r.gcError}`} role="alert">
            {error}
          </p>
        ) : null}
      </form>
    </div>
  );
}

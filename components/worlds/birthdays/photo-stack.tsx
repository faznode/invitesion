'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import d from '../shared/details.module.css';

const PHOTOS = [
  { src: '/site/worlds/party-candles.webp', alt: 'A boy blowing out the candles on a chocolate cake while friends cheer', caption: 'Seven candles, one breath' },
  { src: '/site/worlds/party-race.webp', alt: 'Children mid-jump in a sack race on the grass', caption: 'Sack race, nobody won' },
  { src: '/site/worlds/party-table.webp', alt: 'A picnic table with tumpeng, snacks, juice boxes and balloons', caption: 'Tumpeng by Mama' },
  { src: '/site/worlds/party-gift.webp', alt: 'A grandmother handing a wrapped present to the birthday boy', caption: 'Uti’s present, saved for last' },
] as const;

const TILT = ['-3deg', '4deg', '-6deg', '7deg'] as const;
const LEAVE_MS = 380;

/**
 * The photos from the party, the morning after, as a stack of prints on the table: the top one slides off and tucks
 * itself back underneath. A different gesture from the wedding rail on purpose; a birthday is a pile, not an album.
 */
export function BirthdayPhotoStack() {
  const [order, setOrder] = useState<number[]>(() => PHOTOS.map((_, index) => index));
  const [leaving, setLeaving] = useState<number | null>(null);
  const timer = useRef<number | null>(null);
  const pressX = useRef<number | null>(null);
  const top = order[0];

  // A sideways swipe or a plain tap both deal the next print; a small drag in between is treated as indecision.
  const release = (clientX: number) => {
    if (pressX.current === null) return;
    const travel = Math.abs(clientX - pressX.current);
    pressX.current = null;
    if (travel > 40 || travel < 6) next();
  };

  const next = () => {
    if (leaving !== null) return;
    const cycle = () => setOrder(([first, ...rest]) => [...rest, first]);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return cycle();
    setLeaving(top);
    timer.current = window.setTimeout(() => {
      cycle();
      setLeaving(null);
    }, LEAVE_MS);
  };

  return (
    <div className={d.stackWrap}>
      <div
        className={d.stack}
        onPointerDown={(event) => (pressX.current = event.clientX)}
        onPointerUp={(event) => release(event.clientX)}
        onPointerCancel={() => (pressX.current = null)}
      >
        {PHOTOS.map((photo, index) => {
          const depth = order.indexOf(index);
          return (
            <figure
              key={photo.src}
              className={d.print}
              aria-hidden={depth !== 0}
              data-leaving={leaving === index || undefined}
              style={{ zIndex: PHOTOS.length - depth, '--r': TILT[depth], '--d': depth } as React.CSSProperties}
            >
              <div className={d.printPhoto}>
                <Image src={photo.src} alt={depth === 0 ? photo.alt : ''} fill sizes="(min-width: 760px) 340px, 76vw" />
              </div>
              <figcaption>{photo.caption}</figcaption>
            </figure>
          );
        })}
      </div>
      <div className={d.stackBar}>
        <p aria-live="polite">
          <span className="sr-only">{PHOTOS[top].caption}. </span>
          Photo {top + 1} of {PHOTOS.length}
        </p>
        <button type="button" className={d.stackBtn} onClick={next}>
          Next photo <ArrowRight aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

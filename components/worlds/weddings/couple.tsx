'use client';

import Image from 'next/image';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import d from '../shared/details.module.css';

const PEOPLE = [
  {
    role: 'Mempelai wanita',
    name: 'Sari Ayuningtyas',
    parents: 'Putri kedua dari Bapak Agus Setiawan & Ibu Ratna Dewi',
    photo: '/site/worlds/wedding-sari.webp',
    alt: 'Sari in a white kebaya and a gold Sundanese siger crown',
  },
  {
    role: 'Mempelai pria',
    name: 'Raka Aditya Nugraha',
    parents: 'Putra pertama dari Bapak Bambang Nugraha & Ibu Wulan Sari',
    photo: '/site/worlds/wedding-raka.webp',
    alt: 'Raka in a white beskap and a batik headcloth',
  },
] as const;

const SHOTS = [
  { src: '/site/worlds/wedding-gallery-1.webp', alt: 'Sari and Raka walking hand in hand through a misty tea plantation', caption: 'Ciwidey, the morning he asked' },
  { src: '/site/worlds/wedding-gallery-2.webp', alt: 'Two hands exchanging rings over batik cloth and jasmine', caption: 'Lamaran, with both families' },
  { src: '/site/worlds/wedding-gallery-3.webp', alt: 'Sari and Raka laughing on old stone steps in Bandung', caption: 'Braga, every Sunday since 2021' },
] as const;

/**
 * Mempelai and galeri, in the order Indonesian wedding invitations keep: the bride and groom in arches with their
 * parents' names, then the photos on a rail that snaps one picture at a time, by swipe, arrow keys or the buttons.
 */
export function WeddingCouple() {
  const strip = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const [rail, setRail] = useState({ start: true, end: false, size: 1, offset: 0 });

  const step = (el: HTMLDivElement) => {
    const first = el.firstElementChild as HTMLElement | null;
    const gap = Number.parseFloat(getComputedStyle(el).columnGap) || 0;
    return first ? first.offsetWidth + gap : el.clientWidth;
  };

  // The bar mirrors the visible share of the rail, so it stays truthful however many photos fit on screen.
  const sync = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = strip.current;
      if (!el) return;
      setRail({
        start: el.scrollLeft <= 2,
        end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2,
        size: el.clientWidth / el.scrollWidth,
        offset: el.scrollLeft / el.scrollWidth,
      });
    });
  }, []);

  useEffect(() => {
    sync();
    window.addEventListener('resize', sync);
    return () => {
      window.removeEventListener('resize', sync);
      cancelAnimationFrame(frame.current);
    };
  }, [sync]);

  const go = (direction: 1 | -1) => {
    const el = strip.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: direction * step(el), behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <div className={d.couple}>
      <div className={d.pair}>
        {PEOPLE.map((person, i) => (
          <Fragment key={person.name}>
            {i === 1 ? (
              <span className={d.amp} aria-hidden="true">
                &amp;
              </span>
            ) : null}
            <figure className={d.person}>
              <div className={d.arch}>
                <Image src={person.photo} alt={person.alt} fill sizes="(min-width: 760px) 280px, 72vw" />
              </div>
              <figcaption>
                <span className={d.personRole}>{person.role}</span>
                <span className={d.personName}>{person.name}</span>
                <span className={d.personParents}>{person.parents}</span>
              </figcaption>
            </figure>
          </Fragment>
        ))}
      </div>

      <div className={d.gallery}>
        <div className={d.galleryHead}>
          <h3>Galeri</h3>
          {rail.size < 0.995 ? (
            <div className={d.galleryNav}>
              <button type="button" className={d.navBtn} onClick={() => go(-1)} disabled={rail.start} aria-label="Previous photo">
                <ChevronLeft aria-hidden="true" />
              </button>
              <button type="button" className={d.navBtn} onClick={() => go(1)} disabled={rail.end} aria-label="Next photo">
                <ChevronRight aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>
        <div ref={strip} className={d.strip} onScroll={sync} tabIndex={0} role="region" aria-label="Wedding photos, scroll sideways">
          {SHOTS.map((shot) => (
            <figure key={shot.src} className={d.shot}>
              <Image src={shot.src} alt={shot.alt} fill sizes="(min-width: 900px) 520px, 80vw" />
              <figcaption>{shot.caption}</figcaption>
            </figure>
          ))}
        </div>
        <span className={d.galleryBar} aria-hidden="true">
          <span style={{ width: `${rail.size * 100}%`, left: `${rail.offset * 100}%` }} />
        </span>
      </div>
    </div>
  );
}

'use client';

import { useEffect, useRef } from 'react';

/**
 * Colour by chapter. Without script every chapter sits on its own ground; with it, the chapters let go of their
 * backgrounds and the whole section takes the ground of whichever chapter crosses the middle of the screen, easing from
 * one occasion's colour to the next as the visitor scrolls.
 */
export function ChapterGround() {
  const anchor = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const section = anchor.current?.closest<HTMLElement>('[data-chapters]');
    if (!section || !('IntersectionObserver' in window)) return;
    const chapters = Array.from(section.querySelectorAll<HTMLElement>('[data-chapter]'));
    section.setAttribute('data-live', '');
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const ground = getComputedStyle(entry.target).getPropertyValue('--world-ground').trim();
          if (ground) section.style.setProperty('--chapter-ground', ground);
          for (const chapter of chapters) chapter.toggleAttribute('data-current', chapter === entry.target);
        }
      },
      { rootMargin: '-48% 0px -48% 0px' },
    );
    chapters.forEach((chapter) => observer.observe(chapter));
    return () => {
      observer.disconnect();
      section.removeAttribute('data-live');
    };
  }, []);
  return <span ref={anchor} hidden />;
}

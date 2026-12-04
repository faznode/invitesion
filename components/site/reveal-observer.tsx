'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/**
 * One observer for the whole page: every `[data-reveal]` element gets `data-in` the first time it enters the viewport,
 * and CSS does the rest (`.reveal` in site.module.css). Content is visible by default: the hidden start state only
 * applies with scripting enabled and motion allowed, and a CSS failsafe reveals it anyway if this never runs.
 */
export function RevealObserver() {
  const pathname = usePathname();
  useEffect(() => {
    const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]:not([data-in])'));
    if (!('IntersectionObserver' in window)) {
      targets.forEach((el) => el.setAttribute('data-in', ''));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute('data-in', '');
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [pathname]);
  return null;
}

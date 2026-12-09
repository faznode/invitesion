'use client';

import Lenis from 'lenis';
import { useEffect } from 'react';

/**
 * Inertial scrolling for the public site (mounted by the site shell only, so guest invitations keep native scrolling).
 *
 * - Off for anyone who prefers reduced motion, and switched off live if that preference changes.
 * - Pauses while a modal drawer has locked the page (it sets `overflow: hidden` on <body>).
 * - In-page anchors glide and land below the sticky header; a click that navigates away stops any glide first.
 * - Anything marked `data-lenis-prevent` or inside a dialog scrolls natively (menus, sheets, the catalog's rows).
 */
export function SmoothScroll() {
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let lenis: Lenis | null = null;
    let lock: MutationObserver | null = null;

    const start = () => {
      if (lenis || reduced.matches) return;
      const instance = new Lenis({
        autoRaf: true,
        lerp: 0.11,
        anchors: { offset: -96 },
        stopInertiaOnNavigate: true,
        prevent: (node) => Boolean(node.closest('[data-lenis-prevent], [role="dialog"]')),
      });
      lenis = instance;
      lock = new MutationObserver(() => {
        if (document.body.style.overflow === 'hidden') instance.stop();
        else instance.start();
      });
      lock.observe(document.body, { attributes: true, attributeFilter: ['style'] });
    };
    const stop = () => {
      lock?.disconnect();
      lock = null;
      lenis?.destroy();
      lenis = null;
    };
    const onPreference = () => (reduced.matches ? stop() : start());

    start();
    reduced.addEventListener('change', onPreference);
    return () => {
      reduced.removeEventListener('change', onPreference);
      stop();
    };
  }, []);
  return null;
}

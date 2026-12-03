'use client';

import { useEffect, useRef } from 'react';
import type { AmbientScene } from '@/lib/catalog/dna';
import a from './ambient.module.css';
import { PAINTERS } from './registry';
import { subscribe } from './ticker';
import type { AmbientLayout, Painter, PainterFactory, PointerState } from './types';

type AmbientProps = {
  scene: AmbientScene;
  colors: readonly string[];
  layout?: AmbientLayout;
  seed?: number;
  density?: number;
  variant?: string;
  className?: string;
};

/**
 * Painters still accept a pointer, but a living layer is a moving backdrop, not a toy: the cursor never reaches it, so
 * hovering or tapping a hero leaves the scene exactly as it would play on its own, like footage behind the words.
 */
const NO_POINTER: PointerState = Object.freeze({ x: -1e5, y: -1e5, vx: 0, vy: 0, inside: false });

/**
 * A living layer: a procedural scene painted on a canvas that fills its positioned parent, behind the content.
 *
 * It costs nothing until it is on screen. It grows from nothing the first time it is seen (the scene's clock only runs
 * while it is visible and the tab is in front), then loops on its own clock, independent of the cursor, and draws one
 * finished still frame for visitors who prefer reduced motion or are saving data. The flat field colour underneath is
 * the whole picture without script.
 */
export function Ambient({ scene, colors, layout = 'frame', seed = 1, density = 1, variant, className = '' }: AmbientProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const palette = colors.join(',');

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const list = palette.split(',');
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || Boolean(connection?.saveData);

    let factory: PainterFactory | null = null;
    let painter: Painter | null = null;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let clock = 0;
    let last = 0;
    let onScreen = false;
    let stop: (() => void) | null = null;
    let pending = 0;
    let disposed = false;

    const paint = (t: number, dt: number) => {
      if (!painter) return;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.globalAlpha = 1;
      context.globalCompositeOperation = 'source-over';
      context.clearRect(0, 0, canvas.width, canvas.height);
      painter.draw(context, { t, dt, pointer: NO_POINTER, energy: 0 });
      if (canvas.dataset.live !== 'true') canvas.dataset.live = 'true';
    };

    const build = () => {
      pending = 0;
      if (!factory || disposed) return;
      const rect = canvas.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (w < 2 || h < 2) return;
      // Large fields render a little under full density; nobody can tell petals at 1.5× from 2×, but the GPU can.
      const ratio = Math.min(window.devicePixelRatio || 1, w * h > 1_100_000 ? 1.5 : 2);
      if (painter && w === width && h === height && ratio === dpr) return;
      width = w;
      height = h;
      dpr = ratio;
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      painter = factory({ width: w, height: h, dpr: ratio, colors: list, seed, layout, density, variant });
      // Draw straight away, so a resize never flashes an empty field; a still scene is drawn finished.
      paint(still ? painter.settle : clock, 0);
      sync();
    };
    const schedule = () => {
      if (!pending) pending = requestAnimationFrame(build);
    };

    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      clock += dt;
      paint(clock, dt);
    };

    function sync() {
      const run = !still && onScreen && document.visibilityState === 'visible' && painter !== null;
      if (run && !stop) {
        last = 0;
        stop = subscribe(tick);
      } else if (!run && stop) {
        stop();
        stop = null;
      }
    }

    const resize = new ResizeObserver(schedule);
    resize.observe(canvas);
    const visible = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        sync();
      },
      { rootMargin: '60px 0px' },
    );
    visible.observe(canvas);
    document.addEventListener('visibilitychange', sync);

    PAINTERS[scene]()
      .then((module) => {
        if (disposed) return;
        factory = module.default;
        build();
      })
      .catch(() => {
        // The flat field stays: a scene that fails to load is a missing ornament, never a broken page.
      });

    return () => {
      disposed = true;
      stop?.();
      if (pending) cancelAnimationFrame(pending);
      resize.disconnect();
      visible.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, [scene, palette, layout, seed, density, variant]);

  return <canvas ref={ref} className={`${a.canvas} ${className}`} data-scene={scene} aria-hidden="true" />;
}

'use client';

import { useEffect, useRef } from 'react';
import type { AmbientScene } from '@/lib/catalog/dna';
import a from './ambient.module.css';
import { clamp, damp } from './kit';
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

/** A press on one of these belongs to the page, never to the scene behind it. */
const INTERACTIVE = 'a, button, input, select, textarea, label, summary, dialog, [role="button"], [data-ui]';
const MAX_SPEED = 1600;

/**
 * A living layer: a procedural scene painted on a canvas that fills its positioned parent, behind the content.
 *
 * It costs nothing until it is on screen. It grows from nothing the first time it is seen (the scene's clock only runs
 * while it is visible and the tab is in front), follows the pointer as a light breeze, answers a tap on the empty field,
 * and draws one finished still frame for visitors who prefer reduced motion or are saving data. The flat field colour
 * underneath is the whole picture without script.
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
    let energy = 0;
    let onScreen = false;
    let stop: (() => void) | null = null;
    let pending = 0;
    let disposed = false;
    const client = { x: -1e5, y: -1e5 };
    const pointer: PointerState = { x: -1e5, y: -1e5, vx: 0, vy: 0, inside: false };

    const paint = (t: number, dt: number) => {
      if (!painter) return;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.globalAlpha = 1;
      context.globalCompositeOperation = 'source-over';
      context.clearRect(0, 0, canvas.width, canvas.height);
      painter.draw(context, { t, dt, pointer, energy });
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
      const rect = canvas.getBoundingClientRect();
      const x = client.x - rect.left;
      const y = client.y - rect.top;
      const inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
      if (inside && pointer.inside) {
        pointer.vx = damp(pointer.vx, clamp((x - pointer.x) / dt, -MAX_SPEED, MAX_SPEED), 12, dt);
        pointer.vy = damp(pointer.vy, clamp((y - pointer.y) / dt, -MAX_SPEED, MAX_SPEED), 12, dt);
      } else {
        pointer.vx = damp(pointer.vx, 0, 5, dt);
        pointer.vy = damp(pointer.vy, 0, 5, dt);
      }
      pointer.x = x;
      pointer.y = y;
      pointer.inside = inside;
      energy = damp(energy, inside ? 1 : 0, 2.5, dt);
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

    const onMove = (event: PointerEvent) => {
      client.x = event.clientX;
      client.y = event.clientY;
    };
    const onLeave = () => {
      client.x = -1e5;
      client.y = -1e5;
    };
    const onDown = (event: PointerEvent) => {
      if (!painter?.poke || still) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest(INTERACTIVE)) return;
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (x >= 0 && y >= 0 && x <= rect.width && y <= rect.height) painter.poke(x, y);
    };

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
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);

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
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [scene, palette, layout, seed, density, variant]);

  return <canvas ref={ref} className={`${a.canvas} ${className}`} data-scene={scene} aria-hidden="true" />;
}

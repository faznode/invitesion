import type { AmbientLayout } from './types';

/* ── Numbers ───────────────────────────────────────────────────────────────────────────────────── */

export type Rng = () => number;

/** mulberry32: a small seeded generator, so a scene grows the same way on every visit and every resize. */
export function rng(seed: number): Rng {
  let t = seed >>> 0 || 1;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export const TAU = Math.PI * 2;
export const clamp = (value: number, lo = 0, hi = 1) => (value < lo ? lo : value > hi ? hi : value);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const between = (random: Rng, lo: number, hi: number) => lo + (hi - lo) * random();
export const pick = <T>(random: Rng, list: readonly T[]): T => list[Math.floor(random() * list.length) % list.length];
export const damp = (current: number, target: number, rate: number, dt: number) => current + (target - current) * (1 - Math.exp(-rate * dt));

/** 0 → 1 across [start, start + length]. */
export const progress = (t: number, start: number, length: number) => clamp((t - start) / length);
export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
export const easeOutQuart = (t: number) => 1 - (1 - t) ** 4;
export const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
/** Overshoots a little and settles, the way a petal or a balloon arrives. */
export const easeOutBack = (t: number, overshoot = 1.5) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + (overshoot + 1) * (t - 1) ** 3 + overshoot * (t - 1) ** 2);
export const smooth = (t: number) => t * t * (3 - 2 * t);

/** A slow, never-repeating sway in roughly [-1, 1]: three sines at frequencies that do not line up. */
export const wobble = (t: number, phase: number) => Math.sin(t + phase) * 0.55 + Math.sin(t * 1.73 + phase * 1.31) * 0.3 + Math.sin(t * 2.91 + phase * 0.71) * 0.15;

/* ── Colour ────────────────────────────────────────────────────────────────────────────────────── */

const parsed = new Map<string, [number, number, number]>();

export function rgbOf(hex: string): [number, number, number] {
  let value = parsed.get(hex);
  if (!value) {
    const n = Number.parseInt(hex.slice(1, 7), 16);
    value = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    parsed.set(hex, value);
  }
  return value;
}

export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = rgbOf(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

export function mixHex(a: string, b: string, t: number): string {
  const x = rgbOf(a);
  const y = rgbOf(b);
  return `#${[0, 1, 2]
    .map((i) =>
      Math.round(x[i] + (y[i] - x[i]) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/** Positive amounts lighten toward white, negative ones deepen toward a warm black. */
export const shade = (hex: string, amount: number) => (amount >= 0 ? mixHex(hex, '#ffffff', amount) : mixHex(hex, '#1a0d0a', -amount));

/* ── Sprites: shapes drawn once, then stamped many times with a transform ─────────────────────── */

export type Sprite = { image: HTMLCanvasElement; w: number; h: number; ax: number; ay: number };

/**
 * Draws a shape once into its own canvas at `scale` device pixels per CSS pixel. `w` × `h` is its size in CSS pixels,
 * `ax`/`ay` the anchor (0–1) it is stamped around: a petal turns about its base, a balloon about its knot.
 */
export function makeSprite(w: number, h: number, scale: number, draw: (context: CanvasRenderingContext2D) => void, ax = 0.5, ay = 0.5): Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(w * scale));
  canvas.height = Math.max(1, Math.ceil(h * scale));
  const context = canvas.getContext('2d');
  if (context) {
    context.scale(scale, scale);
    draw(context);
  }
  return { image: canvas, w, h, ax, ay };
}

/** Stamps a sprite at (x, y) CSS pixels, turned by `rotation` and scaled by `sx`/`sy` around its anchor. */
export function stamp(context: CanvasRenderingContext2D, sprite: Sprite, x: number, y: number, rotation: number, sx: number, sy: number, alpha: number, dpr: number) {
  if (alpha <= 0.004 || sx === 0 || sy === 0) return;
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  context.setTransform(dpr * cos * sx, dpr * sin * sx, -dpr * sin * sy, dpr * cos * sy, dpr * x, dpr * y);
  context.globalAlpha = alpha > 1 ? 1 : alpha;
  context.drawImage(sprite.image, -sprite.ax * sprite.w, -sprite.ay * sprite.h, sprite.w, sprite.h);
}

/** Back to plain CSS-pixel drawing after a run of stamps. */
export function base(context: CanvasRenderingContext2D, dpr: number) {
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  context.globalAlpha = 1;
}

/** A soft round glow or shadow, densest in the middle. */
export function discSprite(size: number, scale: number, color: string, strength = 1): Sprite {
  return makeSprite(size, size, scale, (c) => {
    const r = size / 2;
    const gradient = c.createRadialGradient(r, r, 0, r, r, r);
    gradient.addColorStop(0, rgba(color, strength));
    gradient.addColorStop(0.45, rgba(color, strength * 0.42));
    gradient.addColorStop(1, rgba(color, 0));
    c.fillStyle = gradient;
    c.fillRect(0, 0, size, size);
  });
}

/* ── Composition ───────────────────────────────────────────────────────────────────────────────── */

export type Anchor = { x: number; y: number; scale: number };

/**
 * Where a scene's big groups gather, most important first, as fractions of the field. Every layout keeps its words'
 * side clear and puts the weight in the corners, the way a florist frames a doorway rather than filling it.
 */
export function anchors(layout: AmbientLayout, w: number, h: number): Anchor[] {
  const at = (x: number, y: number, scale: number): Anchor => ({ x: x * w, y: y * h, scale });
  switch (layout) {
    case 'frame':
      return [at(0.035, 0.98, 1), at(0.965, 0.97, 1), at(0.015, 0.56, 0.7), at(0.985, 0.52, 0.72), at(0.07, 0.03, 0.5), at(0.93, 0.04, 0.5)];
    // The words and their controls fill the left half, down to the bottom edge: the small fourth group sits just right of
    // centre, under the object, never under a control.
    case 'split':
      return [at(0.97, 0.96, 1.05), at(0.94, 0.05, 0.78), at(0.99, 0.5, 0.66), at(0.53, 1.01, 0.5), at(0.56, 0.015, 0.46)];
    case 'tile':
      return [at(0.95, 0.97, 1), at(0.98, 0.13, 0.6), at(0.04, 1.02, 0.5), at(0.99, 0.56, 0.52)];
    case 'band':
      return [at(0.03, 0.9, 0.9), at(0.97, 0.15, 0.9), at(0.14, 1.02, 0.55), at(0.88, 1.02, 0.55)];
  }
}

/** Whether a point sits where the words are, so a scene can keep things that drift (petals, sparks) thin there. */
export function inClearing(layout: AmbientLayout, w: number, h: number, x: number, y: number): boolean {
  switch (layout) {
    case 'frame': {
      const dx = (x - w * 0.5) / (w * 0.33);
      const dy = (y - h * 0.47) / (h * 0.36);
      return dx * dx + dy * dy < 1;
    }
    case 'split':
      return x > w * 0.03 && x < w * 0.5 && y > h * 0.12 && y < h * 0.9;
    case 'tile':
      return x < w * 0.72 && y < h * 0.4;
    case 'band':
      return x > w * 0.2 && x < w * 0.8;
  }
}

/** A random point outside the clearing (or anywhere, after a few tries on a field that is mostly clearing). */
export function scatter(random: Rng, layout: AmbientLayout, w: number, h: number, margin = 0): { x: number; y: number } {
  for (let attempt = 0; attempt < 24; attempt++) {
    const x = between(random, margin, w - margin);
    const y = between(random, margin, h - margin);
    if (!inClearing(layout, w, h, x, y)) return { x, y };
  }
  return { x: between(random, margin, w - margin), y: between(random, margin, h - margin) };
}

/** The scene's unit: 1 at a 1100 px wide desktop field, smaller on phones and tiles so things keep their proportion. */
export const unitOf = (w: number, h: number) => clamp(Math.min(w, h * 1.5) / 1100, 0.42, 1.25);

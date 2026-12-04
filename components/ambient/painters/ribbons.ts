import { base, between, clamp, damp, discSprite, easeInOutSine, makeSprite, mixHex, progress, rgba, rng, scatter, shade, smooth, stamp, TAU, unitOf, type Sprite } from '../kit';
import type { AmbientLayout, PainterFactory } from '../types';

/**
 * Ribbons, the business world's living layer.
 *
 * Satin ribbons, the kind cut at a launch and pinned to a lanyard, unfurl across the field and keep flowing, turning
 * over as they go: the face toward the light is bright, the back is shadowed, and the twist is drawn segment by
 * segment so it reads as one continuous strip of cloth. A ribbon bows toward a pointer that comes near. Small sparks
 * glint on the cobalt and two pools of light drift slowly, like a stage being lit.
 *
 * colors: satin white, gold, sky, navy, sparkle
 */

type Ribbon = {
  y: number;
  from: number;
  to: number;
  slope: number;
  amp: number;
  k: number;
  speed: number;
  phase: number;
  twistK: number;
  twistSpeed: number;
  twistPhase: number;
  width: number;
  front: string[];
  back: string[];
  delay: number;
};
type Glint = { x: number; y: number; size: number; period: number; phase: number; gold: boolean };

const LEVELS = 28;

function ramp(color: string, dark: number, light: number): string[] {
  const low = shade(color, -dark);
  const high = shade(color, light);
  return Array.from({ length: LEVELS }, (_, i) => mixHex(low, high, i / (LEVELS - 1)));
}

function glintSprite(color: string, scale: number): Sprite {
  const size = 32;
  return makeSprite(size, size, scale, (c) => {
    const r = size / 2;
    const halo = c.createRadialGradient(r, r, 0, r, r, r);
    halo.addColorStop(0, rgba(color, 0.6));
    halo.addColorStop(0.3, rgba(color, 0.14));
    halo.addColorStop(1, rgba(color, 0));
    c.fillStyle = halo;
    c.fillRect(0, 0, size, size);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(r, r - r * 0.9);
    c.quadraticCurveTo(r + 1.4, r - 1.4, r + r * 0.9, r);
    c.quadraticCurveTo(r + 1.4, r + 1.4, r, r + r * 0.9);
    c.quadraticCurveTo(r - 1.4, r + 1.4, r - r * 0.9, r);
    c.quadraticCurveTo(r - 1.4, r - 1.4, r, r - r * 0.9);
    c.fill();
  });
}

/** Where each ribbon runs, per layout: along the top and bottom of a centred hero, through the right half of a split. */
function courses(layout: AmbientLayout): { y: number; from: number; to: number; slope: number }[] {
  switch (layout) {
    case 'frame':
      return [
        { y: 0.12, from: -0.1, to: 1.1, slope: 0.05 },
        { y: 0.9, from: -0.1, to: 1.1, slope: -0.06 },
        { y: 0.82, from: -0.1, to: 0.45, slope: 0.18 },
        { y: 0.2, from: 0.55, to: 1.1, slope: 0.2 },
      ];
    // Over the words only along the very top; everything else runs through the right half, where the object stands.
    case 'split':
      return [
        { y: 0.045, from: -0.1, to: 1.1, slope: 0.05 },
        { y: 0.93, from: 0.44, to: 1.1, slope: -0.12 },
        { y: 0.5, from: 0.52, to: 1.1, slope: -0.35 },
        { y: 0.64, from: 0.58, to: 1.1, slope: 0.28 },
      ];
    case 'tile':
      return [
        { y: 0.78, from: -0.15, to: 1.15, slope: -0.25 },
        { y: 0.94, from: 0.2, to: 1.15, slope: -0.1 },
      ];
    case 'band':
      return [
        { y: 0.12, from: -0.1, to: 1.1, slope: 0.04 },
        { y: 0.9, from: -0.1, to: 1.1, slope: -0.05 },
      ];
  }
}

const ribbons: PainterFactory = ({ width: w, height: h, colors, seed, layout, dpr, density }) => {
  const [satin, gold, sky, navy, spark] = colors;
  const random = rng(seed * 3571 + 11);
  const u = unitOf(w, h);
  const scale = Math.min(dpr * 1.2, 3);
  const faces = [satin, gold, sky, satin];
  const glintWhite = glintSprite(spark, scale);
  const glintGold = glintSprite(gold, scale);
  const pool = discSprite(400, 1, mixHex(sky, spark, 0.5), 0.5);

  const strips: Ribbon[] = courses(layout).map((course, index) => {
    const color = faces[index % faces.length];
    return {
      y: course.y * h,
      from: course.from * w,
      to: course.to * w,
      slope: course.slope * (h / w),
      amp: between(random, 18, 42) * u,
      k: (TAU / between(random, 520, 820)) / u,
      speed: between(random, 0.35, 0.6) * (index % 2 ? -1 : 1),
      phase: random() * TAU,
      twistK: (TAU / between(random, 260, 420)) / u,
      twistSpeed: between(random, 0.5, 0.9),
      twistPhase: random() * TAU,
      width: between(random, 26, 40) * u * (layout === 'tile' ? 0.85 : 1),
      front: ramp(color, 0.32, 0.12),
      back: ramp(mixHex(color, navy, 0.35), 0.4, 0.05),
      delay: 0.2 + index * 0.35,
    };
  });

  const glints: Glint[] = [];
  const glintCount = Math.round(clamp(((w * h) / (1100 * 700)) * 22 * density, 6, 28));
  for (let i = 0; i < glintCount; i++) {
    const at = scatter(random, layout, w, h, 12);
    glints.push({ x: at.x, y: at.y, size: between(random, 0.5, 1.1) * u, period: between(random, 2.2, 4.8), phase: random() * TAU, gold: random() < 0.35 });
  }

  const samples = Math.max(40, Math.round(w / (12 * u)));
  const xs = new Float32Array(samples + 1);
  const ys = new Float32Array(samples + 1);
  const cs = new Float32Array(samples + 1);
  let pull = 0;

  return {
    settle: 4,
    draw(context, { t, dt, pointer, energy }) {
      pull = damp(pull, pointer.inside ? 1 : 0, 3, dt || 1);

      // Light pools drifting across the field.
      context.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 2; i++) {
        const x = w * (0.5 + Math.sin(t * 0.07 + i * 2.4) * 0.42);
        const y = h * (0.45 + Math.sin(t * 0.05 + i * 1.7) * 0.3);
        stamp(context, pool, x, y, 0, (w * 0.9) / pool.w, (w * 0.9) / pool.h, 0.22 + energy * 0.06, dpr);
      }
      context.globalCompositeOperation = 'source-over';

      base(context, dpr);
      for (const strip of strips) {
        const reach = strip.from + (strip.to - strip.from) * easeInOutSine(progress(t, strip.delay, 2.6));
        if (reach <= strip.from) continue;
        for (let i = 0; i <= samples; i++) {
          const x = strip.from + ((strip.to - strip.from) * i) / samples;
          let y = strip.y + strip.slope * (x - w / 2) + Math.sin(strip.k * x + strip.speed * t + strip.phase) * strip.amp + Math.sin(strip.k * 2.3 * x - strip.speed * 0.7 * t + strip.phase * 1.7) * strip.amp * 0.35;
          if (pull > 0.01) {
            const dx = x - pointer.x;
            const near = Math.exp(-(dx * dx) / (2 * (150 * u) ** 2)) * clamp(1 - Math.abs(pointer.y - y) / (240 * u));
            y += (pointer.y - y) * 0.16 * near * pull;
          }
          xs[i] = x;
          ys[i] = y;
          cs[i] = Math.cos(strip.twistK * x + strip.twistSpeed * t + strip.twistPhase);
        }
        for (let i = 0; i < samples; i++) {
          if (xs[i] > reach) break;
          const dx = xs[i + 1] - xs[i];
          const dy = ys[i + 1] - ys[i];
          const length = Math.hypot(dx, dy) || 1;
          const nx = -dy / length;
          const ny = dx / length;
          // The leading end tapers as the ribbon unfurls, so it never ends on a blunt cut.
          const tip = smooth(clamp((reach - xs[i]) / (60 * u)));
          const c0 = cs[i];
          const c1 = cs[i + 1];
          const w0 = (strip.width / 2) * (0.1 + 0.9 * Math.abs(c0)) * tip;
          const w1 = (strip.width / 2) * (0.1 + 0.9 * Math.abs(c1)) * tip;
          const face = c0 + c1 >= 0 ? strip.front : strip.back;
          const level = Math.min(LEVELS - 1, Math.round(((Math.abs(c0) + Math.abs(c1)) / 2) * (LEVELS - 1)));
          // Each segment reaches a pixel into the next, so anti-aliased edges never leave a seam between them.
          const ox = (dx / length) * 0.9;
          const oy = (dy / length) * 0.9;
          context.fillStyle = face[level];
          context.beginPath();
          context.moveTo(xs[i] + nx * w0, ys[i] + ny * w0);
          context.lineTo(xs[i + 1] + ox + nx * w1, ys[i + 1] + oy + ny * w1);
          context.lineTo(xs[i + 1] + ox - nx * w1, ys[i + 1] + oy - ny * w1);
          context.lineTo(xs[i] - nx * w0, ys[i] - ny * w0);
          context.closePath();
          context.fill();
        }
      }

      // Glints.
      context.globalCompositeOperation = 'lighter';
      for (let i = 0; i < glints.length; i++) {
        const glint = glints[i];
        const pulse = Math.max(0, Math.sin((t / glint.period) * TAU + glint.phase)) ** 4;
        const appear = smooth(progress(t, 1 + i * 0.07, 1));
        if (pulse * appear < 0.02) continue;
        const sprite = glint.gold ? glintGold : glintWhite;
        const size = glint.size * (0.5 + pulse * 0.8);
        stamp(context, sprite, glint.x, glint.y, t * 0.4 + glint.phase, size, size, pulse * appear, dpr);
      }
      context.globalCompositeOperation = 'source-over';
      base(context, dpr);
    },
  };
};

export default ribbons;

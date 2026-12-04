import { anchors, base, between, clamp, damp, easeOutBack, easeOutCubic, inClearing, makeSprite, pick, progress, rgba, rng, scatter, shade, smooth, stamp, TAU, unitOf, wobble, type Sprite } from '../kit';
import type { PainterFactory } from '../types';

/**
 * Grove, the family world's living layer.
 *
 * Branches grow out of the corners, fork and fork again, put out leaves along the way and open small blossoms at their
 * tips: a family tree, drawn slowly. Butterflies wander between the branches and dandelion seeds rise on the warm air.
 * The pointer is a breeze: the twigs lean away from it and the seeds swirl.
 *
 * colors: deep leaf, leaf, young leaf, branch, cream blossom, peach blossom, butter
 */

type Twig = {
  parent: number;
  turn: number;
  length: number;
  width: number;
  depth: number;
  start: number;
  duration: number;
  phase: number;
  leaves: { s: number; side: number; size: number; tone: number }[];
  blossom: { tone: number; size: number } | null;
  /** Filled in every frame. */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  angle: number;
  grown: number;
};
type Root = { first: number };
type Butterfly = { x: number; y: number; rx: number; ry: number; fx: number; fy: number; phase: number; size: number; tone: number; delay: number };
type Seed = { x: number; period: number; offset: number; amp: number; freq: number; phase: number; size: number };

function leafSprite(color: string, scale: number): Sprite {
  const w = 30;
  const h = 44;
  return makeSprite(
    w,
    h,
    scale,
    (c) => {
      const mid = w / 2;
      c.beginPath();
      c.moveTo(mid, h);
      c.bezierCurveTo(w * 0.04, h * 0.7, w * 0.06, h * 0.08, mid, h * 0.02);
      c.bezierCurveTo(w * 0.94, h * 0.08, w * 0.96, h * 0.7, mid, h);
      const body = c.createLinearGradient(0, h, w, 0);
      body.addColorStop(0, shade(color, -0.22));
      body.addColorStop(0.55, color);
      body.addColorStop(1, shade(color, 0.22));
      c.fillStyle = body;
      c.fill();
      c.strokeStyle = rgba(shade(color, 0.45), 0.55);
      c.lineWidth = 0.9;
      c.beginPath();
      c.moveTo(mid, h * 0.98);
      c.quadraticCurveTo(mid - 1, h * 0.5, mid, h * 0.1);
      c.stroke();
    },
    0.5,
    1,
  );
}

function blossomSprite(petal: string, heart: string, scale: number): Sprite {
  const size = 34;
  return makeSprite(size, size, scale, (c) => {
    const r = size / 2;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU - Math.PI / 2;
      const px = r + Math.cos(a) * r * 0.46;
      const py = r + Math.sin(a) * r * 0.46;
      const g = c.createRadialGradient(r, r, r * 0.1, px, py, r * 0.56);
      g.addColorStop(0, shade(petal, -0.16));
      g.addColorStop(1, shade(petal, 0.12));
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(px, py, r * 0.42, r * 0.36, a, 0, TAU);
      c.fill();
    }
    c.fillStyle = heart;
    c.beginPath();
    c.arc(r, r, r * 0.2, 0, TAU);
    c.fill();
    c.fillStyle = shade(heart, -0.3);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      c.beginPath();
      c.arc(r + Math.cos(a) * r * 0.13, r + Math.sin(a) * r * 0.13, 0.9, 0, TAU);
      c.fill();
    }
  });
}

function wingSprite(color: string, scale: number): Sprite {
  const w = 22;
  const h = 30;
  return makeSprite(
    w,
    h,
    scale,
    (c) => {
      // One side of a butterfly: the fore wing above, the hind wing below, both springing from the body at x = 0.
      const g = c.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, shade(color, -0.3));
      g.addColorStop(0.5, color);
      g.addColorStop(1, shade(color, 0.25));
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(1, h * 0.48);
      c.bezierCurveTo(w * 0.2, 0, w * 1.0, -h * 0.02, w * 0.92, h * 0.3);
      c.quadraticCurveTo(w * 0.7, h * 0.46, 1, h * 0.5);
      c.fill();
      c.beginPath();
      c.moveTo(1, h * 0.52);
      c.bezierCurveTo(w * 0.7, h * 0.52, w * 0.82, h * 0.92, w * 0.46, h * 0.96);
      c.quadraticCurveTo(w * 0.16, h * 0.9, 1, h * 0.56);
      c.fill();
      c.fillStyle = rgba(shade(color, -0.45), 0.55);
      c.beginPath();
      c.arc(w * 0.66, h * 0.2, 1.8, 0, TAU);
      c.fill();
    },
    0,
    0.5,
  );
}

function seedSprite(color: string, scale: number): Sprite {
  const size = 20;
  return makeSprite(
    size,
    size,
    scale,
    (c) => {
      const cx = size / 2;
      const cy = size * 0.42;
      c.strokeStyle = rgba(color, 0.75);
      c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(cx, size * 0.96);
      c.stroke();
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI + (i / 8) * Math.PI;
        const ex = cx + Math.cos(a) * size * 0.36;
        const ey = cy + Math.sin(a) * size * 0.36;
        c.beginPath();
        c.moveTo(cx, cy);
        c.lineTo(ex, ey);
        c.stroke();
        c.fillStyle = rgba(color, 0.9);
        c.beginPath();
        c.arc(ex, ey, 0.9, 0, TAU);
        c.fill();
      }
    },
    0.5,
    0.95,
  );
}

const grove: PainterFactory = ({ width: w, height: h, colors, seed, layout, dpr, density }) => {
  const [deep, leaf, young, bark, cream, peach, butter] = colors;
  const random = rng(seed * 6007 + 3);
  const u = unitOf(w, h);
  const scale = Math.min(dpr * 1.3, 3);
  const leaves = [leafSprite(deep, scale), leafSprite(leaf, scale), leafSprite(young, scale)];
  const blossoms = [blossomSprite(cream, butter, scale), blossomSprite(peach, butter, scale)];
  const wings = [wingSprite(peach, scale), wingSprite(cream, scale), wingSprite(butter, scale)];
  const seedLook = seedSprite('#ffffff', scale);
  const small = layout === 'tile';
  const maxDepth = small ? 3 : 4;

  const twigs: Twig[] = [];
  const roots: Root[] = [];
  const spots = anchors(layout, w, h);
  const rootSpots = layout === 'frame' ? [0, 1, 4, 5] : [0, 1];

  const sprout = (parent: number, turn: number, length: number, width: number, depth: number, start: number) => {
    const duration = between(random, 0.75, 1.05) * (depth === 0 ? 1.3 : 1);
    const index = twigs.length;
    const twig: Twig = {
      parent,
      turn,
      length,
      width,
      depth,
      start,
      duration,
      phase: random() * TAU,
      leaves: [],
      blossom: null,
      x0: 0,
      y0: 0,
      x1: 0,
      y1: 0,
      angle: 0,
      grown: 0,
    };
    if (depth >= 1) {
      const count = 2 + Math.round(random() * 2);
      for (let i = 0; i < count; i++) twig.leaves.push({ s: 0.3 + (i / count) * 0.65, side: i % 2 ? 1 : -1, size: between(random, 22, 34) * u * (1 - depth * 0.06), tone: Math.floor(random() * 3) });
    }
    twigs.push(twig);
    if (depth >= maxDepth) {
      if (random() < 0.65) twig.blossom = { tone: random() < 0.55 ? 0 : 1, size: between(random, 0.8, 1.15) * u };
      // A last pair of leaves at the tip.
      twig.leaves.push({ s: 1, side: 1, size: 26 * u, tone: 2 }, { s: 1, side: -1, size: 22 * u, tone: 1 });
      return index;
    }
    const children = depth < 2 ? 2 : random() < 0.35 ? 3 : 2;
    for (let i = 0; i < children; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const spread = between(random, 0.32, 0.62) * side + (children === 3 && i === 2 ? between(random, -0.12, 0.12) : 0);
      sprout(index, spread, length * between(random, 0.7, 0.84), width * 0.66, depth + 1, start + duration * 0.8 + random() * 0.15);
    }
    return index;
  };

  rootSpots.forEach((spot, order) => {
    const anchor = spots[spot];
    const top = anchor.y < h * 0.3;
    const s = anchor.scale * u * (small ? 1.1 : 1);
    const toward = Math.atan2(h * 0.5 - anchor.y, w * 0.5 - anchor.x);
    // Branches from a lower corner reach up and in; from the top they lean down and in, like a bough over a gate.
    const angle = top ? toward * 0.6 + Math.PI * 0.2 * (anchor.x < w / 2 ? 1 : -1) : toward * 0.55 - Math.PI * 0.22 * (anchor.x < w / 2 ? -1 : 1);
    const first = sprout(-1, 0, between(random, 150, 205) * s, 9 * s, 0, 0.1 + order * 0.45);
    twigs[first].turn = angle;
    twigs[first].x0 = anchor.x;
    twigs[first].y0 = anchor.y;
    roots.push({ first });
  });

  const butterflies: Butterfly[] = [];
  const flyCount = small ? 1 : 3;
  for (let i = 0; i < flyCount; i++) {
    // A butterfly's whole loop stays on the open side of the field, so it never settles on the words.
    const home =
      layout === 'frame'
        ? { x: (i % 2 ? between(random, 0.82, 0.92) : between(random, 0.08, 0.18)) * w, y: between(random, 0.3, 0.75) * h }
        : layout === 'band'
          ? { x: (i % 2 ? 0.9 : 0.1) * w, y: 0.5 * h }
          : { x: between(random, 0.66, 0.88) * w, y: between(random, 0.25, 0.7) * h };
    const room = layout === 'frame' ? Math.min(home.x, w - home.x) - 20 * u : Math.min(home.x - w * 0.55, w - home.x - 20 * u);
    butterflies.push({
      x: home.x,
      y: home.y,
      rx: Math.max(20 * u, Math.min(between(random, 60, 140) * u, room)),
      ry: between(random, 40, 90) * u,
      fx: between(random, 0.16, 0.3),
      fy: between(random, 0.22, 0.4),
      phase: random() * TAU,
      size: between(random, 0.85, 1.2) * u,
      tone: i % wings.length,
      delay: 2.4 + i * 0.7,
    });
  }

  const seeds: Seed[] = [];
  const seedCount = Math.round(clamp(((w * h) / (1100 * 700)) * 18 * density, 5, 24));
  for (let i = 0; i < seedCount; i++) {
    seeds.push({ x: random() * w, period: between(random, 16, 26), offset: random(), amp: between(random, 16, 44) * u, freq: between(random, 0.2, 0.45), phase: random() * TAU, size: between(random, 0.8, 1.25) * u });
  }

  let wind = 0;

  return {
    settle: 8.5,
    draw(context, { t, dt, pointer, energy }) {
      wind = damp(wind, pointer.inside ? clamp(pointer.vx / 900, -1, 1) : 0, 1.5, dt || 1);

      // Branches: position every twig from its parent's tip, then draw the wood.
      base(context, dpr);
      context.lineCap = 'round';
      for (const twig of twigs) {
        const parent = twig.parent >= 0 ? twigs[twig.parent] : null;
        twig.grown = easeOutCubic(progress(t, twig.start, twig.duration));
        const sway = wobble(t * 0.55, twig.phase + twig.depth) * 0.022 * (twig.depth + 1) - wind * 0.035 * (twig.depth + 1) + energy * Math.sin(t * 1.4 + twig.phase) * 0.008 * twig.depth;
        if (parent) {
          twig.angle = parent.angle + twig.turn + sway;
          twig.x0 = parent.x1;
          twig.y0 = parent.y1;
        } else {
          twig.angle = twig.turn + sway * 0.5;
        }
        twig.x1 = twig.x0 + Math.cos(twig.angle) * twig.length * twig.grown;
        twig.y1 = twig.y0 + Math.sin(twig.angle) * twig.length * twig.grown;
        if (twig.grown <= 0) continue;
        context.strokeStyle = shade(bark, twig.depth * 0.08);
        context.lineWidth = Math.max(1, twig.width);
        context.beginPath();
        context.moveTo(twig.x0, twig.y0);
        context.quadraticCurveTo(
          (twig.x0 + twig.x1) / 2 + Math.sin(twig.angle) * twig.length * 0.06,
          (twig.y0 + twig.y1) / 2 - Math.cos(twig.angle) * twig.length * 0.06,
          twig.x1,
          twig.y1,
        );
        context.stroke();
      }

      // Leaves open behind the growing tip; blossoms open last.
      for (const twig of twigs) {
        if (twig.grown <= 0) continue;
        for (const item of twig.leaves) {
          if (item.s > twig.grown + 0.001) continue;
          const appear = easeOutBack(clamp((twig.grown - item.s) * 3.2 + (twig.grown >= 1 ? progress(t, twig.start + twig.duration, 0.9) : 0)), 1.6);
          const x = twig.x0 + (twig.x1 - twig.x0) * (item.s / Math.max(twig.grown, 0.001));
          const y = twig.y0 + (twig.y1 - twig.y0) * (item.s / Math.max(twig.grown, 0.001));
          const turn = twig.angle + item.side * (0.85 + Math.sin(t * 0.9 + item.s * 7 + twig.phase) * 0.1) + Math.PI / 2;
          const sprite = leaves[item.tone];
          stamp(context, sprite, x, y, turn, (item.size * 0.66 * appear) / sprite.w, (item.size * appear) / sprite.h, 1, dpr);
        }
        if (twig.blossom) {
          const open = easeOutBack(progress(t, twig.start + twig.duration * 0.9, 1.1), 1.8);
          if (open > 0) {
            const sprite = blossoms[twig.blossom.tone];
            const size = twig.blossom.size * open * (1 + Math.sin(t * 0.8 + twig.phase) * 0.03);
            stamp(context, sprite, twig.x1, twig.y1, twig.phase + t * 0.05, size, size, 1, dpr);
          }
        }
      }

      // Dandelion seeds on the warm air, thin over the words.
      for (let i = 0; i < seeds.length; i++) {
        const item = seeds[i];
        const climb = (t / item.period + item.offset) % 1;
        const y = h + 20 - climb * (h + 60);
        const x = item.x + Math.sin(t * item.freq + item.phase) * item.amp + wind * 80 * u;
        const appear = smooth(progress(t, 1.5 + i * 0.15, 1.5)) * smooth(clamp(climb * 6)) * smooth(clamp((1 - climb) * 5));
        const alpha = appear * (inClearing(layout, w, h, x, y) ? 0.45 : 0.85);
        stamp(context, seedLook, x, y, Math.sin(t * item.freq * 1.7 + item.phase) * 0.35 + wind * 0.4, item.size, item.size, alpha, dpr);
      }

      // Butterflies wander on slow loops; their wings beat fast and close as they turn.
      for (const fly of butterflies) {
        const appear = smooth(progress(t, fly.delay, 1.2));
        if (appear <= 0) continue;
        const k = t - fly.delay;
        const x = fly.x + Math.sin(k * fly.fx + fly.phase) * fly.rx + Math.sin(k * 1.7 + fly.phase) * 6 * u + wind * 30 * u;
        const y = fly.y + Math.sin(k * fly.fy + fly.phase * 1.3) * fly.ry + Math.sin(k * 2.3 + fly.phase) * 5 * u;
        const vx = Math.cos(k * fly.fx + fly.phase) * fly.rx * fly.fx;
        const vy = Math.cos(k * fly.fy + fly.phase * 1.3) * fly.ry * fly.fy;
        const heading = Math.atan2(vy, vx) + Math.PI / 2;
        const beat = Math.abs(Math.sin(k * 9.5 + fly.phase));
        const open = 0.18 + 0.82 * beat;
        const sprite = wings[fly.tone];
        stamp(context, sprite, x, y, heading, fly.size * open, fly.size, appear, dpr);
        stamp(context, sprite, x, y, heading, -fly.size * open, fly.size, appear, dpr);
        base(context, dpr);
        context.globalAlpha = appear;
        context.fillStyle = shade(deep, -0.4);
        context.beginPath();
        context.ellipse(x, y, 1.6 * fly.size, 7 * fly.size, heading, 0, TAU);
        context.fill();
      }
      base(context, dpr);
    },
  };
};

export default grove;

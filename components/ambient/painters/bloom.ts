import {
  anchors,
  base,
  between,
  clamp,
  damp,
  discSprite,
  easeOutBack,
  easeOutCubic,
  inClearing,
  lerp,
  makeSprite,
  pick,
  progress,
  rgba,
  rng,
  shade,
  smooth,
  stamp,
  TAU,
  unitOf,
  wobble,
  type Sprite,
} from '../kit';
import type { PainterFactory } from '../types';

/**
 * Bloom, the wedding world's living layer.
 *
 * Roses and peonies open from the bud in the corners of the field, ring after ring of petals, each petal drawn once as a
 * shaded sprite and turned into place. Jasmine strings (ronce melati, the strands a Javanese bride wears) hang from the
 * top and sway; vines climb the sides and unfurl their leaves; loose petals drift down across it all and swirl when the
 * pointer moves. Everything grows in over the first seconds, then breathes.
 *
 * colors: blush, rose, ivory, wine, gold, leaf, deep leaf, jasmine
 */

type Ring = { n: number; len: number; wid: number; twist: number; inner: boolean };

// A rose is many rounded petals wrapped tighter toward the heart; the inner rings stay cupped and in shadow.
const ROSE: Ring[] = [
  { n: 7, len: 1, wid: 1.22, twist: 0, inner: false },
  { n: 6, len: 0.84, wid: 1.12, twist: 0.5, inner: false },
  { n: 5, len: 0.66, wid: 1.02, twist: 1.05, inner: true },
  { n: 5, len: 0.5, wid: 0.92, twist: 1.6, inner: true },
  { n: 4, len: 0.34, wid: 0.84, twist: 2.2, inner: true },
];
const PEONY: Ring[] = [
  { n: 9, len: 1, wid: 0.9, twist: 0, inner: false },
  { n: 8, len: 0.8, wid: 0.84, twist: 0.36, inner: false },
  { n: 7, len: 0.6, wid: 0.78, twist: 0.82, inner: true },
];

type Flower = {
  kind: 'rose' | 'peony';
  x: number;
  y: number;
  r: number;
  tone: number;
  rotation: number;
  phase: number;
  delay: number;
  duration: number;
  depth: number;
  hover: number;
};
type Leaf = { x: number; y: number; angle: number; length: number; width: number; deep: boolean; delay: number; phase: number };
type Bud = { x: number; y: number; angle: number; size: number; tone: number; delay: number; phase: number };
type Sprig = { x: number; y: number; size: number; delay: number; phase: number };
type Strand = { x: number; beads: number; gap: number; amp: number; phase: number; delay: number; pattern: number };
type Vine = {
  points: [number, number, number, number, number, number, number, number];
  delay: number;
  duration: number;
  width: number;
  phase: number;
  leaves: { s: number; side: number; length: number }[];
  sprigs: number[];
};
type Drift = { x: number; period: number; offset: number; amp: number; freq: number; phase: number; spin: number; flip: number; size: number; tone: number; depth: number };

/* ── Sprites ───────────────────────────────────────────────────────────────────────────────────── */

function petalSprite(color: string, scale: number, ruffled: boolean): Sprite {
  const w = ruffled ? 66 : 58;
  const h = 64;
  return makeSprite(
    w,
    h,
    scale,
    (c) => {
      const l = w * 0.06;
      const r = w * 0.94;
      const mid = w / 2;
      c.beginPath();
      c.moveTo(mid, h);
      if (!ruffled) {
        // A rose petal: narrow at the claw, then a wide, almost round blade with a soft notch at the lip.
        c.bezierCurveTo(w * 0.3, h * 0.92, l - w * 0.02, h * 0.5, w * 0.16, h * 0.2);
        c.bezierCurveTo(w * 0.26, h * 0.04, w * 0.42, h * 0.02, mid, h * 0.07);
        c.bezierCurveTo(w * 0.58, h * 0.02, w * 0.74, h * 0.04, w * 0.84, h * 0.2);
        c.bezierCurveTo(r + w * 0.02, h * 0.5, w * 0.7, h * 0.92, mid, h);
        c.closePath();
      } else {
        // A peony petal: a broad fan whose lip is ruffled into small scallops.
        c.bezierCurveTo(l, h * 0.84, l, h * 0.26, w * 0.26, h * 0.08);
        const bumps = 5;
        const from = w * 0.26;
        const to = w * 0.74;
        for (let i = 0; i < bumps; i++) {
          const x0 = from + ((to - from) * i) / bumps;
          const x1 = from + ((to - from) * (i + 1)) / bumps;
          const lift = i === 0 || i === bumps - 1 ? 0.02 : 0;
          c.quadraticCurveTo((x0 + x1) / 2, h * (-0.04 + lift + (i % 2) * 0.05), x1, h * (0.06 + (i % 2 ? 0 : 0.02)));
        }
        c.bezierCurveTo(r, h * 0.26, r, h * 0.84, mid, h);
        c.closePath();
      }
      const body = c.createLinearGradient(0, h, 0, 0);
      body.addColorStop(0, shade(color, -0.34));
      body.addColorStop(0.42, color);
      body.addColorStop(1, shade(color, 0.24));
      c.fillStyle = body;
      c.fill();
      const sheen = c.createRadialGradient(mid, h * 0.24, 0, mid, h * 0.24, w * 0.56);
      sheen.addColorStop(0, 'rgba(255,255,255,0.3)');
      sheen.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = sheen;
      c.fill();
      c.lineWidth = 1.1;
      c.strokeStyle = rgba(shade(color, 0.5), 0.6);
      c.stroke();
      c.lineWidth = 0.8;
      c.strokeStyle = rgba(shade(color, -0.3), 0.16);
      for (const dx of [-0.17, 0, 0.17]) {
        c.beginPath();
        c.moveTo(mid, h * 0.95);
        c.quadraticCurveTo(w * (0.5 + dx * 0.55), h * 0.52, w * (0.5 + dx), h * 0.2);
        c.stroke();
      }
    },
    0.5,
    1,
  );
}

function leafSprite(color: string, scale: number): Sprite {
  const w = 28;
  const h = 66;
  return makeSprite(
    w,
    h,
    scale,
    (c) => {
      const mid = w / 2;
      c.beginPath();
      c.moveTo(mid, h);
      c.bezierCurveTo(w * 0.02, h * 0.62, w * 0.18, h * 0.12, mid, 0);
      c.bezierCurveTo(w * 0.82, h * 0.12, w * 0.98, h * 0.62, mid, h);
      c.closePath();
      const body = c.createLinearGradient(0, 0, w, 0);
      body.addColorStop(0, shade(color, 0.16));
      body.addColorStop(0.5, color);
      body.addColorStop(0.52, shade(color, -0.22));
      body.addColorStop(1, shade(color, -0.08));
      c.fillStyle = body;
      c.fill();
      c.strokeStyle = rgba(shade(color, 0.42), 0.6);
      c.lineWidth = 0.9;
      c.beginPath();
      c.moveTo(mid, h * 0.98);
      c.quadraticCurveTo(mid + 1, h * 0.5, mid, h * 0.06);
      c.stroke();
      c.strokeStyle = rgba(shade(color, 0.3), 0.3);
      c.lineWidth = 0.7;
      for (let i = 1; i <= 5; i++) {
        const y = h * (0.86 - i * 0.13);
        const reach = w * 0.3 * Math.sin((i / 6) * Math.PI);
        c.beginPath();
        c.moveTo(mid, y + 5);
        c.quadraticCurveTo(mid - reach * 0.5, y + 2, mid - reach, y);
        c.moveTo(mid, y + 5);
        c.quadraticCurveTo(mid + reach * 0.5, y + 2, mid + reach, y);
        c.stroke();
      }
    },
    0.5,
    1,
  );
}

function jasmineSprite(color: string, heart: string, scale: number): Sprite {
  const size = 30;
  return makeSprite(size, size, scale, (c) => {
    const r = size / 2;
    for (let i = 0; i < 5; i++) {
      c.save();
      c.translate(r, r);
      c.rotate((i / 5) * TAU - Math.PI / 2);
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-r * 0.36, -r * 0.3, -r * 0.3, -r * 0.86, 0, -r * 0.96);
      c.bezierCurveTo(r * 0.3, -r * 0.86, r * 0.36, -r * 0.3, 0, 0);
      const g = c.createLinearGradient(0, 0, 0, -r);
      g.addColorStop(0, shade(color, -0.14));
      g.addColorStop(1, color);
      c.fillStyle = g;
      c.fill();
      c.strokeStyle = rgba(shade(color, -0.24), 0.35);
      c.lineWidth = 0.6;
      c.stroke();
      c.restore();
    }
    c.fillStyle = heart;
    c.beginPath();
    c.arc(r, r, r * 0.16, 0, TAU);
    c.fill();
  });
}

function budSprite(color: string, sepal: string, scale: number): Sprite {
  const w = 12;
  const h = 22;
  return makeSprite(
    w,
    h,
    scale,
    (c) => {
      c.beginPath();
      c.moveTo(w / 2, h * 0.16);
      c.bezierCurveTo(w * 1.02, h * 0.34, w * 0.92, h * 0.86, w / 2, h);
      c.bezierCurveTo(w * 0.08, h * 0.86, -w * 0.02, h * 0.34, w / 2, h * 0.16);
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, shade(color, 0.2));
      g.addColorStop(1, shade(color, -0.18));
      c.fillStyle = g;
      c.fill();
      c.fillStyle = sepal;
      c.beginPath();
      c.moveTo(w / 2, 0);
      c.quadraticCurveTo(w * 0.95, h * 0.18, w * 0.78, h * 0.38);
      c.quadraticCurveTo(w / 2, h * 0.26, w * 0.22, h * 0.38);
      c.quadraticCurveTo(w * 0.05, h * 0.18, w / 2, 0);
      c.fill();
    },
    0.5,
    0,
  );
}

function stamenSprite(gold: string, scale: number): Sprite {
  const size = 44;
  return makeSprite(size, size, scale, (c) => {
    const r = size / 2;
    const disc = c.createRadialGradient(r, r, 0, r, r, r * 0.5);
    disc.addColorStop(0, shade(gold, -0.35));
    disc.addColorStop(1, shade(gold, -0.05));
    c.fillStyle = disc;
    c.beginPath();
    c.arc(r, r, r * 0.42, 0, TAU);
    c.fill();
    const random = rng(7);
    for (let i = 0; i < 26; i++) {
      const a = random() * TAU;
      const d = r * (0.18 + random() * 0.62);
      c.fillStyle = shade(gold, random() * 0.35);
      c.beginPath();
      c.arc(r + Math.cos(a) * d, r + Math.sin(a) * d, 1.3 + random() * 1.3, 0, TAU);
      c.fill();
    }
  });
}

function heartSprite(color: string, scale: number): Sprite {
  const size = 44;
  return makeSprite(size, size, scale, (c) => {
    const r = size / 2;
    const core = c.createRadialGradient(r, r, 0, r, r, r * 0.6);
    core.addColorStop(0, shade(color, -0.45));
    core.addColorStop(1, shade(color, -0.12));
    c.fillStyle = core;
    c.beginPath();
    c.arc(r, r, r * 0.56, 0, TAU);
    c.fill();
    c.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const radius = r * (0.12 + i * 0.1);
      const start = i * 1.9;
      c.strokeStyle = rgba(shade(color, 0.3 - i * 0.05), 0.75);
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(r, r, radius, start, start + 4.2);
      c.stroke();
    }
  });
}

/* ── The painter ───────────────────────────────────────────────────────────────────────────────── */

const bloom: PainterFactory = ({ width: w, height: h, colors, seed, layout, dpr, density, variant }) => {
  const [blush, rose, ivory, wine, gold, leafColor, deepLeaf, jasmine] = colors;
  const random = rng(seed * 7919 + 13);
  // On a phone the shared 0.42 floor left a few thumb-sized roses on a tall field. Portrait fields get bigger blooms and
  // one more companion per cluster, so the hero still reads as a garden around the words.
  const portrait = w < 720 && h > w * 1.15;
  const u = portrait ? Math.max(unitOf(w, h), 0.62) : unitOf(w, h);
  const scale = Math.min(dpr * 1.3, 3);
  const tones = [blush, rose, ivory, wine];
  const outer = tones.map((tone) => petalSprite(tone, scale, false));
  const inner = tones.map((tone) => petalSprite(shade(tone, -0.12), scale, false));
  const ruffled = tones.map((tone) => petalSprite(tone, scale, true));
  const ruffledInner = tones.map((tone) => petalSprite(shade(tone, -0.1), scale, true));
  const leaves = [leafSprite(leafColor, scale), leafSprite(deepLeaf, scale)];
  const flowerJasmine = jasmineSprite(jasmine, shade(gold, 0.1), scale);
  const budJasmine = budSprite(jasmine, deepLeaf, scale);
  const budRose = tones.map((tone) => budSprite(tone, deepLeaf, scale));
  const stamens = stamenSprite(gold, scale);
  const hearts = tones.map((tone) => heartSprite(tone, scale));
  const shadow = discSprite(120, Math.min(dpr, 1.5), '#14040a', 0.5);
  const drifts = tones.slice(0, 3).map((tone) => makeSprite(16, 18, scale, (c) => {
    c.beginPath();
    c.moveTo(8, 18);
    c.bezierCurveTo(0, 14, 0, 4, 5, 1);
    c.quadraticCurveTo(8, -0.5, 11, 1);
    c.bezierCurveTo(16, 4, 16, 14, 8, 18);
    const g = c.createLinearGradient(0, 18, 0, 0);
    g.addColorStop(0, shade(tone, -0.26));
    g.addColorStop(1, shade(tone, 0.2));
    c.fillStyle = g;
    c.fill();
  }));

  const flowers: Flower[] = [];
  const clusterLeaves: Leaf[] = [];
  const buds: Bud[] = [];
  const sprigs: Sprig[] = [];
  const strands: Strand[] = [];
  const vines: Vine[] = [];
  const drift: Drift[] = [];

  // Which anchors carry flowers and which carry jasmine strings, per layout.
  const spots = anchors(layout, w, h);
  const strandSpots = layout === 'frame' ? [4, 5] : layout === 'split' ? [1, 4] : [];
  const clusterSpots = spots.map((_, index) => index).filter((index) => !strandSpots.includes(index));
  const small = layout === 'tile';

  clusterSpots.forEach((spot, order) => {
    const anchor = spots[spot];
    const s = anchor.scale * u * (small ? 0.9 : 1);
    const inward = Math.atan2(h * 0.5 - anchor.y, w * 0.5 - anchor.x);
    const delay = 0.15 + order * 0.42;
    const heroR = between(random, 86, 112) * s;
    const heroTone = order === 0 ? 0 : pick(random, [0, 1, 2]);
    flowers.push({
      kind: order % 2 === 0 ? 'rose' : 'peony',
      x: anchor.x + Math.cos(inward) * heroR * 0.15,
      y: anchor.y + Math.sin(inward) * heroR * 0.15,
      r: heroR,
      tone: heroTone,
      rotation: random() * TAU,
      phase: random() * TAU,
      delay,
      duration: between(random, 2.6, 3.2),
      depth: 1,
      hover: 0,
    });
    const companions = small ? 1 : 2 + Math.round(random()) + (portrait ? 1 : 0);
    for (let i = 0; i < companions; i++) {
      const angle = inward + (i % 2 ? 1 : -1) * between(random, 0.55, 1.15) + (i > 1 ? 0.4 : 0);
      const distance = heroR * between(random, 1.05, 1.4);
      flowers.push({
        kind: random() < 0.5 ? 'rose' : 'peony',
        x: anchor.x + Math.cos(angle) * distance,
        y: anchor.y + Math.sin(angle) * distance,
        r: heroR * between(random, 0.5, 0.72),
        tone: pick(random, i === 0 ? [2, 3] : [0, 1, 2, 3]),
        rotation: random() * TAU,
        phase: random() * TAU,
        delay: delay + 0.35 + i * 0.28,
        duration: between(random, 2.3, 3),
        depth: between(random, 0.72, 0.92),
        hover: 0,
      });
    }
    const leafCount = small ? 5 : 8;
    for (let i = 0; i < leafCount; i++) {
      const angle = inward + between(random, -1.9, 1.9);
      const reach = heroR * between(random, 0.45, 0.8);
      clusterLeaves.push({
        x: anchor.x + Math.cos(angle) * reach,
        y: anchor.y + Math.sin(angle) * reach,
        angle,
        length: heroR * between(random, 0.85, 1.25),
        width: heroR * between(random, 0.36, 0.48),
        deep: random() < 0.45,
        delay: delay - 0.1 + random() * 0.5,
        phase: random() * TAU,
      });
    }
    const budCount = small ? 2 : 3 + Math.round(random() * 2);
    for (let i = 0; i < budCount; i++) {
      const angle = inward + between(random, -1.5, 1.5);
      const distance = heroR * between(random, 1.3, 1.9);
      buds.push({
        x: anchor.x + Math.cos(angle) * distance,
        y: anchor.y + Math.sin(angle) * distance,
        angle: angle + Math.PI / 2,
        size: s * between(random, 0.9, 1.3),
        tone: pick(random, [0, 1, 3]),
        delay: delay + 1 + random() * 0.8,
        phase: random() * TAU,
      });
    }
    const sprigCount = small ? 2 : 4 + Math.round(random() * 2);
    for (let i = 0; i < sprigCount; i++) {
      const angle = inward + between(random, -1.3, 1.3);
      const distance = heroR * between(random, 1.15, 1.75);
      sprigs.push({
        x: anchor.x + Math.cos(angle) * distance,
        y: anchor.y + Math.sin(angle) * distance,
        size: s * between(random, 0.75, 1.05),
        delay: delay + 0.9 + random() * 1.1,
        phase: random() * TAU,
      });
    }
  });

  // Jasmine strings hang from the top edge near the corners that carry no flowers.
  for (const spot of strandSpots) {
    const anchor = spots[spot];
    const count = layout === 'frame' ? 3 : 2;
    const gap = 13 * u;
    // Strands of different lengths, the longest nearest the corner, so they hang like a curtain tied back.
    const lengths = [0.44, 0.3, 0.2].map((f) => f * between(random, 0.85, 1.15));
    const outward = anchor.x < w / 2 ? -1 : 1;
    for (let i = 0; i < count; i++) {
      const length = h * lengths[i];
      strands.push({
        x: anchor.x + outward * (count / 2 - i) * between(random, 34, 46) * u,
        beads: Math.max(6, Math.floor(length / gap)),
        gap,
        amp: between(random, 5, 10) * u,
        phase: random() * TAU,
        delay: 0.4 + i * 0.25 + random() * 0.3,
        pattern: i,
      });
    }
  }

  // Vines climb from the main clusters along the nearest edge.
  if (variant !== 'no-vines' && layout !== 'band') {
    const climbs: [number, number, number, number][] = [];
    if (layout === 'frame') climbs.push([spots[0].x, spots[0].y, 0.02, 0.32], [spots[1].x, spots[1].y, 0.98, 0.3]);
    else if (layout === 'split') climbs.push([spots[0].x, spots[0].y, 0.985, 0.34], [spots[3].x, spots[3].y, 0.32, 0.975]);
    else climbs.push([spots[0].x, spots[0].y, 0.98, 0.3]);
    climbs.forEach(([x0, y0, fx, fy], index) => {
      const x3 = fx * w;
      const y3 = fy * h;
      const horizontal = Math.abs(x3 - x0) > Math.abs(y3 - y0);
      const bow = 70 * u * (index % 2 ? -1 : 1);
      const leavesOnVine: Vine['leaves'] = [];
      for (let s = 0.14; s < 0.98; s += between(random, 0.07, 0.11)) leavesOnVine.push({ s, side: leavesOnVine.length % 2 ? 1 : -1, length: between(random, 26, 40) * u });
      const sprigsOnVine: number[] = [];
      for (let s = 0.3; s < 0.96; s += between(random, 0.18, 0.28)) sprigsOnVine.push(s);
      vines.push({
        points: horizontal
          ? [x0, y0, lerp(x0, x3, 0.33), y0 - bow, lerp(x0, x3, 0.66), y3 + bow * 0.6, x3, y3]
          : [x0, y0, x0 + bow, lerp(y0, y3, 0.33), x3 - bow * 0.6, lerp(y0, y3, 0.66), x3, y3],
        delay: 0.5 + index * 0.4,
        duration: 3.6,
        width: 3.2 * u,
        phase: random() * TAU,
        leaves: leavesOnVine,
        sprigs: sprigsOnVine,
      });
    });
  }

  const driftCount = Math.round(clamp(((w * h) / (1100 * 700)) * 26 * density, 6, 36));
  for (let i = 0; i < driftCount; i++) {
    const depth = between(random, 0.55, 1);
    drift.push({
      x: random() * w,
      period: between(random, 11, 19) / (0.7 + depth * 0.4),
      offset: random(),
      amp: between(random, 18, 54) * u,
      freq: between(random, 0.25, 0.6),
      phase: random() * TAU,
      spin: between(random, -0.7, 0.7),
      flip: between(random, 0.8, 1.7),
      size: between(random, 0.75, 1.25) * u * (0.7 + depth * 0.5),
      tone: Math.floor(random() * 3),
      depth,
    });
  }

  flowers.sort((a, b) => a.depth - b.depth);
  let wind = 0;

  const vinePoint = (vine: Vine, s: number, t: number): [number, number, number] => {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = vine.points;
    const sway = wobble(t * 0.5, vine.phase) * 10 * u + wind * 14 * u;
    const k = 1 - s;
    const bx = k * k * k * x0 + 3 * k * k * s * x1 + 3 * k * s * s * (x2 + sway * 0.6) + s * s * s * (x3 + sway);
    const by = k * k * k * y0 + 3 * k * k * s * y1 + 3 * k * s * s * y2 + s * s * s * y3;
    const dx = 3 * k * k * (x1 - x0) + 6 * k * s * (x2 + sway * 0.6 - x1) + 3 * s * s * (x3 + sway - x2 - sway * 0.6);
    const dy = 3 * k * k * (y1 - y0) + 6 * k * s * (y2 - y1) + 3 * s * s * (y3 - y2);
    return [bx, by, Math.atan2(dy, dx)];
  };

  const drawFlower = (context: CanvasRenderingContext2D, flower: Flower, t: number) => {
    const b = progress(t, flower.delay, flower.duration);
    if (b <= 0) return;
    const grow = easeOutBack(clamp(b / 0.42), 1.3);
    const open = easeOutCubic(clamp((b - 0.16) / 0.84));
    const breathe = 1 + 0.02 * Math.sin(t * 0.8 + flower.phase) * open;
    const R = flower.r * grow * breathe * (1 + 0.07 * flower.hover);
    const rotation = flower.rotation + (1 - open) * 0.8 + wobble(t * 0.35, flower.phase) * 0.05 + wind * 0.06 + flower.hover * 0.1;
    const alpha = clamp(b * 6) * (0.86 + 0.14 * flower.depth);
    stamp(context, shadow, flower.x + R * 0.1, flower.y + R * 0.16, 0, (R * 2.5) / shadow.w, (R * 2.2) / shadow.h, 0.55 * grow, dpr);
    const rings = flower.kind === 'rose' ? ROSE : PEONY;
    rings.forEach((ring, k) => {
      const ringOpen = clamp(open * 1.25 - k * 0.14);
      const spread = lerp(0.36, 1, easeOutCubic(ringOpen));
      const cup = 1 - k * 0.1;
      const sprite = flower.kind === 'rose' ? (ring.inner ? inner : outer)[flower.tone] : (ring.inner ? ruffledInner : ruffled)[flower.tone];
      const length = R * ring.len * spread * cup;
      const breadth = R * ring.wid * 0.72 * lerp(0.6, 1, ringOpen);
      for (let j = 0; j < ring.n; j++) {
        const theta = rotation + ring.twist + (j * TAU) / ring.n + (1 - ringOpen) * 0.7 + Math.sin(t * 0.6 + j + flower.phase) * 0.012;
        stamp(context, sprite, flower.x, flower.y, theta + Math.PI / 2, breadth / sprite.w, length / sprite.h, alpha, dpr);
      }
    });
    if (flower.kind === 'rose') {
      const heart = hearts[flower.tone];
      stamp(context, heart, flower.x, flower.y, rotation * 1.6, (R * 0.42) / heart.w, (R * 0.42) / heart.h, alpha * lerp(0.6, 1, open), dpr);
    } else {
      const shown = progress(open, 0.4, 0.45);
      stamp(context, stamens, flower.x, flower.y, rotation, (R * 0.6 * lerp(0.5, 1, shown)) / stamens.w, (R * 0.6 * lerp(0.5, 1, shown)) / stamens.h, alpha * shown, dpr);
    }
  };

  return {
    settle: 7.5,
    draw(context, { t, dt, pointer, energy }) {
      wind = damp(wind, pointer.inside ? clamp(pointer.vx / 900, -1, 1) : 0, 1.6, dt || 1);

      // Jasmine strings.
      for (const strand of strands) {
        const grown = smooth(progress(t, strand.delay, 2.6));
        const visible = Math.floor(strand.beads * grown);
        if (visible < 1) continue;
        const path: [number, number][] = [];
        for (let i = 0; i < visible; i++) {
          const f = i / strand.beads;
          const swing = Math.sin(t * 0.9 + strand.phase - i * 0.2) * strand.amp * f ** 1.3 + wind * 22 * u * f;
          path.push([strand.x + swing, -4 + i * strand.gap]);
        }
        base(context, dpr);
        context.strokeStyle = rgba(jasmine, 0.42);
        context.lineWidth = 0.9;
        context.beginPath();
        context.moveTo(strand.x, -8);
        for (const [x, y] of path) context.lineTo(x, y);
        context.stroke();
        path.forEach(([x, y], i) => {
          const appear = clamp((grown * strand.beads - i) / 2);
          const last = i === visible - 1 && grown >= 1;
          if (last || (i + strand.pattern) % 4 === 3) {
            // Open melati every few beads, and a fuller one finishing the strand.
            const size = ((last ? 22 : 17) * u * appear) / flowerJasmine.w;
            stamp(context, flowerJasmine, x, y, t * 0.1 + i, size, size, 0.95 * appear, dpr);
          } else {
            const tilt = Math.sin(t * 0.9 + strand.phase - i * 0.2) * 0.12;
            stamp(context, budJasmine, x, y - 2 * u, tilt, 0.9 * u * appear, 0.9 * u * appear, 0.95 * appear, dpr);
          }
        });
      }

      // Vines: the stem grows segment by segment, leaves unfurl behind its tip.
      for (const vine of vines) {
        const g = easeOutCubic(progress(t, vine.delay, vine.duration));
        if (g <= 0) continue;
        base(context, dpr);
        context.lineCap = 'round';
        context.strokeStyle = shade(deepLeaf, -0.15);
        const steps = 36;
        let [px, py] = vinePoint(vine, 0, t);
        for (let i = 1; i <= steps; i++) {
          const s = (i / steps) * g;
          const [x, y] = vinePoint(vine, s, t);
          context.lineWidth = Math.max(0.8, vine.width * (1 - s * 0.75));
          context.beginPath();
          context.moveTo(px, py);
          context.lineTo(x, y);
          context.stroke();
          px = x;
          py = y;
        }
        for (const leaf of vine.leaves) {
          if (leaf.s > g) continue;
          const appear = easeOutBack(clamp((g - leaf.s) * 6), 1.6);
          const [x, y, angle] = vinePoint(vine, leaf.s, t);
          const turn = angle + leaf.side * (1 + Math.sin(t * 0.8 + leaf.s * 9) * 0.08) + Math.PI / 2;
          const sprite = leaves[leaf.s * 10 > 5 ? 0 : 1];
          stamp(context, sprite, x, y, turn, (leaf.length * 0.42 * appear) / sprite.w, (leaf.length * appear) / sprite.h, 0.96, dpr);
        }
        for (const s of vine.sprigs) {
          if (s > g) continue;
          const appear = easeOutBack(clamp((g - s) * 4), 1.8);
          const [x, y] = vinePoint(vine, s, t);
          const size = (16 * u * appear) / flowerJasmine.w;
          stamp(context, flowerJasmine, x, y, t * 0.15 + s * 10, size, size, appear, dpr);
        }
      }

      // Leaves under the flowers.
      for (const leaf of clusterLeaves) {
        const appear = easeOutBack(progress(t, leaf.delay, 1.3), 1.4);
        if (appear <= 0) continue;
        const sprite = leaves[leaf.deep ? 1 : 0];
        const turn = leaf.angle + Math.PI / 2 + wobble(t * 0.6, leaf.phase) * 0.07 + wind * 0.08;
        stamp(context, sprite, leaf.x, leaf.y, turn, (leaf.width * appear) / sprite.w, (leaf.length * appear) / sprite.h, 1, dpr);
      }

      // Buds and jasmine sprigs.
      for (const bud of buds) {
        const appear = easeOutBack(progress(t, bud.delay, 1), 1.8);
        if (appear <= 0) continue;
        const sprite = budRose[bud.tone];
        stamp(context, sprite, bud.x, bud.y, bud.angle + Math.PI + wobble(t * 0.7, bud.phase) * 0.12, bud.size * appear * 1.3, bud.size * appear * 1.3, 1, dpr);
      }
      for (const sprig of sprigs) {
        const appear = easeOutBack(progress(t, sprig.delay, 0.9), 1.9);
        if (appear <= 0) continue;
        const size = (18 * sprig.size * appear) / flowerJasmine.w;
        stamp(context, flowerJasmine, sprig.x, sprig.y, sprig.phase + Math.sin(t * 0.5 + sprig.phase) * 0.15, size, size, 1, dpr);
      }

      // The flowers, back to front; each leans toward a pointer that comes close.
      for (const flower of flowers) {
        const dx = pointer.x - flower.x;
        const dy = pointer.y - flower.y;
        const reach = flower.r * 1.5 + 40;
        const near = pointer.inside ? clamp(1 - Math.sqrt(dx * dx + dy * dy) / reach) : 0;
        flower.hover = damp(flower.hover, near, 5, dt || 1);
        drawFlower(context, flower, t);
      }

      // Loose petals: thin over the words, fuller at the edges; the pointer's breeze carries them.
      for (let i = 0; i < drift.length; i++) {
        const petal = drift[i];
        const fall = (t / petal.period + petal.offset) % 1;
        const y = fall * (h + 80) - 40;
        const x = petal.x + Math.sin(t * petal.freq + petal.phase) * petal.amp + wind * 90 * u * petal.depth;
        const flip = Math.cos(t * petal.flip + petal.phase);
        const appear = smooth(progress(t, 1.2 + i * 0.12, 1.6)) * (1 + energy * 0.1);
        const alpha = (0.45 + 0.45 * petal.depth) * appear * (inClearing(layout, w, h, x, y) ? 0.5 : 1);
        const sprite = drifts[petal.tone];
        stamp(context, sprite, x, y, petal.phase + t * petal.spin, petal.size * (0.6 + 0.4 * Math.abs(Math.sin(t * petal.flip * 0.7))), petal.size * Math.sign(flip || 1) * Math.max(0.2, Math.abs(flip)), alpha, dpr);
      }
      base(context, dpr);
    },
  };
};

export default bloom;

import { base, between, clamp, discSprite, easeOutCubic, lerp, makeSprite, mixHex, rgba, rng, shade, smooth, stamp, TAU, type Rng, type Sprite } from '@/components/ambient/kit';

/** Every colour the night is painted in, read from the section's tokens. */
export type NightColors = {
  skyTop: string;
  skyMid: string;
  skyLow: string;
  dusk: string;
  hillFar: string;
  hillNear: string;
  ground: string;
  silhouette: string;
  window: string;
  glow: string;
  bulb: string;
  moon: string;
  star: string;
  spark: string;
  fireworks: string[];
};

/** A rectangle in canvas pixels. */
export type NightRect = { x: number; y: number; w: number; h: number };

/** How far the story has come: each value 0 → 1 except the finale, which is on or off. */
export type NightStory = {
  /** Dusk deepening into night: the afterglow fades and the stars come out. */
  night: number;
  /** The host's lamp, drafting the invitation. */
  lamp: number;
  /** Windows lighting across the village as guests open their links. */
  opened: number;
  /** Replies: a bulb on the string and a guest in the pavilion for each. */
  replies: number;
  finale: boolean;
};

export type NightOptions = {
  width: number;
  height: number;
  dpr: number;
  colors: NightColors;
  /** Where the pavilion stands; its bottom edge is the ground. */
  zone: NightRect;
  /** Where the words sit, so the stars behind them stay faint. */
  clear: NightRect | null;
  seed: number;
};

export type NightScene = {
  draw(context: CanvasRenderingContext2D, t: number, dt: number, story: NightStory, live: boolean): void;
  /** A rocket from the ground to burst at (x, y). */
  launch(x: number, y: number): void;
  /** Clears the sky of fireworks (after a seek). */
  reset(): void;
  /** Two bursts caught mid-air, for the still frame drawn when motion is reduced. */
  freeze(): void;
};

type Glint = { x: number; y: number; r: number; a: number; speed: number; phase: number; bright: boolean; warm: boolean };
type Pane = { x: number; y: number; w: number; h: number; at: number; on: boolean; since: number };
type Guest = { path: Path2D; x: number; at: number; phase: number; on: boolean; since: number };
type Bulb = { s: number; at: number; phase: number; on: boolean; since: number };
type Strand = { ax: number; ay: number; bx: number; by: number; sag: number; phase: number; bulbs: Bulb[] };
type Frond = { angle: number; length: number; droop: number; phase: number };
type Palm = { x: number; height: number; lean: number; fronds: Frond[]; nuts: number };
type Star = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  color: number;
  drag: number;
  gravity: number;
  size: number;
  /** 0 a star with a short tail, 1 a long-tailed chrysanthemum star, 2 a drooping willow, 3 a crackling glitter star. */
  kind: number;
  tail: number[] | null;
  tailMax: number;
  seed: number;
};
type Rocket = { x: number; y: number; vx: number; vy: number; color: number; shell: number; emit: number };
type Flash = { x: number; y: number; age: number; life: number; size: number };

const PEONY = 0;
const CHRYSANTHEMUM = 1;
const WILLOW = 2;
const RING = 3;
const CRACKLE = 4;
const PISTIL = 5;
const SHELLS = [PEONY, PEONY, CHRYSANTHEMUM, CHRYSANTHEMUM, WILLOW, RING, CRACKLE, PISTIL];

/** An incandescent bulb switched on: it catches, drops, catches again and holds. */
const CATCH = [1, 0.15, 0.85, 0.32, 1];
const catchAt = (elapsed: number) => (elapsed >= 0.25 ? 1 : CATCH[Math.min(CATCH.length - 1, Math.floor(elapsed / 0.05))]);

/**
 * A guest seen against a lit room: shoulders, a head, and what sets them apart at a distance. A peci on the men, a
 * hijab or a bun on the women, a long kebaya skirt flaring at the hem, sometimes a child. Drawn once around the feet.
 */
function guestPath(kind: number, height: number, random: Rng): Path2D {
  const path = new Path2D();
  const shoulders = height * between(random, 0.26, 0.31);
  const waist = shoulders * 0.62;
  const skirt = kind === 1 || kind === 2;
  const hem = skirt ? shoulders * 0.94 : shoulders * 0.66;
  const top = -height * 0.8;
  path.moveTo(-hem / 2, 0);
  path.lineTo(-waist / 2, -height * 0.46);
  path.quadraticCurveTo(-shoulders * 0.56, -height * 0.62, -shoulders / 2, top + height * 0.035);
  path.quadraticCurveTo(-shoulders * 0.46, top, -shoulders * 0.2, top - height * 0.01);
  path.lineTo(shoulders * 0.2, top - height * 0.01);
  path.quadraticCurveTo(shoulders * 0.46, top, shoulders / 2, top + height * 0.035);
  path.quadraticCurveTo(shoulders * 0.56, -height * 0.62, waist / 2, -height * 0.46);
  path.lineTo(hem / 2, 0);
  path.closePath();
  const r = height * 0.083;
  const headY = top - height * 0.095;
  path.rect(-height * 0.03, top - height * 0.045, height * 0.06, height * 0.06);
  if (kind === 1) {
    path.moveTo(-r * 1.16, headY);
    path.arc(0, headY, r * 1.16, Math.PI, 0);
    path.quadraticCurveTo(r * 1.3, headY + r * 1.4, shoulders * 0.43, top + height * 0.07);
    path.lineTo(-shoulders * 0.43, top + height * 0.07);
    path.quadraticCurveTo(-r * 1.3, headY + r * 1.4, -r * 1.16, headY);
    path.closePath();
  } else {
    path.moveTo(r, headY);
    path.arc(0, headY, r, 0, TAU);
    if (kind === 0) path.rect(-r * 0.92, headY - r * 1.5, r * 1.84, r * 0.8);
    if (kind === 2) {
      path.moveTo(r * 0.62 + r * 0.55, headY - r * 0.72);
      path.arc(r * 0.62, headY - r * 0.72, r * 0.55, 0, TAU);
    }
  }
  return path;
}

/**
 * The night of the party, told in light. Dusk goes to night and the stars come out; the host's lamp burns in the
 * pavilion while the invitation is drafted; windows light across the village as guests open their links; each reply
 * switches on a bulb along the festoon and brings a guest into the pavilion; and when the house is full, fireworks go
 * up over it and light the hills. Everything that grows is a function of the story, so any moment can be drawn alone.
 */
export function createNightScene({ width: w, height: h, dpr, colors, zone, clear, seed }: NightOptions): NightScene {
  const random = rng(seed * 7919 + 13);
  const u = clamp(Math.min(w, h * 1.5) / 1100, 0.5, 1.15);
  const small = w < 640;
  const sharp = Math.min(dpr * 1.25, 3);

  /* ── Geometry ───────────────────────────────────────────────────────────────────────────────── */
  const gy = zone.y + zone.h;
  const cx = zone.x + zone.w * 0.5;
  const pw = Math.max(170, Math.min(zone.w * 0.62, zone.h * 1.1, 600));
  const fy = gy - pw * 0.045;
  const ey = fy - pw * 0.27;
  const farBase = gy - pw * 0.42;
  const nearBase = gy - pw * 0.12;
  const k = [random() * TAU, random() * TAU, random() * TAU, random() * TAU, random() * TAU];
  const farRidge = (x: number) =>
    farBase - pw * 0.085 * (Math.sin((x * 0.0034) / u + k[0]) * 0.55 + Math.sin((x * 0.0089) / u + k[1]) * 0.3 + Math.sin((x * 0.021) / u + k[2]) * 0.15) - pw * 0.02;
  const nearRidge = (x: number) => nearBase - pw * 0.034 * (Math.sin((x * 0.0051) / u + k[3]) * 0.6 + Math.sin((x * 0.013) / u + k[4]) * 0.4);
  const inClear = (x: number, y: number) => clear !== null && x > clear.x && x < clear.x + clear.w && y > clear.y && y < clear.y + clear.h;

  const layer = () => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    const context = canvas.getContext('2d');
    context?.scale(dpr, dpr);
    return { canvas, context };
  };

  /* ── The sky: a gradient to the horizon, a faint Milky Way, stars that keep still, the moon ──── */
  const moonR = clamp(19 * u, 11, 24);
  const moonX = zone.x + zone.w * 0.86;
  const moonY = zone.y + Math.max(moonR * 2.6, zone.h * 0.1);
  const sky = layer();
  if (sky.context) {
    const c = sky.context;
    const horizon = clamp(farBase / h, 0.3, 0.98);
    const gradient = c.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, colors.skyTop);
    gradient.addColorStop(horizon * 0.55, colors.skyMid);
    gradient.addColorStop(horizon, colors.skyLow);
    gradient.addColorStop(1, colors.skyLow);
    c.fillStyle = gradient;
    c.fillRect(0, 0, w, h);

    // The Milky Way: soft dust along a slanting band, thickened with tiny stars.
    const from = { x: zone.x - zone.w * 0.2, y: farBase * 0.98 };
    const to = { x: w * 1.05, y: farBase * 0.02 };
    for (let i = 0; i < 28; i++) {
      const s = i / 27;
      const bx = lerp(from.x, to.x, s) + between(random, -24, 24) * u;
      const by = lerp(from.y, to.y, s) + Math.sin(s * 5.2) * 26 * u;
      const radius = between(random, 50, 110) * u;
      const dust = c.createRadialGradient(bx, by, 0, bx, by, radius);
      dust.addColorStop(0, rgba(colors.star, 0.04));
      dust.addColorStop(1, rgba(colors.star, 0));
      c.fillStyle = dust;
      c.fillRect(bx - radius, by - radius, radius * 2, radius * 2);
    }
    c.fillStyle = colors.star;
    const faint = Math.round(clamp((w * h) / 2300, 90, 420));
    for (let i = 0; i < faint * 1.6; i++) {
      const onBand = i < faint * 0.6;
      let x: number;
      let y: number;
      if (onBand) {
        const s = random();
        x = lerp(from.x, to.x, s) + (random() + random() - 1) * 70 * u;
        y = lerp(from.y, to.y, s) + Math.sin(s * 5.2) * 26 * u + (random() + random() - 1) * 46 * u;
      } else {
        x = random() * w;
        y = random() * farBase;
      }
      if (y > farRidge(x) - 6 || y < 0) continue;
      const lowFade = 1 - smooth(clamp(y / farBase)) * 0.7;
      c.globalAlpha = (onBand ? between(random, 0.08, 0.3) : between(random, 0.14, 0.55)) * lowFade * (inClear(x, y) ? 0.45 : 1);
      c.beginPath();
      c.arc(x, y, onBand ? between(random, 0.3, 0.6) : between(random, 0.35, 0.95), 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;

    // The moon: a waxing crescent, the dark of it faintly lit by the earth, a halo in the haze.
    const halo = c.createRadialGradient(moonX, moonY, moonR * 0.8, moonX, moonY, moonR * 7);
    halo.addColorStop(0, rgba(colors.moon, 0.17));
    halo.addColorStop(0.35, rgba(colors.moon, 0.05));
    halo.addColorStop(1, rgba(colors.moon, 0));
    c.fillStyle = halo;
    c.fillRect(moonX - moonR * 7, moonY - moonR * 7, moonR * 14, moonR * 14);
    c.fillStyle = rgba(colors.moon, 0.1);
    c.beginPath();
    c.arc(moonX, moonY, moonR, 0, TAU);
    c.fill();
    const crescent = makeSprite(moonR * 2 + 4, moonR * 2 + 4, dpr, (m) => {
      const o = moonR + 2;
      const lit = m.createRadialGradient(o + moonR * 0.35, o + moonR * 0.3, moonR * 0.1, o, o, moonR);
      lit.addColorStop(0, colors.moon);
      lit.addColorStop(1, shade(colors.moon, -0.1));
      m.fillStyle = lit;
      m.beginPath();
      m.arc(o, o, moonR, 0, TAU);
      m.fill();
      m.fillStyle = rgba(shade(colors.moon, -0.4), 0.2);
      for (const [dx, dy, rr] of [
        [0.38, 0.08, 0.22],
        [0.16, 0.46, 0.16],
        [0.55, 0.42, 0.12],
        [0.62, -0.18, 0.1],
      ]) {
        m.beginPath();
        m.arc(o + dx * moonR, o + dy * moonR, rr * moonR, 0, TAU);
        m.fill();
      }
      m.globalCompositeOperation = 'destination-out';
      m.beginPath();
      m.arc(o - moonR * 0.52, o - moonR * 0.3, moonR * 0.97, 0, TAU);
      m.fill();
    });
    c.drawImage(crescent.image, moonX - moonR - 2, moonY - moonR - 2, crescent.w, crescent.h);
  }

  /* ── The land: far hills with a village, a tree line, near hills, the yard ──────────────────── */
  const panes: Pane[] = [];
  const houses: { x: number; y: number; hw: number; hh: number; roof: number }[] = [];
  const houseCount = small ? 10 : 20;
  const leftEdge = small ? 0 : Math.max(0, zone.x - zone.w * 0.04);
  for (let tries = 0; houses.length < houseCount && tries < houseCount * 14; tries++) {
    const x = between(random, leftEdge + 10, w - 10);
    if (Math.abs(x - cx) < pw * 0.68) continue;
    const hw = between(random, 13, 26) * u;
    const hh = between(random, 8, 14) * u;
    const y = farRidge(x) + between(random, 1.5, 4) * u;
    if (y - hh * 1.7 < 0 || y > nearRidge(x) - 3 * u) continue;
    if (houses.some((other) => Math.abs(other.x - x) < (other.hw + hw) * 0.58)) continue;
    houses.push({ x, y, hw, hh, roof: hh * between(random, 0.5, 0.85) });
    const count = hw > 19 * u ? 2 : 1;
    for (let i = 0; i < count; i++) {
      panes.push({ x: x - hw / 2 + (hw * (i + 1)) / (count + 1) - 1.6 * u, y: y - hh * 0.68, w: 3.2 * u, h: 3.9 * u, at: between(random, 0.02, 0.96), on: false, since: -1 });
    }
  }

  const land = layer();
  if (land.context) {
    const c = land.context;
    c.fillStyle = colors.hillFar;
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w + 6; x += 6) c.lineTo(x, farRidge(x));
    c.lineTo(w, h);
    c.closePath();
    c.fill();
    c.fillStyle = mixHex(colors.hillFar, colors.silhouette, 0.42);
    for (const house of houses) {
      c.fillRect(house.x - house.hw / 2, house.y - house.hh, house.hw, house.hh);
      c.beginPath();
      c.moveTo(house.x - house.hw * 0.62, house.y - house.hh + 0.5);
      c.lineTo(house.x, house.y - house.hh - house.roof);
      c.lineTo(house.x + house.hw * 0.62, house.y - house.hh + 0.5);
      c.closePath();
      c.fill();
    }
    // A tree line: rounded crowns along the near ridge, thicker away from the pavilion.
    c.fillStyle = mixHex(colors.hillNear, colors.silhouette, 0.35);
    const trees = small ? 9 : 18;
    for (let i = 0; i < trees; i++) {
      const x = random() * w;
      if (Math.abs(x - cx) < pw * 0.55) continue;
      const r = between(random, 7, 15) * u;
      const y = nearRidge(x);
      for (let j = 0; j < 3; j++) {
        c.beginPath();
        c.arc(x + (j - 1) * r * 0.8, y - r * (j === 1 ? 1.15 : 0.8), r * (j === 1 ? 1 : 0.78), 0, TAU);
        c.fill();
      }
    }
    c.fillStyle = colors.hillNear;
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w + 6; x += 6) c.lineTo(x, nearRidge(x));
    c.lineTo(w, h);
    c.closePath();
    c.fill();
    c.fillStyle = colors.ground;
    c.fillRect(0, gy - 1, w, h - gy + 1);
  }

  /* ── Stars that twinkle, and the odd shooting star ──────────────────────────────────────────── */
  const glints: Glint[] = [];
  const glintCount = Math.round(clamp((w * h) / 9000, 40, 150));
  for (let i = 0; i < glintCount; i++) {
    const x = random() * w;
    const y = random() * farBase * 0.9;
    if (y > farRidge(x) - 14) continue;
    glints.push({
      x,
      y,
      r: between(random, 0.8, 1.9) * Math.max(0.8, u),
      a: between(random, 0.45, 1) * (1 - smooth(clamp(y / farBase)) * 0.6) * (inClear(x, y) ? 0.4 : 1),
      speed: between(random, 0.7, 2.6),
      phase: random() * TAU,
      bright: i < glintCount * 0.07,
      warm: random() < 0.28,
    });
  }
  const starDot = discSprite(10, sharp, colors.star, 1);
  const warmDot = discSprite(10, sharp, mixHex(colors.star, colors.window, 0.4), 1);
  const spikes = makeSprite(28, 28, sharp, (c) => {
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
    ]) {
      const line = c.createLinearGradient(14 - dx * 14, 14 - dy * 14, 14 + dx * 14, 14 + dy * 14);
      line.addColorStop(0, rgba(colors.star, 0));
      line.addColorStop(0.5, rgba(colors.star, 0.85));
      line.addColorStop(1, rgba(colors.star, 0));
      c.strokeStyle = line;
      c.lineWidth = 0.9;
      c.beginPath();
      c.moveTo(14 - dx * 14, 14 - dy * 14);
      c.lineTo(14 + dx * 14, 14 + dy * 14);
      c.stroke();
    }
  });
  let meteor: { x: number; y: number; vx: number; vy: number; age: number } | null = null;
  let nextMeteor = between(random, 5, 10);

  /* ── The pavilion: a joglo roof in three tiers over six columns, open on every side ─────────── */
  const at = (nx: number) => cx + nx * pw;
  const roof = new Path2D();
  roof.moveTo(at(-0.64), ey + pw * 0.012);
  roof.quadraticCurveTo(at(-0.55), ey - pw * 0.02, at(-0.45), ey - pw * 0.085);
  roof.lineTo(at(0.45), ey - pw * 0.085);
  roof.quadraticCurveTo(at(0.55), ey - pw * 0.02, at(0.64), ey + pw * 0.012);
  roof.lineTo(at(0.64), ey + pw * 0.032);
  roof.lineTo(at(-0.64), ey + pw * 0.032);
  roof.closePath();
  roof.moveTo(at(-0.47), ey - pw * 0.075);
  roof.quadraticCurveTo(at(-0.38), ey - pw * 0.13, at(-0.28), ey - pw * 0.205);
  roof.lineTo(at(0.28), ey - pw * 0.205);
  roof.quadraticCurveTo(at(0.38), ey - pw * 0.13, at(0.47), ey - pw * 0.075);
  roof.closePath();
  roof.moveTo(at(-0.29), ey - pw * 0.195);
  roof.quadraticCurveTo(at(-0.17), ey - pw * 0.31, at(-0.08), ey - pw * 0.445);
  roof.lineTo(at(0.08), ey - pw * 0.445);
  roof.quadraticCurveTo(at(0.17), ey - pw * 0.31, at(0.29), ey - pw * 0.195);
  roof.closePath();
  // The ridge’s end ornaments, curling up, and the crown at its middle.
  for (const side of [-1, 1]) {
    roof.moveTo(at(side * 0.07), ey - pw * 0.44);
    roof.quadraticCurveTo(at(side * 0.1), ey - pw * 0.46, at(side * 0.115), ey - pw * 0.495);
    roof.quadraticCurveTo(at(side * 0.09), ey - pw * 0.47, at(side * 0.06), ey - pw * 0.455);
    roof.closePath();
  }
  roof.moveTo(at(-0.012), ey - pw * 0.44);
  roof.lineTo(at(0), ey - pw * 0.49);
  roof.lineTo(at(0.012), ey - pw * 0.44);
  roof.closePath();

  const rims = new Path2D();
  rims.moveTo(at(-0.64), ey + pw * 0.012);
  rims.quadraticCurveTo(at(-0.55), ey - pw * 0.02, at(-0.45), ey - pw * 0.085);
  rims.moveTo(at(0.45), ey - pw * 0.085);
  rims.quadraticCurveTo(at(0.55), ey - pw * 0.02, at(0.64), ey + pw * 0.012);
  rims.moveTo(at(-0.47), ey - pw * 0.075);
  rims.quadraticCurveTo(at(-0.38), ey - pw * 0.13, at(-0.28), ey - pw * 0.205);
  rims.moveTo(at(0.28), ey - pw * 0.205);
  rims.quadraticCurveTo(at(0.38), ey - pw * 0.13, at(0.47), ey - pw * 0.075);
  rims.moveTo(at(-0.29), ey - pw * 0.195);
  rims.quadraticCurveTo(at(-0.17), ey - pw * 0.31, at(-0.08), ey - pw * 0.445);
  rims.lineTo(at(0.08), ey - pw * 0.445);
  rims.quadraticCurveTo(at(0.17), ey - pw * 0.31, at(0.29), ey - pw * 0.195);

  const eaveLine = new Path2D();
  eaveLine.moveTo(at(-0.6), ey + pw * 0.034);
  eaveLine.lineTo(at(0.6), ey + pw * 0.034);

  const frame = new Path2D();
  for (const nx of [-0.4, -0.24, -0.08, 0.08, 0.24, 0.4]) {
    frame.rect(at(nx) - pw * 0.009, ey + pw * 0.03, pw * 0.018, fy - ey - pw * 0.03);
    frame.rect(at(nx) - pw * 0.016, ey + pw * 0.026, pw * 0.032, pw * 0.012);
  }
  frame.rect(at(-0.52), fy, pw * 1.04, gy - fy);
  frame.rect(at(-0.13), gy - pw * 0.02, pw * 0.26, pw * 0.02);
  frame.rect(at(-0.17), gy - pw * 0.008, pw * 0.34, pw * 0.01);

  const roomTop = ey + pw * 0.03;
  const room = { x: at(-0.47), y: roomTop, w: pw * 0.94, h: fy - roomTop };
  let roomLight: CanvasGradient | null = null;
  const lightFor = (context: CanvasRenderingContext2D) => {
    if (roomLight) return roomLight;
    roomLight = context.createRadialGradient(cx, fy - pw * 0.06, 0, cx, fy - pw * 0.06, pw * 0.62);
    roomLight.addColorStop(0, rgba(colors.glow, 0.95));
    roomLight.addColorStop(0.5, rgba(colors.glow, 0.42));
    roomLight.addColorStop(1, rgba(colors.glow, 0));
    return roomLight;
  };
  const lampX = at(-0.27);
  const lampY = roomTop + pw * 0.06;

  const guests: Guest[] = [];
  const guestCount = small ? 14 : 24;
  const order = Array.from({ length: guestCount }, (_, i) => i).sort(() => random() - 0.5);
  for (let i = 0; i < guestCount; i++) {
    const roll = random();
    const kind = roll < 0.3 ? 0 : roll < 0.58 ? 1 : roll < 0.78 ? 2 : roll < 0.92 ? 3 : 4;
    const height = (kind === 4 ? between(random, 0.07, 0.085) : between(random, 0.112, 0.138)) * pw;
    guests.push({
      path: guestPath(kind, height, random),
      x: at(-0.43 + (0.86 * (i + 0.5)) / guestCount + between(random, -0.012, 0.012)),
      at: ((order[i] + 0.4) / guestCount) * 0.94,
      phase: random() * TAU,
      on: false,
      since: -1,
    });
  }

  /* ── Festoon lights: strings from two poles to the eaves and one swag across the front ──────── */
  const poleTop = gy - pw * 0.52;
  const poleL = Math.max(zone.x + 12 * u, at(-1.02));
  const poleR = Math.min(w - 12 * u, at(1.02));
  const strands: Strand[] = [
    { ax: poleL, ay: poleTop, bx: at(-0.64), by: ey + pw * 0.022, sag: pw * 0.06, phase: random() * TAU, bulbs: [] },
    { ax: at(0.64), ay: ey + pw * 0.022, bx: poleR, by: poleTop, sag: pw * 0.06, phase: random() * TAU, bulbs: [] },
    { ax: at(-0.64), ay: ey + pw * 0.034, bx: at(0.64), by: ey + pw * 0.034, sag: pw * 0.075, phase: random() * TAU, bulbs: [] },
  ];
  if (!small && poleR < w - 60 * u) strands.push({ ax: poleR, ay: poleTop, bx: w + 30 * u, by: poleTop - pw * 0.12, sag: pw * 0.05, phase: random() * TAU, bulbs: [] });
  const spacing = 25 * Math.max(0.75, u);
  const allBulbs: { bulb: Bulb; distance: number }[] = [];
  for (const strand of strands) {
    const length = Math.hypot(strand.bx - strand.ax, strand.by - strand.ay) + strand.sag;
    const count = Math.max(4, Math.round(length / spacing));
    for (let i = 0; i < count; i++) {
      const s = (i + 0.5) / count;
      const bulb: Bulb = { s, at: 0, phase: random() * TAU, on: false, since: -1 };
      strand.bulbs.push(bulb);
      allBulbs.push({ bulb, distance: Math.abs(lerp(strand.ax, strand.bx, s) - cx) });
    }
  }
  // The light spreads out from the pavilion, one reply at a time.
  allBulbs.sort((a, b) => a.distance - b.distance);
  allBulbs.forEach(({ bulb }, index) => {
    bulb.at = clamp((index / allBulbs.length) * 0.94 + between(random, -0.02, 0.02), 0.01, 0.97);
  });
  const glow = discSprite(64, sharp, colors.glow, 0.9);
  const lampGlow = discSprite(128, sharp, colors.glow, 0.8);
  const lit = makeSprite(14, 14, sharp, (c) => {
    const globe = c.createRadialGradient(6.4, 6.2, 0.4, 7, 7, 7);
    globe.addColorStop(0, rgba(colors.spark, 1));
    globe.addColorStop(0.42, rgba(colors.bulb, 0.95));
    globe.addColorStop(1, rgba(colors.bulb, 0));
    c.fillStyle = globe;
    c.fillRect(0, 0, 14, 14);
  });
  const dark = makeSprite(14, 14, sharp, (c) => {
    c.fillStyle = rgba(colors.star, 0.16);
    c.beginPath();
    c.arc(7, 7, 4.2, 0, TAU);
    c.fill();
    c.fillStyle = rgba(colors.moon, 0.42);
    c.beginPath();
    c.arc(5.6, 5.4, 1.1, 0, TAU);
    c.fill();
  });

  /* ── Coconut palms either side, swaying in the evening breeze ───────────────────────────────── */
  // On a wide field the words sit to the left of the scene, so the palms gather on the right and keep the words clear.
  const palms: Palm[] = (small ? [zone.x + zone.w * 0.04, zone.x + zone.w * 0.97] : [at(0.94), at(1.16)])
    .filter((x) => x > -40 && x < w + 40)
    .map((x, i) => {
      const height = pw * (!small && i === 1 ? 0.7 : between(random, 0.82, 1.0));
      const fronds: Frond[] = [];
      const count = 11;
      for (let j = 0; j < count; j++) {
        fronds.push({ angle: -Math.PI + (Math.PI * (j + 0.5)) / count + between(random, -0.12, 0.12), length: height * between(random, 0.3, 0.4), droop: between(random, 0.35, 0.75), phase: random() * TAU });
      }
      fronds.push({ angle: Math.PI * 0.18, length: height * 0.26, droop: 0.9, phase: random() * TAU }, { angle: Math.PI * 0.82, length: height * 0.26, droop: 0.9, phase: random() * TAU });
      return { x, height, lean: (x < cx ? -1 : 1) * between(random, 0.08, 0.16), fronds, nuts: 3 + Math.floor(random() * 3) };
    });

  /* ── Fireworks ──────────────────────────────────────────────────────────────────────────────── */
  const shellColors = colors.fireworks.length ? colors.fireworks : [colors.spark];
  const gold = 0;
  const dots = shellColors.map((color) => discSprite(14, sharp, color, 1));
  const whiteDot = discSprite(14, sharp, colors.spark, 1);
  const flashSprite = discSprite(256, 1, colors.spark, 0.9);
  const stars: Star[] = [];
  const rockets: Rocket[] = [];
  const flashes: Flash[] = [];
  const cap = small ? 520 : 1000;
  let show = false;
  let salvo = 0;
  let nextLaunch = 0;

  const spawn = (star: Omit<Star, 'age' | 'seed' | 'tail'>) => {
    if (stars.length >= cap) return;
    stars.push({ ...star, age: 0, seed: random() * TAU, tail: star.tailMax ? [] : null });
  };

  const explode = (x: number, y: number, shell: number, color: number) => {
    const count = Math.round((small ? 64 : 112) * between(random, 0.85, 1.15));
    const speed = (small ? 200 : 320) * u * between(random, 0.85, 1.15);
    const other = (color + 1 + Math.floor(random() * Math.max(1, shellColors.length - 1))) % shellColors.length;
    const tilt = between(random, 0.35, 0.9);
    const turn = random() * TAU;
    for (let i = 0; i < count; i++) {
      // A shell bursts as a sphere: seen from the side, its stars crowd towards the rim.
      const z = between(random, -1, 1);
      const theta = random() * TAU;
      const radius = Math.sqrt(1 - z * z);
      let dx = radius * Math.cos(theta);
      let dy = radius * Math.sin(theta);
      if (shell === RING) {
        const a = (i / count) * TAU;
        const rx = Math.cos(a);
        const ry = Math.sin(a) * tilt;
        dx = rx * Math.cos(turn) - ry * Math.sin(turn);
        dy = rx * Math.sin(turn) + ry * Math.cos(turn);
      }
      const base = shell === WILLOW ? 0.78 : 1;
      const v = speed * base * (shell === RING ? 1 : between(random, 0.88, 1));
      spawn({
        x,
        y,
        vx: dx * v,
        vy: dy * v,
        life: shell === WILLOW ? between(random, 2.6, 3.3) : shell === CHRYSANTHEMUM ? between(random, 1.4, 1.9) : between(random, 1.15, 1.7),
        color: shell === WILLOW ? gold : shell === PISTIL && i % 3 === 0 ? other : color,
        drag: shell === WILLOW ? 0.978 : shell === CHRYSANTHEMUM ? 0.962 : 0.957,
        gravity: (shell === WILLOW ? 105 : 78) * u,
        size: (shell === WILLOW ? 1.4 : 1.8) * Math.max(0.8, u),
        kind: shell === WILLOW ? 2 : shell === CHRYSANTHEMUM ? 1 : shell === CRACKLE ? 3 : 0,
        tailMax: shell === WILLOW ? 16 : shell === CHRYSANTHEMUM ? 8 : 3,
      });
    }
    if (shell === PISTIL || shell === RING) {
      for (let i = 0; i < count * 0.32; i++) {
        const theta = random() * TAU;
        const v = speed * between(random, 0.25, 0.45);
        spawn({ x, y, vx: Math.cos(theta) * v, vy: Math.sin(theta) * v, life: between(random, 0.9, 1.3), color: other, drag: 0.95, gravity: 70 * u, size: 1.6 * Math.max(0.8, u), kind: 0, tailMax: 2 });
      }
    }
    flashes.push({ x, y, age: 0, life: 0.45, size: (small ? 260 : 380) * u });
  };

  const fire = (tx: number, ty: number) => {
    const x0 = clamp(tx + between(random, -36, 36) * u, 10, w - 10);
    const g = 260 * u;
    const rise = Math.max(60, gy - ty);
    const vy = -Math.sqrt(2 * g * rise);
    const time = -vy / g;
    rockets.push({ x: x0, y: gy, vx: (tx - x0) / time, vy, color: Math.floor(random() * shellColors.length), shell: SHELLS[Math.floor(random() * SHELLS.length)], emit: 0 });
  };

  // Shells burst over the pavilion and to its right, clear of the card that waits at the scene’s top left.
  const fireSomewhere = () => {
    const top = Math.max(60 * u, zone.y + zone.h * 0.1);
    const bottom = Math.max(top + 40, Math.min(ey - pw * 0.5, zone.y + zone.h * 0.38));
    fire(zone.x + zone.w * between(random, 0.34, 0.9), between(random, top, bottom));
  };

  const advance = (dt: number) => {
    for (let i = rockets.length - 1; i >= 0; i--) {
      const rocket = rockets[i];
      rocket.vy += 260 * u * dt;
      rocket.x += rocket.vx * dt;
      rocket.y += rocket.vy * dt;
      rocket.emit += dt;
      while (rocket.emit > 0.016) {
        rocket.emit -= 0.016;
        spawn({ x: rocket.x, y: rocket.y, vx: between(random, -18, 18) * u, vy: between(random, 10, 40) * u, life: between(random, 0.3, 0.6), color: gold, drag: 0.9, gravity: 40 * u, size: 0.8 * Math.max(0.8, u), kind: 0, tailMax: 0 });
      }
      if (rocket.vy >= -10 * u) {
        explode(rocket.x, rocket.y, rocket.shell, rocket.color);
        rockets.splice(i, 1);
      }
    }
    const step = Math.min(dt, 0.05) * 60;
    for (let i = stars.length - 1; i >= 0; i--) {
      const star = stars[i];
      star.age += dt;
      if (star.age >= star.life) {
        stars.splice(i, 1);
        continue;
      }
      if (star.tail) {
        star.tail.push(star.x, star.y);
        if (star.tail.length > star.tailMax * 2) star.tail.splice(0, 2);
      }
      const drag = star.drag ** step;
      star.vx *= drag;
      star.vy = star.vy * drag + star.gravity * dt;
      star.x += star.vx * dt;
      star.y += star.vy * dt;
      // Glitter stars crackle as they burn out, throwing tiny white pops.
      if (star.kind === 3 && star.age > star.life * 0.62 && random() < 0.05) {
        spawn({ x: star.x, y: star.y, vx: between(random, -40, 40) * u, vy: between(random, -40, 40) * u, life: 0.12, color: gold, drag: 0.9, gravity: 0, size: 1.2 * Math.max(0.8, u), kind: 0, tailMax: 0 });
      }
    }
    for (let i = flashes.length - 1; i >= 0; i--) {
      flashes[i].age += dt;
      if (flashes[i].age >= flashes[i].life) flashes.splice(i, 1);
    }
  };

  const drawFireworks = (context: CanvasRenderingContext2D) => {
    context.globalCompositeOperation = 'lighter';
    for (const flash of flashes) {
      const fade = (1 - flash.age / flash.life) ** 2;
      const s = flash.size / 256;
      stamp(context, flashSprite, flash.x, flash.y, 0, s, s, fade * 0.24, dpr);
    }
    base(context, dpr);
    context.lineCap = 'round';
    for (const star of stars) {
      if (!star.tail || star.tail.length < 4) continue;
      const fade = (1 - star.age / star.life) ** 1.35;
      context.globalAlpha = fade * (star.kind === 2 ? 0.5 : 0.4);
      context.strokeStyle = shellColors[star.color];
      context.lineWidth = star.size * (star.kind === 2 ? 0.85 : 1.05);
      context.beginPath();
      context.moveTo(star.x, star.y);
      for (let i = star.tail.length - 2; i >= 0; i -= 2) context.lineTo(star.tail[i], star.tail[i + 1]);
      context.stroke();
    }
    for (const star of stars) {
      const life = star.age / star.life;
      let fade = (1 - life) ** 1.35;
      let sprite: Sprite = dots[star.color];
      if (star.kind === 3 && life > 0.55) {
        fade *= Math.sin(star.age * 95 + star.seed) > 0.15 ? 1.5 : 0.06;
        sprite = whiteDot;
      }
      const s = star.size * 0.34;
      stamp(context, sprite, star.x, star.y, 0, s, s, Math.min(1, fade), dpr);
      // White-hot for an instant at birth.
      if (star.age < 0.1) stamp(context, whiteDot, star.x, star.y, 0, s * 0.8, s * 0.8, 1 - star.age / 0.1, dpr);
    }
    for (const rocket of rockets) stamp(context, whiteDot, rocket.x, rocket.y, 0, 0.5, 0.5, 0.95, dpr);
    base(context, dpr);
    context.globalCompositeOperation = 'source-over';
  };

  const drawPalm = (context: CanvasRenderingContext2D, palm: Palm, t: number) => {
    const baseY = gy + 2;
    const tipX = palm.x + Math.sin(palm.lean) * palm.height;
    const tipY = baseY - Math.cos(palm.lean) * palm.height;
    const bendX = palm.x + Math.sin(palm.lean * 0.4) * palm.height * 0.55;
    const bendY = baseY - palm.height * 0.55;
    const thick = palm.height * 0.032;
    context.fillStyle = colors.silhouette;
    context.beginPath();
    context.moveTo(palm.x - thick, baseY);
    context.quadraticCurveTo(bendX - thick * 0.75, bendY, tipX - thick * 0.45, tipY);
    context.lineTo(tipX + thick * 0.45, tipY);
    context.quadraticCurveTo(bendX + thick * 0.75, bendY, palm.x + thick, baseY);
    context.closePath();
    context.fill();
    const breeze = Math.sin(t * 0.55) * 0.5 + Math.sin(t * 1.3) * 0.25;
    context.strokeStyle = colors.silhouette;
    context.lineCap = 'round';
    for (const frond of palm.fronds) {
      const angle = frond.angle + Math.sin(t * 0.9 + frond.phase) * 0.035 + breeze * 0.03;
      const length = frond.length;
      const endX = tipX + Math.cos(angle) * length;
      const endY = tipY + Math.sin(angle) * length + length * frond.droop * 0.5;
      const midX = tipX + Math.cos(angle) * length * 0.55;
      const midY = tipY + Math.sin(angle) * length * 0.55 - length * 0.05;
      context.lineWidth = Math.max(1, palm.height * 0.008);
      context.beginPath();
      context.moveTo(tipX, tipY);
      context.quadraticCurveTo(midX, midY, endX, endY);
      context.stroke();
      // Leaflets hang off both sides of the rib, shorter towards the tip, drooping with it.
      context.lineWidth = Math.max(0.8, palm.height * 0.0045);
      context.beginPath();
      for (let i = 2; i <= 14; i++) {
        const s = i / 15;
        const px = (1 - s) * (1 - s) * tipX + 2 * (1 - s) * s * midX + s * s * endX;
        const py = (1 - s) * (1 - s) * tipY + 2 * (1 - s) * s * midY + s * s * endY;
        const leaf = length * 0.2 * (1 - s * 0.7);
        for (const side of [-1, 1]) {
          const a = angle + side * 1.15;
          context.moveTo(px, py);
          context.lineTo(px + Math.cos(a) * leaf * 0.6, py + Math.sin(a) * leaf * 0.6 + leaf * 0.55);
        }
      }
      context.stroke();
    }
    for (let i = 0; i < palm.nuts; i++) {
      context.beginPath();
      context.arc(tipX + (i - palm.nuts / 2) * palm.height * 0.022, tipY + palm.height * 0.03 + (i % 2) * palm.height * 0.012, palm.height * 0.016, 0, TAU);
      context.fill();
    }
  };

  const point = (strand: Strand, s: number, sag: number) => {
    const qx = (strand.ax + strand.bx) / 2;
    const qy = (strand.ay + strand.by) / 2 + sag * 2;
    const a = (1 - s) * (1 - s);
    const b = 2 * (1 - s) * s;
    const c = s * s;
    return { x: a * strand.ax + b * qx + c * strand.bx, y: a * strand.ay + b * qy + c * strand.by };
  };

  return {
    launch(x, y) {
      fire(clamp(x, 20, w - 20), clamp(y, 36 * u, Math.max(40 * u, farBase - 30 * u)));
    },
    reset() {
      stars.length = 0;
      rockets.length = 0;
      flashes.length = 0;
      show = false;
      meteor = null;
    },
    freeze() {
      stars.length = 0;
      rockets.length = 0;
      flashes.length = 0;
      const top = Math.max(40 * u, zone.y + zone.h * 0.04);
      explode(zone.x + zone.w * 0.3, top + zone.h * 0.1, PEONY, 1 % shellColors.length);
      explode(zone.x + zone.w * 0.72, top + zone.h * 0.02, CHRYSANTHEMUM, gold);
      for (let i = 0; i < 40; i++) advance(1 / 60);
      flashes.length = 0;
    },
    draw(context, t, dt, story, live) {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.globalAlpha = 1;
      context.globalCompositeOperation = 'source-over';
      context.drawImage(sky.canvas, 0, 0);
      base(context, dpr);

      // The last of the evening on the horizon, fading as night comes on.
      const dusk = 1 - story.night;
      if (dusk > 0.01) {
        const evening = context.createLinearGradient(0, farBase, 0, farBase - h * 0.5);
        evening.addColorStop(0, rgba(colors.dusk, 0.42 * dusk));
        evening.addColorStop(1, rgba(colors.dusk, 0));
        context.fillStyle = evening;
        context.fillRect(0, 0, w, farBase + 4);
      }

      context.globalCompositeOperation = 'lighter';
      for (const star of glints) {
        const twinkle = 0.72 + 0.28 * Math.sin(t * star.speed + star.phase) * (0.6 + 0.4 * Math.sin(t * star.speed * 0.37 + star.phase * 2));
        const alpha = star.a * twinkle * story.night;
        if (alpha < 0.01) continue;
        const s = star.r / 3.2;
        stamp(context, star.warm ? warmDot : starDot, star.x, star.y, 0, s, s, alpha, dpr);
        if (star.bright) stamp(context, spikes, star.x, star.y, 0, s * 0.9, s * 0.9, alpha * 0.75, dpr);
      }
      base(context, dpr);

      if (live && story.night > 0.85 && !meteor && t > nextMeteor) {
        const angle = between(random, 0.35, 0.6);
        meteor = { x: between(random, zone.x, zone.x + zone.w * 0.7), y: between(random, 10, farBase * 0.35), vx: Math.cos(angle) * 820 * u, vy: Math.sin(angle) * 820 * u, age: 0 };
        nextMeteor = t + between(random, 9, 17);
      }
      if (meteor) {
        if (live) {
          meteor.age += dt;
          meteor.x += meteor.vx * dt;
          meteor.y += meteor.vy * dt;
        }
        const fade = Math.sin(clamp(meteor.age / 0.7) * Math.PI);
        const length = 110 * u;
        const speed = Math.hypot(meteor.vx, meteor.vy);
        const tx = meteor.x - (meteor.vx / speed) * length;
        const ty = meteor.y - (meteor.vy / speed) * length;
        const streak = context.createLinearGradient(meteor.x, meteor.y, tx, ty);
        streak.addColorStop(0, rgba(colors.star, 0.9 * fade));
        streak.addColorStop(1, rgba(colors.star, 0));
        context.strokeStyle = streak;
        context.lineWidth = 1.4 * u;
        context.lineCap = 'round';
        context.beginPath();
        context.moveTo(meteor.x, meteor.y);
        context.lineTo(tx, ty);
        context.stroke();
        if (meteor.age > 0.7) meteor = null;
      }

      // Fireworks go up far behind the hills.
      if (live) {
        if (story.finale) {
          if (!show) {
            show = true;
            salvo = small ? 2 : 3;
            nextLaunch = t + 0.15;
          }
          if (t >= nextLaunch && stars.length < cap * 0.8) {
            fireSomewhere();
            if (salvo > 0) {
              salvo -= 1;
              nextLaunch = t + 0.34;
            } else {
              // Now and then two go up together, the way a display builds.
              if (random() < 0.3) salvo = 1;
              nextLaunch = t + between(random, 0.9, 2.1);
            }
          }
        } else {
          show = false;
        }
        advance(dt);
      }
      drawFireworks(context);

      context.setTransform(1, 0, 0, 1, 0, 0);
      context.drawImage(land.canvas, 0, 0);
      base(context, dpr);

      // The hills catch the light of each burst.
      let burst = 0;
      for (const flash of flashes) burst = Math.max(burst, (1 - flash.age / flash.life) ** 2);
      if (burst > 0.01) {
        context.globalCompositeOperation = 'lighter';
        context.globalAlpha = burst * 0.06;
        context.fillStyle = colors.spark;
        context.fillRect(0, 0, w, h);
        context.globalCompositeOperation = 'source-over';
        context.globalAlpha = 1;
      }

      // Windows across the village, lit as each guest opens their link.
      for (const pane of panes) {
        const on = story.opened >= pane.at;
        if (on && !pane.on && live) pane.since = t;
        pane.on = on;
        if (!on) continue;
        const ramp = !live || pane.since < 0 ? 1 : smooth(clamp((t - pane.since) / 0.35));
        context.globalAlpha = ramp;
        context.fillStyle = colors.window;
        context.fillRect(pane.x, pane.y, pane.w, pane.h);
      }
      context.globalCompositeOperation = 'lighter';
      for (const pane of panes) {
        if (!pane.on) continue;
        const ramp = !live || pane.since < 0 ? 1 : smooth(clamp((t - pane.since) / 0.35));
        stamp(context, glow, pane.x + pane.w / 2, pane.y + pane.h / 2, 0, 0.32 * u, 0.32 * u, ramp * 0.55, dpr);
      }
      base(context, dpr);
      context.globalCompositeOperation = 'source-over';

      for (const palm of palms) drawPalm(context, palm, t);

      // The pavilion fills with light as it fills with guests.
      const level = clamp(0.05 + story.lamp * 0.1 + story.replies * 0.85);
      context.globalCompositeOperation = 'lighter';
      context.save();
      context.beginPath();
      context.rect(room.x, room.y, room.w, room.h);
      context.clip();
      context.globalAlpha = level;
      context.fillStyle = lightFor(context);
      context.fillRect(room.x, room.y, room.w, room.h);
      context.restore();
      base(context, dpr);
      // Light spilling out across the yard.
      context.save();
      context.translate(cx, gy + pw * 0.01);
      context.scale(1, 0.16);
      const pool = context.createRadialGradient(0, 0, 0, 0, 0, pw * 0.85);
      pool.addColorStop(0, rgba(colors.glow, 0.55 * level));
      pool.addColorStop(1, rgba(colors.glow, 0));
      context.fillStyle = pool;
      context.fillRect(-pw * 0.85, -pw * 0.85, pw * 1.7, pw * 1.7);
      context.restore();
      base(context, dpr);
      if (story.lamp > 0.01) {
        stamp(context, lampGlow, lampX, lampY, 0, (pw * 0.42) / 128, (pw * 0.42) / 128, story.lamp * 0.7, dpr);
        stamp(context, lit, lampX, lampY, 0, 0.75 * u, 0.75 * u, story.lamp, dpr);
      }
      base(context, dpr);
      context.globalCompositeOperation = 'source-over';

      context.fillStyle = colors.silhouette;
      for (const guest of guests) {
        const on = story.replies >= guest.at;
        if (on && !guest.on && live) guest.since = t;
        guest.on = on;
        if (!on) continue;
        const ramp = !live || guest.since < 0 ? 1 : easeOutCubic(clamp((t - guest.since) / 0.5));
        const sway = Math.sin(t * 0.7 + guest.phase) * pw * 0.003;
        const bob = Math.sin(t * 1.3 + guest.phase) * pw * 0.0015;
        context.setTransform(dpr, 0, 0, dpr, dpr * (guest.x + sway), dpr * (fy + (1 - ramp) * pw * 0.02 + bob));
        context.globalAlpha = ramp;
        context.fill(guest.path);
      }
      base(context, dpr);

      context.fillStyle = colors.silhouette;
      context.fill(roof);
      context.fill(frame);
      context.lineCap = 'round';
      context.strokeStyle = colors.moon;
      context.globalAlpha = 0.16;
      context.lineWidth = 1.2 * u;
      context.stroke(rims);
      context.strokeStyle = colors.glow;
      context.globalAlpha = level * 0.75;
      context.lineWidth = 1.8 * u;
      context.stroke(eaveLine);
      context.globalAlpha = 1;

      // Poles, then the strings of bulbs.
      context.strokeStyle = colors.silhouette;
      context.lineWidth = 2.6 * u;
      for (const x of [poleL, poleR]) {
        context.beginPath();
        context.moveTo(x, gy + 2);
        context.lineTo(x, poleTop - 4 * u);
        context.stroke();
      }
      for (const strand of strands) {
        const sag = strand.sag * (1 + Math.sin(t * 0.7 + strand.phase) * 0.04);
        context.strokeStyle = colors.silhouette;
        context.globalAlpha = 0.95;
        context.lineWidth = 1.1 * u;
        context.beginPath();
        context.moveTo(strand.ax, strand.ay);
        context.quadraticCurveTo((strand.ax + strand.bx) / 2, (strand.ay + strand.by) / 2 + sag * 2, strand.bx, strand.by);
        context.stroke();
        for (const bulb of strand.bulbs) {
          const on = story.replies >= bulb.at;
          if (on && !bulb.on && live) bulb.since = t;
          bulb.on = on;
          const { x, y } = point(strand, bulb.s, sag);
          const swing = Math.sin(t * 1.25 + bulb.phase) * 0.09;
          const hx = x + Math.sin(swing) * 6 * u;
          const hy = y + Math.cos(swing) * 6 * u;
          const brightness = on ? (!live || bulb.since < 0 ? 1 : catchAt(t - bulb.since)) * (0.94 + Math.sin(t * 3 + bulb.phase) * 0.04) : 0;
          base(context, dpr);
          context.globalAlpha = 1;
          context.fillStyle = colors.silhouette;
          context.fillRect(x - 1.4 * u, y - 0.5 * u, 2.8 * u, 3.6 * u);
          if (brightness > 0) {
            context.globalCompositeOperation = 'lighter';
            stamp(context, glow, hx, hy, 0, 0.72 * u, 0.72 * u, brightness * 0.55, dpr);
            stamp(context, lit, hx, hy, 0, 0.9 * u, 0.9 * u, brightness, dpr);
            context.globalCompositeOperation = 'source-over';
          }
          if (brightness < 1) stamp(context, dark, hx, hy, 0, 0.9 * u, 0.9 * u, 1 - brightness, dpr);
        }
      }
      base(context, dpr);
      context.globalAlpha = 1;
    },
  };
}

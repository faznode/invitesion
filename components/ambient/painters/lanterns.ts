import { base, between, clamp, damp, discSprite, easeOutCubic, inClearing, makeSprite, pick, progress, rgba, rng, scatter, shade, smooth, stamp, TAU, unitOf, type Sprite } from '../kit';
import type { PainterFactory } from '../types';

/**
 * Lanterns, the community world's living layer: a night market after dark.
 *
 * Stars come out over a deep teal sky, a string of festoon bulbs lights up one by one and sways, paper sky lanterns
 * rise slowly with their flames flickering, and every few seconds a firework climbs and opens over the far side of
 * the field. A tap on the empty sky sends one up to burst right there.
 *
 * variant `no-lights`: leave out the festoon string (the community hero hangs its own, in 3D).
 * colors: bulb, ember, coral, teal, starlight, janur
 */

type Star = { x: number; y: number; size: number; freq: number; phase: number; bright: boolean };
type Bulb = { s: number; phase: number; flicker: number; color: string };
type Wire = { y: number; sag: number; phase: number; bulbs: Bulb[]; delay: number };
type Lantern = { x: number; period: number; offset: number; size: number; amp: number; freq: number; phase: number; delay: number };
type Particle = { x: number; y: number; px: number; py: number; vx: number; vy: number; age: number; life: number; color: string };
type Rocket = { x: number; y: number; fromY: number; toY: number; age: number; climb: number; colors: string[] } | null;

function lanternSprite(body: string, glow: string, scale: number): Sprite {
  const w = 30;
  const h = 40;
  return makeSprite(
    w,
    h,
    scale,
    (c) => {
      // A paper sky lantern: wide at the top, narrowing to the open ring where the flame sits, lit from inside.
      c.beginPath();
      c.moveTo(w * 0.1, h * 0.08);
      c.quadraticCurveTo(w / 2, -h * 0.04, w * 0.9, h * 0.08);
      c.lineTo(w * 0.74, h * 0.9);
      c.quadraticCurveTo(w / 2, h * 0.97, w * 0.26, h * 0.9);
      c.closePath();
      const paper = c.createLinearGradient(0, 0, 0, h);
      paper.addColorStop(0, shade(body, -0.25));
      paper.addColorStop(0.6, body);
      paper.addColorStop(1, shade(glow, 0.5));
      c.fillStyle = paper;
      c.fill();
      const core = c.createRadialGradient(w / 2, h * 0.78, 0, w / 2, h * 0.7, w * 0.55);
      core.addColorStop(0, 'rgba(255,250,225,0.85)');
      core.addColorStop(1, 'rgba(255,250,225,0)');
      c.fillStyle = core;
      c.fill();
      c.strokeStyle = rgba(shade(body, -0.4), 0.35);
      c.lineWidth = 0.7;
      // The bamboo ribs follow the taper: wide at the crown, close together at the ring.
      for (const f of [0.3, 0.5, 0.7]) {
        c.beginPath();
        c.moveTo(w * (0.1 + 0.8 * f), h * 0.07);
        c.lineTo(w * (0.26 + 0.48 * f), h * 0.9);
        c.stroke();
      }
      c.fillStyle = 'rgba(255,255,240,0.95)';
      c.beginPath();
      c.ellipse(w / 2, h * 0.9, w * 0.07, h * 0.04, 0, 0, TAU);
      c.fill();
    },
    0.5,
    0.5,
  );
}

function bulbSprite(color: string, scale: number): Sprite {
  const w = 12;
  const h = 18;
  return makeSprite(
    w,
    h,
    scale,
    (c) => {
      c.fillStyle = '#2a2a2a';
      c.fillRect(w * 0.34, 0, w * 0.32, h * 0.22);
      c.beginPath();
      c.moveTo(w * 0.3, h * 0.2);
      c.bezierCurveTo(-w * 0.02, h * 0.5, w * 0.16, h, w / 2, h);
      c.bezierCurveTo(w * 0.84, h, w * 1.02, h * 0.5, w * 0.7, h * 0.2);
      c.closePath();
      const g = c.createRadialGradient(w / 2, h * 0.62, 0, w / 2, h * 0.62, w * 0.6);
      g.addColorStop(0, '#fffdf0');
      g.addColorStop(0.5, shade(color, 0.3));
      g.addColorStop(1, color);
      c.fillStyle = g;
      c.fill();
    },
    0.5,
    0,
  );
}

const lanterns: PainterFactory = ({ width: w, height: h, colors, seed, layout, dpr, density, variant }) => {
  const [bulbColor, ember, coral, teal, starlight, janur] = colors;
  const random = rng(seed * 2909 + 17);
  const u = unitOf(w, h);
  const scale = Math.min(dpr * 1.25, 3);
  const glow = discSprite(64, Math.min(dpr, 2), bulbColor, 0.75);
  const emberGlow = discSprite(64, Math.min(dpr, 2), ember, 0.6);
  const flash = discSprite(128, 1, starlight, 0.8);
  const lanternLooks = [lanternSprite(ember, bulbColor, scale), lanternSprite(coral, bulbColor, scale), lanternSprite(janur, bulbColor, scale)];
  const bulbs = [bulbSprite(bulbColor, scale), bulbSprite(janur, scale)];
  const fireworkColors = [bulbColor, coral, teal, starlight, janur];

  const stars: Star[] = [];
  const starCount = Math.round(clamp(((w * h) / (1100 * 700)) * 70 * density, 14, 90));
  for (let i = 0; i < starCount; i++) {
    stars.push({ x: random() * w, y: random() * h * 0.8, size: between(random, 0.5, 1.5) * Math.max(0.7, u), freq: between(random, 0.6, 2.2), phase: random() * TAU, bright: random() < 0.12 });
  }

  const wires: Wire[] = [];
  if (variant !== 'no-lights') {
    const count = layout === 'tile' ? 1 : 2;
    // A centred field can let the string dip; over words on the left it stays high and shallow, above the head.
    const shallow = layout !== 'frame';
    for (let i = 0; i < count; i++) {
      const gap = 36 * u;
      const length = w * 1.1;
      const bulbsOnWire: Bulb[] = [];
      for (let s = gap / length / 2; s < 1; s += gap / length) bulbsOnWire.push({ s, phase: random() * TAU, flicker: random() < 0.08 ? between(random, 7, 13) : 0, color: random() < 0.25 ? 'janur' : 'bulb' });
      wires.push({
        y: (shallow ? (i === 0 ? 0.015 : 0.045) : i === 0 ? 0.04 : 0.1) * h,
        sag: (shallow ? (i === 0 ? 0.05 : 0.075) : i === 0 ? 0.11 : 0.15) * h,
        phase: random() * TAU,
        bulbs: bulbsOnWire,
        delay: 0.3 + i * 0.5,
      });
    }
  }

  const sky: Lantern[] = [];
  const lanternCount = Math.round(clamp(((w * h) / (1100 * 700)) * 12 * density, 3, 16));
  for (let i = 0; i < lanternCount; i++) {
    const at = scatter(random, layout, w, h, 30);
    sky.push({ x: at.x, period: between(random, 26, 42), offset: random(), size: between(random, 0.6, 1.25) * u, amp: between(random, 10, 30) * u, freq: between(random, 0.2, 0.4), phase: random() * TAU, delay: 0.6 + i * 0.35 });
  }

  const particles: Particle[] = [];
  let rocket: Rocket = null;
  let nextLaunch = 1.6;
  let lastT = 0;
  let wind = 0;

  const burst = (x: number, y: number, palette: string[]) => {
    const count = Math.round(clamp(58 * density, 26, 70));
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + between(random, -0.06, 0.06);
      const speed = between(random, 120, 250) * u * (i % 3 === 0 ? 0.6 : 1);
      particles.push({ x, y, px: x, py: y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, age: 0, life: between(random, 1.6, 2.6), color: palette[i % palette.length] });
    }
    particles.push({ x, y, px: x, py: y, vx: 0, vy: 0, age: 0, life: 0.35, color: '#flash' });
  };

  const launchSpot = () => {
    const at = scatter(random, layout, w, h * 0.55, 40);
    return { x: at.x, y: clamp(at.y, h * 0.1, h * 0.42) };
  };

  return {
    settle: 3.5,
    poke(x, y) {
      burst(x, y, [pick(random, fireworkColors), pick(random, fireworkColors)]);
    },
    draw(context, { t, dt, pointer, energy }) {
      const step = t - lastT > 0 && t - lastT < 0.1 ? t - lastT : dt;
      lastT = t;
      wind = damp(wind, pointer.inside ? clamp(pointer.vx / 900, -1, 1) : 0, 1.5, dt || 1);

      // Stars.
      base(context, dpr);
      for (let i = 0; i < stars.length; i++) {
        const star = stars[i];
        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * star.freq + star.phase)) ** 2;
        const appear = smooth(progress(t, 0.2 + (i % 30) * 0.05, 1.2));
        context.globalAlpha = twinkle * appear * (star.bright ? 1 : 0.7);
        context.fillStyle = starlight;
        context.fillRect(star.x, star.y, star.size, star.size);
        if (star.bright) {
          context.globalAlpha *= 0.5;
          context.fillRect(star.x - star.size * 2, star.y + star.size / 2 - 0.4, star.size * 5, 0.8);
          context.fillRect(star.x + star.size / 2 - 0.4, star.y - star.size * 2, 0.8, star.size * 5);
        }
      }

      // Sky lanterns, rising.
      for (const lantern of sky) {
        const climb = (t / lantern.period + lantern.offset) % 1;
        const y = h + 50 * u - climb * (h + 160 * u);
        const x = lantern.x + Math.sin(t * lantern.freq + lantern.phase) * lantern.amp + wind * 40 * u;
        const flame = 0.82 + 0.18 * Math.sin(t * 7 + lantern.phase) * Math.sin(t * 3.1 + lantern.phase * 2);
        const appear = smooth(progress(t, lantern.delay, 2)) * smooth(clamp(climb * 8)) * smooth(clamp((1 - climb) * 4));
        const alpha = appear * (inClearing(layout, w, h, x, y) ? 0.55 : 1);
        context.globalCompositeOperation = 'lighter';
        stamp(context, emberGlow, x, y + 8 * lantern.size, 0, lantern.size * 2.2 * flame, lantern.size * 2.2 * flame, alpha * 0.7, dpr);
        context.globalCompositeOperation = 'source-over';
        stamp(context, lanternLooks[Math.floor(lantern.phase) % lanternLooks.length], x, y, Math.sin(t * lantern.freq * 1.3 + lantern.phase) * 0.06, lantern.size, lantern.size, alpha * (0.85 + 0.15 * flame), dpr);
      }

      // Festoon bulbs come on one after another, then sway with the wire.
      for (const wire of wires) {
        const lit = progress(t, wire.delay, 1.8);
        const swing = Math.sin(t * 0.8 + wire.phase) * 0.012 * h + wind * 6 * u;
        const at = (s: number) => {
          const x = -w * 0.05 + s * w * 1.1;
          const f = (s - 0.5) * 2;
          return [x + swing * (1 - f * f) * 0.4, wire.y + wire.sag * (1 - f * f) + swing * (1 - f * f)] as const;
        };
        base(context, dpr);
        context.strokeStyle = rgba('#000000', 0.45);
        context.lineWidth = 1.2;
        context.beginPath();
        for (let i = 0; i <= 40; i++) {
          const [x, y] = at(i / 40);
          if (i) context.lineTo(x, y);
          else context.moveTo(x, y);
        }
        context.stroke();
        for (const bulb of wire.bulbs) {
          const on = smooth(clamp((lit - bulb.s) * 6));
          const [x, y] = at(bulb.s);
          const flicker = bulb.flicker ? 0.6 + 0.4 * Math.max(0, Math.sin(t * bulb.flicker + bulb.phase)) : 1;
          const brightness = on * (0.8 + 0.2 * Math.sin(t * 1.3 + bulb.phase)) * flicker * (1 + energy * 0.15);
          const hang = Math.sin(t * 1.2 + bulb.phase) * 0.08;
          context.globalCompositeOperation = 'lighter';
          stamp(context, glow, x, y + 10 * u, 0, u * 1.25, u * 1.25, brightness * 0.9, dpr);
          context.globalCompositeOperation = 'source-over';
          stamp(context, bulbs[bulb.color === 'janur' ? 1 : 0], x, y, hang, u, u, 0.35 + on * 0.65, dpr);
        }
      }

      // Fireworks: a rocket climbs, then opens.
      if (step > 0 && !rocket && t >= nextLaunch) {
        const spot = launchSpot();
        rocket = { x: spot.x, y: h + 10, fromY: h + 10, toY: spot.y, age: 0, climb: between(random, 0.9, 1.25), colors: [pick(random, fireworkColors), pick(random, fireworkColors)] };
        nextLaunch = t + between(random, 3.6, 6.2);
      }
      if (rocket && step > 0) {
        rocket.age += step;
        const k = easeOutCubic(clamp(rocket.age / rocket.climb));
        const prev = rocket.y;
        rocket.y = rocket.fromY + (rocket.toY - rocket.fromY) * k;
        base(context, dpr);
        context.globalCompositeOperation = 'lighter';
        context.strokeStyle = rgba(bulbColor, 0.75);
        context.lineWidth = 1.6;
        context.beginPath();
        context.moveTo(rocket.x, rocket.y);
        context.lineTo(rocket.x, Math.min(h, prev + 26 * u));
        context.stroke();
        context.globalCompositeOperation = 'source-over';
        if (k >= 1) {
          burst(rocket.x, rocket.y, rocket.colors);
          rocket = null;
        }
      }
      if (particles.length) {
        context.globalCompositeOperation = 'lighter';
        base(context, dpr);
        context.lineCap = 'round';
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.age += step;
          if (p.age > p.life) {
            particles.splice(i, 1);
            continue;
          }
          if (p.color === '#flash') {
            const fade = 1 - p.age / p.life;
            stamp(context, flash, p.x, p.y, 0, 2.4 * u, 2.4 * u, fade * 0.8, dpr);
            base(context, dpr);
            continue;
          }
          const drag = Math.exp(-1.5 * step);
          p.px = p.x;
          p.py = p.y;
          p.vx = p.vx * drag + wind * 20 * step;
          p.vy = p.vy * drag + 70 * u * step;
          p.x += p.vx * step;
          p.y += p.vy * step;
          const life = p.age / p.life;
          const sparkle = life > 0.6 ? 0.55 + 0.45 * Math.sin(p.age * 40 + i) : 1;
          context.globalAlpha = (1 - smooth(life)) * sparkle;
          context.strokeStyle = p.color;
          context.lineWidth = 2 * Math.max(0.7, u) * (1 - life * 0.5);
          context.beginPath();
          context.moveTo(p.px - p.vx * 0.03, p.py - p.vy * 0.03);
          context.lineTo(p.x, p.y);
          context.stroke();
        }
        context.globalCompositeOperation = 'source-over';
      }
      base(context, dpr);
    },
  };
};

export default lanterns;

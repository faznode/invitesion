import { anchors, base, between, clamp, damp, easeOutBack, easeOutCubic, inClearing, makeSprite, pick, progress, rgba, rng, shade, smooth, stamp, TAU, unitOf, wobble, type Sprite } from '../kit';
import type { PainterFactory } from '../types';

/**
 * Party, the birthday world's living layer.
 *
 * Bunches of balloons float up into the corners and stay there, tied, bobbing and leaning on their strings; curly
 * streamers unroll from the top edge; confetti falls, flipping as it goes; and every few seconds a party popper goes
 * off from a lower corner. A tap on the empty field sets one off right there.
 *
 * variant `no-bunches`: keep the lower corners free of tied bunches (the birthday hero ties its own, in 3D).
 * colors: sunshine, teal, sky, bubblegum, cream, navy
 */

/** A balloon tied below (`hanging` false) or bumping along the top edge with its string loose (`hanging` true). */
type Balloon = { x: number; y: number; size: number; color: number; phase: number; delay: number; endX: number; endY: number; hanging: boolean };
type Freebie = { x: number; period: number; offset: number; size: number; color: number; phase: number };
type Streamer = { x: number; length: number; amp: number; freq: number; speed: number; color: string; width: number; delay: number; phase: number };
type Bit = { x: number; period: number; offset: number; amp: number; freq: number; phase: number; spin: number; flip: number; size: number; color: string; shape: number };
type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; spin: number; flip: number; size: number; color: string; shape: number; phase: number };

function balloonSprite(color: string, scale: number): Sprite {
  const w = 60;
  const h = 76;
  return makeSprite(
    w,
    h,
    scale,
    (c) => {
      const cx = w / 2;
      const cy = 35;
      const rx = 26;
      const ry = 31;
      c.beginPath();
      c.moveTo(cx, cy - ry);
      c.bezierCurveTo(cx + rx * 1.36, cy - ry, cx + rx * 1.12, cy + ry * 0.78, cx, cy + ry);
      c.bezierCurveTo(cx - rx * 1.12, cy + ry * 0.78, cx - rx * 1.36, cy - ry, cx, cy - ry);
      const body = c.createRadialGradient(cx - rx * 0.38, cy - ry * 0.42, 2, cx, cy, ry * 1.15);
      body.addColorStop(0, shade(color, 0.42));
      body.addColorStop(0.35, color);
      body.addColorStop(1, shade(color, -0.32));
      c.fillStyle = body;
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.55)';
      c.beginPath();
      c.ellipse(cx - rx * 0.42, cy - ry * 0.46, rx * 0.2, ry * 0.3, -0.5, 0, TAU);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.35)';
      c.beginPath();
      c.ellipse(cx - rx * 0.18, cy - ry * 0.78, rx * 0.07, ry * 0.07, 0, 0, TAU);
      c.fill();
      c.fillStyle = shade(color, -0.25);
      c.beginPath();
      c.moveTo(cx, cy + ry - 1);
      c.lineTo(cx - 4.5, cy + ry + 7);
      c.quadraticCurveTo(cx, cy + ry + 5, cx + 4.5, cy + ry + 7);
      c.closePath();
      c.fill();
    },
    0.5,
    (35 + 31 + 7) / 76,
  );
}

const party: PainterFactory = ({ width: w, height: h, colors, seed, layout, dpr, density, variant }) => {
  const [sun, teal, sky, gum, cream, navy] = colors;
  const random = rng(seed * 4241 + 5);
  const u = unitOf(w, h);
  const scale = Math.min(dpr * 1.25, 3);
  const balloonColors = [sun, teal, sky, gum, cream];
  const sprites = balloonColors.map((color) => balloonSprite(color, scale));
  const confettiColors = [sun, teal, sky, gum, cream, navy];
  const string = rgba(navy, 0.42);
  const small = layout === 'tile';

  const balloons: Balloon[] = [];
  const spots = anchors(layout, w, h);
  const bunchSpots = layout === 'frame' ? [0, 1, 4, 5] : layout === 'split' ? [0, 1, 3] : layout === 'tile' ? [0, 1] : [0, 1];
  bunchSpots.forEach((spot, order) => {
    const anchor = spots[spot];
    const top = anchor.y < h * 0.3;
    const s = anchor.scale * u;
    const count = small ? 3 : top ? 2 + Math.round(random()) : 3 + Math.round(random());
    const inward = anchor.x < w / 2 ? 1 : -1;
    if (top) {
      // Balloons that got away and stopped against the top edge, strings hanging loose.
      for (let i = 0; i < count; i++) {
        balloons.push({
          x: anchor.x + inward * (i * between(random, 52, 70) - 6) * s,
          y: between(random, 86, 140) * s,
          size: between(random, 0.95, 1.25) * s * 1.2,
          color: (order * 2 + i + 1) % balloonColors.length,
          phase: random() * TAU,
          delay: 0.5 + order * 0.3 + i * 0.18,
          endX: 0,
          endY: 0,
          hanging: true,
        });
      }
      return;
    }
    if (variant === 'no-bunches') return;
    // A bunch in a lower corner, tied to a weight just below the field.
    const endX = anchor.x + inward * -10 * u;
    const endY = h + 30 * u;
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) / 2) * between(random, 0.24, 0.36);
      const reach = between(random, 120, 210) * s;
      const angle = -Math.PI / 2 + spread + inward * 0.22;
      balloons.push({
        x: endX + Math.cos(angle) * reach,
        y: endY + Math.sin(angle) * reach,
        size: between(random, 0.9, 1.3) * s * 1.15,
        color: (order * 2 + i) % balloonColors.length,
        phase: random() * TAU,
        delay: 0.15 + order * 0.35 + i * 0.16,
        endX,
        endY,
        hanging: false,
      });
    }
  });
  balloons.sort((a, b) => a.size - b.size);

  const freebies: Freebie[] = [];
  const freeCount = small ? 1 : 3;
  for (let i = 0; i < freeCount; i++) {
    // Spread round the cycle so one is always somewhere in the field, never all below it at once.
    const lane = layout === 'frame' ? (i % 2 ? between(random, 0.84, 0.95) : between(random, 0.05, 0.16)) : between(random, 0.6, 0.95);
    freebies.push({ x: lane * w, period: between(random, 20, 28), offset: 0.25 + i / freeCount + random() * 0.15, size: between(random, 0.6, 0.85) * u, color: (i + 2) % balloonColors.length, phase: random() * TAU });
  }

  const streamers: Streamer[] = [];
  if (layout !== 'band') {
    const count = small ? 2 : 4;
    // Streamers hang where the words are not: both edges of a centred field, the right half of a split or a tile.
    const sides: [number, number][] = layout === 'frame' ? [[0.03, 0.2], [0.8, 0.97]] : [[0.56, 0.74], [0.8, 0.98]];
    for (let i = 0; i < count; i++) {
      const [lo, hi] = sides[i % 2];
      const side = between(random, lo, hi);
      streamers.push({
        x: side * w,
        length: h * between(random, 0.22, 0.42),
        amp: between(random, 11, 18) * u,
        freq: between(random, 0.05, 0.075) / u,
        speed: between(random, 1.6, 2.6),
        color: pick(random, [sun, teal, sky, gum, cream]),
        width: between(random, 6, 8.5) * u,
        delay: 0.6 + i * 0.22,
        phase: random() * TAU,
      });
    }
  }

  const bits: Bit[] = [];
  const bitCount = Math.round(clamp(((w * h) / (1100 * 700)) * 84 * density, 16, 110));
  for (let i = 0; i < bitCount; i++) {
    bits.push({
      x: random() * w,
      period: between(random, 8, 14),
      offset: random(),
      amp: between(random, 10, 40) * u,
      freq: between(random, 0.4, 1.1),
      phase: random() * TAU,
      spin: between(random, -2.4, 2.4),
      flip: between(random, 1.6, 4),
      size: between(random, 1.2, 1.9) * u,
      color: pick(random, confettiColors),
      shape: Math.floor(random() * 4),
    });
  }

  const sparks: Spark[] = [];
  let nextPop = 2.8;
  let popSide = 0;
  let wind = 0;
  let lastT = 0;

  const pop = (x: number, y: number, angle: number, spread: number, amount: number) => {
    for (let i = 0; i < amount; i++) {
      const a = angle + between(random, -spread, spread);
      const speed = between(random, 340, 720) * u;
      sparks.push({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        age: 0,
        life: between(random, 1.8, 2.8),
        spin: between(random, -9, 9),
        flip: between(random, 4, 9),
        size: between(random, 0.9, 1.5) * u,
        color: pick(random, confettiColors),
        shape: Math.floor(random() * 4),
        phase: random() * TAU,
      });
    }
  };

  const drawBit = (context: CanvasRenderingContext2D, x: number, y: number, rotation: number, flip: number, size: number, color: string, shape: number, alpha: number) => {
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    const sy = Math.max(0.15, Math.abs(flip));
    context.setTransform(dpr * cos * size, dpr * sin * size, -dpr * sin * size * sy, dpr * cos * size * sy, dpr * x, dpr * y);
    context.globalAlpha = alpha;
    // The back of a flake catches less light than the front.
    context.fillStyle = flip < 0 ? shade(color, -0.18) : color;
    context.strokeStyle = context.fillStyle;
    switch (shape) {
      case 0:
        context.fillRect(-5, -2.6, 10, 5.2);
        break;
      case 1:
        context.beginPath();
        context.arc(0, 0, 3.4, 0, TAU);
        context.fill();
        break;
      case 2:
        context.lineWidth = 2.2;
        context.lineCap = 'round';
        context.beginPath();
        context.moveTo(-6, 0);
        context.bezierCurveTo(-3, -5, 0, 5, 3, 0);
        context.quadraticCurveTo(5, -3, 6, 0);
        context.stroke();
        break;
      default:
        context.beginPath();
        context.moveTo(0, -4);
        context.lineTo(4, 3);
        context.lineTo(-4, 3);
        context.closePath();
        context.fill();
    }
  };

  const drawBalloon = (context: CanvasRenderingContext2D, x: number, y: number, size: number, color: number, tilt: number, endX: number, endY: number, phase: number, t: number, alpha: number) => {
    base(context, dpr);
    context.globalAlpha = alpha;
    context.strokeStyle = string;
    context.lineWidth = 1;
    const midX = (x + endX) / 2 + Math.sin(t * 1.3 + phase) * 9 * u;
    const midY = (y + endY) / 2;
    context.beginPath();
    context.moveTo(x, y);
    context.bezierCurveTo(x + Math.sin(t * 2 + phase) * 6 * u, y + 14 * u, midX, midY, endX, endY);
    context.stroke();
    const sprite = sprites[color];
    stamp(context, sprite, x, y, tilt, size, size, alpha, dpr);
  };

  return {
    settle: 4.5,
    poke(x, y) {
      pop(x, y, -Math.PI / 2, 1.25, Math.round(34 * Math.max(0.6, density)));
    },
    draw(context, { t, dt, pointer, energy }) {
      const step = t - lastT > 0 && t - lastT < 0.1 ? t - lastT : dt;
      lastT = t;
      wind = damp(wind, pointer.inside ? clamp(pointer.vx / 900, -1, 1) : 0, 1.8, dt || 1);

      // Streamers unroll from the top edge.
      base(context, dpr);
      context.lineCap = 'round';
      context.lineJoin = 'round';
      for (const streamer of streamers) {
        const grown = easeOutCubic(progress(t, streamer.delay, 1.6));
        if (grown <= 0) continue;
        const length = streamer.length * grown;
        const points: [number, number][] = [];
        for (let y = -6; y <= length; y += 5) {
          const f = y / streamer.length;
          points.push([streamer.x + Math.sin(y * streamer.freq - t * streamer.speed + streamer.phase) * streamer.amp * (0.35 + f * 0.65) + wind * 26 * u * f, y]);
        }
        context.strokeStyle = shade(streamer.color, -0.2);
        context.lineWidth = streamer.width;
        context.beginPath();
        points.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
        context.stroke();
        context.strokeStyle = rgba(shade(streamer.color, 0.45), 0.85);
        context.lineWidth = streamer.width * 0.34;
        context.beginPath();
        points.forEach(([x, y], i) => (i ? context.lineTo(x - streamer.width * 0.2, y) : context.moveTo(x - streamer.width * 0.2, y)));
        context.stroke();
      }

      // Free balloons drifting up through the field, their strings trailing.
      for (const free of freebies) {
        const climb = (t / free.period + free.offset) % 1;
        const y = h + 80 * u - climb * (h + 220 * u);
        const x = free.x + Math.sin(t * 0.5 + free.phase) * 26 * u + wind * 40 * u;
        const alpha = smooth(progress(t, 1.4, 2)) * 0.9;
        drawBalloon(context, x, y, free.size, free.color, Math.sin(t * 0.8 + free.phase) * 0.12, x + Math.sin(t * 1.1 + free.phase) * 16 * u, y + 110 * u, free.phase, t, alpha);
      }

      // Balloons rise into place, then bob and lean on their strings.
      for (const balloon of balloons) {
        const arrive = easeOutCubic(progress(t, balloon.delay, balloon.hanging ? 2.8 : 2.3));
        if (arrive <= 0) continue;
        const rise = (1 - arrive) * h * (balloon.hanging ? 0.95 : 0.65);
        const bob = Math.sin(t * 1.15 + balloon.phase) * (balloon.hanging ? 3 : 6) * u * (1 + energy * 0.5);
        const x = balloon.x + Math.sin(t * 0.75 + balloon.phase) * 6 * u + wind * 24 * u;
        const y = balloon.y + rise + bob;
        const alpha = smooth(clamp(arrive * 3));
        if (balloon.hanging) {
          const endX = x + Math.sin(t * 1.2 + balloon.phase) * 14 * u + wind * 30 * u;
          drawBalloon(context, x, y, balloon.size, balloon.color, wobble(t * 0.7, balloon.phase) * 0.08, endX, y + 150 * u * balloon.size, balloon.phase, t, alpha);
        } else {
          const lean = Math.atan2(x - balloon.endX, -(y - balloon.endY)) * 0.35 + wobble(t * 0.6, balloon.phase) * 0.05;
          drawBalloon(context, x, y, balloon.size, balloon.color, lean, balloon.endX, balloon.endY, balloon.phase, t, alpha);
        }
      }

      // Falling confetti, thin over the words.
      for (let i = 0; i < bits.length; i++) {
        const bit = bits[i];
        const fall = (t / bit.period + bit.offset) % 1;
        const y = fall * (h + 40) - 20;
        const x = bit.x + Math.sin(t * bit.freq + bit.phase) * bit.amp + wind * 70 * u;
        const appear = smooth(progress(t, 0.8 + (i % 20) * 0.08, 1.2));
        const alpha = appear * (inClearing(layout, w, h, x, y) ? 0.42 : 0.95);
        drawBit(context, x, y, bit.phase + t * bit.spin, Math.cos(t * bit.flip + bit.phase), bit.size, bit.color, bit.shape, alpha);
      }

      // Party poppers.
      if (step > 0 && t >= nextPop) {
        popSide = 1 - popSide;
        const from = popSide ? spots[0] : spots[Math.min(1, spots.length - 1)];
        const x = clamp(from.x, 20, w - 20);
        const y = clamp(from.y, h * 0.55, h - 10);
        const inward = x < w / 2 ? -Math.PI / 2 + 0.55 : -Math.PI / 2 - 0.55;
        pop(x, y, inward, 0.5, Math.round(30 * Math.max(0.5, density)));
        nextPop = t + between(random, 4.6, 7.2);
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const spark = sparks[i];
        spark.age += step;
        if (spark.age > spark.life) {
          sparks.splice(i, 1);
          continue;
        }
        const drag = Math.exp(-2.1 * step);
        spark.vx = spark.vx * drag + wind * 30 * step;
        spark.vy = spark.vy * drag + 620 * u * step;
        spark.x += spark.vx * step;
        spark.y += spark.vy * step;
        const fade = 1 - smooth(clamp((spark.age - spark.life * 0.65) / (spark.life * 0.35)));
        const settle = easeOutBack(clamp(spark.age * 5), 2);
        drawBit(context, spark.x, spark.y, spark.phase + spark.age * spark.spin, Math.cos(spark.age * spark.flip + spark.phase), spark.size * settle, spark.color, spark.shape, fade);
      }
      base(context, dpr);
    },
  };
};

export default party;

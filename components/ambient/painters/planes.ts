import { anchors, base, between, clamp, damp, easeOutBack, easeOutCubic, inClearing, progress, rgba, rng, scatter, shade, smooth, TAU, unitOf, wobble } from '../kit';
import type { AmbientLayout, PainterFactory } from '../types';

/**
 * Planes, the RSVP world's living layer: replies in flight.
 *
 * Paper planes loop across the field on figure-of-eight courses, banking into the turns and leaving a dashed trail
 * behind them. Cream envelopes rest along the edges; now and then one opens, a reply card slides up with its answer
 * and slips back in. Small stamps land and fade, a yes most of the time. The pointer is a draught the planes ride.
 *
 * colors: paper, paper shade, ink, yes, no, maybe
 */

type Plane = { cx: number; cy: number; rx: number; ry: number; speed: number; phase: number; phase2: number; size: number; delay: number };
type Envelope = { x: number; y: number; size: number; tilt: number; phase: number; period: number; offset: number; delay: number; answer: number };
type Slot = { x: number; y: number; kind: number };

/** The courses keep to the side of the field the words are not on. */
function courseOf(layout: AmbientLayout, w: number, h: number, i: number, random: () => number) {
  switch (layout) {
    // A centred head takes the top left, so the upper course loops over the right and the lower one runs the whole width.
    case 'frame':
      return i % 2 === 0
        ? { cx: w * between(random, 0.72, 0.78), cy: h * between(random, 0.07, 0.1), rx: w * between(random, 0.17, 0.22), ry: h * between(random, 0.035, 0.06) }
        : { cx: w * 0.5, cy: h * between(random, 0.9, 0.95), rx: w * between(random, 0.38, 0.46), ry: h * between(random, 0.03, 0.05) };
    case 'split':
      return i % 2 === 0
        ? { cx: w * between(random, 0.72, 0.8), cy: h * between(random, 0.35, 0.65), rx: w * between(random, 0.16, 0.2), ry: h * between(random, 0.25, 0.36) }
        : { cx: w * 0.75, cy: h * (i % 4 === 1 ? 0.08 : 0.92), rx: w * between(random, 0.18, 0.22), ry: h * 0.045 };
    case 'tile':
      return { cx: w * between(random, 0.6, 0.75), cy: h * between(random, 0.6, 0.75), rx: w * between(random, 0.2, 0.3), ry: h * between(random, 0.12, 0.2) };
    case 'band':
      return i % 2 === 0
        ? { cx: w * 0.12, cy: h * 0.5, rx: w * 0.09, ry: h * 0.32 }
        : { cx: w * 0.88, cy: h * 0.5, rx: w * 0.09, ry: h * 0.32 };
  }
}

const planes: PainterFactory = ({ width: w, height: h, colors, seed, layout, dpr, density }) => {
  const [paper, paperShade, ink, yes, no, maybe] = colors;
  const random = rng(seed * 5153 + 29);
  const u = unitOf(w, h);
  const small = layout === 'tile';

  const fleet: Plane[] = [];
  const planeCount = small ? 2 : layout === 'band' ? 2 : 4;
  for (let i = 0; i < planeCount; i++) {
    fleet.push({ ...courseOf(layout, w, h, i, random), speed: between(random, 0.16, 0.26) * (i % 2 ? -1 : 1), phase: random() * TAU, phase2: random() * TAU, size: between(random, 0.9, 1.25) * u, delay: 0.3 + i * 0.45 });
  }

  const envelopes: Envelope[] = [];
  const spots = anchors(layout, w, h);
  const envelopeSpots = small ? [0] : layout === 'band' ? [0, 1] : layout === 'frame' ? [0, 1, 2, 3] : [0, 2, 3];
  envelopeSpots.forEach((spot, i) => {
    const anchor = spots[spot];
    const size = between(random, 54, 70) * u * anchor.scale;
    envelopes.push({
      x: clamp(anchor.x, size * 0.8, w - size * 0.8),
      y: clamp(anchor.y, size * 0.8, h - size * 0.7),
      size,
      tilt: between(random, -0.22, 0.22),
      phase: random() * TAU,
      period: between(random, 7.5, 11),
      offset: random(),
      delay: 0.4 + i * 0.3,
      answer: random() < 0.75 ? 0 : random() < 0.6 ? 2 : 1,
    });
  });

  const stampEvery = small ? 2.6 : 1.5;
  const slots = new Map<number, Slot>();
  const slotAt = (k: number): Slot => {
    let slot = slots.get(k);
    if (!slot) {
      const local = rng(seed * 977 + k * 131);
      const at = scatter(local, layout, w, h, 30 * u);
      const roll = local();
      slot = { x: at.x, y: at.y, kind: roll < 0.7 ? 0 : roll < 0.88 ? 2 : 1 };
      slots.set(k, slot);
      if (slots.size > 12) slots.delete(Math.min(...slots.keys()));
    }
    return slot;
  };

  let wind = 0;
  const answerColor = [yes, no, maybe];

  const at = (plane: Plane, time: number) => {
    const a = time * plane.speed + plane.phase;
    return [plane.cx + plane.rx * Math.sin(a), plane.cy + plane.ry * Math.sin(2 * a + plane.phase2)] as const;
  };

  const drawGlyph = (context: CanvasRenderingContext2D, kind: number, x: number, y: number, r: number) => {
    context.strokeStyle = '#ffffff';
    context.lineWidth = Math.max(1.4, r * 0.22);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.beginPath();
    if (kind === 0) {
      context.moveTo(x - r * 0.42, y + r * 0.02);
      context.lineTo(x - r * 0.1, y + r * 0.34);
      context.lineTo(x + r * 0.46, y - r * 0.32);
    } else if (kind === 1) {
      context.moveTo(x - r * 0.32, y - r * 0.32);
      context.lineTo(x + r * 0.32, y + r * 0.32);
      context.moveTo(x + r * 0.32, y - r * 0.32);
      context.lineTo(x - r * 0.32, y + r * 0.32);
    } else {
      context.arc(x, y - r * 0.08, r * 0.26, Math.PI * 1.1, Math.PI * 2.25);
      context.lineTo(x, y + r * 0.12);
      context.moveTo(x, y + r * 0.42);
      context.lineTo(x, y + r * 0.44);
    }
    context.stroke();
  };

  return {
    settle: 5,
    draw(context, { t, dt, pointer, energy }) {
      wind = damp(wind, pointer.inside ? clamp(pointer.vx / 900, -1, 1) : 0, 1.5, dt || 1);
      base(context, dpr);

      // Envelopes at the edges, opening now and then.
      for (const envelope of envelopes) {
        const arrive = easeOutBack(progress(t, envelope.delay, 1), 1.6);
        if (arrive <= 0) continue;
        const s = envelope.size;
        const x = envelope.x;
        const y = envelope.y + Math.sin(t * 0.9 + envelope.phase) * 4 * u - (1 - arrive) * 40 * u;
        const cycle = (Math.max(0, t - 1.6) / envelope.period + envelope.offset) % 1;
        const flap = cycle < 0.5 ? 1 : cycle < 0.6 ? 1 - 2 * smooth((cycle - 0.5) / 0.1) : cycle < 0.9 ? -1 : -1 + 2 * smooth((cycle - 0.9) / 0.1);
        const lift = cycle < 0.6 ? 0 : cycle < 0.72 ? easeOutCubic((cycle - 0.6) / 0.12) : cycle < 0.82 ? 1 : 1 - smooth((cycle - 0.82) / 0.08);
        const wv = s;
        const hv = s * 0.64;
        const cos = Math.cos(envelope.tilt + wobble(t * 0.4, envelope.phase) * 0.03);
        const sin = Math.sin(envelope.tilt + wobble(t * 0.4, envelope.phase) * 0.03);
        context.setTransform(dpr * cos, dpr * sin, -dpr * sin, dpr * cos, dpr * x, dpr * y);
        context.globalAlpha = clamp(arrive);
        // Shadow, back, the opened flap behind the card, the card, the pocket, the closed flap on top.
        context.fillStyle = rgba(ink, 0.12);
        context.fillRect(-wv / 2 + 3, -hv / 2 + 5, wv, hv);
        context.fillStyle = paperShade;
        context.fillRect(-wv / 2, -hv / 2, wv, hv);
        const drawFlap = () => {
          context.fillStyle = flap > 0 ? shade(paper, -0.04) : shade(paperShade, -0.06);
          context.beginPath();
          context.moveTo(-wv / 2, -hv / 2);
          context.lineTo(wv / 2, -hv / 2);
          context.lineTo(0, -hv / 2 + hv * 0.56 * flap);
          context.closePath();
          context.fill();
          context.strokeStyle = rgba(ink, 0.12);
          context.lineWidth = 0.8;
          context.stroke();
        };
        if (flap < 0) drawFlap();
        if (lift > 0) {
          const cw = wv * 0.82;
          const ch = hv * 0.9;
          const cy = -hv / 2 - ch * 0.55 * lift + ch * 0.1;
          context.fillStyle = paper;
          context.fillRect(-cw / 2, cy, cw, ch);
          context.fillStyle = answerColor[envelope.answer];
          context.beginPath();
          context.arc(0, cy + ch * 0.36, ch * 0.2, 0, TAU);
          context.fill();
          drawGlyph(context, envelope.answer, 0, cy + ch * 0.36, ch * 0.2);
          context.fillStyle = rgba(ink, 0.18);
          context.fillRect(-cw * 0.3, cy + ch * 0.66, cw * 0.6, Math.max(1.5, ch * 0.05));
        }
        context.fillStyle = paper;
        context.beginPath();
        context.moveTo(-wv / 2, -hv / 2);
        context.lineTo(0, hv * 0.08);
        context.lineTo(wv / 2, -hv / 2);
        context.lineTo(wv / 2, hv / 2);
        context.lineTo(-wv / 2, hv / 2);
        context.closePath();
        context.fill();
        context.strokeStyle = rgba(ink, 0.1);
        context.lineWidth = 0.8;
        context.beginPath();
        context.moveTo(-wv / 2, hv / 2);
        context.lineTo(-wv * 0.06, hv * 0.02);
        context.moveTo(wv / 2, hv / 2);
        context.lineTo(wv * 0.06, hv * 0.02);
        context.stroke();
        if (flap >= 0) drawFlap();
      }

      // Stamps landing: a yes most of the time.
      base(context, dpr);
      const now = Math.max(0, t - 1.2);
      const newest = Math.floor(now / stampEvery);
      for (let k = Math.max(0, newest - 2); k <= newest; k++) {
        const age = now - k * stampEvery;
        if (age < 0 || age > stampEvery * 2.2) continue;
        const slot = slotAt(k);
        const pop = easeOutBack(clamp(age / 0.4), 2.2);
        const fade = 1 - smooth(clamp((age - stampEvery * 1.6) / (stampEvery * 0.6)));
        const r = 14 * u * pop;
        if (r <= 0.5) continue;
        context.globalAlpha = fade * (inClearing(layout, w, h, slot.x, slot.y) ? 0.5 : 1);
        context.fillStyle = answerColor[slot.kind];
        context.beginPath();
        context.arc(slot.x, slot.y, r, 0, TAU);
        context.fill();
        drawGlyph(context, slot.kind, slot.x, slot.y, r);
      }

      // Planes with their trails.
      for (const plane of fleet) {
        const appear = smooth(progress(t, plane.delay, 0.9));
        if (appear <= 0) continue;
        const time = t - plane.delay;
        const drift = wind * 40 * u;
        base(context, dpr);
        context.globalAlpha = appear * 0.4;
        context.strokeStyle = ink;
        context.lineWidth = 1.2;
        context.setLineDash([5 * u, 7 * u]);
        context.lineDashOffset = -t * 30 * u;
        context.beginPath();
        const span = Math.min(24, Math.floor(time / 0.07));
        for (let k = 0; k <= span; k++) {
          const [x, y] = at(plane, time - k * 0.07);
          if (k) context.lineTo(x + drift * (1 - k / 24), y);
          else context.moveTo(x + drift, y);
        }
        context.stroke();
        context.setLineDash([]);
        const [x, y] = at(plane, time);
        const [nx, ny] = at(plane, time + 0.02);
        const heading = Math.atan2(ny - y, nx - x);
        const [ax, ay] = at(plane, time + 0.3);
        const turn = Math.atan2(ay - ny, ax - nx) - heading;
        const bank = clamp(Math.sin(turn) * 2.4, -1, 1);
        const s = plane.size * (1 + energy * 0.08);
        const cos = Math.cos(heading);
        const sin = Math.sin(heading);
        const sy = 1 - Math.abs(bank) * 0.45;
        context.setTransform(dpr * cos * s, dpr * sin * s, -dpr * sin * s * sy, dpr * cos * s * sy, dpr * (x + drift), dpr * y);
        context.globalAlpha = appear;
        // Nose to the right: the near wing, lit; the far wing, in shade; the keel fold between them.
        context.fillStyle = rgba(ink, 0.18);
        context.beginPath();
        context.moveTo(18, 4);
        context.lineTo(-12, -6);
        context.lineTo(-6, 4);
        context.lineTo(-12, 14);
        context.closePath();
        context.fill();
        context.fillStyle = bank > 0 ? paper : paperShade;
        context.beginPath();
        context.moveTo(16, 0);
        context.lineTo(-14, -11);
        context.lineTo(-7, 0);
        context.closePath();
        context.fill();
        context.fillStyle = bank > 0 ? paperShade : paper;
        context.beginPath();
        context.moveTo(16, 0);
        context.lineTo(-7, 0);
        context.lineTo(-14, 11);
        context.closePath();
        context.fill();
        context.fillStyle = shade(paperShade, -0.18);
        context.beginPath();
        context.moveTo(16, 0);
        context.lineTo(-7, 0);
        context.lineTo(-10, 3.5);
        context.closePath();
        context.fill();
      }
      base(context, dpr);
    },
  };
};

export default planes;

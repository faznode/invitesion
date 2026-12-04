import { between, clamp, rng, shade, TAU, type Rng } from '@/components/ambient/kit';
import { subscribe } from '@/components/ambient/ticker';

/** One flake: where it is, how it spins and turns over, and the spot on the table where it comes to rest. */
type Flake = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  flip: number;
  flipRate: number;
  size: number;
  shape: number;
  face: string;
  back: string;
  foil: boolean;
  floor: number;
  phase: number;
  landed: boolean;
};

export type ConfettiField = {
  /** Pops a handful out of (x, y), the envelope's mouth, in canvas pixels. */
  burst(x: number, y: number): void;
  /** Lays the confetti straight onto the table, already settled (reduced motion, or a table that is open at load). */
  settle(): void;
  /** Sweeps the table clear. */
  clear(): void;
  resize(): void;
  dispose(): void;
};

/**
 * Foil confetti tucked inside the envelope. It pops out as the flap lifts, flutters down turning over and catching the
 * light (the foil flashes white when it faces up), and stays where it lands, under the cards laid over it. The loop runs
 * only while something is still falling; a settled table is one drawn frame.
 */
export function createConfetti(canvas: HTMLCanvasElement, colors: readonly string[], { still }: { still: boolean }): ConfettiField {
  const context = canvas.getContext('2d');
  const palette = colors.length ? colors : ['#f0b91f'];
  const light = palette[palette.length - 1];
  let width = 0;
  let height = 0;
  let dpr = 1;
  let flakes: Flake[] = [];
  let stop: (() => void) | null = null;
  let last = 0;
  let clock = 0;
  let fade = 1;
  let fading = false;
  let seed = 11;

  const unit = () => clamp(width / 1100, 0.42, 1.05);

  const size = () => {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (width && height && (w !== width || h !== height)) {
      const sx = w / width;
      const sy = h / height;
      for (const flake of flakes) {
        flake.x *= sx;
        flake.y *= sy;
        flake.floor *= sy;
      }
    }
    width = w;
    height = h;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  };

  const flakeAt = (random: Rng, x: number, y: number): Flake => {
    const face = palette[Math.floor(random() * palette.length) % palette.length];
    const u = unit();
    return {
      x,
      y,
      vx: 0,
      vy: 0,
      rot: random() * TAU,
      spin: between(random, -7, 7),
      flip: random() * TAU,
      flipRate: between(random, 5, 11),
      size: between(random, 5.5, 9) * Math.max(0.75, u),
      shape: Math.floor(random() * 3),
      face,
      back: shade(face, -0.22),
      // Gold and white catch the light like metal leaf; the tints stay paper.
      foil: face === palette[0] || face === light || random() < 0.2,
      floor: y,
      phase: random() * TAU,
      landed: false,
    };
  };

  const drawFlake = (flake: Flake, alpha: number) => {
    if (!context) return;
    const cos = Math.cos(flake.flip);
    const turn = Math.abs(cos);
    const sy = Math.max(0.14, turn);
    const c = Math.cos(flake.rot);
    const s = Math.sin(flake.rot);
    context.setTransform(dpr * c, dpr * s, -dpr * s * sy, dpr * c * sy, dpr * flake.x, dpr * flake.y);
    context.globalAlpha = alpha;
    context.fillStyle = cos >= 0 ? flake.face : flake.back;
    const r = flake.size;
    context.beginPath();
    if (flake.shape === 0) context.rect(-r / 2, -r / 2, r, r);
    else if (flake.shape === 1) context.rect(-r * 0.22, -r * 0.95, r * 0.44, r * 1.9);
    else context.arc(0, 0, r * 0.5, 0, TAU);
    context.fill();
    // The flash of metal leaf turned square to the light.
    if (flake.foil && turn > 0.82) {
      context.globalAlpha = alpha * (turn - 0.82) * 3.6;
      context.fillStyle = light;
      context.fill();
    }
  };

  const draw = () => {
    if (!context) return;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = 1;
    context.clearRect(0, 0, canvas.width, canvas.height);
    for (const flake of flakes) drawFlake(flake, fade);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = 1;
  };

  const tick = (now: number) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    clock += dt;
    const u = unit();
    let falling = 0;
    for (const flake of flakes) {
      if (flake.landed) continue;
      falling++;
      flake.vx *= Math.exp(-1.7 * dt);
      flake.vy += 1250 * u * dt;
      // Paper flutters: it never falls faster than the air lets a flat flake fall.
      const terminal = (95 + flake.size * 7) * u;
      if (flake.vy > terminal) flake.vy = terminal;
      const sway = flake.vy > 0 ? Math.sin(clock * 3.1 + flake.phase) * 34 * u : 0;
      flake.x += (flake.vx + sway) * dt;
      flake.y += flake.vy * dt;
      flake.rot += flake.spin * dt;
      flake.flip += flake.flipRate * dt;
      if (flake.vy > 0 && flake.y >= flake.floor) {
        flake.y = flake.floor;
        flake.landed = true;
        // Lying flat, a flake shows one face or the other, never its edge.
        if (Math.abs(Math.cos(flake.flip)) < 0.45) flake.flip += Math.PI / 2;
      }
      if (flake.x < -20 || flake.x > width + 20) flake.landed = true;
    }
    if (fading) {
      fade = Math.max(0, fade - dt / 0.35);
      if (fade === 0) {
        flakes = [];
        fading = false;
        fade = 1;
      }
    }
    draw();
    if (!falling && !fading) halt();
  };

  const run = () => {
    if (stop) return;
    last = 0;
    stop = subscribe(tick);
  };
  const halt = () => {
    stop?.();
    stop = null;
  };

  size();

  return {
    burst(x, y) {
      if (!context) return;
      fading = false;
      fade = 1;
      const random = rng(seed++);
      const u = unit();
      const count = Math.round(clamp(width / 15, 34, 78));
      for (let i = 0; i < count; i++) {
        const flake = flakeAt(random, x + between(random, -40, 40) * u, y);
        const angle = -Math.PI / 2 + between(random, -1.1, 1.1);
        const speed = between(random, 420, 860) * u;
        flake.vx = Math.cos(angle) * speed;
        flake.vy = Math.sin(angle) * speed;
        flake.floor = clamp(y + between(random, -0.12, 0.62) * height, 8, height - 8);
        flakes.push(flake);
      }
      if (still) {
        for (const flake of flakes) {
          flake.x = clamp(flake.x + flake.vx * 0.35, 8, width - 8);
          flake.y = flake.floor;
          flake.landed = true;
        }
        draw();
        return;
      }
      run();
    },
    settle() {
      const random = rng(seed++);
      const count = Math.round(clamp(width / 18, 28, 64));
      flakes = [];
      for (let i = 0; i < count; i++) {
        // Thickest around the envelope in the middle of the table, thinning toward the edges.
        const spreadX = (random() + random() + random()) / 3;
        const spreadY = (random() + random()) / 2;
        const flake = flakeAt(random, clamp(spreadX * width, 8, width - 8), clamp((0.18 + spreadY * 0.8) * height, 8, height - 8));
        flake.landed = true;
        if (Math.abs(Math.cos(flake.flip)) < 0.45) flake.flip += Math.PI / 2;
        flakes.push(flake);
      }
      fading = false;
      fade = 1;
      draw();
    },
    clear() {
      if (!flakes.length) return;
      if (still) {
        flakes = [];
        draw();
        return;
      }
      fading = true;
      run();
    },
    resize() {
      size();
      draw();
    },
    dispose() {
      halt();
      flakes = [];
    },
  };
}

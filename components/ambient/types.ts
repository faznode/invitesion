/**
 * Where a scene may put its things, so it never grows over the words it sits behind.
 * - `frame`: around the edges and corners, the centre left clear (a hero set in the middle).
 * - `split`: the right half and the edges, the left half left clear (a hero whose words sit on the left).
 * - `tile`: a small field whose title sits top left; the scene gathers at the bottom and the right.
 * - `band`: a wide, short field (a closing band); the scene gathers at both ends.
 */
export type AmbientLayout = 'frame' | 'split' | 'tile' | 'band';

export type PainterContext = {
  /** CSS pixels. */
  width: number;
  height: number;
  colors: readonly string[];
  seed: number;
  layout: AmbientLayout;
  /** Device pixels per CSS pixel; sprites are rasterised at this scale so they stay crisp. */
  dpr: number;
  /** 1 is the designed amount of things; small tiles pass less. */
  density: number;
  /** A scene-specific switch, documented by the painter that reads it. */
  variant?: string;
};

export type PointerState = {
  /** CSS pixels from the canvas's top left corner. */
  x: number;
  y: number;
  /** CSS pixels per second, smoothed. */
  vx: number;
  vy: number;
  inside: boolean;
};

export type FrameInput = {
  /** Seconds since the scene started: everything that grows is a function of this, so any frame can be drawn alone. */
  t: number;
  /** Seconds since the previous frame, clamped. */
  dt: number;
  pointer: PointerState;
  /** 0–1, eased: how much attention the scene has (the pointer over its field). */
  energy: number;
};

export type Painter = {
  draw(context: CanvasRenderingContext2D, input: FrameInput): void;
  /** A tap on the field, for scenes that answer one. */
  poke?(x: number, y: number): void;
  /** Seconds after which the scene has finished growing: the still frame drawn for reduced motion. */
  settle: number;
};

export type PainterFactory = (context: PainterContext) => Painter;

import { z } from 'zod';
import { permanentId } from './asset-mood';

export const themeSections = ['cover', 'couple', 'events', 'countdown', 'gallery', 'gift', 'rsvp', 'wishes', 'quote', 'closing'] as const;

// Frames use percentages of their section. A little bleed is allowed, but never an entirely off-canvas asset.
const position = z.number().finite().min(-50).max(99);
const size = z.number().finite().min(1).max(200);
const frame = z.object({
  x: position, y: position, width: size, height: size,
  rotate: z.number().finite().min(-180).max(180).optional(),
  fit: z.enum(['contain', 'cover']).optional(),
  opacity: z.number().finite().positive().max(1).optional(),
}).strict().refine((box) => box.x + box.width > 0 && box.y + box.height > 0, 'Frame misses the section.');

const effect = z.object({
  preset: z.enum(['sway', 'float', 'drift']),
  durationMs: z.number().int().min(1500).max(15000),
  delayMs: z.number().int().min(0).max(5000).optional(),
}).strict();

const layer = z.object({
  slotId: z.string().min(1).max(80), section: z.enum(themeSections),
  frame: frame.optional(), effect: effect.optional(),
  variants: z.array(z.object({ assetId: permanentId, frame: frame.optional(), effect: effect.optional() })
    .strict().refine((entry) => entry.frame || entry.effect, 'Empty variant.')).max(100).optional(),
}).strict();

export const sceneSchema = z.array(layer).min(1).max(50);
export type SceneFrame = z.infer<typeof frame>;
export type SceneEffect = z.infer<typeof effect>;
export type ThemeSection = typeof themeSections[number];

export function checkScene(scene: z.infer<typeof sceneSchema>, slots: { id: string; kind: string; options: string[] }[]) {
  const remaining = new Map(slots.map((slot) => [slot.id, slot]));
  for (const { slotId, variants = [], effect } of scene) {
    const slot = remaining.get(slotId);
    if (!slot || !remaining.delete(slotId)) return 'Each layer must target a different declared slot.';
    const unused = new Set(slot.options);
    for (const variant of variants) {
      if (!unused.delete(variant.assetId)) return 'A layer variant must target one of its own options exactly once.';
    }
    if (slot.kind === 'motion' && (effect || variants.some((variant) => variant.effect))) {
      return 'A motion track already supplies its own animation.';
    }
  }
  return remaining.size ? 'Place every slot in the scene.' : null;
}

import type { MoodKind } from './asset-mood';
import type { SceneEffect, SceneFrame, ThemeSection } from './theme-scene';

export type PreviewChoice = {
  code: string;
  priceIdr: number;
  frame?: SceneFrame;
  effect?: SceneEffect;
};
export type ThemePreview = {
  baseIdr: number;
  slots: {
    kind: MoodKind;
    section: ThemeSection;
    order: number;
    initial: string | null;
    options: PreviewChoice[];
  }[];
};
export type PreviewChoices = (string | null)[];
export type PreviewReceipt = { codes: PreviewChoices; check: string };

/** Presentation only. The server resolves codes against its own package and recomputes the quote. */
export function previewSelection(preview: ThemePreview, codes: PreviewChoices) {
  if (codes.length !== preview.slots.length) throw new Error('Incomplete selection.');
  const counted = new Set<string>();
  let extrasIdr = 0;
  const layers = preview.slots.flatMap(({ kind, section, order, initial, options }, index) => {
    const code = codes[index];
    if (code === null && initial === null) return [];
    const item = options.find((option) => option.code === code);
    if (!item) throw new Error('Unavailable selection.');
    const repeated = counted.has(item.code);
    if (!repeated) extrasIdr += item.priceIdr;
    counted.add(item.code);
    return [{ ...item, kind, section, order, repeated }];
  });
  const totalIdr = preview.baseIdr + extrasIdr;
  if (!Number.isSafeInteger(totalIdr)) throw new Error('Invalid preview price.');
  return { layers, extrasIdr, totalIdr, watermark: extrasIdr > 0 };
}

export type PreviewSelection = ReturnType<typeof previewSelection>;

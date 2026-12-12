import { createHash } from 'node:crypto';
import { z } from 'zod';
import { priceFor, type Tier } from '../pricing';
import { indexMoodLibraries, publicAssetCode, type AssetRegister } from './mood-catalog';
import { createMoodRevision, prepareMoodPublication, readMoodRevision } from './mood-revision';
import type { PreviewReceipt, ThemePreview } from './theme-preview';

const selection = z.array(publicAssetCode.nullable()).min(1).max(50);
const receipt = z.object({ codes: selection, check: z.string().regex(/^[A-Za-z0-9_-]{24}$/) }).strict();

/** Node only. The caller selects a checked package by its saved identity, never from a browser payload. */
export function createThemeAdapter(packages: readonly unknown[], register: AssetRegister,
  target: { templateId: string; templateVersion: string; tier: Tier }) {
  const indexed = indexMoodLibraries(packages, register);
  const selected = indexed.banks.get(target.templateId);
  if (!selected?.scene || selected.scope.templateVersion !== target.templateVersion) {
    throw new Error('A matching versioned scene is required.');
  }
  const bank = selected;
  const { scene, slots, offers, scope } = selected;
  const codeOf = (id: string) => indexed.register[id].publicCode;
  const byCode = new Map(offers.map((offer) => [codeOf(offer.id), offer]));
  const byId = new Map(offers.map((offer) => [offer.id, offer]));
  const preview: ThemePreview = {
    baseIdr: priceFor(target.tier, 'IDR').amount,
    slots: slots.map((slot) => {
      const order = scene.findIndex((layer) => layer.slotId === slot.id);
      const layer = scene[order];
      const kind = byId.get(slot.options[0])!.kind;
      return {
        kind, section: layer.section, order, initial: slot.defaultId ? codeOf(slot.defaultId) : null,
        options: slot.options.map((id) => {
          const asset = byId.get(id)!;
          const variant = layer.variants?.find((entry) => entry.assetId === id);
          const frame = variant?.frame ?? layer.frame;
          const effect = variant?.effect ?? layer.effect;
          return {
            code: codeOf(id), priceIdr: asset.tier === 'premium' ? asset.bundledIdr : 0,
            ...(frame && { frame }), ...(effect && { effect }),
          };
        }),
      };
    }),
  };

  function resolve(input: unknown, note: string) {
    const codes = selection.parse(input);
    if (codes.length !== slots.length) throw new Error('Incomplete selection.');
    const placements = slots.map(({ id }, index) => {
      const code = codes[index];
      const asset = code === null ? null : byCode.get(code);
      if (asset === undefined) throw new Error('Unknown selection.');
      return { slotId: id, assetId: asset?.id ?? null };
    });
    const revision = createMoodRevision(bank, placements, note);
    return prepareMoodPublication(bank, target.tier, revision);
  }

  // A file compatibility check, not a signature, receipt of payment or publishing permission.
  function exportChoices(input: unknown): PreviewReceipt {
    const { revision } = resolve(input, 'Preview');
    const codes = revision.placements.map(({ assetId }) => assetId === null ? null : codeOf(assetId));
    const check = createHash('sha256').update(JSON.stringify([scope, revision.placements, codes])).digest('base64url').slice(0, 24);
    return { codes, check };
  }

  function importChoices(input: unknown): PreviewReceipt {
    const parsed = receipt.parse(input);
    const rebuilt = exportChoices(parsed.codes);
    if (parsed.check !== rebuilt.check) throw new Error('This selection is for another design or revision.');
    return rebuilt;
  }

  function upgradeChoices(input: unknown): PreviewReceipt {
    const saved = readMoodRevision(bank, input);
    return exportChoices(saved.placements.map(({ assetId }) => assetId === null ? null : codeOf(assetId)));
  }

  function derivative(code: string) {
    const asset = byCode.get(code);
    if (!asset) return null;
    // Preview tracks are reduced WebM renders, including for a Lottie master. Never execute an uploaded composition.
    const video = asset.kind === 'motion';
    return { name: `${asset.id}.${video ? 'webm' : 'webp'}`, type: video ? 'video/webm' : 'image/webp' };
  }

  return { preview, resolve, exportChoices, importChoices, upgradeChoices, derivative };
}

import { z } from 'zod';
import { checkScene, sceneSchema } from './theme-scene';
import { kindCodes, metadataSchema, permanentId, scopeSchema, validMedium, type MoodKind } from './asset-mood';

const key = z.string().max(80).regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);
const id = z.union([key, permanentId]);
const label = z.string().trim().min(1).max(100);
const kind = z.enum(['font', 'frame', 'animation', 'background', 'object', 'ornament', 'texture', 'motion']);
const rupiah = z.number().int().positive().safe();
const offer = z.object({ id, label, kind, metadata: metadataSchema.optional() });
const option = z.discriminatedUnion('tier', [
  offer.extend({ tier: z.literal('free') }).strict(),
  offer.extend({ tier: z.literal('premium'), standaloneIdr: rupiah, bundledIdr: rupiah }).strict(),
]);
const slot = z.object({
  id: key, label, kind, options: z.array(id).min(1).max(100), defaultId: id.nullable(),
}).strict();

// Opt in per template version, independently of its base activation tier. No default may incur a charge.
export const assetBankSchema = z.object({
  scope: scopeSchema.optional(),
  offers: z.array(option).min(1).max(500),
  slots: z.array(slot).min(1).max(50),
  scene: sceneSchema.optional(),
}).strict().superRefine(({ scope, offers, slots, scene }, ctx) => {
  const reject = (message: string) => ctx.addIssue({ code: 'custom', message });
  if (scene) {
    const issue = scope ? checkScene(scene, slots) : 'Only scoped packages can place moving layers.';
    if (issue) reject(issue);
  }
  const byId = new Map(offers.map((asset) => [asset.id, asset]));
  if (byId.size !== offers.length || new Set(slots.map((entry) => entry.id)).size !== slots.length) {
    reject('Asset and slot IDs must each be unique.');
  }
  const hashes = new Set<string>();
  const available = new Set(slots.flatMap((entry) => entry.options));
  for (const asset of offers) {
    const paid = asset.tier === 'premium';
    if (paid && asset.bundledIdr >= asset.standaloneIdr) reject(`Missing bundle discount: ${asset.id}`);
    const meta = asset.metadata;
    const code = kindCodes[asset.kind as MoodKind];
    if (!scope) {
      if (meta || code || !key.safeParse(asset.id).success) reject(`A visual asset needs a mood: ${asset.id}`);
      continue;
    }
    const prefix = `${scope.categoryCode}-${scope.moodCode}-${paid ? 'P' : 'F'}-${code}-`;
    if (!code || !meta || !asset.id.startsWith(prefix) || meta.moodId !== scope.moodId ||
        !meta.templates.includes(scope.templateId) || !available.has(asset.id)) {
      reject(`Asset outside this template, mood, tier or kind: ${asset.id}`);
      continue;
    }
    if (meta.watermark !== (paid ? 'preview-only' : 'none') || !validMedium(asset.kind as MoodKind, meta)) {
      reject(`Invalid medium or preview policy: ${asset.id}`);
    }
    if (hashes.has(meta.sha256)) reject('Each visual product must have its own master file.');
    hashes.add(meta.sha256);
  }
  if (scene) {
    for (const { id, metadata } of offers) {
      if (!metadata?.previewSha256 || hashes.has(metadata.previewSha256)) reject(`Expected a separate preview fingerprint: ${id}`);
    }
  }
  if (scope && !slots.some((entry) => entry.kind === 'motion' && entry.defaultId !== null)) {
    reject('A mood package needs included motion.');
  }
  for (const entry of slots) {
    if (scope && !entry.options.some((assetId) => byId.get(assetId)?.tier === 'premium')) {
      reject(`Missing premium choice for ${entry.id}`);
    }
    if (new Set(entry.options).size !== entry.options.length || entry.options.some((key) => byId.get(key)?.kind !== entry.kind)) {
      reject(`Unknown, repeated or incompatible option: ${entry.id}`);
    }
    if (entry.defaultId !== null && (!entry.options.includes(entry.defaultId) || byId.get(entry.defaultId)?.tier !== 'free')) {
      reject(`Default must be included or empty: ${entry.id}`);
    }
  }
});

export type AssetBank = z.infer<typeof assetBankSchema>;
const selection = z.array(z.object({ slotId: key, assetId: id.nullable() }).strict()).max(50);
export type AssetSelection = z.infer<typeof selection>;

/** The bank comes from the checked template package, never the request. Only slot/asset pairs cross from the editor. */
export function resolveAssetDraft(bank: AssetBank | undefined, input: unknown) {
  const choices = selection.parse(input);
  const { slots, offers } = bank === undefined ? { slots: [], offers: [] } : assetBankSchema.parse(bank);
  const picked = new Map<string, string | null>();
  for (const { slotId, assetId } of choices) {
    const entry = slots.find((item) => item.id === slotId);
    if (!entry || picked.has(slotId) || (assetId === null ? entry.defaultId !== null : !entry.options.includes(assetId))) {
      throw new Error('Choose one available asset for each slot.');
    }
    picked.set(slotId, assetId);
  }
  const placements = slots.map(({ id, defaultId }) => ({ slotId: id, assetId: picked.get(id) ?? defaultId }));
  const used = new Set(placements.map(({ assetId }) => assetId));
  const premium = offers.filter((item) => item.tier === 'premium' && used.has(item.id));
  return { placements, premium, watermark: premium.length > 0 };
}

export type AssetDraft = ReturnType<typeof resolveAssetDraft>;

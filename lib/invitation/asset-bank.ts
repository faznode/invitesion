import { z } from 'zod';

const id = z.string().max(80).regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);
const label = z.string().trim().min(1).max(100);
const kind = z.enum(['font', 'frame', 'animation']);
const rupiah = z.number().int().positive().safe();
const offer = z.object({ id, label, kind });
const option = z.discriminatedUnion('tier', [
  offer.extend({ tier: z.literal('free') }).strict(),
  offer.extend({ tier: z.literal('premium'), standaloneIdr: rupiah, bundledIdr: rupiah }).strict(),
]);
const slot = z.object({
  id, label, kind, options: z.array(id).min(1).max(100), defaultId: id.nullable(),
}).strict();

// Opt in per template version, independently of its base activation tier. No default may incur a charge.
export const assetBankSchema = z.object({
  offers: z.array(option).min(1).max(500),
  slots: z.array(slot).min(1).max(50),
}).strict().superRefine(({ offers, slots }, ctx) => {
  const reject = (message: string) => ctx.addIssue({ code: 'custom', message });
  const byId = new Map(offers.map((asset) => [asset.id, asset]));
  if (byId.size !== offers.length || new Set(slots.map((entry) => entry.id)).size !== slots.length) {
    reject('Asset and slot IDs must each be unique.');
  }
  for (const asset of offers) {
    if (asset.tier === 'premium' && asset.bundledIdr >= asset.standaloneIdr) reject(`Missing bundle discount: ${asset.id}`);
  }
  for (const entry of slots) {
    if (new Set(entry.options).size !== entry.options.length || entry.options.some((key) => byId.get(key)?.kind !== entry.kind)) {
      reject(`Unknown, repeated or incompatible option: ${entry.id}`);
    }
    if (entry.defaultId !== null && (!entry.options.includes(entry.defaultId) || byId.get(entry.defaultId)?.tier !== 'free')) {
      reject(`Default must be included or empty: ${entry.id}`);
    }
  }
});

export type AssetBank = z.infer<typeof assetBankSchema>;
const selection = z.array(z.object({ slotId: id, assetId: id.nullable() }).strict()).max(50);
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

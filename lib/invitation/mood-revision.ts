import { z } from 'zod';
import type { Tier } from '../pricing';
import { resolveAssetDraft } from './asset-bank';
import { permanentId, scopeSchema } from './asset-mood';
import { quoteTemplateAssets } from './asset-quote';
import { parseMoodBank, type MoodBank } from './mood-catalog';

const note = z.string().trim().min(1).max(500);
const revisionSchema = z.object({
  scope: scopeSchema, versionNote: note,
  placements: z.array(z.object({ slotId: z.string().max(80), assetId: permanentId.nullable() }).strict()).max(50),
}).strict();
export type MoodRevision = z.infer<typeof revisionSchema>;

export function createMoodRevision(bank: MoodBank, choices: unknown, versionNote: string): MoodRevision {
  const parsed = parseMoodBank(bank);
  const { placements } = resolveAssetDraft(parsed, choices);
  return { scope: parsed.scope, versionNote: note.parse(versionNote), placements };
}

/** Resolve against the saved package, never the newest package or a fallback from another mood. */
export function readMoodRevision(bank: MoodBank, input: unknown) {
  const saved = revisionSchema.parse(input);
  const canonical = createMoodRevision(bank, saved.placements, saved.versionNote);
  if (JSON.stringify(saved.scope) !== JSON.stringify(canonical.scope) || saved.placements.length !== canonical.placements.length) {
    throw new Error('This revision belongs to a different or incomplete template package.');
  }
  return canonical;
}

export function reviseMoodContent(bank: MoodBank, saved: MoodRevision, versionNote: string): MoodRevision {
  return { ...readMoodRevision(bank, saved), versionNote: note.parse(versionNote) };
}

/** Publish preparation only. Neither this result nor a preview is a paid entitlement. */
export function prepareMoodPublication(bank: MoodBank, tier: Tier, input: unknown) {
  const revision = readMoodRevision(bank, input);
  const quote = quoteTemplateAssets({ tier, assetBank: bank }, revision.placements);
  const masters = new Map(bank.offers.map(({ id, metadata }) => [id, metadata]));
  const requiredAssets = quote.items.map(({ id }) => {
    const { version, sha256 } = masters.get(id)!;
    return { id, version, sha256 };
  });
  return { revision, quote, requiredAssets };
}

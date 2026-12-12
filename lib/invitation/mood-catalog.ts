import { assetBankSchema, type AssetBank } from './asset-bank';
import { z } from 'zod';
import { permanentId, type AssetMetadata, type AssetScope, type MoodKind } from './asset-mood';

export type MoodOffer = AssetBank['offers'][number] & { kind: MoodKind; metadata: AssetMetadata };
export type MoodBank = Omit<AssetBank, 'scope' | 'offers'> & { scope: AssetScope; offers: MoodOffer[] };

export function parseMoodBank(input: unknown): MoodBank {
  const bank = assetBankSchema.parse(input);
  if (!bank.scope) throw new Error('A mood library must be scoped.');
  // The bank refinement requires metadata and a visual kind on every scoped offer.
  return bank as MoodBank;
}

export const publicAssetCode = z.string().regex(/^INV-[A-Z]{2}[A-Z][A-Za-z]{1,11}-(?:0[1-9]|[1-9]\d{1,3})$/);
export const registerSchema = z.record(permanentId, z.object({
  moodId: z.string().max(64).regex(/^MOOD-[A-Z]+(?:-[A-Z]+)*$/),
  sha256: z.string().regex(/^[0-9a-f]{64}$/), publicCode: publicAssetCode, retired: z.literal(true).optional(),
}).strict()).superRefine((rows, ctx) => {
  const reserved = new Set<string>();
  for (const [id, { publicCode }] of Object.entries(rows)) {
    const folded = publicCode.toLowerCase();
    if (!publicCode.startsWith(`INV-${id.split('-')[1]}`) || reserved.has(folded)) {
      ctx.addIssue({ code: 'custom', path: [id, 'publicCode'], message: 'Reserve a unique public code for this mood, including retired assets.' });
    }
    reserved.add(folded);
  }
});
export type AssetRegister = Readonly<z.infer<typeof registerSchema>>;

/** Compare two independent snapshots. Uniqueness within a single snapshot cannot detect a swapped code. */
export function assertRegisterContinuity(previous: unknown, proposed: unknown) {
  const before = registerSchema.parse(previous);
  const after = registerSchema.parse(proposed);
  for (const [id, row] of Object.entries(before)) {
    const entry = after[id];
    if (!entry) throw new Error(`Permanent asset removed: ${id}. Retain it as retired.`);
    if (entry.moodId !== row.moodId || entry.sha256 !== row.sha256 || entry.publicCode !== row.publicCode) {
      throw new Error(`Permanent asset mapping changed: ${id}`);
    }
    if (row.retired && !entry.retired) throw new Error(`Retired asset reactivated: ${id}`);
  }
}

/** A partial set of packages must never implicitly approve retirement at the adapter or harness boundary. */
export function checkedMoodSnapshot(packages: readonly unknown[], register: AssetRegister) {
  const indexed = indexMoodLibraries(packages, register);
  for (const [id, row] of Object.entries(indexed.register)) {
    if (row.retired && !register[id].retired) throw new Error(`Missing package for active register entry: ${id}`);
  }
  return indexed;
}

/** The prior register is version controlled. Keep retired IDs and file fingerprints reserved indefinitely. */
export function indexMoodLibraries(packages: readonly unknown[], previous: AssetRegister) {
  const register = registerSchema.parse(previous);
  const owners = new Map<string, string>();
  const codes = new Map<string, string>();
  const definitions = new Map<string, string>();
  const usage = new Map<string, Set<string>>();
  const banks = new Map<string, MoodBank>();
  const reserve = (id: string, row: AssetRegister[string]) => {
    const code = id.split('-')[1];
    for (const [from, to] of [[code, row.moodId], [row.moodId, code]]) {
      if (codes.has(from) && codes.get(from) !== to) throw new Error(`Conflicting mood identity: ${id}`);
      codes.set(from, to);
    }
    if (owners.has(row.sha256) && owners.get(row.sha256) !== id) throw new Error(`Master already assigned: ${id}`);
    owners.set(row.sha256, id);
  };
  for (const [id, row] of Object.entries(register)) reserve(id, row);
  for (const input of packages) {
    const bank = parseMoodBank(input);
    const { templateId, moodId } = bank.scope;
    if (banks.has(templateId)) throw new Error(`More than one package for ${templateId}.`);
    banks.set(templateId, bank);
    for (const offer of bank.offers) {
      const { id, metadata } = offer;
      if (metadata.previewSha256 && owners.has(metadata.previewSha256)) {
        throw new Error(`A preview cannot use a registered master: ${id}`);
      }
      const existing = register[id];
      if (existing && (existing.retired || existing.sha256 !== metadata.sha256 || existing.moodId !== moodId)) {
        throw new Error(`Cannot reuse permanent asset ID: ${id}`);
      }
      if (!existing) {
        if (owners.has(metadata.sha256)) throw new Error(`Master already assigned: ${id}`);
        throw new Error(`Unregistered asset: ${id}`);
      }
      const definition = JSON.stringify({ ...offer, metadata: { ...metadata, templates: [...metadata.templates].sort() } });
      if (definitions.has(id) && definitions.get(id) !== definition) throw new Error(`Inconsistent shared asset: ${id}`);
      definitions.set(id, definition);
      const templates = usage.get(id) ?? new Set<string>();
      templates.add(templateId);
      usage.set(id, templates);
    }
  }
  for (const bank of banks.values()) {
    for (const { id, metadata } of bank.offers) {
      const used = usage.get(id)!;
      if (metadata.templates.length !== used.size || metadata.templates.some((slug) => !used.has(slug))) {
        throw new Error(`Template usage does not match the library: ${id}`);
      }
    }
  }
  for (const [id, row] of Object.entries(previous)) {
    if (!usage.has(id)) register[id] = { ...row, retired: true };
  }
  return { register, banks };
}

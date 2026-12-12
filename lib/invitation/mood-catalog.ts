import { assetBankSchema, type AssetBank } from './asset-bank';
import type { AssetMetadata, AssetScope, MoodKind } from './asset-mood';

export type MoodOffer = AssetBank['offers'][number] & { kind: MoodKind; metadata: AssetMetadata };
export type MoodBank = Omit<AssetBank, 'scope' | 'offers'> & { scope: AssetScope; offers: MoodOffer[] };

export function parseMoodBank(input: unknown): MoodBank {
  const bank = assetBankSchema.parse(input);
  if (!bank.scope) throw new Error('A mood library must be scoped.');
  // The bank refinement requires metadata and a visual kind on every scoped offer.
  return bank as MoodBank;
}

export type AssetRegister = Readonly<Record<string, { moodId: string; sha256: string; retired?: true }>>;

/** The prior register is version controlled. Keep retired IDs and file fingerprints reserved indefinitely. */
export function indexMoodLibraries(packages: readonly unknown[], previous: AssetRegister) {
  const register = { ...previous };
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
    register[id] = row;
  };
  for (const [id, row] of Object.entries(previous)) reserve(id, row);
  for (const input of packages) {
    const bank = parseMoodBank(input);
    const { templateId, moodId } = bank.scope;
    if (banks.has(templateId)) throw new Error(`More than one package for ${templateId}.`);
    banks.set(templateId, bank);
    for (const offer of bank.offers) {
      const { id, metadata } = offer;
      const existing = register[id];
      if (existing && (existing.retired || existing.sha256 !== metadata.sha256 || existing.moodId !== moodId)) {
        throw new Error(`Cannot reuse permanent asset ID: ${id}`);
      }
      reserve(id, { moodId, sha256: metadata.sha256 });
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

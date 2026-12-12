import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { join, sep } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';
import { permanentId } from '../../lib/invitation/asset-mood';
import { indexMoodLibraries, parseMoodBank } from '../../lib/invitation/mood-catalog';
import { manifestSchema } from './schema';
import { checkMoodMaster } from './mood-files';
import { LICENSE_ALLOWLIST } from './policy';

const registerSchema = z.record(permanentId, z.object({
  moodId: z.string().regex(/^MOOD-[A-Z]+(?:-[A-Z]+)*$/), sha256: z.string().regex(/^[0-9a-f]{64}$/), retired: z.literal(true).optional(),
}).strict());

/** A full snapshot, not an individual template: shared usage and retired IDs cannot be checked in isolation. */
export function checkMoodLibrary(registerPath: string, folders: string[]) {
  if (!folders.length) throw new Error('Supply all active packages in the register.');
  const register = registerSchema.parse(JSON.parse(readFileSync(registerPath, 'utf8')));
  const packages = folders.map((folder) => {
    const root = realpathSync(folder);
    const read = (name: string) => {
      const path = realpathSync(join(root, name));
      if (!path.startsWith(root + sep)) throw new Error('File outside the package.');
      return readFileSync(path);
    };
    const manifest = existsSync(join(root, 'template.manifest.json'))
      ? manifestSchema.parse(JSON.parse(read('template.manifest.json').toString())) : null;
    const bank = parseMoodBank(manifest ? manifest.assetBank : JSON.parse(read('bank.json').toString()));
    for (const { id, metadata } of bank.offers) {
      const file = manifest?.assets.find((item) => item.id === id);
      if (manifest && (!file || !LICENSE_ALLOWLIST.includes(file.license))) throw new Error(`Missing approved license: ${id}`);
      checkMoodMaster(read(file?.path ?? `${id}.${metadata.format}`), metadata);
    }
    return { bank, reviewOnly: !manifest };
  });
  const indexed = indexMoodLibraries(packages.map(({ bank }) => bank), register);
  if (!isDeepStrictEqual(indexed.register, register)) throw new Error('Unregistered or withdrawn IDs. Review the permanent register; never delete retired rows.');
  return {
    templates: indexed.banks.size,
    active: Object.values(register).filter((entry) => !entry.retired).length,
    reviewOnly: packages.some((entry) => entry.reviewOnly),
  };
}

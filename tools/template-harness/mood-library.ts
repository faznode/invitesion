import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { assertRegisterContinuity, checkedMoodSnapshot, parseMoodBank } from '../../lib/invitation/mood-catalog';
import { manifestSchema } from './schema';
import { checkMoodFiles, readMoodFile } from './mood-files';
import { LICENSE_ALLOWLIST } from './policy';

/** A full snapshot, not an individual template: shared usage and retired IDs cannot be checked in isolation. */
export function checkMoodLibrary(registerPath: string, folders: string[], previousPath?: string) {
  if (!folders.length) throw new Error('Supply all active packages in the register.');
  const register = JSON.parse(readFileSync(registerPath, 'utf8'));
  if (previousPath) {
    if (realpathSync(registerPath) === realpathSync(previousPath)) throw new Error('Use a separate reviewed register for comparison.');
    assertRegisterContinuity(JSON.parse(readFileSync(previousPath, 'utf8')), register);
  }
  const packages = folders.map((folder) => {
    const root = realpathSync(folder);
    const read = (name: string) => readMoodFile(root, name);
    const manifest = existsSync(join(root, 'template.manifest.json'))
      ? manifestSchema.parse(JSON.parse(read('template.manifest.json').toString())) : null;
    const bank = parseMoodBank(manifest ? manifest.assetBank : JSON.parse(read('bank.json').toString()));
    for (const { id, metadata } of bank.offers) {
      const file = manifest?.assets.find((item) => item.id === id);
      if (manifest && (!file || !LICENSE_ALLOWLIST.includes(file.license))) throw new Error(`Missing approved license: ${id}`);
      checkMoodFiles(root, id, file?.path ?? `${id}.${metadata.format}`, metadata);
    }
    return { bank, reviewOnly: !manifest };
  });
  const indexed = checkedMoodSnapshot(packages.map(({ bank }) => bank), register);
  return {
    templates: indexed.banks.size,
    active: Object.values(indexed.register).filter((entry) => !entry.retired).length,
    reviewOnly: packages.some((entry) => entry.reviewOnly),
  };
}

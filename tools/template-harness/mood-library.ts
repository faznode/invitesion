import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parsePackageJson } from './package-json';
import { assertRegisterContinuity, checkedMoodSnapshot, parseMoodBank, registerSchema } from '../../lib/invitation/mood-catalog';
import { manifestSchema } from './schema';
import { checkMoodFiles, readMoodFile } from './mood-files';
import { LICENSE_ALLOWLIST } from './policy';

function readRegister(path: string) {
  const rows = registerSchema.parse(parsePackageJson(readFileSync(path, 'utf8')));
  if (!Object.keys(rows).length) throw new Error('An empty register is not a reviewed baseline. Omit --previous for the initial review.');
  return rows;
}

/** A full snapshot, not an individual template: shared usage and retired IDs cannot be checked in isolation. */
export function checkMoodLibrary(registerPath: string, folders: string[], previousPath?: string) {
  if (!folders.length) throw new Error('Supply all active packages in the register.');
  const register = readRegister(registerPath);
  if (previousPath !== undefined) {
    const current = statSync(registerPath, { bigint: true });
    const previous = statSync(previousPath, { bigint: true });
    if (current.dev === previous.dev && current.ino === previous.ino) throw new Error('Use a separate reviewed register for comparison.');
    assertRegisterContinuity(readRegister(previousPath), register);
  }
  const packages = folders.map((folder) => {
    const root = realpathSync(folder);
    const read = (name: string) => parsePackageJson(readMoodFile(root, name).toString('utf8'));
    const manifest = existsSync(join(root, 'template.manifest.json'))
      ? manifestSchema.parse(read('template.manifest.json')) : null;
    const bank = parseMoodBank(manifest ? manifest.assetBank : read('bank.json'));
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

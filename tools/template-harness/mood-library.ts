import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { assertRegisterContinuity, checkedMoodSnapshot, parseMoodBank, registerSchema } from '../../lib/invitation/mood-catalog';
import { manifestSchema } from './schema';
import { checkMoodFiles, readMoodFile } from './mood-files';
import { LICENSE_ALLOWLIST } from './policy';

function readRegister(path: string) {
  const source = readFileSync(path, 'utf8');
  const rows = registerSchema.parse(JSON.parse(source));
  if (!Object.keys(rows).length) throw new Error('An empty register is not a reviewed baseline. Omit --previous for the initial review.');
  // JSON.parse keeps just the last occurrence. Check the original keys, including escaped spellings, before comparing.
  function visit(node: ts.Node) {
    if (ts.isObjectLiteralExpression(node)) {
      const seen = new Set<string>();
      for (const entry of node.properties) {
        if (!entry.name || !ts.isStringLiteral(entry.name)) throw new Error('Expected a JSON register key.');
        if (seen.has(entry.name.text)) throw new Error(`Duplicate register key: ${entry.name.text}`);
        seen.add(entry.name.text);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(ts.parseJsonText('register.json', source));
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

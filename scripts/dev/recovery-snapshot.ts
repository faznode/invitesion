import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export type Snapshot = {
  schema: string;
  tables: Record<string, string>;
  sequences: Record<string, string>;
  uploads: Record<string, string>;
};

export function digest(bytes: Buffer | string) {
  return createHash('sha256').update(bytes).digest('hex');
}

export function schemaDigest(dump: string) {
  const lines = dump.split('\n').filter((line) => !/^\\(?:un)?restrict [A-Za-z0-9]+$/.test(line));
  // PostgreSQL 16 deparses an array cast in these CHECKs as a cast on each literal after restore.
  const normalized = lines.map((line) => !line.includes(' CHECK (') ? line : line.replace(
    /\(ARRAY\[((?:'[A-Za-z_]+'::character varying)(?:, '[A-Za-z_]+'::character varying)*)\]\)::text\[\]/g,
    (_, values: string) => `ARRAY[${values.split(', ').map((v) => `(${v})::text`).join(', ')}]`,
  ));
  return digest(normalized.join('\n'));
}

export function mediaDigests(root: string) {
  const objects: Record<string, string> = Object.create(null);
  function walk(folder: string) {
    for (const name of readdirSync(join(root, folder))) {
      const path = join(folder, name);
      const stat = lstatSync(join(root, path));
      if (stat.isDirectory()) walk(path);
      else if (stat.isFile()) objects[path] = digest(readFileSync(join(root, path)));
      else throw new Error('Unexpected entry in the fixture upload tree');
    }
  }
  if (!lstatSync(root).isDirectory()) throw new Error('Expected a fixture upload directory');
  walk('');
  return objects;
}

function checkInventory(before: Snapshot, after: Snapshot, area: 'tables' | 'sequences' | 'uploads') {
  const keys = Object.keys(before[area]);
  if (!keys.length) throw new Error(`Empty fixture inventory: ${area}`);
  if (keys.length !== Object.keys(after[area]).length || keys.some((key) => before[area][key] !== after[area][key])) {
    throw new Error(`Restored ${area} differ`);
  }
}

export function checkSnapshot(before: Snapshot, after: Snapshot) {
  if (before.schema !== after.schema) throw new Error('Restored schema differs');
  for (const area of ['tables', 'sequences', 'uploads'] as const) checkInventory(before, after, area);
}

export function verifyUpgrade(before: Snapshot, after: Snapshot) {
  checkInventory(before, after, 'uploads');
  for (const [name, expected] of Object.entries(before.tables)) {
    if (name !== 'drizzle.__drizzle_migrations' && after.tables[name] !== expected) throw new Error('A pre-upgrade row changed');
  }
  for (const [name, state] of Object.entries(before.sequences)) {
    if (name.startsWith('public.') && after.sequences[name] !== state) throw new Error('An existing sequence changed');
  }
  if (after.tables['public.site_announcements'] !== digest('[]')) throw new Error('Expected a new, empty announcements table');
}

import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { permanentId } from '../../lib/invitation/asset-mood';
import { invitationTemplates } from '../../lib/invitation/templates';

const catalog = new Map(invitationTemplates.map(({ id, slug }) => [slug, id]));

/** Public slugs and names are intentional. Check the paired numeric identity emitted by a catalog import. */
export function checkClientCatalog(script: string) {
  const source = script.replaceAll('\\"', '"');
  const idField = String.raw`["']?id["']?\s*:\s*(\d+)\b`;
  const slugField = String.raw`["']?slug["']?\s*:\s*["']([a-z0-9-]+)["']`;
  const records = new RegExp(String.raw`(?:^|[{,])\s*(?:${idField}\s*,\s*${slugField}|${slugField}\s*,\s*${idField})`, 'g');
  for (const [, id, slug, slugFirst, idLast] of source.matchAll(records)) {
    if (catalog.get(slug ?? slugFirst) === Number(id ?? idLast)) throw new Error('Found a private catalog record in browser JavaScript.');
  }
  for (const [value] of source.matchAll(/\b[A-Z]{3}-[A-Z]{2}-[FP]-[A-Z]{2,3}-\d{4}\b/g)) {
    if (permanentId.safeParse(value).success) throw new Error('Found a private mood reference in browser JavaScript.');
  }
}

export function checkClientChunks(directory: string) {
  const files = readdirSync(directory, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.js'));
  if (!files.length) throw new Error('No production client scripts to check.');
  for (const file of files) {
    try { checkClientCatalog(readFileSync(join(directory, file), 'utf8')); }
    catch (error) { throw new Error(`Client catalog check failed in ${file}`, { cause: error }); }
  }
  return files.length;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`ADR-O49: checked ${checkClientChunks('.next/static/chunks')} client scripts for private catalog records and mood IDs.`);
}

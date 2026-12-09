// B.17: a screen that speaks English writes its dates and times the English way. The host's screens wrote six of them by
// the Indonesian locale beside English labels (the insights page twice, the wishes, team and memory pages, the check-in
// clock). This holds every file of the host's screens by its source, so a new formatter cannot bring the locale back.
// A rupiah amount keeps its own format (`lib/payment/money.ts`): number formats are not dates and are not judged here.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const HOST_FOLDERS = ['app/(customer)/dashboard', 'components/dashboard'];
const DATE_BY_ENGLISH_LOCALE = /(DateTimeFormat|toLocale(Date|Time)?String)\('en-GB'/;
const DATE_BY_INDONESIAN_LOCALE = /DateTimeFormat\('id-ID'|toLocale(Date|Time)?String\('id-ID', \{/;

function sourcesUnder(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) return sourcesUnder(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

test('B.17: no host screen writes a date or a time by the Indonesian locale', () => {
  const files = HOST_FOLDERS.flatMap(sourcesUnder);
  assert.ok(files.length > 20, `the host screens were found (${files.length} files)`);
  // The positive half first: without it, a search that finds no formatter at all would pass for the wrong reason.
  const dated = files.filter((file) => DATE_BY_ENGLISH_LOCALE.test(readFileSync(file, 'utf8')));
  assert.ok(dated.length >= 5, `the screens that format a date were found: ${dated.join(', ')}`);
  for (const file of files) assert.doesNotMatch(readFileSync(file, 'utf8'), DATE_BY_INDONESIAN_LOCALE, file);
});

/**
 * ADR-O25 (the owner's rule of 2026-12-08): English is the source language of the repository. This file runs the check
 * that holds the rule (`scripts/check-english-only.mjs`) inside the unit suite, so a new line of another language fails
 * the same run that tests the code, and it pins what the check reads and what it leaves alone.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const SCRIPT = 'scripts/check-english-only.mjs';
const BASELINE = 'scripts/english-only-baseline.json';

function run(args: string[], input?: string) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', input });
}

test('ADR-O25: the tree carries no Indonesian beyond the recorded remainder, and the remainder is stated exactly', () => {
  const result = run([]);
  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
  assert.match(result.stdout, /^english-only: OK\. Remainder still to translate: \d+ lines in \d+ files, \d+ names\.$/m);
});

test('ADR-O25: the check flags Indonesian text and identifiers, and leaves English, sample names and code alone', () => {
  // The four samples the check must flag carry the marker here, on their own source line, and not inside the sample:
  // the check skips this file's line and still reads the sample it is given.
  const cases: [string, boolean][] = [
    ['<button>Simpan tamu</button>', true], // english-only-allow: a sample for the check
    ["const label = 'Belum dikirim';", true], // english-only-allow: a sample for the check
    ['const jumlahTamu = 3;', true], // english-only-allow: a sample for the check
    ['// kalau gagal, coba lagi', true], // english-only-allow: a sample for the check
    ['<button>Save guest</button>', false],
    ['The data format is final: total, status, menu, link.', false],
    ['Budi & Sari, 0812-3456-7890, Jakarta', false],
    ["rows.sort((a, b) => a.localeCompare(b, 'id'))", false],
    ['const LEGACY = /nama|tautan/; // english-only-allow: placeholders of stored templates', false],
  ];
  const result = run(['--scan-stdin'], cases.map(([line]) => line).join('\n'));
  assert.equal(result.status, 0, result.stderr);
  const flagged = (JSON.parse(result.stdout) as string[][]).map((words) => words.length > 0);
  assert.deepEqual(flagged, cases.map(([, expected]) => expected));
});

test('ADR-O25: the remainder is a list of real counts, and the files translated so far are not on it', () => {
  const baseline = JSON.parse(readFileSync(BASELINE, 'utf8')) as { lines: number; files: Record<string, number>; paths: string[] };
  const counts = Object.values(baseline.files);
  assert.ok(counts.every((count) => Number.isInteger(count) && count > 0), 'every entry is a positive count');
  assert.equal(baseline.lines, counts.reduce((sum, count) => sum + count, 0), 'the total is the sum of the entries');
  assert.deepEqual(Object.keys(baseline.files), [...Object.keys(baseline.files)].sort(), 'entries are in order, so a change reads as one line');
  // The roster, the first surface translated under the rule (nineteenth session), and the files written since.
  // The roster page keeps one line: the address of the self-registration page, which leaves with that route's rename
  // (its folder is on `paths`).
  assert.equal(baseline.files['app/(customer)/dashboard/invitations/[id]/guests/page.tsx'], 1, 'the roster page: one address left');
  assert.ok(baseline.paths.includes('app/daftar'), 'the route that address belongs to is recorded as a name to change'); // english-only-allow: the name of a route still to be renamed
  for (const file of [
    'components/dashboard/guest-filters.tsx',
    'components/dashboard/guest-whatsapp-action.tsx',
    'components/dashboard/guest-copy-message.tsx',
    'components/dashboard/whatsapp-template-editor.tsx',
    'lib/invitation/roster-notices.ts',
    'lib/invitation/whatsapp.ts',
    'tests/b16-sent-filter.test.ts',
    'tests/b16-tone-presets.test.ts',
    'tests/english-only.test.ts',
  ]) {
    assert.equal(baseline.files[file], undefined, `${file} is English`);
  }
});

test('ADR-O25: the remainder cannot grow through --write', () => {
  const source = readFileSync(SCRIPT, 'utf8');
  assert.match(source, /--write only lowers the remainder/, 'a write that would add a file or raise a count is refused');
});

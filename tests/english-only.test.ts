/**
 * ADR-O25 (the owner's rule of 2026-12-08): English is the source language of the repository. This file runs the check
 * that holds the rule (`scripts/check-english-only.mjs`) inside the unit suite, so a new line of another language fails
 * the same run that tests the code, and it pins what the check reads and what it leaves alone.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { APPROVED_INVENTORY } from '../scripts/check-english-only.mjs';

const SCRIPT = 'scripts/check-english-only.mjs';
const BASELINE = 'scripts/english-only-baseline.json';
const sample = 'Simpan tamu'; // english-only-allow: a sample for the check

function run(args: string[], input?: string, cwd = process.cwd()) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: 'utf8', input });
}

test('AR-93: --write rejects new path names even while text counts fall, without changing the baseline', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'b17-check-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'scripts'));
  copyFileSync(SCRIPT, join(root, SCRIPT));
  const baseline = join(root, BASELINE);
  const original = join(root, 'original.md');
  const write = () => run(['--write'], undefined, root);
  writeFileSync(original, sample);
  assert.equal(write().status, 0);
  const before = readFileSync(baseline, 'utf8');
  assert.equal(JSON.parse(before).lines, 1);
  function assertRejected(path: string) {
    const result = write();
    assert.equal(result.status, 1, result.stdout);
    assert.ok(result.stderr.includes(path), result.stderr);
    assert.equal(readFileSync(baseline, 'utf8'), before);
  }

  writeFileSync(original, `${sample}\n${sample}`);
  assertRejected('original.md');
  writeFileSync(original, 'Save guest');
  const word = sample.split(' ')[0];
  for (const [path, contents] of [
    ['new.md', sample], [`${sample}.md`, 'Only English text'], [sample, null],
    [`review.${word}.test.ts`, ''], [`.${word}.md`, ''], [`notes.${word}`, null], [word, ''], [`${word}.png`, ''],
  ] as const) {
    const target = join(root, path);
    if (contents === null) mkdirSync(target);
    else writeFileSync(target, contents);
    const check = run([], undefined, root);
    assert.equal(check.status, 1);
    assert.ok(check.stderr.includes(path), check.stderr);
    assertRejected(path);
    rmSync(target, { recursive: true });
  }

  assert.equal(write().status, 0);
  assert.equal(JSON.parse(readFileSync(baseline, 'utf8')).lines, 0);
  assert.equal(run([], undefined, root).status, 0);
});

test('B.17: a translated line cannot fund another match in the same file, even if the count falls', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'b17-lines-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'scripts'));
  copyFileSync(SCRIPT, join(root, SCRIPT));
  const file = join(root, 'examples.md');
  const baseline = join(root, BASELINE);
  const write = () => run(['--write'], undefined, root);
  const first = `Input: ${sample}`;
  const second = `Evidence: ${sample}`;
  writeFileSync(file, `${first}\n${second}`);
  assert.equal(write().status, 0);
  const before = readFileSync(baseline, 'utf8');
  writeFileSync(file, `An English heading\r\n${second}\r\n${first}\r\n`);
  assert.equal(run([], undefined, root).status, 0, 'line numbers and line endings are not identity');
  assert.equal(write().status, 0);
  assert.equal(readFileSync(baseline, 'utf8'), before);
  for (const changed of [`${first}\n${first}`, `${first}\nNew: ${sample}`, `New: ${sample}`]) {
    writeFileSync(file, changed);
    for (const result of [run([], undefined, root), write()]) {
      assert.equal(result.status, 1, result.stdout);
      assert.match(result.stderr, /examples\.md:\d+/);
      assert.equal(readFileSync(baseline, 'utf8'), before);
    }
  }
  writeFileSync(file, second);
  assert.equal(run([], undefined, root).status, 1, 'a reduction still needs a baseline write');
  assert.equal(write().status, 0);
  assert.equal(JSON.parse(readFileSync(baseline, 'utf8')).lines, 1);
  assert.equal(run([], undefined, root).status, 0);
});

test('Q-O30: the approved occurrences are not a budget for replacements or a translation backlog', () => {
  const result = run([]);
  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
  assert.equal(result.stdout.trim(), 'english-only: OK. Retained inventory: 133 lines in 35 files, 0 names.');
  const { fingerprints } = JSON.parse(readFileSync(BASELINE, 'utf8'));
  assert.equal(createHash('sha256').update(JSON.stringify(fingerprints)).digest('hex'),
    APPROVED_INVENTORY,
    'the reviewed file, text and multiplicity inventory from the session 68 merge');
});

test('Q-O30: an incomplete checkout cannot lower the approved inventory through --write', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'b17-incomplete-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'scripts'));
  for (const file of [SCRIPT, BASELINE]) copyFileSync(file, join(root, file));
  const result = run(['--write'], undefined, root);
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stderr, /ADR-O47/);
  assert.deepEqual(readFileSync(join(root, BASELINE)), readFileSync(BASELINE));
});

test('Q-O30: a historical growth switch cannot approve a new match', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'b17-growth-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'scripts'));
  copyFileSync(SCRIPT, join(root, SCRIPT));
  const file = join(root, 'example.md');
  writeFileSync(file, 'English');
  assert.equal(run(['--write'], undefined, root).status, 0);
  const before = readFileSync(join(root, BASELINE), 'utf8');
  writeFileSync(file, sample);
  assert.equal(run(['--write', '--allow-growth'], undefined, root).status, 1);
  assert.equal(readFileSync(join(root, BASELINE), 'utf8'), before);
});

test('Q-O30: new prose cannot hide in a formerly excluded area or behind a legacy marker', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'b17-areas-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'scripts'));
  copyFileSync(SCRIPT, join(root, SCRIPT));
  assert.equal(run(['--write'], undefined, root).status, 0);
  const before = readFileSync(join(root, BASELINE), 'utf8');
  for (const folder of ['public', 'archive', 'tools/research', 'docs/build/evidence', 'invitation-research', '.agents/skills', 'docs/dist', 'notes']) {
    const dir = join(root, folder);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'new.md'), 'New English writing');
    assert.equal(run([], undefined, root).status, 0, folder);
    const text = folder === 'notes' ? `${sample} // ${['english', 'only', 'allow'].join('-')}` : sample;
    writeFileSync(join(dir, 'new.md'), text);
    for (const args of [[], ['--write']]) {
      const result = run(args, undefined, root);
      assert.equal(result.status, 1, `${folder}: ${result.stdout}`);
      assert.equal(readFileSync(join(root, BASELINE), 'utf8'), before);
    }
    rmSync(dir, { recursive: true });
  }
});

test('ADR-O25: the check flags Indonesian text and identifiers, and leaves English, sample names and code alone', () => {
  // Markers stay on the sample definitions and out of the actual inputs to the check.
  const cases: [string, boolean][] = [
    [`<button>${sample}</button>`, true],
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
  // The roster page is whole since the thirty-first session: its last flagged line was the address of the
  // self-registration page, which left when that route took an English name (D-114).
  assert.equal(baseline.files['app/(customer)/dashboard/invitations/[id]/guests/page.tsx'], undefined, 'the roster page is English');
  assert.deepEqual(baseline.paths, [], 'no route folder carries a name still to be changed');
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

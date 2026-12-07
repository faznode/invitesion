// Step A.9 (AR-36, AUD-30): the docs link check judges a cited path by its own table cell or sentence. Before the step
// a planned-word anywhere on a line exempted every path the line cited, and a table row is one line: the four citations
// of a missing plan file passed with 0 unresolved (AR-34). The real script runs here on written guides in a temporary
// folder, so the test proves the check's behaviour and not a copy of its rule.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const script = join(process.cwd(), 'scripts/check-docs-links.mjs');

/** Runs the check on a guide of one build document; `existing` are repository paths the guide may cite. */
function check(lines: string[], existing: string[] = []) {
  const root = mkdtempSync(join(tmpdir(), 'a9-docs-links-'));
  try {
    mkdirSync(join(root, 'docs/build'), { recursive: true });
    writeFileSync(join(root, 'docs/build/guide.md'), `${lines.join('\n')}\n`);
    for (const path of existing) {
      mkdirSync(join(root, path, '..'), { recursive: true });
      writeFileSync(join(root, path), '');
    }
    const run = spawnSync(process.execPath, [script], { cwd: root, encoding: 'utf8' });
    return { code: run.status, summary: run.stdout.trim(), unresolved: run.stderr.split('\n').map((row) => row.trim()).filter(Boolean) };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('a missing path beside an unrelated "new" in another cell fails the check', () => {
  const result = check(['| Step | Files | Note |', '|---|---|---|', '| A | `lib/missing-plan.ts` | a new idea that has nothing to do with the file |']);
  assert.equal(result.code, 1, result.summary);
  assert.deepEqual(result.unresolved, ['docs/build/guide.md:3  cited path → lib/missing-plan.ts']);
  assert.match(result.summary, /1 cited paths, 0 research-archive references \(not required\), 1 unresolved$/);
});

test('a path marked as new in its own cell passes', () => {
  const result = check(['| Step | Files | Note |', '|---|---|---|', '| A | new `lib/planned-file.ts` | read by the job |']);
  assert.equal(result.code, 0, result.unresolved.join('; '));
  assert.match(result.summary, /1 cited paths, .* 0 unresolved$/);
});

test('one row: the planned path passes and the missing one beside it is reported', () => {
  const result = check(['| A | new `lib/planned-file.ts` | `lib/missing-plan.ts` | `lib/present.ts` |'], ['lib/present.ts']);
  assert.equal(result.code, 1);
  assert.deepEqual(result.unresolved, ['docs/build/guide.md:1  cited path → lib/missing-plan.ts']);
});

test('outside a table the sentence is the scope', () => {
  const beside = check(['The step adds a new check. It reads `lib/missing-plan.ts` today.']);
  assert.equal(beside.code, 1);
  assert.deepEqual(beside.unresolved, ['docs/build/guide.md:1  cited path → lib/missing-plan.ts']);

  const own = check(['The rule lives in one place. A new file `lib/planned-file.ts` holds it. Nothing else changes.']);
  assert.equal(own.code, 0, own.unresolved.join('; '));
});

test('a pipe or a full stop inside a code span ends neither a cell nor a sentence', () => {
  const cell = check(["| A | run `CI_ONLY='migrate|toolchain'` and add `lib/planned-file.ts` | done |"]);
  assert.equal(cell.code, 0, cell.unresolved.join('; '));

  const sentence = check(['Run `node a.b c` and create `lib/planned-file.ts` afterwards.']);
  assert.equal(sentence.code, 0, sentence.unresolved.join('; '));
});

test('only prose marks a path as planned: its own name and the code beside it do not', () => {
  const ownName = check(['| A | `lib/new/add-create-missing.ts` | read by the job |']);
  assert.equal(ownName.code, 1);
  assert.deepEqual(ownName.unresolved, ['docs/build/guide.md:1  cited path → lib/new/add-create-missing.ts']);

  const command = check(['| A | run `git add -A` and read `lib/plan.ts` | done |']);
  assert.equal(command.code, 1);
  assert.deepEqual(command.unresolved, ['docs/build/guide.md:1  cited path → lib/plan.ts']);
});

test('a path that exists is never reported, whatever its row says', () => {
  const result = check(['| A | `lib/present.ts` | `lib/present` | no planned word here |'], ['lib/present.ts']);
  assert.equal(result.code, 0, result.unresolved.join('; '));
  assert.match(result.summary, /2 cited paths, .* 0 unresolved$/);
});

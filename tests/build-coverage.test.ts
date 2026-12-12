import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

test('the coverage ledger rejects incorrect exits even when totals agree and requires visible, complete rows', () => {
  const dir = mkdtempSync(join(tmpdir(), 'build-coverage-'));
  const guide = 'docs/build/coverage.md';
  const script = 'scripts/check-build-coverage.mjs';
  const original = readFileSync(guide, 'utf8').replaceAll('\r\n', '\n');
  try {
    mkdirSync(join(dir, 'docs/build'), { recursive: true });
    mkdirSync(join(dir, 'scripts'));
    for (const path of [script, 'docs/PROJECT_OVERVIEW.md', ...['phases', 'comparison-matrix', 'competitor-workflows', 'design-system', 'audit-register'].map((name) => `docs/build/${name}.md`)]) {
      copyFileSync(path, join(dir, path));
    }
    function run(text: string) {
      writeFileSync(join(dir, guide), text);
      const result = spawnSync(process.execPath, [script], { cwd: dir, encoding: 'utf8', timeout: 5000 });
      assert.ifError(result.error);
      return result;
    }
    const positive = run(original.replaceAll('\n', '\r\n'));
    assert.equal(positive.status, 0, positive.stderr);
    assert.match(positive.stdout, /Coverage only, not release approval/);
    const mutations: [string, RegExp][] = [
      [original.replace('| E.4 | Complete |', '| E.4 | Open |').replace('| E.7 | Open |', '| E.7 | Complete |'), /E\.4: expected Complete/],
      [original.replace('| C5 | Held |', '| C5 | Open |'), /C5: expected Held/],
      [original.replace('| Step | State |', '<!--\n| Step | State |').replace('## Competitor workflow', '-->\n## Competitor workflow'), /visible Markdown/],
      [original.replace('| E.7 | Open |', '| E.7 | Open | Complete |'), /Step: expected 4 nonempty/],
      [original.replace(/\| E\.7 \| Open \| [^|]+ \|/, '| E.7 | Open |    |'), /Step: expected 4 nonempty/],
      [original.replace('| E.7 |', '\n| E.7 |'), /Steps: reconcile/],
      [`${original}\n| E.7 | Complete | Another row | No proof |\n`, /Stray step row/],
      [`${original}\n| 1. Duplicate | CW-02 | Duplicate | Duplicate |\n`, /Stray journey row/],
      [`${original}\n| Duplicate | \`GUEST_CALENDAR\` | Duplicate |\n`, /Stray setting row/],
      [original.replace('| 1. Discover', '```\n| 1. Discover'), /visible Markdown/],
      [original.replace('`GUEST_CALENDAR`,', '`GUEST_CALENDAR`, `unknown`, '), /Invalid pending setting/],
      [original.replace('`GUEST_CALENDAR`,', '`GUEST_CALENDAR`, `GUEST_CALENDAR`,'), /Pending choices: duplicate/],
      [original.replace('the 30 pending settings', 'the 29 pending settings'), /pending setting count/],
    ];
    for (const [text, reason] of mutations) {
      assert.notEqual(text, original, String(reason));
      const result = run(text);
      assert.equal(result.status, 1, String(reason));
      assert.match(result.stderr, reason);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// AR-66 (2026-12-10): the hosting sandbox exports the preview's `.env.development.local` into every shell command it
// runs, so a job started there inherited fixture mode and the preview's database. With fixture mode on, sign-in is the
// fixture's and never the one a check stubs, and four steps of job `database` failed on that alone.
// `scripts/ci/local.sh` removes each variable the preview file sets before a job starts; this test holds the two lists
// together, so a variable added to the preview file cannot reach a job unnoticed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

/** The names a dotenv text assigns, one per line that starts with `NAME=`. */
function assignedNames(text: string): string[] {
  return [...text.matchAll(/^([A-Z][A-Z0-9_]*)=/gm)].map((match) => match[1]);
}

test('AR-66: every variable the preview file sets is removed before a job starts', () => {
  const written = assignedNames(source('scripts/dev/ensure-preview-env.mjs'));
  assert.ok(written.includes('INVITESION_FIXTURE_MODE'), 'the reader finds the variables of the preview file');
  const local = source('scripts/ci/local.sh');
  const list = local.match(/^PREVIEW_ONLY_VARIABLES=\(([^)]*)\)$/m)?.[1].split(/\s+/).filter(Boolean) ?? [];
  assert.deepEqual([...list].sort(), [...new Set(written)].sort());
  const removal = local.indexOf('unset "${PREVIEW_ONLY_VARIABLES[@]}"');
  assert.ok(removal > 0, 'the list is removed from the environment');
  assert.ok(removal < local.indexOf('run_job()'), 'before any job is defined or run');
});

test('AR-66: the reader of assigned names takes a name at a line start and nothing else', () => {
  assert.deepEqual(assignedNames('# NOTE=1\nFIRST=1\n  SECOND=2\nconst third = 3;\nFOURTH_5=x'), ['FIRST', 'FOURTH_5']);
});

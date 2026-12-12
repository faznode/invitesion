// AR-66 (2026-12-10): the hosting sandbox exports the preview's `.env.development.local` into every shell command it
// runs, so a job started there inherited fixture mode and the preview's database. With fixture mode on, sign-in is the
// fixture's and never the one a check stubs, and four steps of job `database` failed on that alone.
// `scripts/ci/local.sh` removes each variable the preview file sets before a job starts; this test holds the two lists
// together, so a variable added to the preview file cannot reach a job unnoticed.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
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

test('the local runner keeps its final verdict and exit code even when the terminal receipt is lost', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'ci-verdict-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const scripts = join(root, 'scripts/ci');
  mkdirSync(scripts, { recursive: true });
  mkdirSync(join(root, 'invitation-research'));
  for (const file of ['local.sh', 'preview-guard.sh']) copyFileSync(join('scripts/ci', file), join(scripts, file));
  const log = join(root, 'logs/ci-research.log');
  for (const [filter, code, verdict] of [['', 0, 'PASS'], ['one', 0, 'PARTIAL'], ['', 7, 'FAIL']] as const) {
    writeFileSync(join(scripts, 'research.sh'), `echo 'ci: synthetic step'\nexit ${code}\n`);
    const result = spawnSync('bash', ['scripts/ci/local.sh', 'research'], {
      cwd: root, encoding: 'utf8', env: { NODE_ENV: 'test', PATH: process.env.PATH, WORK: root, CI_ONLY: filter },
    });
    assert.equal(result.status, code, result.stderr);
    const saved = readFileSync(log, 'utf8').trim().split('\n');
    assert.equal(saved.length, 2, 'one fresh run, not the previous verdict');
    assert.equal(saved[0], 'ci: synthetic step');
    assert.match(saved[1], new RegExp(`^job research +${verdict}.*exit=${code}$`));
    assert.equal(saved[1], result.stdout.trim().split('\n').at(-1));
  }
});

test('a refused build replaces a stale success without touching previous job output', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'ci-refusal-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const scripts = join(root, 'scripts/ci');
  mkdirSync(scripts, { recursive: true });
  mkdirSync(join(root, 'logs'));
  mkdirSync(join(root, 'ci-out/app'), { recursive: true });
  const marker = join(root, 'ci-out/app/previous');
  writeFileSync(marker, 'preserved');
  copyFileSync('scripts/ci/local.sh', join(scripts, 'local.sh'));
  writeFileSync(join(scripts, 'preview-guard.sh'), 'echo "ci: refused: preview active" >&2\nexit 3\n');
  const log = join(root, 'logs/ci-app.log');
  writeFileSync(log, 'job app PASS exit=0\n');
  const result = spawnSync('bash', ['scripts/ci/local.sh', 'app'], {
    cwd: root, encoding: 'utf8', env: { NODE_ENV: 'test', PATH: process.env.PATH, WORK: root },
  });
  assert.equal(result.status, 3);
  assert.match(result.stderr, /preview active/);
  assert.equal(readFileSync(marker, 'utf8'), 'preserved');
  const saved = readFileSync(log, 'utf8');
  assert.doesNotMatch(saved, /PASS/);
  assert.match(saved, /job app +REFUSED.*exit=3/);
});

test('a failed scratch database setup cannot reach the job or produce a green receipt', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'ci-setup-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const project = join(root, 'project');
  const scripts = join(project, 'scripts/ci');
  mkdirSync(scripts, { recursive: true });
  for (const file of ['local.sh', 'preview-guard.sh']) copyFileSync(join('scripts/ci', file), join(scripts, file));
  writeFileSync(join(root, 'pnpm'), '#!/bin/sh\nexit 0\n', { mode: 0o700 });
  writeFileSync(join(root, 'psql'), '#!/bin/sh\nexit 8\n', { mode: 0o700 });
  writeFileSync(join(scripts, 'database.sh'), 'echo "ci: should not run"\n');
  const result = spawnSync('bash', ['scripts/ci/local.sh', 'database'], {
    cwd: project, encoding: 'utf8', env: { NODE_ENV: 'test', PATH: `${root}:${process.env.PATH}`, WORK: root },
  });
  const saved = readFileSync(join(root, 'logs/ci-database.log'), 'utf8');
  assert.doesNotMatch(saved, /should not run|PASS/);
  assert.equal(result.status, 8, result.stderr);
  assert.match(saved, /job database +FAIL.*exit=8/);
  for (const option of [{ CI_TREE: 'not-a-full-tree' }, { CI_DB: 'not_a_scratch_name' }]) {
    const refused = spawnSync('bash', ['scripts/ci/local.sh', 'database'], {
      cwd: project, encoding: 'utf8', env: { NODE_ENV: 'test', PATH: `${root}:${process.env.PATH}`, WORK: root, ...option },
    });
    assert.equal(refused.status, 2);
    assert.match(readFileSync(join(root, 'logs/ci-database.log'), 'utf8'), /job database +FAIL.*exit=2/);
  }
});

test('skipping the research archive is retirement, not a passing research run', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'ci-retired-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const result = spawnSync('bash', ['scripts/ci/local.sh', 'research'], {
    encoding: 'utf8', env: { NODE_ENV: 'test', PATH: process.env.PATH, WORK: root, CI_WITHOUT_RESEARCH: '1' },
  });
  assert.equal(result.status, 0);
  assert.match(readFileSync(join(root, 'logs/ci-research.log'), 'utf8'), /job research +RETIRED.*exit=0/);
});

test('AR-66: the reader of assigned names takes a name at a line start and nothing else', () => {
  assert.deepEqual(assignedNames('# NOTE=1\nFIRST=1\n  SECOND=2\nconst third = 3;\nFOURTH_5=x'), ['FIRST', 'FOURTH_5']);
});

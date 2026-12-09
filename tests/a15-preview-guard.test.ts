// A.15 (AR-54): a job that runs a production build does not start beside a dev server. On 2026-12-07 job `app` ran
// beside the preview in a 4 GB sandbox and the kernel stopped the preview's server. `scripts/ci/preview-guard.sh`
// refuses jobs `app` and `product-gates` while a server listens on the preview's port, and `scripts/ci/local.sh` asks it
// before it removes or copies anything. The test owns its listener and its port; it never starts a job.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createServer, type AddressInfo } from 'node:net';
import { join } from 'node:path';
import { test } from 'node:test';

const GUARD = join(process.cwd(), 'scripts/ci/preview-guard.sh');

function guard(job: string, port: number, beside = ''): Promise<{ code: number; stderr: string }> {
  return new Promise((resolve) => {
    execFile('bash', [GUARD, job], { env: { ...process.env, CI_PREVIEW_PORT: String(port), CI_BESIDE_PREVIEW: beside } }, (error, _stdout, stderr) => {
      resolve({ code: error ? Number(error.code ?? 1) : 0, stderr });
    });
  });
}

async function withListener<T>(run: (port: number) => Promise<T>): Promise<{ result: T; port: number }> {
  const server = createServer();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  try {
    return { result: await run(port), port };
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

test('jobs that build are refused while a server listens on the preview port, and say why', async () => {
  const { port } = await withListener(async (listening) => {
    for (const job of ['app', 'product-gates']) {
      const refused = await guard(job, listening);
      assert.equal(refused.code, 3, job);
      assert.match(refused.stderr, new RegExp(`ci: refused: a server listens on 127\\.0\\.0\\.1:${listening}, and job ${job} `));
      assert.match(refused.stderr, /AR-54/);
      assert.match(refused.stderr, /CI_BESIDE_PREVIEW=1/, 'the refusal names its override');
    }
  });
  // The same port once nothing listens on it: the job may start.
  for (const job of ['app', 'product-gates']) {
    assert.deepEqual(await guard(job, port), { code: 0, stderr: '' }, `${job} with no server`);
  }
});

test('jobs that do not build, and a caller who accepts the risk, are not refused', async () => {
  await withListener(async (listening) => {
    for (const job of ['database', 'rust', 'research']) {
      assert.deepEqual(await guard(job, listening), { code: 0, stderr: '' }, job);
    }
    assert.deepEqual(await guard('app', listening, '1'), { code: 0, stderr: '' }, 'the named override');
    assert.equal((await guard('app', listening, 'yes')).code, 3, 'only the value 1 is the override');
  });
});

test('local.sh asks the guard first: before it removes an output folder, copies the project or drops a database', () => {
  const local = readFileSync(join(process.cwd(), 'scripts/ci/local.sh'), 'utf8');
  const runJob = local.slice(local.indexOf('run_job() {'));
  const ask = runJob.indexOf('bash "$PROJECT/scripts/ci/preview-guard.sh" "$job" || return $?');
  assert.notEqual(ask, -1, 'run_job asks the guard and passes its code on');
  for (const later of ['rm -rf "${CI_OUT:?}/$job"', 'sync_copy &&', 'fresh_db &&']) {
    const at = runJob.indexOf(later);
    assert.ok(at > ask, `the guard runs before: ${later}`);
  }
  // AR-53: job `app` runs this suite in a copy that is not a git repository; the guard asks git nothing.
  assert.doesNotMatch(readFileSync(GUARD, 'utf8'), /\bgit\b/);
});

// Step B.7 (LK-14, AR-13, BA-013): production refuses to start without object storage. Before this step a production
// process without S3 settings only warned and wrote uploads to the local disk, which the next deploy empties; only a
// partial configuration was refused. The decision is one pure function (`lib/storage/config.ts`): the drivers ask it
// on first use and the server asks it once when it starts (`instrumentation.ts`), where a refusal ends the process.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { register } from '../instrumentation';
import { LOCAL_DISK_IN_PRODUCTION_SETTING, StorageConfigError, storageChoice, type StorageEnv, type StorageRefusal } from '../lib/storage/config';

// `lib/storage` is server code: an empty module stands in for the `server-only` guard, as in the render tests.
const serverOnly = require.resolve('server-only');
require.cache[serverOnly] ??= { id: serverOnly, filename: serverOnly, loaded: true, exports: {} } as unknown as NodeJS.Module;
const storage = require('../lib/storage') as typeof import('../lib/storage');

const S3 = { S3_BUCKET: 'media', S3_REGION: 'auto', S3_ACCESS_KEY_ID: 'key-id', S3_SECRET_ACCESS_KEY: 'key-secret' } as const;
const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

function refusal(env: StorageEnv): StorageRefusal | null {
  try {
    storageChoice(env);
    return null;
  } catch (error) {
    assert.ok(error instanceof StorageConfigError, `a refusal is a StorageConfigError: ${String(error)}`);
    return error.reason;
  }
}

/** Runs `run` with exactly these storage-relevant variables in `process.env`, then puts the old ones back. */
async function withEnv<T>(env: StorageEnv, run: () => T | Promise<T>): Promise<T> {
  const names = ['NODE_ENV', 'NEXT_RUNTIME', 'NEXT_PHASE', 'INVITESION_FIXTURE_MODE', 'VERCEL', 'VERCEL_ENV', 'UPLOAD_ROOT', LOCAL_DISK_IN_PRODUCTION_SETTING, 'S3_SESSION_TOKEN', 'S3_ENDPOINT', 'S3_FORCE_PATH_STYLE', ...Object.keys(S3)];
  const live = process.env as Record<string, string | undefined>;
  const before = names.map((name) => [name, live[name]] as const);
  for (const name of names) {
    if (env[name] === undefined) delete live[name];
    else live[name] = env[name];
  }
  try {
    return await run();
  } finally {
    for (const [name, value] of before) {
      if (value === undefined) delete live[name];
      else live[name] = value;
    }
  }
}

test('a production configuration without S3_BUCKET is refused', () => {
  assert.equal(refusal({ NODE_ENV: 'production' }), 'missing-in-production');
  assert.equal(refusal({ NODE_ENV: 'production', UPLOAD_ROOT: '/var/lib/uploads' }), 'missing-in-production', 'a root alone is not a decision');
  assert.equal(refusal({ NODE_ENV: 'production', S3_BUCKET: '  ', S3_REGION: '', S3_ACCESS_KEY_ID: ' ', S3_SECRET_ACCESS_KEY: '\t' }), 'missing-in-production', 'blank values are unset');
  assert.throws(
    () => storageChoice({ NODE_ENV: 'production' }),
    (error: unknown) => error instanceof StorageConfigError && /Refusing to start/.test(error.message) && /S3_BUCKET/.test(error.message) && error.message.includes(LOCAL_DISK_IN_PRODUCTION_SETTING),
    'the message names what to set',
  );
});

test('outside production the local disk is the default', () => {
  for (const NODE_ENV of ['development', 'test', undefined]) {
    assert.deepEqual(storageChoice({ NODE_ENV }), { driver: 'local', because: 'not-production' }, String(NODE_ENV));
  }
});

test('all four settings choose object storage, in every environment', () => {
  for (const NODE_ENV of ['production', 'development', undefined]) {
    assert.deepEqual(storageChoice({ NODE_ENV, ...S3 }), {
      driver: 's3',
      s3: { bucket: 'media', region: 'auto', accessKeyId: 'key-id', secretAccessKey: 'key-secret', sessionToken: undefined, endpoint: undefined, forcePathStyle: false },
    });
  }
  const full = storageChoice({ NODE_ENV: 'production', ...S3, S3_BUCKET: ' media ', S3_SESSION_TOKEN: 'token', S3_ENDPOINT: 'https://objects.example.invalid', S3_FORCE_PATH_STYLE: 'true' });
  assert.deepEqual(full, {
    driver: 's3',
    s3: { bucket: 'media', region: 'auto', accessKeyId: 'key-id', secretAccessKey: 'key-secret', sessionToken: 'token', endpoint: 'https://objects.example.invalid', forcePathStyle: true },
  });
  // Object storage wins over the local-disk setting: the setting is an exception for a process without a bucket.
  assert.equal(storageChoice({ NODE_ENV: 'production', ...S3, [LOCAL_DISK_IN_PRODUCTION_SETTING]: '1', UPLOAD_ROOT: '/srv/uploads' }).driver, 's3');
});

test('a partial configuration is refused everywhere, as before', () => {
  const names = Object.keys(S3) as (keyof typeof S3)[];
  let subsets = 0;
  for (let mask = 1; mask < (1 << names.length) - 1; mask += 1) {
    const some = Object.fromEntries(names.filter((_, index) => mask & (1 << index)).map((name) => [name, S3[name]]));
    subsets += 1;
    for (const NODE_ENV of ['production', 'development']) {
      assert.equal(refusal({ NODE_ENV, ...some }), 'partial', `${NODE_ENV}: ${Object.keys(some).join(', ')}`);
    }
    assert.equal(refusal({ NODE_ENV: 'production', ...some, [LOCAL_DISK_IN_PRODUCTION_SETTING]: '1', UPLOAD_ROOT: '/srv/uploads' }), 'partial', 'the local-disk setting does not excuse a half-written bucket');
  }
  assert.equal(subsets, 14, 'every proper, non-empty subset of the four settings');
});

test('the local disk in production is a written decision: the setting and an explicit root, never on a hosted deployment', () => {
  const allowed = { NODE_ENV: 'production', [LOCAL_DISK_IN_PRODUCTION_SETTING]: '1', UPLOAD_ROOT: '/srv/invitesion/uploads' };
  assert.deepEqual(storageChoice(allowed), { driver: 'local', because: 'allowed-on-one-machine' });
  for (const value of ['true', 'yes', 'on', '0', ' 1', '']) {
    assert.equal(refusal({ ...allowed, [LOCAL_DISK_IN_PRODUCTION_SETTING]: value }), 'missing-in-production', `only "1" enables it, not ${JSON.stringify(value)}`);
  }
  assert.equal(refusal({ ...allowed, UPLOAD_ROOT: undefined }), 'no-upload-root');
  assert.equal(refusal({ ...allowed, UPLOAD_ROOT: '   ' }), 'no-upload-root');
  assert.equal(refusal({ ...allowed, VERCEL: '1' }), 'hosted');
  assert.equal(refusal({ ...allowed, VERCEL_ENV: 'production' }), 'hosted');
  assert.equal(refusal({ ...allowed, VERCEL_ENV: 'preview' }), 'hosted', 'a preview deployment has no disk that stays either');
  // Outside production the setting changes nothing.
  assert.deepEqual(storageChoice({ NODE_ENV: 'development', [LOCAL_DISK_IN_PRODUCTION_SETTING]: '1' }), { driver: 'local', because: 'not-production' });
});

class ExitCalled extends Error {
  constructor(readonly code: unknown) {
    super(`process.exit(${String(code)})`);
  }
}

/**
 * Starts an instance as Next.js does (`register()`), with `process.exit` and `console.error` caught: the exit code it
 * asked for (`null` when it simply started) and what it printed.
 */
async function startInstance(env: StorageEnv): Promise<{ exit: unknown; printed: string[] }> {
  const printed: string[] = [];
  const realExit = process.exit;
  const realError = console.error;
  process.exit = ((code?: number) => {
    throw new ExitCalled(code);
  }) as typeof process.exit;
  console.error = (...parts: unknown[]) => void printed.push(parts.map(String).join(' '));
  try {
    await withEnv(env, register);
    return { exit: null, printed };
  } catch (error) {
    if (!(error instanceof ExitCalled)) throw error;
    return { exit: error.code, printed };
  } finally {
    process.exit = realExit;
    console.error = realError;
  }
}

test('the server asks when it starts: without object storage a production instance names the reason and ends with code 1', async () => {
  const production = { NODE_ENV: 'production', NEXT_RUNTIME: 'nodejs' };
  const allowed = { ...production, [LOCAL_DISK_IN_PRODUCTION_SETTING]: '1', UPLOAD_ROOT: '/srv/uploads' };
  // Next.js only logs what `register` throws and keeps serving, so a refusal has to end the process.
  const refusals: [StorageEnv, StorageRefusal][] = [
    [production, 'missing-in-production'],
    [{ ...production, S3_BUCKET: 'media' }, 'partial'],
    [{ ...allowed, VERCEL: '1' }, 'hosted'],
    [{ ...allowed, UPLOAD_ROOT: undefined }, 'no-upload-root'],
  ];
  for (const [env, reason] of refusals) {
    assert.deepEqual(await startInstance(env), { exit: 1, printed: [new StorageConfigError(reason).message] }, reason);
  }
  const starts: [StorageEnv, string][] = [
    [{ ...production, ...S3 }, 'object storage'],
    [allowed, 'the local disk, allowed on one machine'],
    // The build runs before a deployment's settings exist, and the edge runtime holds no storage: neither asks.
    [{ ...production, NEXT_PHASE: 'phase-production-build' }, 'the build'],
    [{ NODE_ENV: 'production', NEXT_RUNTIME: 'edge' }, 'the edge runtime'],
    // Outside production nothing is asked (and fixture mode is off here, so nothing else starts).
    [{ NODE_ENV: 'development', NEXT_RUNTIME: 'nodejs' }, 'development'],
  ];
  for (const [env, label] of starts) {
    assert.deepEqual(await startInstance(env), { exit: null, printed: [] }, label);
  }
});

test('job app starts the real production build without object storage and expects exit code 1', () => {
  // The unit test above cannot see what the framework does with a refusal; the job asks the server itself.
  const job = source('scripts/ci/app.sh');
  const build = job.indexOf('step "production build (with proxy), free of warnings" build_without_warnings');
  const refused = job.indexOf('step "refused start without object storage (B.7)" bash scripts/ci/refused-start.sh');
  assert.ok(build !== -1 && refused > build, 'the refused start is a step of job app, after the build it starts');
  const check = source('scripts/ci/refused-start.sh');
  assert.match(check, /env -u S3_BUCKET -u S3_REGION -u S3_ACCESS_KEY_ID -u S3_SECRET_ACCESS_KEY -u UPLOAD_ROOT -u STORAGE_LOCAL_DISK_IN_PRODUCTION \\\n  NODE_ENV=production timeout 20 \.\/node_modules\/\.bin\/next start /);
  assert.match(check, /if \[ "\$code" != 1 \]; then/, 'a server that keeps running, or any other exit code, fails the step');
  const named = /grep -q '(\^[^']+)' "\$log"/.exec(check);
  assert.ok(named, 'exit code 1 alone is not enough: the step looks for the reason');
  assert.match(new StorageConfigError('missing-in-production').message, new RegExp(named[1]), 'and it looks for the message the refusal prints');
});

test('the start hook keeps Node.js out of its Edge compile, and job app fails on a build warning', () => {
  // `instrumentation.ts` is compiled for both runtimes. With `process.exit` in it the build warned ("A Node.js API is
  // used ... not supported in the Edge Runtime"), so the Node.js work is a module the hook loads on that runtime only.
  const hook = source('instrumentation.ts');
  assert.match(hook, /if \(process\.env\.NEXT_RUNTIME === 'nodejs'\) \{\s*const \{ registerNode \} = await import\('\.\/instrumentation-node'\);\s*await registerNode\(\);\s*\}/);
  assert.doesNotMatch(hook.replace(/\/\*[\s\S]*?\*\//g, ''), /process\.exit|from '|require\(/, 'the hook itself calls no Node.js API and imports nothing statically');
  assert.match(source('instrumentation-node.ts'), /storageChoice\(process\.env\);\s*\} catch \(error\) \{\s*console\.error\([^\n]+\);\s*process\.exit\(1\);/);
  const job = source('scripts/ci/app.sh');
  assert.match(job, /pnpm build 2>&1 \| tee "\$CI_OUT\/build\.log"/);
  const summary = /if grep -n -E '([^']+)' "\$CI_OUT\/build\.log"; then/.exec(job);
  assert.ok(summary, 'the step reads the build output');
  // The summary line the build printed for that warning, and the notice every fresh copy prints.
  assert.match('Turbopack build encountered 1 warning:', new RegExp(summary[1]), 'a compiler warning fails the step');
  assert.doesNotMatch('⚠ No build cache found. Please configure build caching for faster rebuilds.', new RegExp(summary[1]), 'the runner\u2019s own notice does not');
});

test('the drivers follow the one decision: no silent local disk in production', async () => {
  await withEnv({ NODE_ENV: 'production' }, () => {
    storage.setStorageDriver(null);
    assert.throws(() => storage.getStorage(), (error: unknown) => error instanceof storage.StorageConfigError && error.reason === 'missing-in-production');
    assert.throws(() => storage.getStorage(), storage.StorageConfigError, 'a refused start is refused again: nothing was cached');
  });
  await withEnv({ NODE_ENV: 'production', S3_REGION: 'auto' }, () => {
    storage.setStorageDriver(null);
    assert.throws(() => storage.getStorage(), (error: unknown) => error instanceof storage.StorageConfigError && error.reason === 'partial');
  });
  await withEnv({ NODE_ENV: 'production', ...S3 }, () => {
    storage.setStorageDriver(null);
    assert.equal(storage.getStorage().constructor.name, 'S3StorageDriver');
  });
  await withEnv({ NODE_ENV: 'development', UPLOAD_ROOT: '/tmp/invitesion-b7-unused' }, () => {
    storage.setStorageDriver(null);
    assert.equal(storage.getStorage().constructor.name, 'LocalStorageDriver');
  });
  storage.setStorageDriver(null);

  const index = source('lib/storage/index.ts');
  assert.match(index, /const choice = storageChoice\(process\.env\);/);
  assert.doesNotMatch(index, /Using local disk in production/, 'the warning that stood where the refusal is now');
  assert.doesNotMatch(index, /process\.env\.S3_BUCKET/, 'the settings are read in one place');
});

test('the two production servers that run on one machine say so', () => {
  // Job `product-gates` measures a production build with fixture uploads on its own disk; the local stack serves one.
  const gates = source('scripts/ci/product-gates.sh');
  assert.match(gates, /^export UPLOAD_ROOT=\$\{UPLOAD_ROOT:-\$PWD\/storage\/uploads\}$/m);
  assert.match(gates, new RegExp(`^export ${LOCAL_DISK_IN_PRODUCTION_SETTING}=1$`, 'm'));
  const stack = source('scripts/dev/local-stack.sh');
  assert.match(stack, new RegExp(`^  export ${LOCAL_DISK_IN_PRODUCTION_SETTING}=1$`, 'm'));
  assert.match(stack, /^  export UPLOAD_ROOT="\$\{UPLOAD_ROOT:-\$APP\/storage\/uploads\}"$/m);
  assert.match(source('.env.example'), new RegExp(`^# ${LOCAL_DISK_IN_PRODUCTION_SETTING}=1$`, 'm'), 'the setting is documented where the others are');
});

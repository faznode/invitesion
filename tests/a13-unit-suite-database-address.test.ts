// Step A.13 (AR-52): a unit test never reaches a database, whatever address the shell holds.
// The preview writes its fixture database's address into `.env.local`. A shell that exports it used to hand that
// address to every test file that only filled in a placeholder when none was set, and one test then failed beside
// a running preview: its enqueue reached a database where it expects the degraded answer.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const SHELL_ADDRESS = 'postgres://postgres:postgres@127.0.0.1:54329/postgres';
const sources = (folder: string) =>
  readdirSync(folder)
    .filter((name) => name.endsWith('.ts'))
    .map((name) => join(folder, name));

test('no test file keeps a database address it finds in the environment', () => {
  const keepsIt = /process\.env\.(POSTGRES_URL|TEST_DATABASE_URL|DATABASE_URL)\s*\?\?=/;
  const files = [...sources('tests'), ...sources('tests/support')];
  assert.ok(files.length > 100, 'the test folder was read');
  assert.deepEqual(
    files.filter((file) => keepsIt.test(readFileSync(file, 'utf8'))),
    [],
  );
});

test("the render support replaces the shell's address with one that cannot answer", () => {
  process.env.POSTGRES_URL = SHELL_ADDRESS;
  require('./support/render-guest-page');
  assert.equal(process.env.POSTGRES_URL, 'postgres://render-test:unused@127.0.0.1:1/unused');
});

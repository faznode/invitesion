import assert from 'node:assert/strict';
import { copyFileSync, linkSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { checkMoodLibrary } from '../tools/template-harness/mood-library';
import { runChecks } from '../tools/template-harness/gates';
import { assertRegisterContinuity, indexMoodLibraries, type AssetRegister } from '../lib/invitation/mood-catalog';
import { createThemeAdapter } from '../lib/invitation/theme-adapter';
import sample from '../tools/template-harness/fixtures/royal-garden/bank.json';
import register from '../tools/template-harness/fixtures/royal-garden/register.json';

const [first, second] = Object.keys(register) as (keyof typeof register)[];
const row = register[first];
const extra = { 'WED-JV-F-OBJ-9019': { ...row, sha256: 'a'.repeat(64), publicCode: 'INV-JVFlower-19' } };

test('history comparison needs an independent, populated and unambiguous prior file', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'register-review-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const candidate = join(folder, 'candidate.json');
  const previous = join(folder, 'previous.json');
  const hard = join(folder, 'hard.json');
  const alias = join(folder, 'alias.json');
  const compare = (path: string) => checkMoodLibrary(candidate, [folder], path);
  writeFileSync(candidate, JSON.stringify(register));
  linkSync(candidate, hard);
  symlinkSync(candidate, alias);
  for (const path of [candidate, alias, hard]) assert.throws(() => compare(path), /separate reviewed register/);
  writeFileSync(previous, '{}');
  assert.throws(() => compare(previous), /empty/i);
  writeFileSync(previous, `{"${first}":${JSON.stringify(row)},${JSON.stringify(register).slice(1)}`);
  assert.throws(() => compare(previous), /duplicate/i);
  copyFileSync(candidate, previous);
  // Independent identical copies are legitimate. Only the missing package should fail now.
  assert.throws(() => compare(previous), /bank.json/);
  writeFileSync(candidate, JSON.stringify(register).replace('"publicCode":', '"public\\u0043ode":"INV-JVTest-99","publicCode":'));
  assert.throws(() => compare(previous), /duplicate/i);
});

test('both package gates reject duplicate JSON keys before using the last value', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'package-review-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const candidate = join(folder, 'candidate.json');
  writeFileSync(candidate, JSON.stringify(register));
  const check = () => checkMoodLibrary(candidate, [folder]);
  const ambiguous = JSON.stringify(sample).replace('"offers":', '"o\\u0066fers":[],"offers":');
  writeFileSync(join(folder, 'bank.json'), ambiguous);
  assert.throws(check, /duplicate.*offers/i);
  const file = join(folder, 'template.manifest.json');
  for (const content of [`{"assetBank":${ambiguous}}`, '{"assets":[],"assets":[]}']) {
    writeFileSync(file, content);
    assert.throws(check, /duplicate/i);
    const result = runChecks(folder);
    assert.equal(result.manifest, null);
    assert.match(result.gates[0].problems.join(' '), /duplicate/i);
  }
});

test('a complete package cannot quietly retire an unrelated active register entry', () => {
  const target = { ...sample.scope, tier: 'standard' as const };
  const complete = { ...register, ...extra };
  const retired = indexMoodLibraries([sample], complete).register;
  assert.equal(retired['WED-JV-F-OBJ-9019'].retired, true);
  assert.throws(() => createThemeAdapter([sample], complete, target), /active register/);
  assert.doesNotThrow(() => createThemeAdapter([sample], retired, target));
});

test('register updates may append or retire, never remove, renumber, transfer or reactivate a reference', () => {
  const next = { ...register, ...extra };
  const retired = indexMoodLibraries([sample], next).register;
  assertRegisterContinuity(register, next);
  assertRegisterContinuity(next, retired);
  assertRegisterContinuity(retired, Object.fromEntries(Object.entries(retired).reverse()));
  assert.throws(() => assertRegisterContinuity(retired, register), /removed/);
  assert.throws(() => assertRegisterContinuity(retired, next), /reactivated/);
  for (const edit of [{ publicCode: 'INV-JVMeadow-05' }, { moodId: 'MOOD-HILLS' }, { sha256: 'f'.repeat(64) }]) {
    assert.throws(() => assertRegisterContinuity(register, { ...register, [first]: { ...row, ...edit } }), /changed/);
  }
  const swapped: AssetRegister = { ...register, [first]: { ...row, publicCode: register[second].publicCode },
    [second]: { ...register[second], publicCode: row.publicCode } };
  assert.throws(() => assertRegisterContinuity(register, swapped), /changed/);
  assert.throws(() => assertRegisterContinuity(register, { ...register, [first]: { ...row, accepted: true } }));
});

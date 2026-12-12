import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertRegisterContinuity, indexMoodLibraries, type AssetRegister } from '../lib/invitation/mood-catalog';
import { createThemeAdapter } from '../lib/invitation/theme-adapter';
import sample from '../tools/template-harness/fixtures/royal-garden/bank.json';
import register from '../tools/template-harness/fixtures/royal-garden/register.json';

const [first, second] = Object.keys(register) as (keyof typeof register)[];
const row = register[first];
const extra = { 'WED-JV-F-OBJ-9019': { ...row, sha256: 'a'.repeat(64), publicCode: 'INV-JVFlower-19' } };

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

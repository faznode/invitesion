import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseMoodBank } from '../lib/invitation/mood-catalog';
import { createThemeAdapter } from '../lib/invitation/theme-adapter';
import { sha256 } from '../tools/template-harness/files';
import { checkMoodPreview } from '../tools/template-harness/mood-files';
import sample from '../tools/template-harness/fixtures/royal-garden/bank.json';
import register from '../tools/template-harness/fixtures/royal-garden/register.json';

const root = 'tools/template-harness/fixtures/royal-garden';
const bank = parseMoodBank(sample);
const compile = (input: unknown) => createThemeAdapter([input], register, { ...bank.scope, tier: 'standard' });

test('every public choice pins a distinct reduced preview without publishing its fingerprint', () => {
  const adapter = compile(bank);
  const publicModel = JSON.stringify([adapter.preview, adapter.exportChoices(adapter.preview.slots.map((s) => s.initial))]);
  for (const [id, { publicCode }] of Object.entries(register)) {
    const file = adapter.derivative(publicCode)!;
    const bytes = readFileSync(`${root}/preview/${file.name}`);
    const meta = bank.offers.find((offer) => offer.id === id)!.metadata;
    assert.equal(file.sha256, sha256(bytes));
    assert.notEqual(file.sha256, meta.sha256);
    assert.ok(!publicModel.includes(file.sha256));
    if (file.type === 'image/webp') checkMoodPreview(bytes, meta);
    assert.throws(() => checkMoodPreview(bytes.subarray(1), meta), /fingerprint/);
  }
});

test('a missing digest or a master disguised as a preview cannot compile', () => {
  const withdrawn = { ...register, 'WED-JV-F-OBJ-9189': { retired: true as const, publicCode: 'INV-JVFlower-89',
    moodId: bank.scope.moodId, sha256: bank.offers[0].metadata.previewSha256! } };
  assert.throws(() => createThemeAdapter([bank], withdrawn, { ...bank.scope, tier: 'standard' }), /registered master/);
  for (const value of [undefined, bank.offers[0].metadata.sha256, bank.offers[1].metadata.sha256]) {
    const altered = structuredClone(bank);
    altered.offers[0].metadata.previewSha256 = value;
    assert.throws(() => compile(altered), /preview/i);
  }
});

test('a matching hash alone cannot substitute an animated, oversized or unrelated image for the derivative', () => {
  const meta = bank.offers[2].metadata;
  const bytes = readFileSync(`${root}/preview/${bank.offers[2].id}.webp`);
  const animated = Buffer.from(bytes);
  assert.equal(animated.toString('ascii', 12, 16), 'VP8X');
  animated[20] |= 2;
  const other = readFileSync(`${root}/preview/${bank.offers[0].id}.webp`);
  const png = readFileSync(`${root}/${bank.offers[3].id}.png`);
  for (const invalid of [animated, other, png, bytes.subarray(0, 30)]) {
    assert.throws(() => checkMoodPreview(invalid, { ...meta, previewSha256: sha256(invalid) }), /WebP/);
  }
  assert.throws(() => checkMoodPreview(bytes, { ...meta, height: 500 }), /dimensions/);
});

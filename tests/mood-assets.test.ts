import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { resolveAssetDraft } from '../lib/invitation/asset-bank';
import { categoryCodes, weddingMoods, permanentId } from '../lib/invitation/asset-mood';
import { indexMoodLibraries, parseMoodBank } from '../lib/invitation/mood-catalog';
import { createMoodRevision, prepareMoodPublication, readMoodRevision, reviseMoodContent } from '../lib/invitation/mood-revision';
import { OCCASIONS } from '../lib/occasions/registry';
import sample from '../tools/template-harness/fixtures/royal-garden/bank.json';
import register from '../tools/template-harness/fixtures/royal-garden/register.json';
import { sha256 } from '../tools/template-harness/files';
import { checkMoodMaster } from '../tools/template-harness/mood-files';
import { manifestSchema } from '../tools/template-harness/schema';

const serverOnly = require.resolve('server-only');
require.cache[serverOnly] ??= { id: serverOnly, filename: serverOnly, loaded: true, exports: {} } as unknown as NodeJS.Module;
function loadStudio() {
  delete require.cache[require.resolve('../app/theme-studio/review-library')];
  return require('../app/theme-studio/review-library') as typeof import('../app/theme-studio/review-library');
}

const bank = parseMoodBank(sample);

test('development review serves only declared reduced derivatives, never a production catalog', () => {
  const env: Record<string, string | undefined> = process.env;
  const mode = env.NODE_ENV;
  try {
    for (const environment of ['production', 'test']) {
      env.NODE_ENV = environment;
      const disabled = loadStudio();
      assert.equal(disabled.reviewLibrary(), null);
      assert.equal(disabled.reviewDerivative('INV-JVFlower-01'), null);
      assert.equal(disabled.reviewChoices('export', bank.slots.map(() => null)), null);
    }
    env.NODE_ENV = 'development';
    const { reviewLibrary, reviewDerivative, reviewChoices } = loadStudio();
    assert.equal(reviewDerivative('INV-JVGarden-01')?.name, `${bank.offers[0].id}.webp`);
    assert.equal(reviewDerivative('INV-JVPetal-02')?.type, 'video/webm');
    const codes = reviewLibrary()!.slots.map((slot) => slot.initial);
    const exported = reviewChoices('export', codes);
    assert.ok(exported);
    assert.deepEqual(reviewChoices('import', exported), exported);
    assert.equal(reviewChoices('import', { ...exported, paid: true }), null);
    for (const id of [...bank.offers.map((item) => item.id), 'INV-JVFlower-99', 'WED-SD-P-MOT-9001', 'bank.json', '../register.json', 'WED-JV-P-MOT-9001.webm']) {
      assert.equal(reviewDerivative(id), null);
    }
  } finally {
    if (mode === undefined) delete env.NODE_ENV;
    else env.NODE_ENV = mode;
  }
});

test('the studio route serves pinned derivatives only, and the file action is development-only', async (t) => {
  const env: Record<string, string | undefined> = process.env;
  const original = env.NODE_ENV;
  const route = '../app/theme-studio/[asset]/route';
  const action = '../app/theme-studio/actions';
  const code = 'INV-JVGarden-01';
  const codes = bank.slots.map(({ defaultId }) => defaultId && register[defaultId as keyof typeof register].publicCode);
  try {
    for (const mode of ['production', 'test', 'development']) {
      env.NODE_ENV = mode;
      loadStudio();
      delete require.cache[require.resolve(route)];
      delete require.cache[require.resolve(action)];
      const { GET } = require(route) as typeof import('../app/theme-studio/[asset]/route');
      const { checkReviewChoices } = require(action) as typeof import('../app/theme-studio/actions');
      const get = (asset: string) => GET(new Request('http://localhost/theme-studio'), { params: Promise.resolve({ asset }) });
      const file = await get(code);
      const selection = await checkReviewChoices('export', codes);
      assert.equal((await get(bank.offers[0].id)).status, 404);
      if (mode !== 'development') {
        assert.equal(file.status, 404);
        assert.equal(selection, null);
        continue;
      }
      assert.ok(selection);
      assert.deepEqual(await checkReviewChoices('import', selection), selection);
      assert.equal(await checkReviewChoices('import', { ...selection, confirmed: true }), null);
      assert.equal(file.status, 200);
      assert.equal(file.headers.get('content-type'), 'image/webp');
      assert.equal(sha256(Buffer.from(await file.arrayBuffer())), bank.offers[0].metadata.previewSha256);
      const master = masters(`${bank.offers[0].id}.webp`);
      t.mock.method(require('node:fs/promises'), 'readFile', async () => master);
      const replaced = await get(code);
      assert.equal(replaced.status, 404);
      assert.equal(await replaced.text(), '');
    }
  } finally {
    if (original === undefined) delete env.NODE_ENV;
    else env.NODE_ENV = original;
    delete require.cache[require.resolve(route)];
    delete require.cache[require.resolve(action)];
    delete require.cache[require.resolve('../app/theme-studio/review-library')];
  }
});

const change = (edit: (copy: typeof bank) => void) => {
  const copy = structuredClone(bank);
  edit(copy);
  return copy;
};
const choose = (index: number) => ({ slotId: bank.slots[index].id, assetId: bank.slots[index].options[1] });
const masters = (name: string) => readFileSync(`tools/template-harness/fixtures/royal-garden/${name}`);

test('mood codes cover only active occasions; a non-wedding library has its own visual language', () => {
  assert.deepEqual(Object.keys(categoryCodes).sort(), OCCASIONS.filter((row) => row.status === 'active').map((row) => row.id).sort());
  assert.equal(new Set(Object.values(categoryCodes)).size, 23);
  assert.deepEqual(Object.keys(weddingMoods), ['JV', 'SD', 'MN', 'BL', 'DS', 'MT', 'FR', 'BC', 'SN']);
  const birthday = JSON.parse(JSON.stringify(sample).replaceAll('royal-garden', 'garden-party')
    .replaceAll('wedding', 'birthday').replaceAll('WED', 'BDY').replaceAll('JV', 'GP').replaceAll('JAVANESE', 'GARDEN-PARTY'));
  assert.equal(parseMoodBank(birthday).scope.category, 'birthday');
  assert.throws(() => indexMoodLibraries([bank, birthday], register), /Master already assigned/);
  for (const id of ['WED-JV-F-BG-0001', 'WED-JV-P-OBJ-0007', 'WED-SD-P-MOT-0003']) assert.equal(permanentId.parse(id), id);
});

test('a checked template cannot borrow even one foreign ID, switch tiers or treat an add-on as a default', () => {
  const corruptions = [
    change((b) => { b.scope.moodId = 'MOOD-BEACH'; }), change((b) => { b.scope.category = 'birthday'; }),
    change((b) => { b.offers[1].metadata.moodId = 'MOOD-FOREST'; }),
    change((b) => { b.offers[0].metadata.templates = ['other']; }),
    change((b) => { b.slots[0].defaultId = b.slots[0].options[1]; }),
    change((b) => { b.offers[0].metadata.watermark = 'preview-only'; }),
    change((b) => { b.offers[1].metadata.watermark = 'none'; }),
    change((b) => { b.offers[1].metadata.sha256 = b.offers[0].metadata.sha256; }),
    change((b) => { b.slots.at(-1)!.defaultId = null; }),
    change((b) => { b.offers.pop(); b.slots.at(-1)!.options.pop(); }),
    change((b) => { b.offers[0].metadata.width = 2000; }),
    change((b) => { delete b.offers[2].metadata.transparent; }),
    change((b) => { delete b.offers[6].metadata.seamless; }),
    change((b) => { delete b.offers[8].metadata.loop; }),
    change((b) => { delete b.offers[9].metadata.transparent; }),
    { ...bank, scope: undefined },
  ];
  for (const bad of corruptions) assert.throws(() => parseMoodBank(bad));
  for (const id of ['WED-SD-P-BG-9001', 'WED-JV-F-BG-9002', 'WED-JV-P-OBJ-9001', 'WED-JV-P-BG-0000']) {
    assert.throws(() => resolveAssetDraft(bank, [{ ...choose(0), assetId: id }]));
    assert.throws(() => parseMoodBank(JSON.parse(JSON.stringify(bank).replaceAll(choose(0).assetId, id))));
  }
});

test('the ID register preserves retirement and tracks intentional sharing in both directions', () => {
  assert.deepEqual(indexMoodLibraries([bank], register).register, register);
  const closed = indexMoodLibraries([], register).register;
  assert.throws(() => indexMoodLibraries([bank], closed), /reuse/);
  const other = change((b) => { b.offers[0].metadata.sha256 = 'b'.repeat(64); });
  assert.throws(() => indexMoodLibraries([other], register), /reuse/);
  const shared = change((b) => { for (const item of b.offers) item.metadata.templates.push('second'); });
  const second = structuredClone(shared);
  second.scope.templateId = 'second';
  assert.throws(() => indexMoodLibraries([shared], register), /usage/);
  assert.equal(indexMoodLibraries([shared, second], register).banks.size, 2);
  second.offers[1].label = 'A different product';
  assert.throws(() => indexMoodLibraries([shared, second], register), /Inconsistent/);
});

test('every reviewed master matches its pinned bytes; the bank keeps five separate products per tier', () => {
  assert.equal(bank.offers.length, 10);
  for (const { id, metadata: m } of bank.offers) {
    const data = masters(`${id}.${m.format}`);
    assert.equal(sha256(data), m.sha256);
    assert.equal(data.length, m.bytes);
    if (m.format !== 'webm') checkMoodMaster(data, m);
    assert.throws(() => checkMoodMaster(data.subarray(1), m), /fingerprint/);
  }
  for (const slot of bank.slots) {
    const [included, premium] = slot.options.map((id) => bank.offers.find((offer) => offer.id === id)!);
    assert.ok(premium.metadata.width > included.metadata.width);
    assert.equal(included.tier, 'free');
    assert.equal(premium.tier, 'premium');
  }
});

test('changing content preserves full selections, and publishing uses only the final distinct IDs', () => {
  const basic = createMoodRevision(bank, [], 'First draft');
  assert.equal(prepareMoodPublication(bank, 'standard', basic).quote.extrasIdr, 0);
  assert.equal(resolveAssetDraft(bank, []).watermark, false);
  const decorated = createMoodRevision(bank, [choose(0), choose(4)], 'Opening');
  assert.equal(resolveAssetDraft(bank, decorated.placements).watermark, true);
  const updated = reviseMoodContent(bank, decorated, 'Changed the gallery and music');
  assert.deepEqual(updated.placements, decorated.placements);
  const publication = prepareMoodPublication(bank, 'standard', updated);
  assert.equal(publication.quote.extrasIdr, 38000);
  assert.deepEqual(publication.requiredAssets.map((row) => row.id), [choose(0).assetId, choose(4).assetId]);
  for (const invalid of [{ ...updated, paid: true }, { ...updated, scope: { ...updated.scope, templateVersion: '1.0.1' } },
    { ...updated, placements: [choose(4)] }, { ...updated, versionNote: ' ' }]) {
    assert.throws(() => readMoodRevision(bank, invalid));
  }
});

test('the harness binds licensed masters, dimensions, deferred add-ons and motion to one manifest version', () => {
  const base = JSON.parse(readFileSync('templates/_harness-samples/basic-wedding-melati/template.manifest.json', 'utf8'));
  const assets = bank.offers.map(({ id, kind, metadata: m, tier }) => ({
    ...base.assets[0], id, kind: kind === 'motion' ? 'motion' : 'image', path: `${id}.${m.format}`,
    width: m.width, height: m.height, bytes: m.bytes, deferred: tier === 'premium',
  }));
  const candidate = { ...base, id: bank.scope.templateId, version: bank.scope.templateVersion, niche: 'wedding',
    motion: { ...base.motion, level: 2 }, assets, assetBank: bank };
  assert.deepEqual(manifestSchema.parse(candidate).assetBank, bank);
  for (const delta of [{ id: 'different' }, { niche: 'birthday' }, { version: '2.0.0' }, { assetBank: undefined },
    { motion: { ...candidate.motion, level: 0 } }, { assets: assets.slice(1) },
    { assets: assets.map((file) => ({ ...file, deferred: false })) }, { assets: assets.map((file) => ({ ...file, bytes: 1 })) }]) {
    assert.throws(() => manifestSchema.parse({ ...candidate, ...delta }));
  }
});

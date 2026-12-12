import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseMoodBank, registerSchema } from '../lib/invitation/mood-catalog';
import { createThemeAdapter } from '../lib/invitation/theme-adapter';
import { previewSelection } from '../lib/invitation/theme-preview';
import sample from '../tools/template-harness/fixtures/royal-garden/bank.json';
import register from '../tools/template-harness/fixtures/royal-garden/register.json';

const bank = parseMoodBank(sample);
const target = { templateId: bank.scope.templateId, templateVersion: bank.scope.templateVersion, tier: 'standard' } as const;
const adapter = createThemeAdapter([bank], register, target);
const { preview } = adapter;
const defaults = preview.slots.map((slot) => slot.initial);
const chosen = defaults.with(0, 'INV-JVHouse-01').with(4, 'INV-JVPetal-02');

test('the public projection, media references and file format never disclose package or master identifiers', () => {
  const exported = adapter.exportChoices(chosen);
  const serialized = JSON.stringify([preview, exported, previewSelection(preview, chosen)]);
  for (const value of [target.templateId, bank.scope.moodId, 'templateVersion', 'standaloneIdr', 'slotId', 'sha256', 'metadata', 'fps',
    ...bank.offers.flatMap((offer) => [offer.id, offer.metadata.sha256, offer.label])]) assert.ok(!serialized.includes(value), value);
  assert.deepEqual(Object.keys(exported).sort(), ['check', 'codes']);
  assert.equal(defaults[1], 'INV-JVFlower-01');
  assert.equal(preview.slots[1].options[0].effect?.preset, 'float');
  assert.equal(preview.slots[1].options[1].effect?.preset, 'sway');
  for (const [id, row] of Object.entries(register)) {
    assert.equal(adapter.derivative(id), null);
    assert.equal(adapter.derivative(row.publicCode.toLowerCase()), null);
    assert.ok(adapter.derivative(row.publicCode)?.name.startsWith(id + '.'));
  }
});

test('codes are assigned explicitly, reserved after retirement, and never inferred from a label or sort position', () => {
  const first = Object.values(register)[0];
  for (const publicCode of ['INV-SDTest-01', 'INV-JVFlower-00', 'INV-JVFlower-1', 'INV-JVFlower-01', 'INV-JVFLOWER-01', 'INV-JV../../-01']) {
    assert.throws(() => registerSchema.parse({ ...register, 'WED-JV-F-BG-9001': { ...first, publicCode } }));
  }
  assert.throws(() => registerSchema.parse({ ...register, 'WED-JV-P-OBJ-9099': { ...first, retired: true } }));
  assert.throws(() => createThemeAdapter([bank], {}, target), /Unregistered/);
  assert.throws(() => createThemeAdapter([bank], register, { ...target, templateVersion: '9.0.0' }));
  const reversed = structuredClone(bank);
  reversed.offers.reverse();
  assert.deepEqual(createThemeAdapter([reversed], register, target).preview, preview);
});

test('every possible fixture combination agrees with the authoritative quote and exact revision', () => {
  for (let mask = 0; mask < 32; mask++) {
    const codes = preview.slots.map((slot, index) => slot.options[(mask >> index) & 1].code);
    const draft = previewSelection(preview, codes);
    const saved = adapter.exportChoices(codes);
    const resolved = adapter.resolve(adapter.importChoices(saved).codes, 'Review');
    assert.deepEqual(adapter.upgradeChoices(resolved.revision), saved);
    assert.equal(draft.totalIdr, resolved.quote.totalIdr);
    assert.equal(draft.extrasIdr, resolved.quote.extrasIdr);
    assert.equal(draft.watermark, mask !== 0);
  }
});

test('incoming public selections are bound to this version and these slots, never a quote or authority', () => {
  const saved = adapter.exportChoices(chosen);
  for (const input of [chosen.slice(1), [...chosen, null], chosen.with(0, null), chosen.with(0, bank.offers[0].id),
    chosen.with(0, 'INV-SDHouse-01'), chosen.with(0, 'INV-JVFlower-01'), { codes: chosen, paid: true }]) {
    assert.throws(() => adapter.resolve(input, 'Review'));
  }
  for (const input of [{ ...saved, codes: defaults }, { ...saved, check: 'wrong' }, { ...saved, price: 0 }]) {
    assert.throws(() => adapter.importChoices(input));
  }
  const other = structuredClone(bank);
  other.scope.templateVersion = '1.0.1';
  assert.throws(() => createThemeAdapter([other], register, { ...target, templateVersion: '1.0.1' }).importChoices(saved));
});

test('scene inputs are bounded instructions, not arbitrary CSS, script, source paths or cross-slot placements', () => {
  const scene = bank.scene!;
  const object = scene.find((layer) => layer.slotId === 'object')!;
  const replace = (value: unknown) => scene.map((layer) => layer === object ? value : layer);
  for (const invalid of [scene.slice(1), [...scene, scene[0]], replace({ ...object, section: 'dashboard' }),
    replace({ ...object, src: 'other' }), replace({ ...object, frame: { ...object.frame, width: 0 } }),
    replace({ ...object, effect: { preset: 'custom', durationMs: 4000 } }), replace({ ...object, effect: { preset: 'sway', durationMs: 100 } }),
    replace({ ...object, variants: [{ assetId: bank.offers[0].id, frame: object.frame }] }),
    replace({ ...object, variants: [...object.variants!, ...object.variants!] }),
    scene.map((layer) => layer.slotId === 'motion' ? { ...layer, effect: object.effect } : layer)]) {
    assert.throws(() => parseMoodBank({ ...bank, scene: invalid }));
  }
  assert.throws(() => createThemeAdapter([{ ...bank, scene: undefined }], register, target));
});

test('a shared decorative choice renders in each placement but counts only once; optional slots may clear', () => {
  const copy = structuredClone(bank);
  copy.slots.push({ ...copy.slots[1], id: 'second-flower', defaultId: null });
  copy.scene!.push({ section: 'closing', slotId: 'second-flower' });
  const compiled = createThemeAdapter([copy], register, target);
  const codes = [...defaults.with(1, 'INV-JVFlower-02'), 'INV-JVFlower-02'];
  const draft = previewSelection(compiled.preview, codes);
  assert.equal(draft.layers.length, 6);
  assert.equal(draft.layers.at(-1)?.repeated, true);
  assert.equal(draft.extrasIdr, compiled.resolve(codes, 'Flowers').quote.extrasIdr);
  assert.equal(compiled.resolve(codes.with(5, null), 'One flower').quote.extrasIdr, draft.extrasIdr);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { manifestSchema } from '../tools/template-harness/schema';
import { assetBankSchema, resolveAssetDraft, type AssetBank } from '../lib/invitation/asset-bank';
import { quoteTemplateAssets } from '../lib/invitation/asset-quote';
import { trialPreviewInvitation, trialPreviewProps } from '../lib/invitation/trial-preview';
import { priceFor } from '../lib/pricing';
import { renderGuestPage } from './support/render-guest-page';

const bank: AssetBank = {
  offers: [
    { id: 'plain', kind: 'font', tier: 'free', label: 'Default' },
    { id: 'script', kind: 'font', tier: 'premium', label: 'Script', standaloneIdr: 10000, bundledIdr: 6000 },
    { id: 'border', kind: 'frame', tier: 'premium', label: 'Border', standaloneIdr: 8000, bundledIdr: 4000 },
    { id: 'motion', kind: 'animation', tier: 'premium', label: 'Motion', standaloneIdr: 15000, bundledIdr: 9000 },
  ],
  slots: [
    { id: 'title', label: 'Title', kind: 'font', options: ['plain', 'script'], defaultId: 'plain' },
    { id: 'body', label: 'Body', kind: 'font', options: ['plain', 'script'], defaultId: 'plain' },
    { id: 'photo', label: 'Photo', kind: 'frame', options: ['border'], defaultId: null },
    { id: 'opening', label: 'Intro', kind: 'animation', options: ['motion'], defaultId: null },
  ],
};
const picks = ['script', 'script', 'border', 'motion'].map((assetId, i) => ({ assetId, slotId: bank.slots[i].id }));

test('no opt-in or no premium selection: no surcharge, no mark; repeated placements cost once', () => {
  for (const tier of ['standard', 'premium'] as const) {
    const base = priceFor(tier, 'IDR').amount;
    const template = { tier, assetBank: bank };
    assert.equal(quoteTemplateAssets({ tier }, []).totalIdr, base);
    assert.equal(quoteTemplateAssets(template, []).totalIdr, base);
    assert.equal(resolveAssetDraft(bank, []).placements[0].assetId, 'plain');
    const quote = quoteTemplateAssets(template, picks);
    assert.equal(quote.totalIdr, base + 19000);
    assert.equal(quote.discountIdr, 14000);
    assert.deepEqual(quote.items.map((item) => item.discountIdr), [4000, 4000, 6000]);
    assert.deepEqual(quoteTemplateAssets(template, picks.slice().reverse()), quote);
    assert.equal(quoteTemplateAssets(template, picks.slice(0, 1)).totalIdr, base + 6000);
  }
});

test('reverting a placement restores its original free or empty state without changing the package', () => {
  const template = { tier: 'standard', assetBank: bank } as const;
  const before = structuredClone(template);
  const selections = [picks[0], picks[1], { slotId: 'photo', assetId: null }];
  const first = resolveAssetDraft(bank, selections);
  assert.equal(first.watermark, true);
  assert.equal(first.premium.length, 1);
  assert.equal(quoteTemplateAssets(template, selections.slice(1)).extrasIdr, 6000);
  const reverted = resolveAssetDraft(bank, selections.slice(2));
  assert.deepEqual(reverted, resolveAssetDraft(bank, []));
  assert.equal(reverted.watermark, false);
  assert.equal(quoteTemplateAssets(template, selections.slice(2)).extrasIdr, 0);
  assert.throws(() => resolveAssetDraft(bank, [{ slotId: 'title', assetId: null }]));
  assert.deepEqual(template, before);
});

test('the discounted total and the undiscounted reference total must both be exact integers', () => {
  for (const bundledIdr of [1, Number.MAX_SAFE_INTEGER - 1]) {
    const offers = bank.offers.map((item) => item.tier === 'premium'
      ? { ...item, standaloneIdr: Number.MAX_SAFE_INTEGER, bundledIdr } : item);
    const template = { tier: 'premium', assetBank: { ...bank, offers } } as const;
    assert.throws(() => quoteTemplateAssets(template, picks), /Invalid asset total/);
    assert.equal(quoteTemplateAssets(template, []).extrasIdr, 0);
  }
});

test('invalid price, automatic upgrade, duplicate slot and foreign selection fail closed', () => {
  const bad = (entry: object) => ({ ...bank, offers: bank.offers.map((asset) => asset.id === 'script' ? { ...asset, ...entry } : asset) });
  for (const bundledIdr of [0, -1, 0.5, 10000, 10001, Number.MAX_SAFE_INTEGER + 1]) assert.throws(() => assetBankSchema.parse(bad({ bundledIdr })));
  assert.throws(() => assetBankSchema.parse({ ...bank, slots: [{ ...bank.slots[0], defaultId: 'script' }] }));
  assert.throws(() => assetBankSchema.parse({ ...bank, offers: [...bank.offers, bank.offers[0]] }));
  assert.throws(() => resolveAssetDraft(undefined, picks));
  for (const invalid of [[picks[0], picks[0]], [{ ...picks[0], bundledIdr: 1 }], [{ ...picks[0], assetId: 'border' }], [{ ...picks[0], slotId: 'unknown' }]]) {
    assert.throws(() => quoteTemplateAssets({ tier: 'standard', assetBank: bank }, invalid));
  }
});

test('only a premium draft preview overlays a non-interactive, decorative mark; no price data on guest pages', () => {
  const props = trialPreviewProps(trialPreviewInvitation('wedding', {}), {});
  const free = resolveAssetDraft(bank, []);
  const selected = resolveAssetDraft(bank, picks);
  const page = renderGuestPage(props);
  assert.equal(renderGuestPage({ ...props, assetDraft: free }), page);
  const preview = renderGuestPage({ ...props, assetDraft: selected });
  assert.match(preview, /aria-hidden="true" data-premium-preview="" class="pointer-events-none/);
  assert.ok(preview.includes(page));
  assert.doesNotMatch(preview, /standaloneIdr|bundledIdr/);
  assert.equal(renderGuestPage({ ...props, preview: false, assetDraft: selected }), renderGuestPage({ ...props, preview: false }));
});

test('a future manifest may offer only its own licensed files, never an unrelated asset type', () => {
  const fixture = JSON.parse(readFileSync('templates/_harness-samples/basic-wedding-melati/template.manifest.json', 'utf8'));
  assert.equal(manifestSchema.parse(fixture).assetBank, undefined);
  const candidate = { ...fixture, assetBank: bank, motion: { ...fixture.motion, level: 1 } };
  assert.throws(() => manifestSchema.parse(candidate));
  const assets = bank.offers.map((offer) => ({ ...fixture.assets[0], id: offer.id, kind: offer.kind === 'font' ? 'font' : 'image' }));
  assert.deepEqual(manifestSchema.parse({ ...candidate, assets }).assetBank, bank);
  assert.throws(() => manifestSchema.parse({ ...candidate, assets: [...assets, assets[0]] }));
  assert.throws(() => manifestSchema.parse({ ...candidate, assets: [{ ...assets[0], license: ' ' }, ...assets.slice(1)] }));
  assert.throws(() => manifestSchema.parse({ ...candidate, assets, motion: { ...candidate.motion, level: 0 } }));
  assert.throws(() => manifestSchema.parse({ ...candidate, assets: [{ ...assets[0], kind: 'image' }, ...assets.slice(1)] }));
});

import { priceFor, type Tier } from '../pricing';
import { resolveAssetDraft, type AssetBank } from './asset-bank';

/** Quote only, in the price list's currency, before coupons or FX. This is not a payment or a licence. */
export function quoteTemplateAssets(template: { tier: Tier; assetBank?: AssetBank }, selection: unknown) {
  const baseIdr = priceFor(template.tier, 'IDR').amount;
  const draft = resolveAssetDraft(template.assetBank, selection);
  const items = draft.premium.map((asset) => {
    if (asset.tier !== 'premium') throw new Error('Expected a premium asset.');
    const { id, label, standaloneIdr, bundledIdr } = asset;
    return { id, label, standaloneIdr, discountIdr: standaloneIdr - bundledIdr, bundledIdr };
  });
  const discountIdr = items.reduce((sum, item) => sum + item.discountIdr, 0);
  const extrasIdr = items.reduce((sum, item) => sum + item.bundledIdr, 0);
  const totalIdr = baseIdr + extrasIdr;
  if (![totalIdr, discountIdr, totalIdr + discountIdr].every(Number.isSafeInteger)) throw new Error('Invalid asset total.');
  return { baseIdr, items, discountIdr, extrasIdr, totalIdr };
}

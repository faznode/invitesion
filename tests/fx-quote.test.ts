// ADR-O27 (the owner, 2026-12-08): the price list is written once, in one currency; the price in the other currency is
// a quote of it at the current market rate, in both directions. The owner's example: USD 30 is about IDR 500,000.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, test } from 'node:test';
import {
  convert,
  currentFxRate,
  isPlausibleRate,
  operatorRate,
  parseRateAnswer,
  PINNED_FX_RATE,
  setFxRate,
} from '../lib/fx/quote';
import { DEFAULT_FX_RATE_URL, FX_RETRY_MS, FX_TTL_MS, refreshFxRate, resetFxRefresh, type FxFetch } from '../lib/fx/rate-source';
import { formatMoney, money } from '../lib/payment/money';
import { ACTIVATION_PRICE_IDR, LIST_CURRENCY, priceFor, tierPriceLabel } from '../lib/pricing';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

/** A fictional answer in the shape of the default source. */
const answer = (rate: unknown, date: unknown = '2026-12-07'): Awaited<ReturnType<FxFetch>> => ({
  ok: true,
  json: async () => ({ amount: 1, base: 'USD', date, rates: { IDR: rate } }),
});

function counting(next: () => Awaited<ReturnType<FxFetch>> | Promise<never>) {
  const urls: string[] = [];
  const fetchImpl: FxFetch = async (url) => {
    urls.push(url);
    return next();
  };
  return { urls, fetchImpl };
}

beforeEach(() => {
  setFxRate(PINNED_FX_RATE);
  resetFxRefresh();
});

test('the owner’s example converts in both directions', () => {
  const rate = 500_000 / 30;
  assert.deepEqual(convert(money(500_000, 'IDR'), 'USD', rate), money(3000, 'USD'), 'IDR 500,000 is USD 30.00');
  assert.deepEqual(convert(money(3000, 'USD'), 'IDR', rate), money(500_000, 'IDR'), 'and USD 30.00 is IDR 500,000');
});

test('a conversion rounds to the nearest minor unit, keeps the same currency as it is and never quotes zero for a price', () => {
  assert.deepEqual(convert(money(149_000, 'IDR'), 'USD', 18_375), money(811, 'USD'), '149,000 / 18,375 = 8.1088');
  assert.deepEqual(convert(money(299_000, 'IDR'), 'USD', 18_375), money(1627, 'USD'), '299,000 / 18,375 = 16.2721');
  assert.deepEqual(convert(money(811, 'USD'), 'IDR', 18_375), money(149_021, 'IDR'), 'a cent is 183.75 rupiah, so a round trip is close, not equal');
  const same = money(149_000, 'IDR');
  assert.equal(convert(same, 'IDR', 18_375), same);
  assert.deepEqual(convert(money(1, 'IDR'), 'USD', 18_375), money(1, 'USD'), 'one rupiah quotes one cent, not nothing');
  assert.deepEqual(convert(money(0, 'IDR'), 'USD', 18_375), money(0, 'USD'));
});

test('a rate outside the plausible band is a broken source and is never used', () => {
  for (const bad of [0, -1, 999, 100_001, Number.NaN, Number.POSITIVE_INFINITY, '18375', null, undefined]) {
    assert.equal(isPlausibleRate(bad), false, String(bad));
  }
  assert.equal(isPlausibleRate(18_375), true);
  assert.throws(() => convert(money(149_000, 'IDR'), 'USD', 0), RangeError);
  assert.throws(() => setFxRate({ idrPerUsd: 12, asOf: null, source: 'live' }), RangeError);
});

test('the answer of the source is read strictly', () => {
  assert.deepEqual(parseRateAnswer({ amount: 1, base: 'USD', date: '2026-12-07', rates: { IDR: 18_375 } }), { idrPerUsd: 18_375, asOf: '2026-12-07' });
  assert.deepEqual(parseRateAnswer({ rates: { IDR: 16_000.5 } }), { idrPerUsd: 16_000.5, asOf: null }, 'a source without a date still gives a rate');
  for (const bad of [null, 'text', {}, { rates: null }, { rates: { EUR: 0.9 } }, { rates: { IDR: '18375' } }, { rates: { IDR: 3 } }]) {
    assert.equal(parseRateAnswer(bad), null, JSON.stringify(bad));
  }
});

test('the list currency is priced from the list and never moves with the rate', () => {
  assert.equal(LIST_CURRENCY, 'IDR');
  for (const rate of [15_000, 18_375, 20_000]) {
    setFxRate({ idrPerUsd: rate, asOf: null, source: 'live' });
    assert.deepEqual(priceFor('standard', 'IDR'), money(ACTIVATION_PRICE_IDR.standard, 'IDR'));
    assert.deepEqual(priceFor('premium', 'IDR'), money(ACTIVATION_PRICE_IDR.premium, 'IDR'));
  }
});

test('the price in the other currency is the list price at the rate in hand, and follows the rate', () => {
  setFxRate({ idrPerUsd: 18_375, asOf: '2026-12-07', source: 'live' });
  assert.deepEqual(priceFor('standard', 'USD'), convert(money(ACTIVATION_PRICE_IDR.standard, 'IDR'), 'USD', 18_375));
  const before = priceFor('premium', 'USD');
  setFxRate({ idrPerUsd: 16_000, asOf: '2026-12-08', source: 'live' });
  const after = priceFor('premium', 'USD');
  assert.ok(after.amount > before.amount, 'a stronger rupiah quotes more dollars for the same rupiah price');
  assert.equal(tierPriceLabel('premium', 'USD', 'en'), formatMoney(after, 'en'), 'the label is the quote');
  assert.deepEqual(priceFor('standard', 'USD', { idrPerUsd: 20_000, asOf: null, source: 'operator' }), money(745, 'USD'), 'a caller can price at a named rate');
});

test('the price list holds one currency: no second list of dollar figures exists', () => {
  const pricing = source('lib/pricing.ts');
  assert.doesNotMatch(pricing, /USD:\s*\{/, 'no table keyed by USD');
  assert.match(pricing, /convert\(list, currency, rate\.idrPerUsd\)/);
});

test('a process that has read no rate quotes with the pinned one', () => {
  assert.deepEqual(currentFxRate(), PINNED_FX_RATE);
  assert.equal(PINNED_FX_RATE.source, 'pinned');
  assert.ok(isPlausibleRate(PINNED_FX_RATE.idrPerUsd));
});

test('the rate is read from the source once an hour', async () => {
  const { urls, fetchImpl } = counting(() => answer(17_000, '2026-12-08'));
  const first = await refreshFxRate({ fetchImpl, env: {}, now: 1_000 });
  assert.deepEqual(first, { idrPerUsd: 17_000, asOf: '2026-12-08', source: 'live' });
  assert.deepEqual(currentFxRate(), first);
  await refreshFxRate({ fetchImpl, env: {}, now: 1_000 + FX_TTL_MS - 1 });
  assert.deepEqual(urls, [DEFAULT_FX_RATE_URL], 'within the hour the source is not asked again');
  await refreshFxRate({ fetchImpl, env: {}, now: 1_000 + FX_TTL_MS });
  assert.equal(urls.length, 2, 'after the hour it is');
});

test('a source that fails leaves the last rate in use and is asked again five minutes later', async () => {
  await refreshFxRate({ fetchImpl: async () => answer(17_000), env: {}, now: 0 });
  const failing = counting(() => Promise.reject(new Error('no route')));
  const kept = await refreshFxRate({ fetchImpl: failing.fetchImpl, env: {}, now: FX_TTL_MS });
  assert.equal(kept.idrPerUsd, 17_000, 'the last rate read is kept');
  await refreshFxRate({ fetchImpl: failing.fetchImpl, env: {}, now: FX_TTL_MS + FX_RETRY_MS - 1 });
  assert.equal(failing.urls.length, 1, 'not asked again at once');
  await refreshFxRate({ fetchImpl: failing.fetchImpl, env: {}, now: FX_TTL_MS + FX_RETRY_MS });
  assert.equal(failing.urls.length, 2);
});

test('an unusable answer changes nothing, and a process that never read a rate still quotes', async () => {
  for (const bad of [answer(3), answer('18375'), { ok: false, json: async () => ({ rates: { IDR: 17_000 } }) }]) {
    resetFxRefresh();
    const rate = await refreshFxRate({ fetchImpl: async () => bad, env: {}, now: 0 });
    assert.deepEqual(rate, PINNED_FX_RATE);
  }
});

test('an operator’s pinned rate wins and asks nobody', async () => {
  const { urls, fetchImpl } = counting(() => answer(17_000));
  const rate = await refreshFxRate({ fetchImpl, env: { FX_IDR_PER_USD: '16500' }, now: 0 });
  assert.deepEqual(rate, { idrPerUsd: 16_500, asOf: null, source: 'operator' });
  assert.deepEqual(urls, []);
  assert.equal(operatorRate({ FX_IDR_PER_USD: 'abc' }), null, 'a pin that is not a rate is no pin');
  assert.equal(operatorRate({ FX_IDR_PER_USD: '7' }), null);
  assert.equal(operatorRate({}), null);
});

test('another source can be named, over https only', async () => {
  const named = counting(() => answer(17_000));
  await refreshFxRate({ fetchImpl: named.fetchImpl, env: { FX_RATE_URL: 'https://rates.example/latest' }, now: 0 });
  assert.deepEqual(named.urls, ['https://rates.example/latest']);
  for (const bad of ['http://rates.example/latest', 'not an address']) {
    resetFxRefresh();
    const plain = counting(() => answer(17_000));
    await refreshFxRate({ fetchImpl: plain.fetchImpl, env: { FX_RATE_URL: bad }, now: 0 });
    assert.deepEqual(plain.urls, [DEFAULT_FX_RATE_URL], bad);
  }
});

test('the server makes the rate current before it prices a visitor outside the list currency', () => {
  const server = source('lib/pricing-server.ts');
  assert.match(server, /if \(currency !== LIST_CURRENCY\) await refreshFxRate\(\);/);
  assert.ok(server.indexOf('await refreshFxRate()') < server.lastIndexOf('return currency;'), 'before the currency is handed to the caller');
});

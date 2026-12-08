// Step B.8 (ADR-O26: the owner's answer to Q-O13 on 2026-12-08; closes AR-21 and the open half of AR-56).
//
// The currency a visitor is quoted and charged in follows the country of the visitor's IP address, not the language of
// the page. Indonesia pays in rupiah on the QRIS rail (Mayar). Every other country is quoted in US dollars, and the card
// rail that will collect those opens later; until it does, no order may be written on it.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { countryFromHeaders, parseCountry, trustedCountryHeader, VERCEL_COUNTRY_HEADER } from '../lib/geo/country';
import { formatMoney } from '../lib/payment/money';
import { isRailOpen, ProviderError, RailClosedError, railForCurrency } from '../lib/payment/types';
import * as pricing from '../lib/pricing';
import { currencyForCountry, HOME_CURRENCY, priceFor, tierPriceLabel } from '../lib/pricing';

const ROOT = process.cwd();
const source = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const CHECKOUT = 'app/(customer)/dashboard/invitations/[id]/checkout';
const headers = (entries: Record<string, string>) => new Headers(entries);
const ON_VERCEL = { VERCEL: '1', NODE_ENV: 'production' };

/** Every page of the public site that shows a price. */
const PUBLIC_PRICE_PAGES = [
  'app/page.tsx',
  'app/pricing/page.tsx',
  'app/templates/page.tsx',
  'app/weddings/page.tsx',
  'app/birthdays/page.tsx',
  'app/family/page.tsx',
  'app/business/page.tsx',
  'app/community/page.tsx',
  'app/rsvp/page.tsx',
];

function sources(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? sources(`${dir}/${entry.name}`) : /\.tsx?$/.test(entry.name) ? [`${dir}/${entry.name}`] : [],
  );
}

test('B.8: Indonesia is quoted in rupiah, every other country in US dollars, an unknown country in the home currency', () => {
  assert.equal(currencyForCountry('ID'), 'IDR');
  for (const country of ['US', 'SG', 'MY', 'AU', 'NL', 'JP']) assert.equal(currencyForCountry(country), 'USD', country);
  assert.equal(HOME_CURRENCY, 'IDR');
  assert.equal(currencyForCountry(null), HOME_CURRENCY, 'the one currency whose rail is open at launch');
});

test('B.8: the country is read from the header the hosting edge sets, and from nowhere a visitor can write', () => {
  assert.equal(trustedCountryHeader(ON_VERCEL), VERCEL_COUNTRY_HEADER);
  assert.equal(countryFromHeaders(headers({ 'x-vercel-ip-country': 'ID' }), ON_VERCEL), 'ID');
  assert.equal(countryFromHeaders(headers({ 'x-vercel-ip-country': 'us' }), ON_VERCEL), 'US', 'case does not matter');
  assert.equal(countryFromHeaders(headers({}), ON_VERCEL), null, 'no header, no country');

  const elsewhere = { NODE_ENV: 'production' };
  assert.equal(trustedCountryHeader(elsewhere), null, 'a production build on a host that sets no country header trusts none');
  assert.equal(
    countryFromHeaders(headers({ 'x-vercel-ip-country': 'US', 'cf-ipcountry': 'US' }), elsewhere),
    null,
    'so a header a client sends chooses nothing',
  );

  const named = { NODE_ENV: 'production', GEO_COUNTRY_HEADER: 'CF-IPCountry' };
  assert.equal(trustedCountryHeader(named), 'cf-ipcountry', 'the operator names the header their edge sets');
  assert.equal(countryFromHeaders(headers({ 'cf-ipcountry': 'SG', 'x-vercel-ip-country': 'ID' }), named), 'SG');
  assert.equal(trustedCountryHeader({ NODE_ENV: 'production', GEO_COUNTRY_HEADER: 'not a header' }), null);

  assert.equal(trustedCountryHeader({ NODE_ENV: 'development' }), VERCEL_COUNTRY_HEADER, 'the local server and the preview read it, on fictional data');
});

test('B.8: only a two-letter country code counts; a placeholder for an address that could not be placed is no country', () => {
  assert.equal(parseCountry(' id '), 'ID');
  for (const value of [null, undefined, '', 'IDN', 'I', 'T1', 'XX', 'ZZ', 'ID,US', '1D']) {
    assert.equal(parseCountry(value), null, String(value));
  }
});

test('B.8: a language never chooses a currency: the price label takes the two apart', () => {
  for (const locale of ['id', 'en'] as const) {
    for (const currency of ['IDR', 'USD'] as const) {
      assert.equal(tierPriceLabel('standard', currency, locale), formatMoney(priceFor('standard', currency), locale));
    }
  }
  assert.notEqual(tierPriceLabel('standard', 'IDR', 'en'), tierPriceLabel('standard', 'USD', 'en'), 'an English page shows either currency');
  assert.notEqual(tierPriceLabel('standard', 'IDR', 'id'), tierPriceLabel('standard', 'USD', 'id'), 'and so does an Indonesian one');
  assert.equal('currencyForLocale' in pricing, false, 'the rule that tied the currency to the language is gone');
});

test('B.8: the checkout action charges, and every page that shows a price quotes, in the visitor’s own currency', () => {
  assert.match(
    source(`${CHECKOUT}/actions.ts`),
    /const currency = await getVisitorCurrency\(\);\n\s*const price = activationPrice\(isPremium, currency\);/,
    'the action charges in it',
  );
  assert.match(source(`${CHECKOUT}/page.tsx`), /const quoteCurrency = await getVisitorCurrency\(\);/, 'the checkout page quotes in it');
  assert.match(source('app/(customer)/dashboard/templates/page.tsx'), /const currency = await getVisitorCurrency\(\);/, 'the theme list prices in it');
  // ADR-O27: the same function makes the exchange rate current before it hands the currency out, so the pin reads the
  // assignment; the country is still the only thing that chooses the currency.
  assert.match(source('lib/pricing-server.ts'), /const currency = currencyForCountry\(await getVisitorCountry\(\)\);\n(.*\n)?  return currency;/, 'one function turns the request into the currency');
  for (const path of PUBLIC_PRICE_PAGES) assert.match(source(path), /await getVisitorCurrency\(\)/, `${path} prices for the visitor`);
});

test('B.8: no file of the application chooses a currency from a language, and no price label names a fixed one', () => {
  const files = ['app', 'components', 'lib'].flatMap(sources);
  assert.ok(files.length > 300, 'the scan reads the application');
  const byLanguage = files.filter((path) => {
    const text = source(path);
    return /currencyForLocale/.test(text) || /\b(?:locale|en)\b[^;\n]{0,60}\?\s*['"`](?:USD|IDR)['"`]/.test(text);
  });
  assert.deepEqual(byLanguage, [], 'a currency chosen by a language');
  const fixed = files.filter((path) => /tierPriceLabel\(\s*['"`]\w+['"`]\s*,\s*['"`](?:USD|IDR)['"`]/.test(source(path)));
  assert.deepEqual(fixed, [], 'static text names HOME_CURRENCY, never a literal');
});

test('B.8: the launch switch keeps the card rail closed until FLAG_CARD_RAIL opens it; the QRIS rail is always open', () => {
  assert.equal(railForCurrency('IDR'), 'qris');
  assert.equal(railForCurrency('USD'), 'stripe');
  assert.equal(isRailOpen('qris', {}), true);
  assert.equal(isRailOpen('qris', { FLAG_CARD_RAIL: 'off' }), true, 'no switch closes the launch rail');
  assert.equal(isRailOpen('stripe', {}), false, 'closed unless opened');
  assert.equal(isRailOpen('stripe', { FLAG_CARD_RAIL: 'on' }), true);
  const error = new RailClosedError('stripe');
  assert.ok(error instanceof ProviderError, 'every caller that handles an unusable rail handles a closed one');
  assert.equal(error.rail, 'stripe');
});

test('B.8: a closed rail takes no order: the service refuses before its first write, and no provider is built for it', () => {
  const service = source('lib/payment/service.ts');
  const body = service.slice(service.indexOf('export async function createOrder('));
  const refusal = body.indexOf('if (!isRailOpen(rail)) throw new RailClosedError(rail);');
  assert.ok(refusal > 0, 'createOrder refuses a closed rail');
  const firstWrite = body.search(/\bdb\s*\.(?:insert|transaction)\(/);
  assert.ok(firstWrite > refusal, 'before anything is written, so no order is left pending on a rail that cannot collect it (AR-21)');
  assert.match(
    source('lib/payment/registry.ts'),
    /export function getProvider\(rail: PaymentRail\): PaymentProvider \{\n\s*if \(!isRailOpen\(rail\)\) throw new RailClosedError\(rail\);/,
  );
});

test('B.8: on a closed rail the checkout page offers no payment and says why; a refused submit returns to that page', () => {
  const page = source(`${CHECKOUT}/page.tsx`);
  assert.match(page, /const railOpen = isRailOpen\(rail\);/);
  assert.match(page, /Card payment for customers outside Indonesia is not open yet/);
  const closed = page.indexOf('!railOpen ?');
  const form = page.indexOf('<form action={startCheckout}');
  assert.ok(closed > 0 && closed < form, 'the notice is chosen before the payment form');
  assert.match(source(`${CHECKOUT}/actions.ts`), /if \(error instanceof RailClosedError\) redirect\(checkoutPath\);/);
});

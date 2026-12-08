import { convert, currentFxRate, type FxRate } from '@/lib/fx/quote';
import { formatMoney, money, type Currency, type Money } from '@/lib/payment/money';

/**
 * Single place for invitation activation pricing.
 *
 * One-time payment per invitation (locked decision #1) — never a subscription.
 *
 * **One price list, in one currency (ADR-O27; the owner, 2026-12-08).** The list below is in rupiah. The price in the
 * other currency is not a second list: it is the same price converted at the current market rate (`lib/fx/`), so it
 * follows the market and is never raised by hand. The visitor's country decides the currency (`currencyForCountry`,
 * ADR-O26) and the currency decides the rail, so the price shown and the way it is charged can never disagree: IDR is
 * collected over QRIS through Mayar, USD over the card rail, which opens later (`FLAG_CARD_RAIL`).
 *
 * The figures below are mocks (the owner, 2026-12-08, ADR-O26): the real price list replaces them here, in this one
 * place.
 *
 * These figures were previously inlined in the customer theme catalog, and the
 * marketing pricing page separately advertised "Rp0 / GRATIS". Whoever settles
 * that conflict changes the constants here (or moves them to the database), and
 * does not re-scatter literals across components.
 *
 * Amounts are integer minor units: whole rupiah for IDR, cents for USD.
 */

export type Tier = 'standard' | 'premium';

/**
 * The currency the price list is written in. Every other currency is a quote of it at the market rate. To list in US
 * dollars instead, change this constant and the figures of `LIST` together; the conversion works in both directions.
 */
export const LIST_CURRENCY: Currency = 'IDR';

const LIST: Record<Tier, number> = { standard: 149_000, premium: 299_000 };

/**
 * The price of a tier in `currency`: the list price itself in the list currency, and its quote at `rate` in the other.
 * `rate` defaults to the rate this process holds, which the server refreshes before it prices a page
 * (`getVisitorCurrency` in `lib/pricing-server.ts`).
 */
export function priceFor(tier: Tier, currency: Currency, rate: FxRate = currentFxRate()): Money {
  const list = money(LIST[tier], LIST_CURRENCY);
  return currency === LIST_CURRENCY ? list : convert(list, currency, rate.idrPerUsd);
}

export function tierFor(isPremium: boolean): Tier {
  return isPremium ? 'premium' : 'standard';
}

export function activationPrice(isPremium: boolean, currency: Currency = 'IDR'): Money {
  return priceFor(tierFor(isPremium), currency);
}

/** The home market (ADR-O26). Its currency is quoted where the visitor's country is not known, and in static text. */
export const HOME_COUNTRY = 'ID';
export const HOME_CURRENCY: Currency = 'IDR';

/**
 * Billing currency for a visitor (step B.8; ADR-O26, the owner's answer to Q-O13 on 2026-12-08).
 *
 * The country of the visitor's IP address decides it, not the language of the page: Indonesia is quoted and charged in
 * rupiah, every other country in US dollars. A visitor whose country no trusted source names (`lib/geo/country.ts`)
 * gets the home market's currency, the one whose rail is open at launch.
 *
 * Every page that shows a price and the checkout action call this through `getVisitorCurrency`
 * (`lib/pricing-server.ts`), so the price on the page is by construction the price charged: one signal drives both.
 */
export function currencyForCountry(country: string | null): Currency {
  return country === null || country === HOME_COUNTRY ? HOME_CURRENCY : 'USD';
}

/**
 * The price string marketing pages show for a tier (B-002, ADR-O02): the amount checkout charges in `currency`, written
 * the way `locale` writes a number. Copy never carries a price literal. The two parameters are separate on purpose: a
 * language never chooses a currency (AR-56).
 */
export function tierPriceLabel(tier: Tier, currency: Currency, locale: 'id' | 'en'): string {
  return formatMoney(priceFor(tier, currency), locale);
}

/**
 * Raw rupiah figures, retained for call sites that render a plain number.
 * Prefer `priceFor`, which carries its currency.
 */
export const ACTIVATION_PRICE_IDR = {
  standard: LIST.standard,
  premium: LIST.premium,
} as const;

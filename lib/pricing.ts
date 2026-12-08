import { formatMoney, money, type Currency, type Money } from '@/lib/payment/money';

/**
 * Single place for invitation activation pricing.
 *
 * One-time payment per invitation (locked decision #1) — never a subscription.
 * Two currencies because there are two payment rails: IDR is collected over
 * QRIS through Mayar, USD over the card rail, which opens later
 * (`FLAG_CARD_RAIL`). The visitor's country decides the currency
 * (`currencyForCountry`) and the currency decides the rail, so the price shown
 * and the way it is charged can never disagree.
 *
 * The figures below are mocks (the owner, 2026-12-08, ADR-O26): the real price
 * list replaces them here, in this one place.
 *
 * These figures were previously inlined in the customer theme catalog, and the
 * marketing pricing page separately advertised "Rp0 / GRATIS". Whoever settles
 * that conflict changes the constants here (or moves them to the database), and
 * does not re-scatter literals across components.
 *
 * Amounts are integer minor units: whole rupiah for IDR, cents for USD.
 */

export type Tier = 'standard' | 'premium';

const PRICES: Record<Currency, Record<Tier, number>> = {
  IDR: { standard: 149_000, premium: 299_000 },
  // Set independently of the exchange rate: international customers are a
  // different market, and a floating conversion would make prices move daily.
  USD: { standard: 1900, premium: 3900 },
};

export function priceFor(tier: Tier, currency: Currency): Money {
  return money(PRICES[currency][tier], currency);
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
  standard: PRICES.IDR.standard,
  premium: PRICES.IDR.premium,
} as const;

import { exponentFor, money, type Currency, type Money } from '../payment/money';

/**
 * The price in the other currency, as a quote at the market rate (ADR-O27; the owner, 2026-12-08).
 *
 * The owner's rule: the price of a design is not raised and is written once, in one currency (`LIST_CURRENCY` in
 * `lib/pricing.ts`). A visitor who is quoted in the other currency sees that same price converted at the current
 * market rate, so the figure follows the market instead of a second price list. The owner's example: USD 30 is about
 * IDR 500,000, and the reverse.
 *
 * This file is the rule and the rate in hand: no I/O. `lib/fx/rate-source.ts` reads the rate from its source.
 */
export type FxRate = {
  /** Rupiah for one US dollar. */
  idrPerUsd: number;
  /** The day the source dates the rate (YYYY-MM-DD), or null where it names none. */
  asOf: string | null;
  /** `live`: read from the source. `operator`: pinned with `FX_IDR_PER_USD`. `pinned`: the figure below. */
  source: 'live' | 'operator' | 'pinned';
};

/**
 * The rate a process quotes with until it has read one: the euro reference rates of the European Central Bank for
 * 2026-12-07 as `api.frankfurter.dev` served them on 2026-12-08 at 14:38 UTC (1 USD = 18,375 IDR). It is a fallback,
 * not a price decision: replace it when it has drifted far from the market.
 */
export const PINNED_FX_RATE: FxRate = { idrPerUsd: 18_375, asOf: '2026-12-07', source: 'pinned' };

/** Outside this band an answer is a broken source, not a market: it is not used. */
export const MIN_IDR_PER_USD = 1_000;
export const MAX_IDR_PER_USD = 100_000;

export function isPlausibleRate(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= MIN_IDR_PER_USD && value <= MAX_IDR_PER_USD;
}

/**
 * Converts between rupiah and US dollars at `idrPerUsd`, to the nearest minor unit of the target (a cent, a rupiah).
 * An amount above zero never converts to zero.
 */
export function convert(value: Money, to: Currency, idrPerUsd: number): Money {
  if (value.currency === to) return value;
  if (!isPlausibleRate(idrPerUsd)) throw new RangeError(`Not a usable IDR per USD rate: ${idrPerUsd}`);
  const major = value.amount / 10 ** exponentFor(value.currency);
  const converted = to === 'USD' ? major / idrPerUsd : major * idrPerUsd;
  const minor = Math.round(converted * 10 ** exponentFor(to));
  return money(value.amount > 0 ? Math.max(1, minor) : 0, to);
}

/**
 * Reads a rate out of a source's answer: `{ "rates": { "IDR": 18375 }, "date": "2026-12-07" }` for a base of one US
 * dollar. Null for anything else, an implausible rate included.
 */
export function parseRateAnswer(answer: unknown): { idrPerUsd: number; asOf: string | null } | null {
  if (typeof answer !== 'object' || answer === null) return null;
  const { rates, date } = answer as { rates?: unknown; date?: unknown };
  if (typeof rates !== 'object' || rates === null) return null;
  const idrPerUsd = (rates as Record<string, unknown>).IDR;
  if (!isPlausibleRate(idrPerUsd)) return null;
  return { idrPerUsd, asOf: typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null };
}

/** The rate an operator pinned with `FX_IDR_PER_USD`, or null. A pinned rate wins over the source and asks nobody. */
export function operatorRate(env: Record<string, string | undefined> = process.env): FxRate | null {
  const raw = env.FX_IDR_PER_USD?.trim();
  if (!raw) return null;
  const value = Number(raw);
  return isPlausibleRate(value) ? { idrPerUsd: value, asOf: null, source: 'operator' } : null;
}

let current: FxRate = PINNED_FX_RATE;

/** The rate this process quotes with now. `refreshFxRate` keeps it current on the server. */
export function currentFxRate(): FxRate {
  return current;
}

export function setFxRate(rate: FxRate): void {
  if (!isPlausibleRate(rate.idrPerUsd)) throw new RangeError(`Not a usable IDR per USD rate: ${rate.idrPerUsd}`);
  current = rate;
}

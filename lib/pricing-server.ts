import { headers } from 'next/headers';
import { refreshFxRate } from './fx/rate-source';
import { countryFromHeaders } from './geo/country';
import type { Currency } from './payment/money';
import { currencyForCountry, LIST_CURRENCY } from './pricing';

/** The country the hosting edge resolved from the visitor's IP address, or null where no trusted source names one. */
export async function getVisitorCountry(): Promise<string | null> {
  return countryFromHeaders(await headers());
}

/**
 * The currency this visitor is quoted and charged in (step B.8, ADR-O26). Every page that shows a price and the
 * checkout action read it here, so a quote and its charge cannot disagree.
 *
 * ADR-O27: a price outside the list currency is a quote at the market rate, so the rate is made current here, before
 * the caller computes any price. A visitor in the list currency costs no request.
 */
export async function getVisitorCurrency(): Promise<Currency> {
  const currency = currencyForCountry(await getVisitorCountry());
  if (currency !== LIST_CURRENCY) await refreshFxRate();
  return currency;
}

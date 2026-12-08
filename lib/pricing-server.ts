import { headers } from 'next/headers';
import { countryFromHeaders } from './geo/country';
import type { Currency } from './payment/money';
import { currencyForCountry } from './pricing';

/** The country the hosting edge resolved from the visitor's IP address, or null where no trusted source names one. */
export async function getVisitorCountry(): Promise<string | null> {
  return countryFromHeaders(await headers());
}

/**
 * The currency this visitor is quoted and charged in (step B.8, ADR-O26). Every page that shows a price and the
 * checkout action read it here, so a quote and its charge cannot disagree.
 */
export async function getVisitorCurrency(): Promise<Currency> {
  return currencyForCountry(await getVisitorCountry());
}

/**
 * The visitor's country, as the hosting edge resolved it from the IP address (step B.8, ADR-O26).
 *
 * The country decides the currency a visitor is quoted and charged in (`currencyForCountry` in `lib/pricing.ts`), so
 * its source has to be one the visitor cannot write. A request header is such a source only where the platform in
 * front of the application sets it on every request and overwrites whatever the client sent:
 *
 *  - on Vercel that is `x-vercel-ip-country`;
 *  - behind another edge, the operator names the header that edge sets in `GEO_COUNTRY_HEADER` (for example
 *    `cf-ipcountry`);
 *  - a production build with neither has no trusted source, and a header a client sends chooses nothing.
 *
 * Outside a production build (the local server and the owner-review preview, both on fictional data) the Vercel header
 * is read when a request carries it, so both views can be reviewed.
 *
 * Pure by design: no `next/headers` and no I/O. `lib/pricing-server.ts` reads the request.
 */
export const VERCEL_COUNTRY_HEADER = 'x-vercel-ip-country';

type CountryEnv = { VERCEL?: string; GEO_COUNTRY_HEADER?: string; NODE_ENV?: string };

/** Codes an edge sends when it could not place the address. They name no country. */
const UNPLACED = new Set(['XX', 'ZZ']);

/** The header that carries the visitor's country, or null where no trusted source sets one. */
export function trustedCountryHeader(env: CountryEnv = process.env): string | null {
  const named = env.GEO_COUNTRY_HEADER?.trim().toLowerCase();
  if (named) return /^[a-z0-9-]+$/.test(named) ? named : null;
  if (env.VERCEL || env.NODE_ENV !== 'production') return VERCEL_COUNTRY_HEADER;
  return null;
}

/** An ISO 3166-1 alpha-2 code in upper case, or null for anything else: an empty header, a placeholder, a list. */
export function parseCountry(value: string | null | undefined): string | null {
  const code = value?.trim().toUpperCase();
  return code && /^[A-Z]{2}$/.test(code) && !UNPLACED.has(code) ? code : null;
}

/** The visitor's country from a request's headers, or null where no trusted source names one. */
export function countryFromHeaders(headers: { get(name: string): string | null }, env: CountryEnv = process.env): string | null {
  const header = trustedCountryHeader(env);
  return header ? parseCountry(headers.get(header)) : null;
}

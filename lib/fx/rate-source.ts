import { currentFxRate, operatorRate, parseRateAnswer, setFxRate, type FxRate } from './quote';

/**
 * Where the market rate comes from, and how often it is asked (ADR-O27).
 *
 * The source is a public reference-rate service that needs no key. Its answer is kept for an hour: a reference rate
 * moves once a working day, and a price that changed between two page views would read as an error. When the source
 * does not answer, the last rate this process read stays in use and the source is asked again five minutes later; a
 * process that never read one quotes with the pinned figure in `quote.ts`. A quote is therefore always shown.
 *
 * `FX_IDR_PER_USD` pins the rate and asks nobody; `FX_RATE_URL` names another source with the same answer shape.
 */
export const DEFAULT_FX_RATE_URL = 'https://api.frankfurter.dev/v1/latest?base=USD&symbols=IDR';
export const FX_TTL_MS = 60 * 60 * 1000;
export const FX_RETRY_MS = 5 * 60 * 1000;
export const FX_TIMEOUT_MS = 4_000;

export type FxFetch = (url: string, init: { signal: AbortSignal; headers: Record<string, string> }) => Promise<{ ok: boolean; json(): Promise<unknown> }>;

// Next.js keeps the answer in its data cache for the same hour, so the instances of one deployment quote one rate.
const defaultFetch: FxFetch = (url, init) => fetch(url, { ...init, next: { revalidate: FX_TTL_MS / 1000 } });

let nextRefreshAt = 0;
let inFlight: Promise<FxRate> | null = null;

function sourceUrl(env: Record<string, string | undefined>): string {
  const named = env.FX_RATE_URL?.trim();
  if (!named) return DEFAULT_FX_RATE_URL;
  try {
    return new URL(named).protocol === 'https:' ? named : DEFAULT_FX_RATE_URL;
  } catch {
    return DEFAULT_FX_RATE_URL;
  }
}

/**
 * Makes the rate in hand current and returns it. Never throws and never leaves a caller without a rate.
 *
 * Every page that shows a price outside the list currency reaches this through `getVisitorCurrency`
 * (`lib/pricing-server.ts`) before it computes one.
 */
export async function refreshFxRate(
  options: { fetchImpl?: FxFetch; env?: Record<string, string | undefined>; now?: number } = {},
): Promise<FxRate> {
  const env = options.env ?? process.env;
  const pinned = operatorRate(env);
  if (pinned) {
    setFxRate(pinned);
    return pinned;
  }

  const now = options.now ?? Date.now();
  if (now < nextRefreshAt) return currentFxRate();
  if (inFlight) return inFlight;

  const fetchImpl = options.fetchImpl ?? defaultFetch;
  inFlight = (async () => {
    try {
      const response = await fetchImpl(sourceUrl(env), { signal: AbortSignal.timeout(FX_TIMEOUT_MS), headers: { Accept: 'application/json' } });
      const read = response.ok ? parseRateAnswer(await response.json()) : null;
      if (!read) throw new Error('the source gave no usable rate');
      setFxRate({ ...read, source: 'live' });
      nextRefreshAt = now + FX_TTL_MS;
    } catch {
      nextRefreshAt = now + FX_RETRY_MS;
      console.warn('[fx] the exchange-rate source gave no usable rate; quoting with the last rate read');
    }
    return currentFxRate();
  })().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

/** Test seam: forget when the source was last asked. */
export function resetFxRefresh(): void {
  nextRefreshAt = 0;
  inFlight = null;
}

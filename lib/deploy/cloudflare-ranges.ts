// Phase C, step C0, the kit behind Cloudflare (ADR-O30). The proxy file believes a forwarded address and a country
// header only from the address ranges Cloudflare publishes, and Cloudflare changes that list now and then. These pure
// functions compare the two; `scripts/deploy/cloudflare-ranges.ts` runs them, and nothing the application serves
// imports this file.

/** Where Cloudflare publishes its ranges, one range a line. */
export const CLOUDFLARE_RANGE_SOURCES = ['https://www.cloudflare.com/ips-v4', 'https://www.cloudflare.com/ips-v6'] as const;

function isRange(value: string): boolean {
  const [address, prefix, ...rest] = value.split('/');
  if (rest.length > 0 || !prefix || !/^\d{1,3}$/.test(prefix)) return false;
  const bits = Number(prefix);
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(address)) return bits <= 32 && address.split('.').every((octet) => Number(octet) <= 255);
  return address.includes(':') && /^[0-9a-f:]+$/i.test(address) && bits <= 128;
}

/**
 * The published list out of one answer, or null when the answer is not a list of ranges (an error page, an empty
 * answer, one line that is no range). Null and never an empty list: an empty list would call every range of the
 * proxy file one to remove.
 */
export function parsePublishedRanges(text: string): string[] | null {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  return lines.length > 0 && lines.every(isRange) ? lines : null;
}

export type RangeComparison = {
  same: boolean;
  /** Published and absent from the file: visitors who arrive through it lose their country and share one address in the limits. */
  missing: string[];
  /** In the file and no longer published: whoever sends from it is still believed. */
  extra: string[];
};

export function compareRanges(published: readonly string[], inFile: readonly string[]): RangeComparison {
  const wanted = new Set(published);
  const held = new Set(inFile);
  const missing = [...wanted].filter((range) => !held.has(range)).sort();
  const extra = [...held].filter((range) => !wanted.has(range)).sort();
  return { same: missing.length === 0 && extra.length === 0, missing, extra };
}

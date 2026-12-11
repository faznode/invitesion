/**
 * Step E.7 (D-153): the home page's quick start (`components/site/home/create-cta.tsx`) while the creation wizard is
 * open. The form asks one of three kinds and a line for the cover. A named kind opens the wizard of that occasion;
 * "something else" opens the wizard's occasion step. The typed line travels in the address as `names`, and the wizard
 * reads it into its empty name fields (`trialNamesFromLine`, `lib/invitation/trial.ts`).
 *
 * This file imports nothing: the form runs in the browser and must not carry the catalog with it. Where each kind leads
 * is computed on the server from the registry and the catalog (`quickStartTargets`, `wizard-occasions.ts`).
 */
export const QUICK_START_KINDS = ['wedding', 'birthday', 'other'] as const;
export type QuickStartKind = (typeof QUICK_START_KINDS)[number];
export type QuickStartTargets = Record<QuickStartKind, string>;
export const QUICK_START_NAMES_PARAM = 'names';

/** The longest line carried: two names of the wizard's length (60 each) and the sign between them. */
export const QUICK_START_LINE_MAX = 123;

/** The line as an address carries it: one text value, trimmed and cut; anything else (absent, repeated) is no line. */
export function quickStartLine(value: string | string[] | undefined): string {
  return typeof value === 'string' ? Array.from(value.trim()).slice(0, QUICK_START_LINE_MAX).join('').trim() : '';
}

/** An address of the wizard with the quick start's line in it; without a line the address is unchanged. */
export function withQuickStartNames(href: string, line: string | null | undefined): string {
  const text = quickStartLine(line ?? undefined);
  return text ? `${href}?${QUICK_START_NAMES_PARAM}=${encodeURIComponent(text)}` : href;
}

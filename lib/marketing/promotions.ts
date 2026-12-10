import type { WorldId } from '../catalog/worlds';

/**
 * Promotions: the strip in the header area of every public page (owner, 2026-12-10; D-124).
 *
 * The list ships empty: a promotion is the owner's to add, and the site shows no strip until one is listed here and
 * its window is open. An entry is words and one link. It never changes a price: a discount is a change of
 * `lib/pricing.ts`, and a promotion may only say what the price list and the checkout really do.
 *
 * A promotion that names `worlds` shows on those occasions' pages only, so a visitor who came for a business
 * invitation is not shown a wedding offer (D-123). One with no `worlds` shows on every public page.
 */
export type Promotion = {
  /** Stable and unique, lower-case words joined by hyphens. A visitor's dismissal is remembered under it. */
  id: string;
  /** One sentence, at most `PROMOTION_MESSAGE_MAX` characters, so the strip stays one or two lines on a phone. */
  message: string;
  /** Where the promotion leads: a path of this site. */
  cta?: { label: string; href: `/${string}` };
  /** The window as instants with an offset (`2026-11-27T00:00:00+07:00`): open from `startsAt`, closed at `endsAt`. */
  startsAt: string;
  endsAt: string;
  worlds?: readonly WorldId[];
};

export const PROMOTION_MESSAGE_MAX = 110;

export const PROMOTIONS: readonly Promotion[] = [];

const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const INSTANT_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})$/;

const startOf = (promotion: Promotion) => Date.parse(promotion.startsAt);
const endOf = (promotion: Promotion) => Date.parse(promotion.endsAt);

/**
 * The promotions a page carries: the ones for its world that have not ended, earliest first. One that has not started
 * is carried too, because a public page is rendered ahead of its visit and the browser decides at the visit.
 */
export function promotionsFor(world: WorldId | undefined, now: Date, list: readonly Promotion[] = PROMOTIONS): Promotion[] {
  return list
    .filter((promotion) => endOf(promotion) > now.getTime())
    .filter((promotion) => !promotion.worlds || (world !== undefined && promotion.worlds.includes(world)))
    .sort((a, b) => startOf(a) - startOf(b));
}

/** The one promotion shown at `now`: the earliest-starting one whose window is open. */
export function activePromotion(candidates: readonly Promotion[], now: Date): Promotion | null {
  const at = now.getTime();
  return candidates.find((promotion) => startOf(promotion) <= at && at < endOf(promotion)) ?? null;
}

/** What is wrong with a list, one sentence per fault; empty when every entry can be shown. */
export function promotionProblems(list: readonly Promotion[], knownWorlds: readonly string[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const promotion of list) {
    const name = `promotion "${promotion.id}"`;
    if (!ID_PATTERN.test(promotion.id)) problems.push(`${name}: the id is not lower-case words joined by hyphens`);
    if (seen.has(promotion.id)) problems.push(`${name}: the id is used twice`);
    seen.add(promotion.id);
    const message = promotion.message.trim();
    if (message.length === 0) problems.push(`${name}: the message is empty`);
    if (message.length > PROMOTION_MESSAGE_MAX) problems.push(`${name}: the message is longer than ${PROMOTION_MESSAGE_MAX} characters`);
    for (const [field, value] of [['startsAt', promotion.startsAt], ['endsAt', promotion.endsAt]] as const) {
      if (!INSTANT_PATTERN.test(value) || Number.isNaN(Date.parse(value))) problems.push(`${name}: ${field} is not an instant with an offset`);
    }
    if (!(startOf(promotion) < endOf(promotion))) problems.push(`${name}: the window does not end after it starts`);
    if (promotion.cta) {
      if (promotion.cta.label.trim().length === 0) problems.push(`${name}: the link has no label`);
      if (!promotion.cta.href.startsWith('/') || promotion.cta.href.startsWith('//')) problems.push(`${name}: the link is not a path of this site`);
    }
    if (promotion.worlds) {
      if (promotion.worlds.length === 0) problems.push(`${name}: worlds is empty; leave it out to show the promotion everywhere`);
      for (const world of promotion.worlds) {
        if (!knownWorlds.includes(world)) problems.push(`${name}: "${world}" is not an occasion world`);
      }
    }
  }
  return problems;
}

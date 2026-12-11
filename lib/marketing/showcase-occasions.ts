import { OCCASIONS } from '@/lib/occasions/registry';

/**
 * Step B.2, the showcase half, first slice (fifty-fourth session): a showcase piece declares its occasion.
 *
 * A piece that shows the product at work (a sample story today) names the occasion it portrays by the registry's own
 * label. Answers what is wrong, in words: a label no occasion carries, or the label of an excluded occasion (ADR-O22:
 * an excluded category is never promoted). Nothing when every piece names an active occasion.
 *
 * Pure, and imported by no page: the unit suite applies it (`tests/b2-showcase-pieces-name-active-occasions.test.ts`),
 * so a wrong piece fails job `app` before a build, and the occasion registry stays out of every page's script.
 */
export function showcaseOccasionIssues(pieces: readonly { id: string; occasion: string }[]): string[] {
  const issues: string[] = [];
  for (const piece of pieces) {
    const named = OCCASIONS.filter((occasion) => occasion.label === piece.occasion);
    if (named.length === 0) issues.push(`${piece.id} names "${piece.occasion}", which is not an occasion of the registry`);
    else if (named.some((occasion) => occasion.status !== 'active')) issues.push(`${piece.id} names "${piece.occasion}", which is excluded`);
  }
  return issues;
}

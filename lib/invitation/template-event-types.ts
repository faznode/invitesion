import { OCCASIONS, OCCASION_PROFILES, type OccasionProfile } from '../occasions/registry';
import type { TemplateCategory } from './templates';

/**
 * Catalog category → core event type, without the database (B-036: the editor's theme picker and its unit tests read
 * it; `template-sync.ts` re-exports it for its existing callers).
 *
 * Since step B.1 the six event types and the pairs are both computed from the occasion registry
 * (`lib/occasions/registry.ts`): each occasion names the form it is created and edited with.
 */

export type CoreEventType = OccasionProfile;

const CORE_EVENT_TYPES: readonly string[] = OCCASION_PROFILES;

/**
 * Catalog category (27) → core event type (6), which the pipeline that
 * creates invitations, the publish rules and the design agent understand.
 */
export const templateEventTypes = Object.fromEntries(
  OCCASIONS.map((occasion) => [occasion.id, occasion.profile]),
) as Record<TemplateCategory, CoreEventType>;

/**
 * Translates a category stored in the database into its core event type.
 * Accepts a catalog category as well as an earlier core category (rows of the first seed),
 * and returns null for a value it does not know.
 */
export function resolveEventType(category: string): CoreEventType | null {
  if (category in templateEventTypes) {
    return templateEventTypes[category as TemplateCategory];
  }
  return CORE_EVENT_TYPES.includes(category) ? (category as CoreEventType) : null;
}

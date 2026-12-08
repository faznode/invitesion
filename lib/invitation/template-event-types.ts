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
 * Kategori katalog (27) → event type inti (6) yang dipahami pipeline
 * pembuatan undangan, aturan publish, dan agen desain.
 */
export const templateEventTypes = Object.fromEntries(
  OCCASIONS.map((occasion) => [occasion.id, occasion.profile]),
) as Record<TemplateCategory, CoreEventType>;

/**
 * Menerjemahkan kategori yang tersimpan di DB menjadi event type inti.
 * Menerima kategori katalog baru maupun kategori inti lawas (baris seed lama),
 * dan mengembalikan null untuk nilai tak dikenal.
 */
export function resolveEventType(category: string): CoreEventType | null {
  if (category in templateEventTypes) {
    return templateEventTypes[category as TemplateCategory];
  }
  return CORE_EVENT_TYPES.includes(category) ? (category as CoreEventType) : null;
}

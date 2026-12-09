import { eq } from 'drizzle-orm';
import { creatableTemplateBySlug } from '@/lib/catalog/discovery';
import { db } from '@/lib/db/drizzle';
import { templates, type Template } from '@/lib/db/schema';
import {
  invitationTemplates,
  type InvitationTemplate,
} from './templates';
import { catalogDefaultConfig } from './template-defaults';
import { getThemeArt } from './theme-art';

/**
 * The bridge between the catalog in code and the `templates` table in the database.
 *
 * - The catalog (lib/invitation/templates.ts) is the source of truth for DESIGN:
 *   63 themes, each with its DetailConfig preset, palette, motif and tier.
 * - The `templates` table is the source of truth for IDENTITY: the integer id that
 *   `invitations.template_id` and `orders.template_id` refer to.
 *
 * Rows are matched by NAME (unique in the catalog), as the first seed did,
 * so a sync is safe to repeat and never duplicates a theme. `defaultConfig`
 * holds the catalog preset, so `createInvitation` seeds a draft invitation with
 * exactly the configuration the public preview shows, and the customer
 * changes it from there in the editor of the dashboard.
 *
 * The photo asset register (lib/invitation/theme-art.ts) is stored here
 * too: the unique cover of each theme goes into the `thumbnail` column, and the whole set
 * (cover + gallery) into `defaultConfig.art`. The public frontend does not read
 * this register directly: it is the internal base for the editor and
 * for generating new templates later.
 *
 * IMPORTANT: this file deliberately does NOT import 'server-only' or
 * lib/invitation/create.ts, so that scripts/seed-templates.ts can still run it
 * through tsx outside the Next runtime.
 */

// The category → event type mapping is pure and lives in `template-event-types.ts` (B-036), re-exported here for the
// existing callers.
export { resolveEventType, templateEventTypes, type CoreEventType } from './template-event-types';

function toRow(tpl: InvitationTemplate) {
  const art = getThemeArt(tpl);
  return {
    name: tpl.name,
    category: tpl.category,
    // premium and signature are both paid; the database column knows only a boolean.
    isPremium: tpl.tier !== 'free',
    // The asset register: a unique cover per theme plus a gallery, stored in the database.
    thumbnail: art.cover,
    // `art` is template-owned; createInvitation sets it aside before the strict schema (B-001).
    defaultConfig: catalogDefaultConfig(tpl),
  };
}

async function upsertCatalogTemplate(
  tpl: InvitationTemplate,
): Promise<{ row: Template; created: boolean }> {
  const [existing] = await db
    .select()
    .from(templates)
    .where(eq(templates.name, tpl.name))
    .limit(1);

  if (existing) {
    const [row] = await db
      .update(templates)
      .set(toRow(tpl))
      .where(eq(templates.id, existing.id))
      .returning();
    return { row, created: false };
  }

  const [row] = await db.insert(templates).values(toRow(tpl)).returning();
  return { row, created: true };
}

/** Upserts the whole catalog into the database. Safe to repeat whenever the catalog changes. */
export async function syncTemplateCatalog(): Promise<{
  created: number;
  updated: number;
  total: number;
}> {
  let created = 0;
  let updated = 0;
  for (const tpl of invitationTemplates) {
    const result = await upsertCatalogTemplate(tpl);
    if (result.created) created++;
    else updated++;
  }
  return { created, updated, total: invitationTemplates.length };
}

/**
 * Resolves a catalog slug (for example from /templates/[slug]) to its database row.
 * When the theme was never synced, the row is created then and there, so
 * a deep link from the public catalog works even before the seed has run.
 *
 * B.11 (ADR-O22; docs/build/contracts.md §9): this is the lookup creation uses, so it answers nothing for a template of
 * an excluded category. That is decided on the catalog entry, before any row is read or written. The seed
 * (`syncTemplateCatalog`) still stores every catalog row: a row is not an offer.
 */
export async function getTemplateRowBySlug(slug: string): Promise<Template | null> {
  const tpl = creatableTemplateBySlug(slug);
  if (!tpl) return null;
  const { row } = await upsertCatalogTemplate(tpl);
  return row;
}

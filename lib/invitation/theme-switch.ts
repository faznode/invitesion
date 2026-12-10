import { isDiscoverableTemplate } from '../catalog/discovery';
import { OCCASIONS } from '../occasions/registry';
import type { Tier } from '../pricing';
import { occasionOfCategory, type Occasion } from './occasion';
import { resolveEventType } from './template-event-types';
import { invitationTemplates, type InvitationTemplate } from './templates';
import { catalogThemeTier } from './theme-entitlement';

/**
 * B-036 (D-054): the catalog themes the editor offers as a switch, for the invitation's event type. Read on the server
 * and handed to the editor as plain data; the writers judge every switch again (`theme-entitlement.ts`).
 *
 * Standard themes come first, then Premium ones, each in catalog order. A theme the config already names but the event
 * type would not list (a legacy row) is kept at the front, so the picker always shows what the invitation uses.
 *
 * Step B.3 (LK-03, AR-03; ADR-O22): only themes of active categories are offered. Six event types carry 27 categories,
 * so without this a baby shower, which shares the `tasyakuran` form with three excluded categories, was offered their
 * themes. A stored invitation of an excluded category keeps its own theme at the front and is offered no other
 * excluded one.
 *
 * ADR-O37 (2026-12-10): with the invitation's own occasion id the list is that occasion's themes. The editor's page
 * passes it (`occasionOfInvitation`); the writers judge a switch as before and refuse nothing new.
 */
export type ThemeSwitchOption = {
  /** The catalog id the config stores as `theme.templateId`. */
  id: number;
  name: string;
  tier: Tier;
  /** The palette a switch applies with the theme. */
  paletteId: string;
  /** Background, accent and ink of that palette, for the picker's swatch. */
  swatch: [string, string, string];
};

const optionOf = (template: InvitationTemplate): ThemeSwitchOption => ({
  id: template.id,
  name: template.name,
  tier: catalogThemeTier(template.id) ?? 'premium',
  paletteId: template.paletteId,
  swatch: [template.palette.bg, template.palette.accent, template.palette.ink],
});

export function themeSwitchOptions(eventType: string, currentTemplateId?: number, occasion?: Occasion, occasionId?: string | null): ThemeSwitchOption[] {
  // ADR-O37 (the owner's answer to Q-O27): an invitation that knows its occasion is offered that occasion's themes and
  // no other's; the themes of other occasions are in the theme list, under their own categories. The id is the registry's
  // (`lib/occasions/registry.ts`), which a theme's category names too, so a theme added to a category is offered to that
  // occasion's invitations with no change here. An excluded or unknown id narrows nothing: such an invitation keeps
  // the list of its form, as before.
  const own = occasionId ? OCCASIONS.find((entry) => entry.id === occasionId && entry.status === 'active') : undefined;
  // B-032 (G-060): a memorial is offered memorial themes only; without an occasion the list is the event type's, as before.
  const listed = invitationTemplates.filter(
    (template) =>
      isDiscoverableTemplate(template) && resolveEventType(template.category) === eventType &&
      (!occasion || occasionOfCategory(template.category) === occasion) &&
      (!own || template.category === own.id),
  );
  const ordered = [...listed.filter((t) => t.tier === 'free'), ...listed.filter((t) => t.tier !== 'free')].map(optionOf);
  const current = invitationTemplates.find((template) => template.id === currentTemplateId);
  return current && !listed.includes(current) ? [optionOf(current), ...ordered] : ordered;
}

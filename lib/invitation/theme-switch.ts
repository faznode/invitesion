import { isDiscoverableTemplate } from '../catalog/discovery';
import { OCCASIONS } from '../occasions/registry';
import type { Tier } from '../pricing';
import { occasionOfCategory, type Occasion } from './occasion';
import { resolveEventType } from './template-event-types';
import { activeProfileFor } from '../occasions/profiles';
import { creationEventType } from '../occasions/profile-form';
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

/** A design the creation wizard offers. `otherOccasion` names the occasion of a design that is not the visitor's own. */
export type WizardThemeOption = ThemeSwitchOption & { otherOccasion: string | null };

/**
 * Step E.7, first slice (D-123, D-125): the designs the creation wizard offers when it is opened from a design of
 * `category`. The owner's word: a visitor who arrives for a business invitation is shown the business options, and
 * the other categories are the visitor's own choice. So the list is the designs of the visitor's own occasion first,
 * then those of the other occasions of the same browsing group; every other group is reached from the catalog.
 *
 * The designs stay those of one form (`eventType`), because the wizard's fields are the form's. A category that is
 * not an active occasion narrows nothing, as in `themeSwitchOptions`.
 */
export function wizardThemeOptions(eventType: string, occasion: Occasion | undefined, category: string): WizardThemeOption[] {
  const listed = themeSwitchOptions(eventType, undefined, occasion, activeProfileFor(category) ? category : null);
  const own = OCCASIONS.find((entry) => entry.id === category && entry.status === 'active');
  if (!own) return listed.map((option) => ({ ...option, otherOccasion: null }));
  const inGroup = listed.flatMap((option): WizardThemeOption[] => {
    const optionCategory = invitationTemplates.find((template) => template.id === option.id)?.category;
    const entry = OCCASIONS.find((candidate) => candidate.id === optionCategory);
    if (!entry || entry.group !== own.group) return [];
    return [{ ...option, otherOccasion: entry.id === own.id ? null : entry.label }];
  });
  return [...inGroup.filter((option) => option.otherOccasion === null), ...inGroup.filter((option) => option.otherOccasion !== null)];
}

/** A design of the visitor's category that asks for another form: offered as a link to its own wizard. */
export type WizardThemeLink = ThemeSwitchOption & { occasion: string };

/**
 * Step E.7, second slice (ADR-O39, the owner's word of 2026-12-10): within one category a visitor sees the other
 * designs of that category. A wizard's fields are one form's, so a design of the same browsing group that asks for
 * another form cannot be a choice inside this wizard: it is a link to its own wizard, listed under the choices. With
 * `wizardThemeOptions` this is the whole category, from every wizard of it: an anniversary reached 4 of the 21
 * wedding designs before, and reaches all 21 now.
 *
 * In the order of the occasions' registry, Standard before Premium within an occasion. A category that is not an
 * active occasion has no group to complete and gets no link. B-032 holds here as in the choices: a memorial is
 * offered memorial designs only, and no other wizard links to one.
 */
export function wizardThemesOfOtherForms(eventType: string, occasion: Occasion | undefined, category: string): WizardThemeLink[] {
  const own = OCCASIONS.find((entry) => entry.id === category && entry.status === 'active');
  if (!own) return [];
  const offered = new Set(wizardThemeOptions(eventType, occasion, category).map((option) => option.id));
  return OCCASIONS.filter((entry) => entry.status === 'active' && entry.group === own.group).flatMap((entry) => {
    const rest = invitationTemplates.filter(
      (template) =>
        template.category === entry.id &&
        isDiscoverableTemplate(template) &&
        !offered.has(template.id) &&
        (!occasion || occasionOfCategory(template.category) === occasion),
    );
    return [...rest.filter((template) => template.tier === 'free'), ...rest.filter((template) => template.tier !== 'free')].map((template) => ({ ...optionOf(template), occasion: entry.label }));
  });
}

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
      isDiscoverableTemplate(template) &&
      (resolveEventType(template.category) === eventType ||
        (own && creationEventType(own.id, { FLAG_OCCASION_PROFILES: 'on' }) === eventType)) &&
      (!occasion || occasionOfCategory(template.category) === occasion) &&
      (!own || template.category === own.id),
  );
  const ordered = [...listed.filter((t) => t.tier === 'free'), ...listed.filter((t) => t.tier !== 'free')].map(optionOf);
  const current = invitationTemplates.find((template) => template.id === currentTemplateId);
  return current && !listed.includes(current) ? [optionOf(current), ...ordered] : ordered;
}

import { creatableTemplateBySlug } from '@/lib/catalog/discovery';
import { OCCASION_GROUPS, OCCASIONS } from '@/lib/occasions/registry';
import type { QuickStartTargets } from './quick-start';
import { invitationTemplates } from './templates';

/**
 * Step E.7, fourth slice (fifty-fifth session; CW-26; D-149): the occasion is chosen before the design.
 *
 * The wizard's first step asks why people gather and nothing else. Each choice leads to the wizard of that occasion's
 * first design in the catalog's order (`/create/<design>`), which offers the occasion's other designs beside it
 * (`wizardThemeOptions`), so the design is the second choice and the names the third.
 *
 * What is offered is computed from the occasion registry and the catalog, never listed by hand: the five browsing
 * groups in menu order, each with its active occasions in the menu's order. An excluded occasion is never offered
 * (ADR-O22), and neither is an occasion no invitation can start from yet (no creatable design), so every choice works.
 *
 * Pure: it reads data files only, no database, no request and no flag. The page decides whether it exists.
 */
export type WizardOccasion = {
  /** The category id of the occasion (`lib/occasions/registry.ts`). */
  id: string;
  /** The registry's one label. */
  label: string;
  /** How many designs an invitation of this occasion can start from. */
  designs: number;
  /** The wizard of the occasion's first design. */
  href: string;
};

export type WizardOccasionGroup = { id: string; label: string; occasions: WizardOccasion[] };

export function wizardOccasionGroups(): WizardOccasionGroup[] {
  return OCCASION_GROUPS.map((group) => ({
    id: group.id,
    label: group.label,
    occasions: OCCASIONS.filter((occasion) => occasion.status === 'active' && occasion.group === group.id)
      .slice()
      .sort((a, b) => a.position - b.position)
      .flatMap((occasion): WizardOccasion[] => {
        const designs = invitationTemplates.filter((template) => template.category === occasion.id && creatableTemplateBySlug(template.slug));
        if (designs.length === 0) return [];
        return [{ id: occasion.id, label: occasion.label, designs: designs.length, href: `/create/${encodeURIComponent(designs[0].slug)}` }];
      }),
  })).filter((group) => group.occasions.length > 0);
}

/**
 * Step E.7 (D-153): where each kind of the home page's quick start leads while the wizard is open (`quick-start.ts`).
 * A named kind opens the wizard of that occasion's first design, exactly as the occasion step does; "something else"
 * opens the occasion step, and so does a named kind that has no design to start from.
 */
export function quickStartTargets(): QuickStartTargets {
  const occasions = wizardOccasionGroups().flatMap((group) => group.occasions);
  const wizardOf = (id: string) => occasions.find((occasion) => occasion.id === id)?.href ?? '/create';
  return { wedding: wizardOf('wedding'), birthday: wizardOf('birthday'), other: '/create' };
}

/** "1 design" or "12 designs": the count as a visitor reads it. */
export function designCountLabel(count: number): string {
  return count === 1 ? '1 design' : `${count} designs`;
}

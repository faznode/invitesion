import { invitationTemplates } from './templates';

/**
 * Template design lock (owner brief, 2026-12-02). A host edits the content a template exposes (words, dates, photos);
 * the template's layout, typography, colours and styling stay as designed. These are the config fields that carry that
 * design. The detail save (`app/api/invitations/[id]/detail/route.ts`) refuses any change to them before it writes.
 * Switching to another catalog template (B-036) is the one way to a new look, and it brings that template's own palette.
 */
export const LOCKED_DESIGN_PATHS = [
  'theme.familyId',
  'theme.sectionOrder',
  'theme.fontPairing',
  'theme.paletteId',
  'settings.fontFamily',
  'gallery.layout',
] as const;

export type LockedDesignPath = (typeof LOCKED_DESIGN_PATHS)[number];

function field(config: unknown, path: string): unknown {
  const [section, key] = path.split('.');
  const value = config && typeof config === 'object' ? (config as Record<string, unknown>)[section] : undefined;
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>)[key] : undefined;
}

const isUnset = (value: unknown) => value === undefined || value === null || value === '';

/** What a version restore (G-046) keeps from the stored config: the template itself and every locked design field. */
export const RESTORE_KEEPS = ['theme.templateId', ...LOCKED_DESIGN_PATHS] as const;

/**
 * A restore brings back the host's words, dates and photos, never an older look: each kept path takes the stored value,
 * and a path the stored config leaves unset is cleared from the restored one. Everything else in a section is restored.
 */
export function keepStoredDesign(stored: unknown, restored: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = { ...restored };
  for (const path of RESTORE_KEEPS) {
    const [section, key] = path.split('.');
    const value = field(stored, path);
    const current = result[section];
    const next = current && typeof current === 'object' && !Array.isArray(current) ? { ...(current as Record<string, unknown>) } : {};
    if (value === undefined) {
      if (!(key in next)) continue;
      delete next[key];
    } else {
      next[key] = value;
    }
    result[section] = next;
  }
  return result;
}

export function templatePaletteId(templateId: number): string | undefined {
  return invitationTemplates.find((template) => template.id === templateId)?.paletteId;
}

/**
 * The locked paths a patch would change. A key the patch leaves out is kept by the save merge (`mergeDetailConfig`), so
 * only values the patch sends are compared; an editor echoing the stored design back passes.
 */
export function designLockViolations(stored: unknown, patch: unknown): LockedDesignPath[] {
  const storedTemplate = field(stored, 'theme.templateId');
  const nextTemplate = field(patch, 'theme.templateId');
  const switching = typeof nextTemplate === 'number' && nextTemplate !== storedTemplate;

  return LOCKED_DESIGN_PATHS.filter((path) => {
    const next = field(patch, path);
    if (next === undefined) return false;
    const before = field(stored, path);
    if (next === before || (isUnset(next) && isUnset(before))) return false;
    const takesNewTemplatePalette = path === 'theme.paletteId' && switching && next === templatePaletteId(nextTemplate as number);
    return !takesNewTemplatePalette;
  });
}

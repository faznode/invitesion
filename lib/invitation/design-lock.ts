import { FAMILY_IDS } from './families';
import { invitationTemplates } from './templates';

/**
 * Template design lock (owner brief, 2026-12-02). A host edits the content a template exposes (words, dates, photos);
 * the template's layout, typography, colours and styling stay as designed. These are the config fields that carry that
 * design. The detail save (`app/api/invitations/[id]/detail/route.ts`) refuses any change to them before it writes, and
 * since step B.6 the shared write path refuses it too, for every caller and in both writers (`designLockIssues`).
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

/** The one reason a design refusal cites, in both writers and in the engine's problem (`content.design_locked`). */
export const DESIGN_LOCK_REASON = 'design-locked';

export type DesignLockIssue = { path: LockedDesignPath; reason: typeof DESIGN_LOCK_REASON };

/**
 * A locked field as the content contract reads it: text, or unset. Stored JSON may predate today's schema, so a value
 * that is not text reads as unset, and so does a design family the contract no longer knows (the strict schema drops
 * it on every save, `detail-config.ts`). Without this, a save of any section would be refused for a design value the
 * host never touched.
 */
function lockedValue(config: unknown, path: LockedDesignPath): string | undefined {
  const value = field(config, path);
  if (typeof value !== 'string' || value === '') return undefined;
  if (path === 'theme.familyId' && !(FAMILY_IDS as readonly string[]).includes(value)) return undefined;
  return value;
}

/**
 * Step B.6 (AR-11, LK-20): the locked paths a write would change, judged on the two whole configs under the
 * invitation's row lock by both writers (`content-rules.ts`, `services/api/src/content/rules.rs`), on the shared vectors
 * of `contracts/vectors/content-rules.json`. Every locked path is compared on every save, whatever sections the save
 * sent: the design a write stores must be the stored design, so setting, changing and clearing a locked field are all
 * refused. The one exception is the route's: a switch to another catalog template may bring that template's own palette
 * (B-036). Issues come in the order of `LOCKED_DESIGN_PATHS`.
 */
export function designLockIssues(stored: unknown, next: unknown): DesignLockIssue[] {
  const storedTemplate = field(stored, 'theme.templateId');
  const nextTemplate = field(next, 'theme.templateId');
  const switching = typeof nextTemplate === 'number' && nextTemplate !== storedTemplate;

  return LOCKED_DESIGN_PATHS.filter((path) => {
    const after = lockedValue(next, path);
    if (after === lockedValue(stored, path)) return false;
    const takesNewTemplatePalette =
      path === 'theme.paletteId' && switching && after !== undefined && after === templatePaletteId(nextTemplate as number);
    return !takesNewTemplatePalette;
  }).map((path) => ({ path, reason: DESIGN_LOCK_REASON }));
}

/** What the exception-style callers of the shared write path throw for a design refusal (`service.ts`). */
export class DesignLockError extends Error {
  constructor(readonly paths: LockedDesignPath[]) {
    super(`The template design is locked; only its content can change: ${paths.join(', ')}`);
    this.name = 'DesignLockError';
  }
}

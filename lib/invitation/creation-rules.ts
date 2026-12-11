import { isExcludedCategory } from '../catalog/discovery';
import type { Tier } from '../pricing';
import { referenceAndThemeRefusal } from './content-rules';
import type { DetailConfig } from './detail-config';
import type { MediaReferenceIssue } from './media-ownership';
import { creationEventType } from '../occasions/profile-form';
import { templateEventTypes } from './template-event-types';
import { storedThemeFields, type ThemeIssue } from './theme-entitlement';

/**
 * B-037 (D-055): the decision every draft creation makes before its row is written, in both content writers
 * (`create-next.ts` and `services/api/src/content/create.rs`), shared through `contracts/vectors/creation-rules.json`.
 * Pure: the writer supplies the template row it read (category, tier, the catalog id its defaults name) and the config the
 * facade prepared (`initialDraftConfig`).
 *
 * Order:
 * 0. The category (B.11, ADR-O22): a template of an excluded category, and a creation without a template on a form no
 *    active category resolves to, is refused first and alone with `category-excluded`; nothing else is judged.
 * 1. The creation itself: the event type is the template's (its catalog category through `resolveEventType`, or one of
 *    the six core types when there is no template), and the config's `theme.templateId` is the catalog id the template's
 *    own defaults name. That pins `config.theme.templateId` (a catalog id) to `invitations.template_id` (a row id, the
 *    price anchor of checkout, publishing and settlement) at birth, which B-036's switch rule (D-054) relies on.
 * 2. Then the content rules of an editor save, applied to the whole config as if every section were sent to an empty
 *    invitation at version 0 (B-035's `referenceAndThemeRefusal`): D-040's references (a new invitation owns no upload,
 *    so any invitation-scoped reference is refused) and the theme entitlement against the template's tier (B-041). The
 *    design lock of an editor save (step B.6) is not judged: a creation stores the template's design for the first time.
 */

export const CORE_EVENT_TYPES = ['wedding', 'birthday', 'aqiqah', 'tasyakuran', 'khitanan', 'corporate'] as const;

/**
 * B.11 (ADR-O22, D-091): the core event types an active category resolves to, in `CORE_EVENT_TYPES` order. They are the
 * only forms a new invitation may start on. `aqiqah` is reached only by the excluded `aqiqah-khitanan` and `khitanan` by
 * no category at all; both stay in `CORE_EVENT_TYPES` so that a stored invitation still resolves its form.
 */
export const ACTIVE_EVENT_TYPES: readonly string[] = CORE_EVENT_TYPES.filter((type) =>
  Object.entries(templateEventTypes).some(([category, resolved]) => resolved === type && !isExcludedCategory(category)),
);

/** A core event type that no active category resolves to. */
const isInactiveForm = (value: string) => (CORE_EVENT_TYPES as readonly string[]).includes(value) && !ACTIVE_EVENT_TYPES.includes(value);

/**
 * B.11 (ADR-O22): a template row's category that a new invitation may not start from. That is an excluded category
 * (`EXCLUDED_CATEGORIES` in `lib/catalog/discovery.ts`), or, for a row seeded before the catalog whose category is a
 * core event type, a form that no active category resolves to.
 */
export function isExcludedTemplateCategory(category: string): boolean {
  return isExcludedCategory(category) || (!Object.hasOwn(templateEventTypes, category) && isInactiveForm(category));
}

/**
 * B.11 (ADR-O22; `docs/build/contracts.md` §9): true when a new invitation may not start from this template category
 * or, without a template, on this event type (`aqiqah`, `khitanan`). The rule keys on the category, never on the form
 * several categories share: five active categories use `tasyakuran` (D-091). Anything else, such as an unknown category
 * or an unknown type, is left to the event-type rule of `creationDecision`.
 */
export function isCreationExcluded(templateCategory: string | null, eventType: string): boolean {
  return templateCategory === null ? isInactiveForm(eventType) : isExcludedTemplateCategory(templateCategory);
}

/**
 * E.2 (ADR-O18): the occasion id a creation stores beside its event type. It is the template row's category when that
 * is an active occasion of the registry, and null otherwise: a creation without a template, and a template row seeded
 * before the catalog whose category is a form name. Null means "derive the occasion from what is stored, as before the
 * step" to every reader (`occasionOfInvitation`). An excluded category never gets here: `creationDecision` refuses it.
 */
export function creationOccasionId(templateCategory: string | null): string | null {
  if (templateCategory === null || !Object.hasOwn(templateEventTypes, templateCategory)) return null;
  return isExcludedCategory(templateCategory) ? null : templateCategory;
}

export type CreationIssue = {
  path: 'eventType' | 'theme.templateId' | 'templateCategory';
  reason: 'event-type' | 'template-mismatch' | 'category-excluded';
};

export type CreationInput = {
  eventType: string;
  /** The template row's category (`templates.category`), or null for a creation without a template. */
  templateCategory: string | null;
  /** The catalog id the template row's defaults name (`default_config.theme.templateId`), null when they name none. */
  templateCatalogId: number | null;
  /** The template row's tier (`templates.is_premium`); Standard without a template. */
  templateTier: Tier;
  /** The whole config the creation stores. */
  config: unknown;
};

export type CreationRefusal =
  | { kind: 'creation'; issues: CreationIssue[] }
  | { kind: 'media'; issues: MediaReferenceIssue[] }
  | { kind: 'theme'; issues: ThemeIssue[] };

export type CreationDecision = CreationRefusal | { kind: 'write' };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** The top-level sections of a config, sorted: a creation sends every section it holds. */
export function creationSections(config: unknown): string[] {
  return isRecord(config) ? Object.keys(config).sort() : [];
}

/**
 * The catalog id a template row's stored defaults name (a positive safe integer), or null (a row seeded before the
 * catalog, or no defaults).
 */
export function catalogIdOfDefaults(defaultConfig: unknown): number | null {
  const theme = isRecord(defaultConfig) ? defaultConfig.theme : undefined;
  const id = isRecord(theme) ? theme.templateId : undefined;
  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function creationDecision(input: CreationInput, env: Record<string, string | undefined> = process.env): CreationDecision {
  // B.11 (ADR-O22): an excluded category refuses first and alone.
  if (isCreationExcluded(input.templateCategory, input.eventType)) {
    return { kind: 'creation', issues: [{ path: 'templateCategory', reason: 'category-excluded' }] };
  }
  const issues: CreationIssue[] = [];
  const expectedType = input.templateCategory === null ? null : creationEventType(input.templateCategory, env);
  const typeOk =
    input.templateCategory === null ? (CORE_EVENT_TYPES as readonly string[]).includes(input.eventType) : expectedType === input.eventType;
  if (!typeOk) issues.push({ path: 'eventType', reason: 'event-type' });
  if ((storedThemeFields(input.config).templateId ?? null) !== input.templateCatalogId) {
    issues.push({ path: 'theme.templateId', reason: 'template-mismatch' });
  }
  if (issues.length) return { kind: 'creation', issues };

  // A creation stores the template's design for the first time: there is no stored design to lock (step B.6).
  const refusal = referenceAndThemeRefusal(
    { invitationId: 0, eventType: input.eventType, storedConfig: {}, config: input.config, touchedSections: creationSections(input.config) },
    input.templateTier,
  );
  return refusal ?? { kind: 'write' };
}

/** Longest slug base a creation stores: room for a `-200` suffix inside `invitations.slug` (120). */
export const SLUG_BASE_MAX = 60;
const SLUG_BASE_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isSlugBase(value: string): boolean {
  return value.length <= SLUG_BASE_MAX && SLUG_BASE_PATTERN.test(value);
}

/** A slugified title cut to `SLUG_BASE_MAX` without a trailing hyphen; the fallback when nothing usable is left. */
export function boundedSlugBase(slug: string, fallback: string): string {
  const cut = slug.slice(0, SLUG_BASE_MAX).replace(/-+$/, '');
  return isSlugBase(cut) ? cut : fallback;
}

/** How far a creation counts before it gives up on numbered slugs (the rule of `slug.ts`'s `resolveUniqueSlug`). */
export const SLUG_SUFFIX_LIMIT = 200;

/**
 * The first free slug for `base`: `base`, then `base-2` … `base-200`, given the slugs already taken among `base` and
 * `base-<n>`. Null when all are taken; the writer then appends the time in base 36, as `resolveUniqueSlug` does.
 */
export function firstFreeSlug(base: string, taken: Iterable<string>, limit = SLUG_SUFFIX_LIMIT): string | null {
  const used = new Set(taken);
  if (!used.has(base)) return base;
  for (let suffix = 2; suffix <= limit; suffix += 1) {
    const candidate = `${base}-${suffix}`;
    if (!used.has(candidate)) return candidate;
  }
  return null;
}

/** 1–255 visible ASCII characters: the API's `Idempotency-Key` rule, so the same key works through either writer. */
export function isCreationKey(value: string): boolean {
  return value.length >= 1 && value.length <= 255 && /^[\x21-\x7e]+$/.test(value);
}

/** What the facade hands the selected writer. */
export type DraftCreateRequest = {
  /** The template row (`templates.id`, the price anchor), or null. */
  templateId: number | null;
  eventType: string;
  /** The slug before any numbered suffix (`isSlugBase`). */
  slugBase: string;
  config: DetailConfig;
  /** The creation's idempotency key (`isCreationKey`), or null for a creation without one. */
  creationKey: string | null;
};

/**
 * A writer's answer. `created`: the draft exists, `replayed` when an earlier creation with this owner and key made it.
 * `template-missing`: no template row with that id. `signin` / `unconfirmed`: as for content saves (B-035).
 */
export type DraftCreateOutcome =
  | { kind: 'created'; invitationId: number; slug: string; replayed: boolean }
  | CreationRefusal
  | { kind: 'template-missing' }
  | { kind: 'signin' }
  | { kind: 'unconfirmed' };

/** B.11: true when the facade or a writer refused the creation because its category is excluded. */
export function isCategoryExcludedRefusal(outcome: DraftCreateOutcome): boolean {
  return outcome.kind === 'creation' && outcome.issues.some((issue) => issue.reason === 'category-excluded');
}

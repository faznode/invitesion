import {
  getTemplateBySlug,
  invitationTemplates,
  templateCategories,
  templateStyleTagLabels,
  type InvitationTemplate,
  type TemplateCategory,
  type TemplateStyleTag,
} from '@/lib/invitation/templates';

/**
 * The category rule and the five browsing groups (ADR-O22; `docs/build/contracts.md` §9).
 *
 * A category is active or excluded; there is no hidden state. `EXCLUDED_CATEGORIES` is the one list every surface
 * reads: the global catalog, group and category pages, menus, counts and recommendations here, and the creation rule
 * (`lib/invitation/creation-rules.ts`), so a category cannot be excluded in one place and offered in another.
 *
 * Excluded is not deleted. An excluded category's templates stay in the registry and every stored invitation made from
 * one keeps opening, saving and answering on its guest link for its active period (ADR-O24). Nothing new starts from
 * one: no listing, no promotion, no public page (step B.12: its template pages and its event-type page answer not
 * found), and no new invitation, also not through a direct template link (step B.11).
 */

/** The owner's decision (ADR-O22, 2026-12-05). `syukuran` joined the first three on 2026-12-02. */
export const EXCLUDED_CATEGORIES = ['aqiqah-khitanan', 'tahlilan', 'holiday-gathering', 'syukuran'] as const satisfies readonly TemplateCategory[];

/**
 * @deprecated The list's name before ADR-O22 removed the hidden state. Kept for one reader only: the frozen research
 * archive's copy of the leak sweep (`invitation-research/_tools/safety/`), which is type-checked with the project, must
 * stay as it is and is removed by the owner by hand. Nothing in the product imports this name
 * (`tests/b11-excluded-categories.test.ts` pins that); it leaves with the archive.
 */
export const HIDDEN_CATEGORIES = EXCLUDED_CATEGORIES;

const excluded: ReadonlySet<string> = new Set(EXCLUDED_CATEGORIES);

/** True for one of the excluded categories. Takes any stored category value, not only a catalog id. */
export function isExcludedCategory(category: string): boolean {
  return excluded.has(category);
}

export function isDiscoverableCategory(category: TemplateCategory): boolean {
  return !excluded.has(category);
}

export function isDiscoverableTemplate(template: Pick<InvitationTemplate, 'category'>): boolean {
  return isDiscoverableCategory(template.category);
}

/**
 * The catalog template of an active category: nothing for an unknown slug and nothing for a template of an excluded
 * category, so every surface answers both the same way. The public template page reads it (B.12: an excluded category
 * has no public page) and so does every creation entry point (B.11, under the name below).
 */
export function activeTemplateBySlug(slug: string): InvitationTemplate | undefined {
  const template = getTemplateBySlug(slug);
  return template && !isExcludedCategory(template.category) ? template : undefined;
}

/**
 * The catalog template a new invitation may start from (B.11): the active template, so an entry point never reads or
 * writes a row for an unknown slug or for an excluded category. One rule with the public page: a template without a
 * page cannot be created from, and a template that cannot be created from has no page.
 */
export const creatableTemplateBySlug = activeTemplateBySlug;

export const discoverableCategories: readonly TemplateCategory[] = templateCategories.filter(isDiscoverableCategory);
export const discoverableTemplates: readonly InvitationTemplate[] = invitationTemplates.filter(isDiscoverableTemplate);

export type CatalogGroupId =
  | 'weddings'
  | 'birthdays'
  | 'family-private'
  | 'business-organizations'
  | 'community-entertainment';

/**
 * Owner-reviewable placements. These three categories have no single obvious group, so each is one editable line
 * rather than a position buried in a list.
 *
 * - reunion: alumni and class reunions are community gatherings (the previous menu also listed them under community).
 * - retirement: usually hosted by the workplace; the creation pipeline already treats it as a corporate event.
 * - gala: benefit dinners and fundraisers are staged, ticket-style evenings, closer to entertainment than to operations.
 */
export const CONFIGURABLE_PLACEMENTS = {
  reunion: 'community-entertainment',
  retirement: 'business-organizations',
  gala: 'community-entertainment',
} as const satisfies Partial<Record<TemplateCategory, CatalogGroupId>>;

type GroupDefinition = {
  id: CatalogGroupId;
  label: { en: string; id: string };
  categories: readonly TemplateCategory[];
};

const FIXED_PLACEMENTS: Record<CatalogGroupId, readonly TemplateCategory[]> = {
  weddings: ['wedding', 'anniversary', 'bridal-shower'],
  birthdays: ['birthday'],
  'family-private': ['baby-shower', 'gender-reveal', 'graduation'],
  'business-organizations': [
    'corporate',
    'product-launch',
    'conference',
    'tradeshow',
    'sales-kickoff',
    'workshop',
    'networking',
    'team-building',
    'investor-meeting',
    'client-vip',
    'employee-appreciation',
  ],
  'community-entertainment': ['community-event', 'shows'],
};

const GROUP_LABELS: Record<CatalogGroupId, { en: string; id: string }> = {
  weddings: { en: 'Weddings', id: 'Pernikahan' },
  birthdays: { en: 'Birthdays', id: 'Ulang Tahun' },
  'family-private': { en: 'Family & Private Events', id: 'Keluarga & Acara Pribadi' },
  'business-organizations': { en: 'Business & Organizations', id: 'Bisnis & Organisasi' },
  'community-entertainment': { en: 'Community & Entertainment', id: 'Komunitas & Hiburan' },
};

const GROUP_ORDER: readonly CatalogGroupId[] = [
  'weddings',
  'birthdays',
  'family-private',
  'business-organizations',
  'community-entertainment',
];

function configuredCategories(group: CatalogGroupId): TemplateCategory[] {
  return (Object.entries(CONFIGURABLE_PLACEMENTS) as [TemplateCategory, CatalogGroupId][])
    .filter(([, placedIn]) => placedIn === group)
    .map(([category]) => category);
}

/** The five groups after "All", in menu order. */
export const CATALOG_GROUPS: readonly GroupDefinition[] = GROUP_ORDER.map((id) => ({
  id,
  label: GROUP_LABELS[id],
  categories: [...FIXED_PLACEMENTS[id], ...configuredCategories(id)].filter(isDiscoverableCategory),
}));

export const ALL_GROUP_LABEL = { en: 'All', id: 'Semua' } as const;

const groupByCategory = new Map<TemplateCategory, CatalogGroupId>(
  CATALOG_GROUPS.flatMap((group) => group.categories.map((category) => [category, group.id] as const)),
);

export function isCatalogGroupId(value: string): value is CatalogGroupId {
  return (GROUP_ORDER as readonly string[]).includes(value);
}

export function catalogGroup(id: CatalogGroupId): GroupDefinition {
  return CATALOG_GROUPS.find((group) => group.id === id)!;
}

/** Null for an excluded category: it belongs to no browsing group. */
export function groupOfCategory(category: TemplateCategory): CatalogGroupId | null {
  return groupByCategory.get(category) ?? null;
}

export type CatalogFilters = {
  group: CatalogGroupId | 'all';
  category: TemplateCategory | 'all';
  style: TemplateStyleTag | 'all';
};

export const NO_FILTERS: CatalogFilters = { group: 'all', category: 'all', style: 'all' };

type QuerySource = { get(name: string): string | null };

/**
 * Reads filters from a URL. Anything unknown, excluded or inconsistent falls back to "all" instead of an empty page, so a
 * mistyped or outdated shared link still shows a catalog.
 */
export function parseCatalogFilters(query: QuerySource): CatalogFilters {
  const rawGroup = query.get('group') ?? '';
  const rawCategory = query.get('category') ?? '';
  const rawStyle = query.get('style') ?? '';

  const group: CatalogFilters['group'] = isCatalogGroupId(rawGroup) ? rawGroup : 'all';

  const knownCategory = (discoverableCategories as readonly string[]).includes(rawCategory)
    ? (rawCategory as TemplateCategory)
    : null;
  const category: CatalogFilters['category'] =
    knownCategory && (group === 'all' || groupOfCategory(knownCategory) === group) ? knownCategory : 'all';

  const style: CatalogFilters['style'] = rawStyle in templateStyleTagLabels ? (rawStyle as TemplateStyleTag) : 'all';

  return { group, category, style };
}

/** The shareable URL for a filter state; "all" values are left out so the plain catalog URL stays canonical. */
export function catalogHref(filters: Partial<CatalogFilters>, base = '/templates'): string {
  const params = new URLSearchParams();
  if (filters.group && filters.group !== 'all') params.set('group', filters.group);
  if (filters.category && filters.category !== 'all') params.set('category', filters.category);
  if (filters.style && filters.style !== 'all') params.set('style', filters.style);
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}

export function categoriesForGroup(group: CatalogFilters['group']): readonly TemplateCategory[] {
  return group === 'all' ? discoverableCategories : catalogGroup(group).categories;
}

export function filterCatalog(filters: CatalogFilters): InvitationTemplate[] {
  const allowed = new Set(categoriesForGroup(filters.group));
  return discoverableTemplates.filter(
    (template) =>
      allowed.has(template.category) &&
      (filters.category === 'all' || template.category === filters.category) &&
      (filters.style === 'all' || template.styleTags.includes(filters.style)),
  );
}

/**
 * RSVP-first templates: designs whose layout leads with the reply card because the host's first question is "how many
 * are coming?" (a reunion, a mixer, a workshop with limited seats, a brunch, a kids' party headcount). Membership is this
 * explicit, owner-reviewable list; generic RSVP support, which every template has, does not add a template here.
 */
export const RSVP_FIRST_TEMPLATES = [
  'retro-reunion',
  'after-hours-mixer',
  'atelier',
  'offsite-escape',
  'blush-brunch',
  'confetti-pop',
  'keynote',
  'grand-opening',
] as const;

const rsvpFirst: ReadonlySet<string> = new Set(RSVP_FIRST_TEMPLATES);

/** Eligible RSVP-first templates, in catalog order. An excluded category never appears, whatever this list names. */
export function rsvpFirstTemplates(): InvitationTemplate[] {
  return discoverableTemplates.filter((template) => rsvpFirst.has(template.slug));
}

/** Template counts per group, with "all" counting every eligible template once. */
export function catalogGroupCounts(): Record<CatalogGroupId | 'all', number> {
  const counts = { all: discoverableTemplates.length } as Record<CatalogGroupId | 'all', number>;
  for (const group of CATALOG_GROUPS) {
    counts[group.id] = filterCatalog({ ...NO_FILTERS, group: group.id }).length;
  }
  return counts;
}

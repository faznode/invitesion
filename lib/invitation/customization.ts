import { RENDER_CAPABILITIES, type ContentSection, type SectionCapability } from './content-contract';
import { LOCKED_DESIGN_PATHS } from './design-lock';
import { TEMPLATE_OWNED_KEYS } from './template-defaults';

/**
 * What a host may change and what a design fixes (the owner, 2026-12-09; ADR-O31).
 *
 * The owner's rule: a design is fully customizable in its content, every text and every image a guest sees; the design
 * itself stays as made, its own image assets and its supporting elements (layout, typography, colours). The designs in
 * the catalog today are mocks. ADR-O46 permits only explicit choices from a future package's asset bank; those are
 * references checked in asset-bank.ts, not permission to write arbitrary fonts, layout, scripts or image URLs.
 *
 * It is not a second register. Content is what the render map says a guest page shows (`content-contract.ts`); the fixed
 * design is the design lock's paths (`design-lock.ts`) and the keys a design keeps for itself (`template-defaults.ts`).
 * `tests/customization-contract.test.ts` holds the editor and every catalog design to it.
 */

/** The images a host supplies, as section-qualified paths. Each has an upload on the host's screens. */
export const HOST_IMAGE_PATHS = [
  'theme.cover.imageUrl',
  'couple.bride.photoUrl',
  'couple.groom.photoUrl',
  'birthdayPerson.photoUrl',
  'ceremonyProfile.photoUrl',
  'corporateProfile.logoUrl',
  'gift.qrisImageUrl',
  // The gallery's photos are uploads the invitation owns; a guest page shows the photos, never their ids.
  'gallery.assetIds',
] as const;

/**
 * Content a guest page reads that the host's screens do not offer, each with its reason. A field leaves this list in
 * the change that gives it an input. A text or an image never belongs here: that is the rule this module states.
 */
export const NOT_OFFERED_TO_HOST: Readonly<Record<string, string>> = {
  'settings.occasion': 'chosen when the invitation is created (`occasion.ts`); it selects labels and is no text of its own',
};

/**
 * The owner's own examples of "every text" (2026-12-09, the twenty-eighth session): "editable name, date, location etc
 * that part of customable invitation in general". Each kind lists the content fields that carry it, across every kind
 * of event. The answer also settled what is NOT meant: the guest page's own words, its headings and button labels
 * (`guest-copy.ts`), are the product's words and no host screen offers them (D-113, item 6).
 */
export const OWNER_NAMED_CONTENT = {
  name: [
    'couple.bride.fullName',
    'couple.groom.fullName',
    'birthdayPerson.fullName',
    'ceremonyProfile.honoureeName',
    'corporateProfile.organizationName',
    'corporateProfile.eventName',
  ],
  date: ['events.startAt', 'events.endAt', 'ceremonyProfile.birthDate', 'ceremonyProfile.circumcisionDate', 'rsvp.deadline', 'story.date'],
  location: ['events.venueName', 'events.address', 'events.mapUrl', 'ceremonyProfile.birthPlace'],
} as const;

/** What a design fixes: the paths of the design lock, and the keys a design keeps for itself. */
export const FIXED_DESIGN = { paths: LOCKED_DESIGN_PATHS, templateKeys: TEMPLATE_OWNED_KEYS } as const;

const FIXED_PATHS: ReadonlySet<string> = new Set<string>(LOCKED_DESIGN_PATHS);
const IMAGE_PATHS: ReadonlySet<string> = new Set<string>(HOST_IMAGE_PATHS);

export type HostContentField = {
  section: ContentSection;
  /** The path inside the section, as the render map writes it. */
  path: string;
  /** `section.path`. */
  key: string;
  kind: 'image' | 'content';
};

/**
 * Every field a guest page shows that is content, and so the host's to change: the render map without the fixed design,
 * plus the images a guest page shows through a field it never prints (the gallery's photos).
 */
export function hostContentFields(): HostContentField[] {
  const fields: Omit<HostContentField, 'kind'>[] = (Object.keys(RENDER_CAPABILITIES) as ContentSection[]).flatMap((section) =>
    RENDER_CAPABILITIES[section].rendered.map((path: string) => ({ section, path, key: `${section}.${path}` })),
  );
  for (const key of HOST_IMAGE_PATHS) {
    if (fields.some((field) => field.key === key)) continue;
    const [section, ...rest] = key.split('.');
    fields.push({ section: section as ContentSection, path: rest.join('.'), key });
  }
  return fields
    .filter(({ key }) => !FIXED_PATHS.has(key))
    .map((field) => ({ ...field, kind: IMAGE_PATHS.has(field.key) ? ('image' as const) : ('content' as const) }));
}

export type PresetLeaf = {
  /** Where the value sits in the preset, with list positions: `gift.accounts[0].label`. */
  path: string;
  value: unknown;
  /** `content`: the host's to change. `design`: the design's own fixed value. `unknown`: neither, which a design may not carry. */
  role: 'content' | 'design' | 'unknown';
};

function roleOf(section: string, names: string[]): PresetLeaf['role'] {
  if (FIXED_PATHS.has(`${section}.${names.join('.')}`)) return 'design';
  const capability: SectionCapability | undefined = (RENDER_CAPABILITIES as Record<string, SectionCapability>)[section];
  if (!capability) return 'unknown';
  const known = [...capability.rendered, ...capability.storedOnly, ...(capability.hostOnly ?? [])];
  // A whole section's worth of host tools, or the section's own value (an empty list of events, the schema's version).
  if (known.includes('*') || names.length === 0) return 'content';
  // The render map names a field by its path inside the section, and a list's item by the item's own field name.
  return names.some((_, from) => known.includes(names.slice(from).join('.'))) ? 'content' : 'unknown';
}

/**
 * Every value a design's preset starts an invitation with, each with what it is. A preset may carry content, which the
 * host rewrites afterwards, and the design's own fixed values; it may carry nothing else.
 */
export function presetLeaves(preset: unknown): PresetLeaf[] {
  const leaves: PresetLeaf[] = [];
  const visit = (section: string, names: string[], value: unknown, path: string): void => {
    if (Array.isArray(value) && value.some((item) => item !== null && typeof item === 'object')) {
      value.forEach((item, index) => visit(section, names, item, `${path}[${index}]`));
    } else if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      for (const [name, inner] of Object.entries(value)) visit(section, [...names, name], inner, `${path}.${name}`);
    } else {
      leaves.push({ path, value, role: roleOf(section, names) });
    }
  };
  if (preset !== null && typeof preset === 'object' && !Array.isArray(preset)) {
    for (const [section, value] of Object.entries(preset)) visit(section, [], value, section);
  }
  return leaves;
}

/**
 * The occasion registry (step B.1; D-080, proposed; `docs/build/contracts.md` §9; `docs/build/category-crosswalk.md`).
 *
 * One entry per occasion: why people gather. Every list that used to say the same thing by hand is computed from this
 * file and keeps its exported name where it lived, so no reader changed:
 *   - the 27 category ids, their labels and their order     `lib/invitation/templates.ts`
 *   - category → form                                       `lib/invitation/template-event-types.ts`
 *   - the excluded set, the five groups and their menus     `lib/catalog/discovery.ts`
 *   - event-type address → category                         `app/marketing-registry.ts`
 * A category can therefore not be active in one list and excluded, unplaced or without an address in another (LK-30,
 * AR-49). Changing the launch list is one entry here.
 *
 * This file is data and imports nothing, so every layer can read it.
 *
 * What is not an occasion gets no entry (ADR-O15, D-100): a product feature (RSVP, check-in), an event format (virtual,
 * several sessions), a template style, an audience or an industry.
 */

/** The five browsing groups after "All", in menu order. */
export const OCCASION_GROUPS = [
  { id: 'weddings', label: { en: 'Weddings', id: 'Pernikahan' } },
  { id: 'birthdays', label: { en: 'Birthdays', id: 'Ulang Tahun' } },
  { id: 'family-private', label: { en: 'Family & Private Events', id: 'Keluarga & Acara Pribadi' } },
  { id: 'business-organizations', label: { en: 'Business & Organizations', id: 'Bisnis & Organisasi' } },
  { id: 'community-entertainment', label: { en: 'Community & Entertainment', id: 'Komunitas & Hiburan' } },
] as const;

export type OccasionGroupId = (typeof OCCASION_GROUPS)[number]['id'];

/**
 * The six forms the creation pipeline, the publish rules and the design agent understand. A form is shared: `tasyakuran`
 * serves several active occasions, which is why every category rule keys on the occasion and never on its form (D-091).
 * No occasion uses `khitanan` today; a template row seeded before the catalog can still carry it.
 */
export const OCCASION_PROFILES = ['wedding', 'birthday', 'aqiqah', 'tasyakuran', 'khitanan', 'corporate'] as const;

export type OccasionProfile = (typeof OCCASION_PROFILES)[number];

type OccasionShape = {
  /** The category id stored on templates and invitations. Never rename one: stored records carry it. */
  readonly id: string;
  /** Active or excluded; there is no third state (ADR-O22). Excluded is not deleted: stored invitations keep working. */
  readonly status: 'active' | 'excluded';
  /** The browsing group of an active occasion. An excluded occasion is in none. */
  readonly group: OccasionGroupId | null;
  /**
   * Its place, from 1, in the one list it is named in: its group's menu when active, the owner's list of excluded
   * categories (ADR-O22) when excluded. The order of the entries below is a third order, the catalog's, and is kept too.
   */
  readonly position: number;
  /** True where no single group is obvious, so the placement is the owner's to review. Moving one is the `group` line. */
  readonly reviewable: boolean;
  /**
   * The form it is created and edited with today. Step E.1 replaces this by one of five profiles held as data, each
   * with its fields and module defaults; until then an occasion has no defaults of its own to hold here.
   */
  readonly profile: OccasionProfile;
  readonly labels: { readonly id: string; readonly en: string };
  /**
   * Its canonical addresses, one per kind of page. `eventType` is the address under `/event-types`: a page for an
   * active occasion, and for an excluded one the address that must answer not found (step B.12).
   */
  readonly pages: { readonly eventType: string };
  /**
   * Other names people and other products use for it. Each resolves to this occasion and builds no page of its own;
   * an excluded occasion has none. An alias never widens the list of occasions.
   */
  readonly aliases: readonly string[];
};

const occasions = [
  {
    id: 'wedding', status: 'active', group: 'weddings', position: 1, reviewable: false, profile: 'wedding',
    labels: { id: 'Pernikahan', en: 'Wedding' }, pages: { eventType: 'weddings' }, aliases: ['engagement', 'lamaran'],
  },
  {
    // `wedding-anniversaries` holds the hand-written text; `anniversary-parties` named the same occasion twice (AR-49).
    id: 'anniversary', status: 'active', group: 'weddings', position: 2, reviewable: false, profile: 'tasyakuran',
    labels: { id: 'Anniversary', en: 'Anniversary' }, pages: { eventType: 'wedding-anniversaries' }, aliases: ['anniversary-parties'],
  },
  {
    id: 'bridal-shower', status: 'active', group: 'weddings', position: 3, reviewable: false, profile: 'wedding',
    labels: { id: 'Bridal shower', en: 'Bridal shower' }, pages: { eventType: 'bridal-showers' }, aliases: [],
  },
  {
    id: 'birthday', status: 'active', group: 'birthdays', position: 1, reviewable: false, profile: 'birthday',
    labels: { id: 'Ulang tahun', en: 'Birthday' }, pages: { eventType: 'birthdays' }, aliases: [],
  },
  {
    id: 'aqiqah-khitanan', status: 'excluded', group: null, position: 1, reviewable: false, profile: 'aqiqah',
    labels: { id: 'Aqiqah & Khitanan', en: 'Aqiqah & Khitanan' }, pages: { eventType: 'aqiqah-and-khitanan' }, aliases: [],
  },
  {
    id: 'syukuran', status: 'excluded', group: null, position: 4, reviewable: false, profile: 'tasyakuran',
    labels: { id: 'Syukuran', en: 'Thanksgiving' }, pages: { eventType: 'syukuran' }, aliases: [],
  },
  {
    id: 'baby-shower', status: 'active', group: 'family-private', position: 1, reviewable: false, profile: 'tasyakuran',
    labels: { id: 'Baby shower', en: 'Baby shower' }, pages: { eventType: 'baby-showers' }, aliases: [],
  },
  {
    id: 'graduation', status: 'active', group: 'family-private', position: 3, reviewable: false, profile: 'tasyakuran',
    labels: { id: 'Wisuda', en: 'Graduation' }, pages: { eventType: 'graduations' }, aliases: [],
  },
  {
    // Alumni and class reunions are community gatherings (the earlier menu also listed them under community).
    id: 'reunion', status: 'active', group: 'community-entertainment', position: 3, reviewable: true, profile: 'corporate',
    labels: { id: 'Reuni', en: 'Reunion' }, pages: { eventType: 'reunions' }, aliases: [],
  },
  {
    id: 'holiday-gathering', status: 'excluded', group: null, position: 3, reviewable: false, profile: 'tasyakuran',
    labels: { id: 'Hari raya', en: 'Holiday' }, pages: { eventType: 'holiday-gatherings' }, aliases: [],
  },
  {
    // The page table had no address for this active category (AR-49). Its page is the existing one the crosswalk lists
    // first under `corporate`: no new page and no new text.
    id: 'corporate', status: 'active', group: 'business-organizations', position: 1, reviewable: false, profile: 'corporate',
    labels: { id: 'Korporat', en: 'Corporate' }, pages: { eventType: 'internal-meetings-and-trainings' }, aliases: [],
  },
  {
    id: 'gender-reveal', status: 'active', group: 'family-private', position: 2, reviewable: false, profile: 'tasyakuran',
    labels: { id: 'Gender reveal', en: 'Gender reveal' }, pages: { eventType: 'gender-reveals' }, aliases: [],
  },
  {
    id: 'tahlilan', status: 'excluded', group: null, position: 2, reviewable: false, profile: 'tasyakuran',
    labels: { id: 'Tahlilan & Doa', en: 'Memorial' }, pages: { eventType: 'celebrations-of-life' }, aliases: [],
  },
  {
    // Usually hosted by the workplace; the creation pipeline already treats it as a corporate event.
    id: 'retirement', status: 'active', group: 'business-organizations', position: 12, reviewable: true, profile: 'corporate',
    labels: { id: 'Purnabakti', en: 'Retirement' }, pages: { eventType: 'retirement-parties' }, aliases: [],
  },
  {
    id: 'product-launch', status: 'active', group: 'business-organizations', position: 2, reviewable: false, profile: 'corporate',
    labels: { id: 'Launching & Brand', en: 'Launch' }, pages: { eventType: 'product-launches' },
    aliases: ['brand-activations', 'field-marketing', 'brand-activation'],
  },
  {
    id: 'conference', status: 'active', group: 'business-organizations', position: 3, reviewable: false, profile: 'corporate',
    labels: { id: 'Konferensi & Summit', en: 'Conference' }, pages: { eventType: 'conferences' },
    aliases: ['summits-and-forums', 'summit', 'seminar', 'webinar'],
  },
  {
    id: 'tradeshow', status: 'active', group: 'business-organizations', position: 4, reviewable: false, profile: 'corporate',
    labels: { id: 'Pameran & Expo', en: 'Tradeshow' }, pages: { eventType: 'tradeshows-and-expos' }, aliases: [],
  },
  {
    id: 'sales-kickoff', status: 'active', group: 'business-organizations', position: 5, reviewable: false, profile: 'corporate',
    labels: { id: 'Sales Kickoff', en: 'Sales kickoff' }, pages: { eventType: 'sales-kickoffs' }, aliases: [],
  },
  {
    id: 'workshop', status: 'active', group: 'business-organizations', position: 6, reviewable: false, profile: 'corporate',
    labels: { id: 'Workshop & Training', en: 'Workshop' }, pages: { eventType: 'workshops-and-classes' }, aliases: ['class'],
  },
  {
    id: 'networking', status: 'active', group: 'business-organizations', position: 7, reviewable: false, profile: 'corporate',
    labels: { id: 'Networking', en: 'Networking' }, pages: { eventType: 'networking-events' }, aliases: ['mixer'],
  },
  {
    id: 'team-building', status: 'active', group: 'business-organizations', position: 8, reviewable: false, profile: 'corporate',
    labels: { id: 'Team Building', en: 'Team building' }, pages: { eventType: 'team-building-and-offsites' }, aliases: ['retreat', 'offsite'],
  },
  {
    id: 'investor-meeting', status: 'active', group: 'business-organizations', position: 9, reviewable: false, profile: 'corporate',
    labels: { id: 'Investor & RUPS', en: 'Investor' }, pages: { eventType: 'investor-and-shareholder' }, aliases: ['rups'],
  },
  {
    // Benefit dinners and fundraisers are staged, ticket-style evenings: closer to entertainment than to operations.
    id: 'gala', status: 'active', group: 'community-entertainment', position: 4, reviewable: true, profile: 'corporate',
    labels: { id: 'Gala & Fundraising', en: 'Gala' }, pages: { eventType: 'galas-and-benefit-dinners' }, aliases: [],
  },
  {
    id: 'client-vip', status: 'active', group: 'business-organizations', position: 10, reviewable: false, profile: 'corporate',
    labels: { id: 'Klien & VIP', en: 'Client & VIP' }, pages: { eventType: 'client-and-vip-events' }, aliases: ['customer-appreciation'],
  },
  {
    id: 'employee-appreciation', status: 'active', group: 'business-organizations', position: 11, reviewable: false, profile: 'corporate',
    labels: { id: 'Apresiasi Karyawan', en: 'Employee' }, pages: { eventType: 'employee-appreciation' }, aliases: [],
  },
  {
    id: 'shows', status: 'active', group: 'community-entertainment', position: 2, reviewable: false, profile: 'corporate',
    labels: { id: 'Pertunjukan', en: 'Shows' }, pages: { eventType: 'shows-and-performances' }, aliases: [],
  },
  {
    id: 'community-event', status: 'active', group: 'community-entertainment', position: 1, reviewable: false, profile: 'tasyakuran',
    labels: { id: 'Komunitas', en: 'Community' }, pages: { eventType: 'community-events' }, aliases: ['donor-stewardship'],
  },
] as const satisfies readonly OccasionShape[];

export type OccasionId = (typeof occasions)[number]['id'];

export type Occasion = Omit<OccasionShape, 'id'> & { readonly id: OccasionId };

/** Every occasion, in the catalog's order. */
export const OCCASIONS: readonly Occasion[] = occasions;

const byPosition = (a: Occasion, b: Occasion) => a.position - b.position;

/** The active occasions of a group, in its menu's order. */
export function occasionsInGroup(group: OccasionGroupId): readonly Occasion[] {
  return OCCASIONS.filter((occasion) => occasion.status === 'active' && occasion.group === group).sort(byPosition);
}

/** The excluded occasions, in the order of the owner's list (ADR-O22). */
export function excludedOccasions(): readonly Occasion[] {
  return OCCASIONS.filter((occasion) => occasion.status === 'excluded').sort(byPosition);
}

const activeByName = new Map<string, Occasion>(
  OCCASIONS.filter((occasion) => occasion.status === 'active').flatMap((occasion) =>
    [occasion.id, occasion.pages.eventType, ...occasion.aliases].map((name) => [name, occasion] as const),
  ),
);

/**
 * The active occasion a name leads to: its id, its event-type address or one of its aliases, whatever the case and the
 * outer spaces. Nothing for any other name, and nothing for an excluded occasion by any of its names: a search box, a
 * filter or a link built on this can therefore not surface one.
 */
export function activeOccasionFor(name: string): Occasion | undefined {
  return activeByName.get(name.trim().toLowerCase());
}

import type { InvitationTemplate, TemplateCategory } from '@/lib/invitation/templates';
import { catalogGroup, filterCatalog, NO_FILTERS, rsvpFirstTemplates, type CatalogGroupId } from './discovery';

/**
 * Worlds: each publicly browsable category's own landing page, catalog and flagship guest moment.
 *
 * A world's membership always comes from the shared discovery layer (`filterCatalog` for the five groups, the explicit
 * RSVP-first list for /rsvp), so a hidden category can never surface here. The presentation (composition, tint, cover
 * photograph, motion) is the world's own and lives in `components/worlds/`.
 */

export type WorldId = CatalogGroupId | 'rsvp';
export type WorldTint = 'blush' | 'butter' | 'mint' | 'sky' | 'peach' | 'janur';

export type World = {
  id: WorldId;
  path: `/${string}`;
  /** Menu and heading label. */
  label: string;
  /** Short label for chips. */
  short: string;
  tint: WorldTint;
  cover: string;
  coverAlt: string;
  /** One line for menus and the homepage switcher. */
  blurb: string;
};

export const WORLDS: readonly World[] = [
  {
    id: 'weddings',
    path: '/weddings',
    label: 'Weddings',
    short: 'Wedding',
    tint: 'blush',
    cover: '/site/covers/wedding.webp',
    coverAlt: 'A bride and groom holding a bouquet of jasmine and blush roses',
    blurb: 'Ceremonies, receptions, anniversaries and showers',
  },
  {
    id: 'birthdays',
    path: '/birthdays',
    label: 'Birthdays',
    short: 'Birthday',
    tint: 'peach',
    cover: '/site/covers/birthday.webp',
    coverAlt: 'A pastel birthday cake with lit candles and sprinkles',
    blurb: 'First candles to sweet seventeen',
  },
  {
    id: 'family-private',
    path: '/family',
    label: 'Family & private',
    short: 'Family',
    tint: 'mint',
    cover: '/site/covers/family.webp',
    coverAlt: 'Three generations of a family laughing around a dinner table',
    blurb: 'Baby showers, gender reveals and graduations',
  },
  {
    id: 'business-organizations',
    path: '/business',
    label: 'Business & organisations',
    short: 'Business',
    tint: 'sky',
    cover: '/site/covers/conference.webp',
    coverAlt: 'Name badges laid out on a conference registration table',
    blurb: 'Launches, conferences, kickoffs and client nights',
  },
  {
    id: 'community-entertainment',
    path: '/community',
    label: 'Community & shows',
    short: 'Community',
    tint: 'butter',
    cover: '/site/covers/festival.webp',
    coverAlt: 'String lights over a neighbourhood festival at dusk',
    blurb: 'Festivals, reunions, galas and shows',
  },
  {
    id: 'rsvp',
    path: '/rsvp',
    label: 'RSVP & guest list',
    short: 'RSVP',
    tint: 'janur',
    cover: '/site/covers/reunion.webp',
    coverAlt: 'Old friends laughing around a café table',
    blurb: 'When the question is who’s coming',
  },
] as const;

/** What people browse by. RSVP comes with every invitation, so /rsvp is a feature page and stays out of occasion menus. */
export const OCCASION_WORLDS: readonly World[] = WORLDS.filter((entry) => entry.id !== 'rsvp');

export function world(id: WorldId): World {
  return WORLDS.find((entry) => entry.id === id)!;
}

export function worldTemplates(id: WorldId): InvitationTemplate[] {
  return id === 'rsvp' ? rsvpFirstTemplates() : filterCatalog({ ...NO_FILTERS, group: id });
}

/** The categories a world's catalog can be narrowed to (empty for /rsvp, which crosses groups by design). */
export function worldCategories(id: WorldId): readonly TemplateCategory[] {
  return id === 'rsvp' ? [] : catalogGroup(id).categories;
}

export const TINT_CLASS: Record<WorldTint, string> = {
  blush: 'bg-blush',
  butter: 'bg-butter',
  mint: 'bg-mint',
  sky: 'bg-sky',
  peach: 'bg-peach',
  janur: 'bg-janur',
};

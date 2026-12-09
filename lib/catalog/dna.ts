import { templateCategoryLabels, type TemplateCategory } from '@/lib/invitation/templates';
import { OCCASION_WORLDS, WORLDS, worldCategories, worldTemplates, type World, type WorldId } from './worlds';

/**
 * Category DNA: what each occasion *is*, and every visual and verbal decision that follows from it.
 *
 * A wedding is ceremonial, a birthday is festive, a launch night is professional. That register decides the page's
 * ground and ink, the shape of its corners, how fast things move, which object greets the visitor in 3D and how the
 * copy sounds. The platform chrome (header, footer, body text) stays one voice; each occasion speaks in its own.
 *
 * Growing the catalogue:
 * - A new **subcategory** inside an existing family is a `TemplateCategory` placed in its group in `discovery.ts`. It
 *   inherits the family's DNA automatically and appears in that world's catalog, the occasions menu and the homepage
 *   index. Give it a one-line note in `CATEGORY_NOTES` so menus can describe it.
 * - A new **family** is a group in `discovery.ts`, a `World` in `worlds.ts` and an entry here. `WORLD_DNA` is typed as a
 *   complete record, so the build fails until the new family has its DNA.
 *
 * Membership never lives here: which templates and categories are public is decided by `discovery.ts` alone, so a
 * hidden category can not surface through a menu built from this file.
 */

/** The nature of the occasion. Six registers cover every family today; a new one needs a reason, not a mood. */
export type Register = 'ceremonial' | 'festive' | 'tender' | 'professional' | 'communal' | 'practical';

export const REGISTER_LABEL: Record<Register, string> = {
  ceremonial: 'Ceremonial',
  festive: 'Festive',
  tender: 'Tender',
  professional: 'Professional',
  communal: 'Communal',
  practical: 'Practical',
};

/**
 * The page's colours. `ink` and `inkSoft` are text colours and must read at 4.5:1 on both `ground` and `field`;
 * `accent` is for objects, highlights and fills, never for running text; `onAccent` is the text set on an accent fill.
 *
 * `hero` is the occasion at full strength: the field of its first screen, its homepage tile and its closing band, rich
 * enough to read as a colour rather than a tint, with text colours of its own. A `dark` hero takes light ink, and so
 * does the header while it sits on that field.
 */
export type DnaPalette = {
  ground: string;
  field: string;
  ink: string;
  inkSoft: string;
  accent: string;
  onAccent: string;
  hero: { ground: string; ink: string; inkSoft: string; dark: boolean };
  /** Colours the world's 3D object is made of, in the order its scene uses them. */
  objects: readonly string[];
};

/**
 * The living layer behind a world's first screen (`components/ambient/`): a procedural scene drawn in code, one per
 * world, never shared. `colors` are in the order the scene documents (see each painter's header).
 */
export type AmbientScene = 'bloom' | 'party' | 'grove' | 'ribbons' | 'lanterns' | 'planes';
export type DnaAmbient = { scene: AmbientScene; colors: readonly string[] };

/** Corner and edge language, mapped to radius tokens by the world frame (`frame.module.css`). */
export type DnaShape = 'arch' | 'bubble' | 'pebble' | 'square' | 'ticket' | 'card';

/** Motion personality, mapped to a duration multiplier and an easing curve by the world frame. */
export type DnaTempo = 'slow' | 'bouncy' | 'calm' | 'crisp' | 'lively' | 'snappy';

/** The world's object in 3D (`components/three/scenes/`). Every world has its own; none is reused. */
export type DnaMotif = 'rings' | 'balloons' | 'mobile' | 'seats' | 'festoon' | 'stamp';

/** How the occasion's display type is set, for HTML heads and for the cards drawn in 3D. */
export type DnaFace = { family: 'cormorant' | 'fredoka' | 'fraunces' | 'jakarta' | 'bricolage'; weight: number; style: 'normal' | 'italic' };

export type WorldDna = {
  register: Register;
  /** One sentence about the feel, the way a person would describe it. Used by menus and the homepage index. */
  mood: string;
  palette: DnaPalette;
  ambient: DnaAmbient;
  shape: DnaShape;
  tempo: DnaTempo;
  motif: DnaMotif;
  face: DnaFace;
  /** A made-up invitation in this world's voice, for previews. Every name, date and place is invented. */
  sample: { eyebrow: string; names: string; date: string; place: string };
};

export const WORLD_DNA = {
  weddings: {
    register: 'ceremonial',
    mood: 'Quiet, symmetrical and a little formal, like a card you keep in a drawer for years.',
    // Merah marun and melati: the wine of a Javanese pelaminan, jasmine strings, blush roses and a little gold.
    palette: {
      ground: '#f8e7e0',
      field: '#f0d3c8',
      ink: '#2c1118',
      inkSoft: '#5f3a42',
      accent: '#d4a24c',
      onAccent: '#2c1118',
      hero: { ground: '#5a1b2d', ink: '#fff3ea', inkSoft: '#f0cfc4', dark: true },
      objects: ['#e2b872', '#e8b4a0', '#f6f1ea'],
    },
    // blush, rose, ivory, wine, gold, leaf, deep leaf, jasmine
    ambient: { scene: 'bloom', colors: ['#f6bcb3', '#e46f88', '#fff3e8', '#b8324f', '#e9c06a', '#8fae7e', '#4f7049', '#fffaf3'] },
    shape: 'arch',
    tempo: 'slow',
    motif: 'rings',
    face: { family: 'cormorant', weight: 600, style: 'italic' },
    sample: { eyebrow: 'The wedding of', names: 'Sari & Raka', date: 'Saturday 12 June 2027', place: 'Bandung' },
  },
  birthdays: {
    register: 'festive',
    mood: 'Loud colour, round letters and something to pop on the way in.',
    // A tangerine party table, with balloons in every colour that is not the table.
    palette: {
      ground: '#ffe4d4',
      field: '#ffcfb5',
      ink: '#2a1006',
      inkSoft: '#6a3016',
      accent: '#ff5b36',
      onAccent: '#2a1006',
      hero: { ground: '#ff7a4d', ink: '#2a1006', inkSoft: '#4a1f0d', dark: false },
      objects: ['#ffd23f', '#2ec4a6', '#5aa9ff', '#ff9ec4', '#fff6ea'],
    },
    // sunshine, teal, sky, bubblegum, cream, navy
    ambient: { scene: 'party', colors: ['#ffd23f', '#2ec4a6', '#5aa9ff', '#ff9ec4', '#fff6ea', '#1f2f7a'] },
    shape: 'bubble',
    tempo: 'bouncy',
    motif: 'balloons',
    face: { family: 'fredoka', weight: 600, style: 'normal' },
    sample: { eyebrow: 'You’re invited', names: 'Raka turns 7', date: 'Sunday 14 March, 3 pm', place: 'Surabaya' },
  },
  'family-private': {
    register: 'tender',
    mood: 'Soft, unhurried and easy for every generation at the table to read.',
    // A garden in the morning: sage, new leaves, peach blossom, a butterfly or two.
    palette: {
      ground: '#eaf2e2',
      field: '#d5e5c9',
      ink: '#16261b',
      inkSoft: '#43574a',
      accent: '#d9805f',
      onAccent: '#16261b',
      hero: { ground: '#b7cfa9', ink: '#16261b', inkSoft: '#33493a', dark: false },
      objects: ['#f3d58a', '#c9826b', '#ffffff', '#e8a8a0', '#2b3a31'],
    },
    // deep leaf, leaf, young leaf, branch, cream blossom, peach blossom, butter
    ambient: { scene: 'grove', colors: ['#3f6b47', '#5f8f5e', '#8fb67f', '#6e5a43', '#fff6ec', '#f4a587', '#f6d27a'] },
    shape: 'pebble',
    tempo: 'calm',
    motif: 'mobile',
    face: { family: 'fraunces', weight: 560, style: 'normal' },
    sample: { eyebrow: 'Come meet', names: 'Baby Alya', date: 'Sunday 6 June, noon', place: 'Bogor' },
  },
  'business-organizations': {
    register: 'professional',
    mood: 'Exact, on the grid and always clear about who is in the room.',
    // Cobalt and satin: the ribbon at a launch, the lanyard at a summit.
    palette: {
      ground: '#e8eefc',
      field: '#d3def8',
      ink: '#0b1630',
      inkSoft: '#3a4a68',
      accent: '#1d3fb0',
      onAccent: '#ffffff',
      hero: { ground: '#1d3fb0', ink: '#f4f6ff', inkSoft: '#c9d4fb', dark: true },
      objects: ['#1f5bd8', '#cfd7e3', '#0d1726', '#ffffff'],
    },
    // satin white, gold, sky, navy, sparkle
    ambient: { scene: 'ribbons', colors: ['#f5f7ff', '#f2c14e', '#8fb0ff', '#0e2370', '#ffffff'] },
    shape: 'square',
    tempo: 'crisp',
    motif: 'seats',
    face: { family: 'jakarta', weight: 760, style: 'normal' },
    sample: { eyebrow: 'Launch night', names: 'Kopi Senja', date: 'Thursday 22 April, 7 pm', place: 'Jakarta' },
  },
  'community-entertainment': {
    register: 'communal',
    mood: 'Poster-loud, lit up after dark and made to be passed around.',
    // A night market: a deep teal evening, warm bulbs, lanterns going up and the poster paper under them.
    palette: {
      ground: '#fbefd9',
      field: '#f6dfae',
      ink: '#1c1a14',
      inkSoft: '#4f4733',
      accent: '#f2b822',
      onAccent: '#1c1a14',
      hero: { ground: '#0f3540', ink: '#fff1d6', inkSoft: '#d8cfb7', dark: true },
      objects: ['#ffd36b', '#ff6b4a', '#f0b91f', '#4fb8a8', '#f4f1e8'],
    },
    // bulb, ember, coral, teal, starlight, janur
    ambient: { scene: 'lanterns', colors: ['#ffcf6b', '#ff8a4c', '#ff6b4a', '#4fd1c5', '#fff4da', '#f2b822'] },
    shape: 'ticket',
    tempo: 'lively',
    motif: 'festoon',
    face: { family: 'bricolage', weight: 800, style: 'normal' },
    sample: { eyebrow: 'Neighbourhood festival', names: 'Kampung Fest', date: 'Sunday 25 July, 9 am', place: 'Denpasar' },
  },
  rsvp: {
    register: 'practical',
    mood: 'One question, asked nicely and answered in a single tap.',
    // A marigold desk: cream envelopes, paper planes and the green of a yes.
    palette: {
      ground: '#fff8e3',
      field: '#fdeab0',
      ink: '#1b1710',
      inkSoft: '#4d4536',
      accent: '#1d6b45',
      onAccent: '#ffffff',
      hero: { ground: '#ffc83a', ink: '#1b1710', inkSoft: '#4a3d1c', dark: false },
      objects: ['#8b5e3c', '#2b2930', '#fafaf5', '#1d6b45', '#835c00', '#a5281b'],
    },
    // paper, paper shade, ink, yes, no, maybe
    ambient: { scene: 'planes', colors: ['#fffdf6', '#efe4c8', '#1b1710', '#1d6b45', '#a5281b', '#835c00'] },
    shape: 'card',
    tempo: 'snappy',
    motif: 'stamp',
    face: { family: 'jakarta', weight: 800, style: 'normal' },
    sample: { eyebrow: 'Class of 2012', names: 'Ten years on', date: 'Saturday 27 November, 5 pm', place: 'Medan' },
  },
} as const satisfies Record<WorldId, WorldDna>;

/**
 * One line per public category, describing the occasion (never a feature). Optional: a category without a note is
 * still listed, under its label alone. A hidden category may keep a note; discovery decides whether it is shown.
 */
export const CATEGORY_NOTES: Partial<Record<TemplateCategory, string>> = {
  wedding: 'Ceremony and reception, on one page',
  anniversary: 'Ten, twenty-five or fifty years together',
  'bridal-shower': 'A lighter afternoon before the big day',
  birthday: 'First candles to sweet seventeen, and well beyond',
  'baby-shower': 'Meet the little one, and the people who will spoil them',
  'gender-reveal': 'Everyone guesses, one envelope knows',
  graduation: 'Caps off, family photos, a long lunch',
  corporate: 'Company dinners, town halls and year-end nights',
  'product-launch': 'Doors, a stage and a list at the entrance',
  conference: 'Sessions, speakers and a full programme',
  tradeshow: 'Halls, booths and opening hours',
  'sales-kickoff': 'A new year, a full room, one agenda',
  workshop: 'Limited seats and a clear way to claim one',
  networking: 'Name tags, a venue and a reason to come',
  'team-building': 'Meeting points, bus times and what to bring',
  'investor-meeting': 'Formal, precise and on the minute',
  'client-vip': 'An evening that feels personal to each guest',
  'employee-appreciation': 'A thank-you night the whole team turns up for',
  retirement: 'A warm send-off for a career well spent',
  'community-event': 'Neighbourhood days, clean-up mornings and night markets',
  shows: 'Concerts, recitals and stage nights',
  reunion: 'Old classmates, new numbers, one long table',
  gala: 'Black tie, a good cause and a seating plan',
};

export function dnaOf(id: WorldId): WorldDna {
  return WORLD_DNA[id];
}

export type OccasionCategory = { id: TemplateCategory; label: string; note: string | null; href: string; count: number };

/** A world's public categories, in menu order, each linking to the world's catalog narrowed to it. */
export function occasionCategories(world: World): OccasionCategory[] {
  const templates = worldTemplates(world.id);
  return worldCategories(world.id).map((category) => ({
    id: category,
    label: templateCategoryLabels[category].en,
    note: CATEGORY_NOTES[category] ?? null,
    href: `${world.path}?category=${category}#designs`,
    count: templates.filter((template) => template.category === category).length,
  }));
}

export type OccasionEntry = World & { dna: WorldDna; count: number; categories: OccasionCategory[] };

/** Every occasion with its DNA, template count and categories: the one list menus and indexes are built from. */
export function occasionIndex(): OccasionEntry[] {
  return OCCASION_WORLDS.map((world) => ({
    ...world,
    dna: WORLD_DNA[world.id],
    count: worldTemplates(world.id).length,
    categories: occasionCategories(world),
  }));
}

/**
 * The DNA as CSS custom properties, set inline on a world's frame so every shared component inside it (buttons, chips,
 * fields, heads) takes the world's colours without a stylesheet per world. Shape, tempo and face are attributes the
 * frame's stylesheet reads, because they map to sets of tokens rather than single values.
 *
 * `--paper` is deliberately left alone: it stays the surface cards and sheets are printed on, so they keep standing off
 * the occasion's ground (`--world-ground`) instead of melting into it.
 */
export function dnaStyle(dna: WorldDna): Record<`--${string}`, string> {
  const { palette } = dna;
  return {
    '--mist': palette.field,
    '--mist-2': mix(palette.field, palette.ink, 0.08),
    '--line': mix(palette.field, palette.ink, 0.12),
    '--ink': palette.ink,
    '--ink-2': palette.inkSoft,
    // Kept under their own names so a card printed on the hero field can take the page's ink back.
    '--world-ink': palette.ink,
    '--world-ink-2': palette.inkSoft,
    '--world-accent': palette.accent,
    '--world-on-accent': palette.onAccent,
    '--world-ground': palette.ground,
    '--world-field': palette.field,
    '--world-hero': palette.hero.ground,
    '--world-hero-ink': palette.hero.ink,
    '--world-hero-ink-2': palette.hero.inkSoft,
  };
}

/** The hero field as the tokens a section painted on it reads: its ground, and its inks as the section's own. */
export function heroStyle(dna: WorldDna): Record<`--${string}`, string> {
  const { hero } = dna.palette;
  return {
    '--field': hero.ground,
    '--field-ink': hero.ink,
    '--field-ink-2': hero.inkSoft,
  };
}

/** `a` mixed toward `b` by `amount` (0–1), per sRGB channel. Opaque `#rrggbb` only. */
export function mix(a: string, b: string, amount: number): string {
  const channel = (hex: string, offset: number) => Number.parseInt(hex.slice(offset, offset + 2), 16);
  return `#${[1, 3, 5]
    .map((offset) =>
      Math.round(channel(a, offset) * (1 - amount) + channel(b, offset) * amount)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

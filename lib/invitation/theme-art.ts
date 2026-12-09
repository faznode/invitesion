import {
  invitationTemplates,
  type InvitationTemplate,
  type TemplateCategory,
  type TemplateMotif,
} from './templates';
import { THEME_ART_REGISTER, type ThemeArtAsset } from './theme-art-register';

/**
 * Theme art: each catalog template gets a cover and a six-photo gallery from one of 22 mood pools.
 *
 * G-016 (sessions 43–44): a pool listed in `theme-art-register.ts` is served from self-hosted, original WebP files under
 * `/theme-art/`; every pool that serves a catalog template is listed, so all 64 catalog templates are self-hosted. The
 * three pools no catalog template uses (watercolor, lavender, graduation) still name Unsplash photos for a template
 * outside the catalog; `REMOTE_THEME_ART_POOLS` names that boundary, and the remote ids stay for the rollback.
 *
 * THE REGISTER OF THEME PHOTO ASSETS: about 105 photos from Unsplash (Unsplash License:
 * free for commercial use, no attribution), curated into 22 “mood pools”.
 *
 * The principles of the art direction:
 * 1. UNIQUE: every template gets a DIFFERENT cover, assigned round-robin
 *    per pool (see REGISTRY below), so no two themes share
 *    one face.
 * 2. ELEGANT, NOT LOUD: a photo is always rendered under the tint of the palette of its theme
 *    (duotone), never as a raw photo in full colour.
 * 3. STORED IN THE DATABASE: template-sync writes the cover into the column
 *    `templates.thumbnail` and the whole set into `defaultConfig.art`; the frontend does not
 *    read this register directly.
 * 4. READY TO GROW: the pools are far larger than the 63 themes of today need,
 *    so the catalog can take many new templates without a search for new assets.
 */

export type ThemeArt = {
  cover: string;
  gallery: string[];
  /** The catalog card's smaller cut. Only self-hosted art has one; the card falls back to `cover`. */
  card?: string;
};

// The URL is assembled from pieces so that no linkifier mangles it when the file is transferred.
const asset = (id: string, width = 1200): string =>
  ['https:', '//unsplash.com/photos/', id, '/download?force=true&w=', String(width)].join('');

const POOLS = {
  /** A bridal bouquet and fresh white flowers. */
  floral: ['M9plHtqtooo', 'y6Qj8MmFn_Y', 'jziexf1zCpE', 'U-ouhtPgHH4', 'LW5SptinceM', 'EqN9ZNTQL8A'],
  /** Pink peonies: romantic, soft. */
  peony: ['yH6pheDeWyU', 'BjvINSPxoOc', 'OwJQokh_1nE', '9QEgC4UrHDQ', 'VaTGtmvpwdU', 'UsGgbGAlNmg', 'RZDf061Fijo', 'gas1Mjc1qtk', 'b5MN1_rkCEo'],
  /** Red roses, dark and moody: dramatic, luxurious. */
  rose: ['TODIpV2vemM', 'dW4ANPdrCmE', 'exgKAjOQ_MA', 'Hee4oIesRzs', 'QqxzTna6Zo8'],
  /** Watercolour flower paintings: gentle, for family events. */
  watercolor: ['EqN9ZNTQL8A', 'U-ouhtPgHH4', 'dYI8Zuq6NKw', '3j1wHuGWyWo', 'y6Qj8MmFn_Y', 'LW5SptinceM'],
  /** Cherry blossom: spring, pink. */
  sakura: ['bBWHtMOvxKY', 'jc7gs-3GIvU', 'rXP0_9J1fjU', 'rrtosiORvAI', 'McsNra2VRQQ', 'lFTtQqVfx6g', 'Ml8WeLdCnRU'],
  /** Lavender fields: a calm purple. */
  lavender: ['c1Jp-fo53U8', 'DY5uVaNm-gE', 'gnx_-muR0uw', 'OJimPBFyz6w', 'NrflUuJJK0I', 'nD9tEn63suc'],
  /** Eucalyptus and minimal greenery. */
  eucalyptus: ['735H1YX-5Wg', 'vFSq5jKgJcY', 'hX_hf2lPpUU', '9FgX4ESZt5A', 'jQeueSlRa5k'],
  /** A full moon and the night sky. */
  night: ['ve_uN9V8xqU', '9ETLKjGT23s', 'gy_aWlGJ3OI'],
  /** Dark tropical foliage: lush. */
  tropics: ['Z06J1uXTmE4', 'Xb-6me_7ppI', 'aTEZUXCkCa0', 'NY8rjKmuXKA', 'Zsq1vCXdkEY', 'Vi_I8vX65Hc'],
  /** The rice terraces of Bali: very Indonesian. */
  sawah: ['FlQeHeTPClU', 'D4gTA7MFv7g', 'b_4C5VyoJ2A'],
  /** Genuine Indonesian batik cloth. */
  batik: ['rIaTxHPwPQs', 'N7RwH3-iG-c', 'fCwagrCDsXE', 'Je5LAz-fTxk', '_udDObpRQeE', 'FAouwi10XCc'],
  /** Islamic architecture and geometric ornament. */
  islamic: ['NzGCJCiQslU', '-oUlREmJ_VU', '1fc8VMZaJeo', 'qHzx-RY5h08', 'yj6nstGYdbo'],
  /** Dried flowers and pampas: boho cream. */
  boho: ['3pR7d-tIRx8', '3j1wHuGWyWo', 'LW5SptinceM', 'Fwvpv1SYeOo', '9mn4cCxprHs', 'y-IwXNMxN_o', '1JsFbR94CCQ'],
  /** A beach at golden hour. */
  beach: ['YVTgL0HquOQ', 'KMn4VEeEPR8', 'NwgnUajOL7Q'],
  /** Morning mist in a forest: delicate, poetic. */
  mist: ['3pW91fGAKiE', 'N6Hfx-W2tIk', 'tkoA1sWwHUg', 'vrzUbp1nCuA'],
  /** The texture of gold cloth: luxurious. */
  gold: ['6vYqSpWjiaQ', 'hLJ0KNUcaLE', 'l4O01JjSGxw', '7WXsn8Rof-8', 'Qh8qQctzg-A'],
  /** White marble: minimal, clean. */
  marble: ['li0iC0rjvvg', 'EIYA7E626Xk', '1LsEMVqgY3Y', 'Oa38AE0E8W0', 'fcWAwPKpkTU', 'qc_MTi2640E'],
  /** Candles and warm bokeh: intimate. */
  candle: ['t_FNrFEGkaI', 'HSSLmfWJgaA', 'YQnXnnbRXa8', 'KJndGPNN0Rw', 'wKkJ7exEJmI', 'Q7qr5v0XHaE', 'U9luDrrHdME'],
  /** Pastel balloons: a cheerful party. */
  party: ['Hli3R6LKibo', 'egBDGW-fgF0', '2uEIkDj1ZkE', 'YX0rzQ-N6rc', 'a_vaToRnvPs', '5eRjQXca4ro'],
  /** Fireworks at night. */
  fireworks: ['QEOcq1OgUmA', 'E47cbxI3Tf0', 'TWkB2rKYQ5o', '9xPjoOnzsfA', 'qHgt7a68dR4', 'kNE4fC9wOZo', 'YZdyJGsgW68', 'aFg0DKV8ojk', 'nmIZ--tz1Qw'],
  /** Graduation: gowns and celebration. */
  graduation: ['_kd5cxwZOK4', 'iggWDxHTAUQ', '2RouMSg9Rnw', 'IK07skiu2QY', 'vtenHhT-iug', 'NXnX56qv2c0'],
  /** A ballroom and chandeliers: formal. */
  elegant: ['V9MbvZdcjrA', 'ZsmGM195K1w', 'EJQnHC6GEe8'],
} satisfies Record<string, string[]>;

export type ThemeArtPoolKey = keyof typeof POOLS;
type PoolKey = ThemeArtPoolKey;

/** An override per signature theme: the art that suits it best. */
const SLUG_POOLS: Record<string, PoolKey> = {
  'melati-suci': 'floral',
  'garden-rose': 'rose',
  'batik-kencana': 'batik',
  'frangipani-bali': 'tropics',
  'vine-ivy': 'eucalyptus',
  'teratai-subuh': 'night',
  'pearl-koi': 'mist',
  'bunga-kering': 'boho',
  'kurma-oasis': 'gold',
  'marigold-fiesta': 'party',
  'pink-or-blue': 'sakura',
  'purnabakti-emas': 'elegant',
  'ignition': 'fireworks',
  'kickoff-arena': 'fireworks',
  'after-hours-mixer': 'candle',
  'offsite-escape': 'sawah',
  'boardroom-charter': 'marble',
  'velvet-rope': 'rose',
  'bravo-team': 'party',
  'grand-stage': 'fireworks',
  'kampung-fest': 'party',
};

const MOTIF_POOLS: Partial<Record<TemplateMotif, PoolKey>> = {
  botanical: 'eucalyptus',
  deco: 'gold',
  stars: 'night',
  waves: 'beach',
  crescent: 'islamic',
  geometric: 'marble',
  confetti: 'fireworks',
  balloons: 'party',
  arch: 'marble',
  monogram: 'gold',
  rings: 'rose',
};

const CATEGORY_POOLS: Record<TemplateCategory, PoolKey> = {
  wedding: 'peony',
  anniversary: 'candle',
  'bridal-shower': 'peony',
  birthday: 'party',
  'aqiqah-khitanan': 'watercolor',
  syukuran: 'sawah',
  'baby-shower': 'watercolor',
  graduation: 'graduation',
  reunion: 'candle',
  'holiday-gathering': 'tropics',
  corporate: 'elegant',
  'gender-reveal': 'sakura',
  tahlilan: 'islamic',
  retirement: 'elegant',
  'product-launch': 'fireworks',
  conference: 'marble',
  tradeshow: 'marble',
  'sales-kickoff': 'fireworks',
  workshop: 'eucalyptus',
  networking: 'candle',
  'team-building': 'sawah',
  'investor-meeting': 'marble',
  gala: 'gold',
  'client-vip': 'gold',
  'employee-appreciation': 'party',
  shows: 'fireworks',
  'community-event': 'party',
};

const poolKeyFor = (
  template: Pick<InvitationTemplate, 'slug' | 'category' | 'motif'>,
): PoolKey =>
  SLUG_POOLS[template.slug] ??
  MOTIF_POOLS[template.motif] ??
  CATEGORY_POOLS[template.category] ??
  'floral';

const buildRemoteArt = (photos: string[], index: number): ThemeArt => ({
  cover: asset(photos[index % photos.length], 1400),
  gallery: Array.from({ length: 6 }, (_, g) =>
    asset(photos[(index + 1 + g) % photos.length], 800),
  ),
});

/** The same rotation as the remote pools, over the register's files. */
const buildLocalArt = (assets: readonly ThemeArtAsset[], index: number): ThemeArt => {
  const lead = assets[index % assets.length];
  return {
    cover: lead.files.cover.path,
    gallery: Array.from({ length: 6 }, (_, g) => assets[(index + 1 + g) % assets.length].files.gallery.path),
    card: lead.files.card.path,
  };
};

const groupByPool = (register: readonly ThemeArtAsset[]): Map<PoolKey, ThemeArtAsset[]> => {
  const pools = new Map<PoolKey, ThemeArtAsset[]>();
  for (const entry of register) pools.set(entry.pool, [...(pools.get(entry.pool) ?? []), entry]);
  return pools;
};

/**
 * A deterministic registry: one pass over the catalog, and each pool keeps its own
 * counter, so the n-th template of a pool uses its n-th photo. As a result
 * every theme gets a unique cover (until its pool runs out) and a gallery order
 * that shifts, with nothing random, so it is safe for SSR and for seeding the database.
 *
 * A pool with register entries resolves to its self-hosted files; any other pool to its remote photos. Exported so a
 * test can prove that an empty register reproduces the pre-G-016 output (the rollback).
 */
export function buildThemeArtRegistry(register: readonly ThemeArtAsset[]): Map<string, ThemeArt> {
  const local = groupByPool(register);
  const registry = new Map<string, ThemeArt>();
  const counters = new Map<PoolKey, number>();
  for (const tpl of invitationTemplates) {
    const key = poolKeyFor(tpl);
    const index = counters.get(key) ?? 0;
    counters.set(key, index + 1);
    const assets = local.get(key);
    registry.set(tpl.slug, assets ? buildLocalArt(assets, index) : buildRemoteArt(POOLS[key], index));
  }
  return registry;
}

const LOCAL_POOLS = groupByPool(THEME_ART_REGISTER);
const REGISTRY = buildThemeArtRegistry(THEME_ART_REGISTER);

/** Pools that still hotlink remote photos at runtime (the G-016 boundary). */
export const REMOTE_THEME_ART_POOLS: readonly PoolKey[] = (Object.keys(POOLS) as PoolKey[]).filter(
  (key) => !LOCAL_POOLS.has(key),
);

export function getThemeArt(
  template: Pick<InvitationTemplate, 'slug' | 'category' | 'motif'>,
): ThemeArt {
  const registered = REGISTRY.get(template.slug);
  if (registered) return registered;
  const key = poolKeyFor(template);
  const assets = LOCAL_POOLS.get(key);
  return assets ? buildLocalArt(assets, 0) : buildRemoteArt(POOLS[key], 0);
}

/** True when every image of an art set is served from this origin's `/theme-art/` files. */
export function isSelfHostedThemeArt(art: ThemeArt): boolean {
  return [art.cover, ...art.gallery, ...(art.card ? [art.card] : [])].every((src) => src.startsWith('/theme-art/'));
}

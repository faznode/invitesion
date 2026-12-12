// Category DNA (2026-12 design pass 3): every public world has a complete, distinct and readable DNA, and the lists
// built from it (menus, the homepage index) can only contain what discovery allows.
import assert from 'node:assert/strict';
import test from 'node:test';
import { CATEGORY_NOTES, dnaStyle, heroStyle, mix, WORLD_DNA } from '@/lib/catalog/dna';
import { occasionIndex } from '@/lib/catalog/occasion-index';
import { EXCLUDED_CATEGORIES, discoverableCategories, isDiscoverableCategory } from '@/lib/catalog/discovery';
import { OCCASION_WORLDS, WORLDS } from '@/lib/catalog/worlds';
import { contrastRatio, WCAG_AA } from '@/lib/invitation/contrast';

test('DNA: every world has one, and no two worlds share a register, a motif, a living scene, a shape or a tempo', () => {
  assert.deepEqual(Object.keys(WORLD_DNA).sort(), WORLDS.map((world) => world.id).sort());
  const dnas = Object.values(WORLD_DNA);
  for (const key of ['register', 'motif', 'shape', 'tempo'] as const) {
    assert.equal(new Set(dnas.map((dna) => dna[key])).size, dnas.length, `${key} is unique per world`);
  }
  assert.equal(new Set(dnas.map((dna) => dna.ambient.scene)).size, dnas.length, 'every world has its own living scene');
  assert.equal(new Set(dnas.map((dna) => dna.palette.ground)).size, dnas.length, 'every world has its own ground');
  assert.equal(new Set(dnas.map((dna) => dna.palette.hero.ground)).size, dnas.length, 'every world has its own hero field');
  for (const dna of dnas) assert.ok(dna.ambient.colors.length >= 5 && dna.ambient.colors.every((colour) => /^#[0-9a-f]{6}$/.test(colour)));
});

test('DNA: text colours read at AA on the ground, the field and the hero; text on an accent fill reads at AA', () => {
  for (const [id, { palette }] of Object.entries(WORLD_DNA)) {
    for (const surface of [palette.ground, palette.field] as const) {
      assert.ok(contrastRatio(palette.ink, surface) >= WCAG_AA.text, `${id}: ink on ${surface}`);
      assert.ok(contrastRatio(palette.inkSoft, surface) >= WCAG_AA.text, `${id}: soft ink on ${surface}`);
    }
    assert.ok(contrastRatio(palette.onAccent, palette.accent) >= WCAG_AA.text, `${id}: text on its accent`);
    const { hero } = palette;
    assert.ok(contrastRatio(hero.ink, hero.ground) >= WCAG_AA.text, `${id}: ink on the hero field`);
    assert.ok(contrastRatio(hero.inkSoft, hero.ground) >= WCAG_AA.text, `${id}: soft ink on the hero field`);
    // A dark field takes light ink (and the header with it); a light one keeps dark ink.
    assert.equal(contrastRatio('#ffffff', hero.ground) > contrastRatio('#000000', hero.ground), hero.dark, `${id}: hero tone`);
  }
});

test('DNA: the occasion index lists every occasion (never RSVP) and only discoverable categories, each in its own world', () => {
  const index = occasionIndex();
  assert.deepEqual(index.map((entry) => entry.id), OCCASION_WORLDS.map((world) => world.id));
  assert.ok(!index.some((entry) => entry.id === 'rsvp'), 'RSVP comes with every invitation, so it is a feature page, not an occasion');
  const listed = index.flatMap((entry) => entry.categories.map((category) => category.id));
  for (const hidden of EXCLUDED_CATEGORIES) assert.ok(!listed.includes(hidden), `${hidden} stays out of every menu`);
  assert.ok(listed.every(isDiscoverableCategory));
  assert.equal(new Set(listed).size, listed.length, 'a category belongs to one world');
  // The five occasion groups cover every discoverable category between them.
  assert.deepEqual([...listed].sort(), [...discoverableCategories].sort());
  for (const entry of index) {
    for (const category of entry.categories) {
      assert.ok(category.href.startsWith(`${entry.path}?category=${category.id}`), `${category.id} links into ${entry.path}`);
      assert.ok(category.count >= 0);
    }
  }
});

test('DNA: every discoverable category has a note, written as a description rather than a claim', () => {
  for (const category of discoverableCategories) {
    const note = CATEGORY_NOTES[category];
    assert.ok(note, `${category} has a note`);
    assert.ok(note.length <= 64, `${category}: one short line`);
    assert.doesNotMatch(note, /\b(guaranteed|best|#1|unlimited|instant)\b/i, `${category}: no claims`);
  }
});

test('DNA: the inline style maps the palette onto the shared tokens', () => {
  const style = dnaStyle(WORLD_DNA.weddings);
  assert.equal(style['--world-ground'], WORLD_DNA.weddings.palette.ground);
  assert.equal(style['--mist'], WORLD_DNA.weddings.palette.field);
  assert.equal(style['--paper'], undefined, 'cards keep their own surface');
  assert.equal(style['--ink'], WORLD_DNA.weddings.palette.ink);
  assert.equal(style['--world-accent'], WORLD_DNA.weddings.palette.accent);
  assert.equal(style['--world-hero'], WORLD_DNA.weddings.palette.hero.ground);
  assert.equal(heroStyle(WORLD_DNA['community-entertainment'])['--field'], '#0f3540');
  assert.equal(heroStyle(WORLD_DNA.rsvp)['--field-ink'], WORLD_DNA.rsvp.palette.hero.ink);
  assert.equal(mix('#000000', '#ffffff', 0.5), '#808080');
  assert.equal(mix('#102030', '#102030', 0.3), '#102030');
});

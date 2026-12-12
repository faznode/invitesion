import { templateCategoryLabels } from '@/lib/invitation/templates';
import { CATEGORY_NOTES, WORLD_DNA, type OccasionCategory, type OccasionEntry } from './dna';
import { OCCASION_WORLDS, worldCategories, worldTemplates, type World } from './worlds';

/** A world's public categories, in menu order, each linking to the world's catalog narrowed to it. */
export function occasionCategories(world: World): OccasionCategory[] {
  const templates = worldTemplates(world.id);
  return worldCategories(world.id).map((category) => ({
    id: category,
    label: templateCategoryLabels[category],
    note: CATEGORY_NOTES[category] ?? null,
    href: `${world.path}?category=${category}#designs`,
    count: templates.filter((template) => template.category === category).length,
  }));
}

/** Keep discovery on the server: the interactive scenes import the palette module directly. */
export function occasionIndex(): OccasionEntry[] {
  return OCCASION_WORLDS.map((world) => ({
    ...world,
    dna: WORLD_DNA[world.id],
    count: worldTemplates(world.id).length,
    categories: occasionCategories(world),
  }));
}

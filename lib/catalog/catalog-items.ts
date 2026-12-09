import { isFlagOn } from '@/lib/flags';
import type { Locale } from '@/lib/i18n';
import { getThemeArt } from '@/lib/invitation/theme-art';
import { templateUseHref } from '@/lib/invitation/template-use-href';
import {
  templateCategoryLabels,
  templateStyleTagLabels,
  type InvitationTemplate,
  type TemplateCategory,
  type TemplateStyleTag,
} from '@/lib/invitation/templates';
import { tierPriceLabel } from '@/lib/pricing';
import type { Currency } from '@/lib/payment/money';

/** The serialisable slice of a template that public catalogs render (client components receive only this). */
export type CatalogItem = {
  slug: string;
  name: string;
  category: TemplateCategory;
  categoryLabel: string;
  styles: TemplateStyleTag[];
  styleLabels: string[];
  tier: InvitationTemplate['tier'];
  /** What publishing this design costs, in the visitor's currency (Standard for free designs, Premium otherwise). */
  activation: string;
  tagline: string;
  sample: InvitationTemplate['sample'];
  art: string;
  palette: InvitationTemplate['palette'];
  useHref: string;
};

export function categoryLabel(category: TemplateCategory, locale: Locale = 'en'): string {
  return templateCategoryLabels[category][locale];
}

/**
 * A world catalog's starting filters from its URL. Anything unknown or outside the world falls back to "all", so an
 * outdated or mistyped shared link still shows designs instead of an empty page.
 */
export function initialFilters(items: readonly CatalogItem[], query: { category?: string; style?: string }) {
  const category = items.some((item) => item.category === query.category) ? query.category! : 'all';
  const style = items.some((item) => item.styles.includes(query.style as TemplateStyleTag)) ? query.style! : 'all';
  return { initialCategory: category, initialStyle: style };
}

export function toCatalogItems(templates: readonly InvitationTemplate[], locale: Locale, currency: Currency): CatalogItem[] {
  const wizard = isFlagOn('CREATION_WIZARD');
  const standard = tierPriceLabel('standard', currency, locale);
  const premium = tierPriceLabel('premium', currency, locale);
  return templates.map((template) => {
    const art = getThemeArt(template);
    return {
      slug: template.slug,
      name: template.name,
      category: template.category,
      categoryLabel: categoryLabel(template.category, locale),
      styles: template.styleTags,
      styleLabels: template.styleTags.map((tag) => templateStyleTagLabels[tag][locale]),
      tier: template.tier,
      activation: template.tier === 'free' ? standard : premium,
      tagline: template.tagline[locale],
      sample: template.sample,
      art: art.card ?? art.cover,
      palette: template.palette,
      useHref: templateUseHref(template.slug, wizard),
    };
  });
}

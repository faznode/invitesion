import type { DetailConfig } from './detail-config';
import { familyOf } from './families';
import { paletteHex, paletteIds } from './palettes';
import { invitationTemplates, type InvitationTemplate } from './templates';
import type { ThemeSwitchOption } from './theme-switch';

/** Public slugs are routing addresses. The full preset and catalog record belong on the server. */
export function catalogPreview(template: InvitationTemplate) {
  const { slug, category, palette, motif, font, sample, preset } = template;
  return {
    slug, category, palette, motif, font, sample,
    preset: {
      settings: { openingCopy: preset.settings?.openingCopy },
      greetings: { prayer: preset.greetings?.prayer },
      quote: { enabled: preset.quote?.enabled, text: preset.quote?.text, author: preset.quote?.author },
      gallery: { enabled: preset.gallery?.enabled }, story: { enabled: preset.story?.enabled }, gift: { enabled: preset.gift?.enabled },
    },
  };
}

function paletteLabel(value?: string) {
  return value && paletteIds.includes(value) ? value.split('-').map((word) => word[0].toUpperCase() + word.slice(1)).join(' ') : 'Template default';
}

export function publicThemeOption({ name, tier, swatch, paletteId }: ThemeSwitchOption) {
  return { name, tier, swatch, palette: paletteLabel(paletteId) };
}
export type PublicThemeOption = ReturnType<typeof publicThemeOption>;

export function currentAppearance(config: DetailConfig) {
  const { paletteId, familyId } = config.theme ?? {};
  const { bg, accent, ink } = paletteHex(paletteId);
  return { layout: familyOf(familyId)?.name ?? null, palette: paletteLabel(paletteId), swatch: { bg, accent, ink } };
}
export type CurrentAppearance = ReturnType<typeof currentAppearance>;

export function publicEditorConfig(config: DetailConfig) {
  const { theme, ...content } = config;
  if (!theme) return content;
  const design = invitationTemplates.find((entry) => entry.id === theme.templateId)?.name;
  return { ...content, theme: {
    ...(theme.templateId !== undefined && { design: design ?? null }),
    ...(theme.cover && { cover: { headline: theme.cover.headline, imageUrl: theme.cover.imageUrl } }),
  } };
}

/** Translate a public choice before normal validation, design locking and both writers' entitlement checks. */
export function editorThemePatch(sections: Record<string, unknown>, stored: DetailConfig) {
  const value = sections.theme;
  // Older pages can still post the prior schema. Never accept mixed private and public instructions.
  if (!value || typeof value !== 'object' || Array.isArray(value) || !Object.hasOwn(value, 'design')) return sections;
  const { design, ...content } = value as Record<string, unknown>;
  if (Object.keys(content).some((key) => key !== 'cover')) return null;
  if (design === null) return { ...sections, theme: content };
  if (typeof design !== 'string' || !design || design.length > 120) return null;
  const matches = invitationTemplates.filter((entry) => entry.name === design);
  if (matches.length !== 1) return null;
  const chosen = matches[0];
  // An unchanged selection is not a switch. In particular, preserve older palettes and layouts.
  if (chosen.id === stored.theme?.templateId) return { ...sections, theme: content };
  return { ...sections, theme: { ...content, templateId: chosen.id, paletteId: chosen.paletteId } };
}

import { isExcludedTemplateCategory } from '@/lib/invitation/creation-rules';

type ThemeRow = { id: number; category: string };

/**
 * The workspace's theme list (B.12; `docs/build/contracts.md` §9).
 *
 * `available` holds the themes a new draft may start from: active categories only, judged by the rule the `useTemplate`
 * action refuses with, so the list never shows a card whose button would answer `error=category`. `owned` holds the
 * themes the host's invitations already use, whatever their category: a stored invitation of an excluded category
 * keeps its theme (ADR-O24), and that card only links back to the host's invitations. `offered` counts the active
 * themes, so the empty state can tell "nothing is published" from "you already use them all".
 */
export function workspaceThemeList<T extends ThemeRow>(catalog: readonly T[], ownedIds: ReadonlySet<number | null>) {
  const offered = catalog.filter((template) => !isExcludedTemplateCategory(template.category));
  return {
    owned: catalog.filter((template) => ownedIds.has(template.id)),
    available: offered.filter((template) => !ownedIds.has(template.id)),
    offered: offered.length,
  };
}

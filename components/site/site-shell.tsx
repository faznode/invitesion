import '@/app/platform.css';
import { ViewTransition } from 'react';
import { discoverableTemplates } from '@/lib/catalog/discovery';
import { occasionIndex, WORLD_DNA } from '@/lib/catalog/dna';
import type { WorldId } from '@/lib/catalog/worlds';
import { templateStyleTagLabels, type TemplateStyleTag } from '@/lib/invitation/templates';
import { RevealObserver } from './reveal-observer';
import { SmoothScroll } from './smooth-scroll';
import { SiteFooter } from './site-footer';
import { SiteHeader, type HeaderStyle, type HeaderWorld } from './site-header';
import s from './site.module.css';

/** The looks people ask for most, offered as shortcuts in the occasions tray (each a real `/templates?style=` filter). */
const SHORTCUT_STYLES: readonly TemplateStyleTag[] = ['elegant', 'minimal', 'floral', 'playful', 'islamic', 'vintage'];
const HEADER_STYLES: HeaderStyle[] = SHORTCUT_STYLES.map((id) => ({ id, label: templateStyleTagLabels[id].en }));

/**
 * Chrome for every public page of the rebuilt platform.
 *
 * The page content sits in a <ViewTransition>: a route change turns to the next sheet (`.page-in` / `.page-out` in
 * app/globals.css) while the header, named `site-header`, holds still. `default="none"` keeps transitions that happen
 * inside a page (a filter, the occasion switcher) from crossfading the whole page.
 *
 * `ground` is the colour of the page's first screen (an occasion's ground). While the page sits at the top, the header
 * takes it too, so the first screen reads as one field; once the page scrolls the header returns to paper.
 */
export function SiteShell({ children, ground, world }: { children: React.ReactNode; locale?: string; ground?: string; world?: WorldId }) {
  const palette = world ? WORLD_DNA[world].palette : undefined;
  // An occasion whose first screen is a night field (community) gets a night bar too: dark ground, light ink.
  const night = palette && 'night' in palette ? palette.night : undefined;
  ground ??= night?.ground ?? palette?.ground;
  const top = {
    ...(ground ? { '--top-ground': ground } : {}),
    ...(night ? { '--top-ink': night.ink, '--top-ink-2': night.inkSoft } : {}),
  } as React.CSSProperties;
  // The occasions menu is built from the DNA registry, so a new family or a new category inside one appears here as
  // soon as discovery lists it, already in its own colours.
  const worlds: HeaderWorld[] = occasionIndex().map((entry) => ({
    id: entry.id,
    path: entry.path,
    label: entry.label,
    blurb: entry.blurb,
    cover: entry.cover,
    count: entry.count,
    ground: entry.dna.palette.ground,
    ink: entry.dna.palette.ink,
    inkSoft: entry.dna.palette.inkSoft,
    categories: entry.categories.map(({ id, label, href, count }) => ({ id, label, href, count })),
  }));
  return (
    <div className={s.page} id="top" data-site-shell="" data-top={night ? 'night' : undefined} style={ground ? top : undefined}>
      <a href="#main" className={s.skip}>
        Skip to content
      </a>
      <SiteHeader worlds={worlds} total={discoverableTemplates.length} styles={HEADER_STYLES} />
      <ViewTransition enter="page-in" exit="page-out" default="none">
        {/* One element for the transition to snapshot; the footer stays a sibling of <main> so it keeps its landmark. */}
        <div>
          <main id="main">{children}</main>
          <SiteFooter />
        </div>
      </ViewTransition>
      <RevealObserver />
      <SmoothScroll />
    </div>
  );
}

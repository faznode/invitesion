import '@/app/platform.css';
import { ViewTransition } from 'react';
import { discoverableTemplates } from '@/lib/catalog/discovery';
import { WORLD_DNA } from '@/lib/catalog/dna';
import { occasionIndex } from '@/lib/catalog/occasion-index';
import type { WorldId } from '@/lib/catalog/worlds';
import { startDraftHref } from '@/lib/invitation/start-draft-href';
import { templateStyleTagLabels, type TemplateStyleTag } from '@/lib/invitation/templates';
import { AnnouncementPopup, AnnouncementStrip } from './announcements';
import { RevealObserver } from './reveal-observer';
import { SmoothScroll } from './smooth-scroll';
import { SiteFooter } from './site-footer';
import { SiteHeader, type HeaderStyle, type HeaderWorld } from './site-header';
import s from './site.module.css';

/** The looks people ask for most, offered as shortcuts in the occasions tray (each a real `/templates?style=` filter). */
const SHORTCUT_STYLES: readonly TemplateStyleTag[] = ['elegant', 'minimal', 'floral', 'playful', 'islamic', 'vintage'];
const HEADER_STYLES: HeaderStyle[] = SHORTCUT_STYLES.map((id) => ({ id, label: templateStyleTagLabels[id] }));

/**
 * Chrome for every public page of the rebuilt platform.
 *
 * The page content sits in a <ViewTransition>: a route change turns to the next sheet (`.page-in` / `.page-out` in
 * app/globals.css) while the header, named `site-header`, holds still. `default="none"` keeps transitions that happen
 * inside a page (a filter, the occasion switcher) from crossfading the whole page.
 *
 * `ground` is the colour of the page's first screen. An occasion's page opens on its hero field (lib/catalog/dna.ts):
 * while the page sits at the top the header takes that field too, so the first screen reads as one piece, and over a
 * dark field it switches to the field's light ink. Once the page scrolls the header returns to paper.
 */
export function SiteShell({ children, ground, world }: { children: React.ReactNode; locale?: string; ground?: string; world?: WorldId }) {
  const hero = world ? WORLD_DNA[world].palette.hero : undefined;
  const dark = Boolean(hero?.dark) && !ground;
  ground ??= hero?.ground;
  const top = {
    ...(ground ? { '--top-ground': ground } : {}),
    ...(hero ? { '--top-ink': hero.ink, '--top-ink-2': hero.inkSoft } : {}),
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
    ground: entry.dna.palette.hero.ground,
    ink: entry.dna.palette.hero.ink,
    inkSoft: entry.dna.palette.hero.inkSoft,
    categories: entry.categories.map(({ id, label, href, count }) => ({ id, label, href, count })),
  }));
  // Announcements (owner, 2026-12-10; ADR-O38): the admin console manages every one, and none is written here. The
  // strip is the header's first row; the pop-up is a card in the corner. Both ask the console's published list from
  // the browser, so this page stays rendered ahead of its visit, and both show what this page's occasion may see.
  return (
    <div className={s.page} id="top" data-site-shell="" data-top={dark ? 'dark' : undefined} style={ground ? top : undefined}>
      <a href="#main" className={s.skip}>
        Skip to content
      </a>
      <SiteHeader
        worlds={worlds}
        total={discoverableTemplates.length}
        styles={HEADER_STYLES}
        banner={<AnnouncementStrip world={world} />}
        startHref={startDraftHref()}
      />
      <ViewTransition enter="page-in" exit="page-out" default="none">
        {/* One element for the transition to snapshot; the footer stays a sibling of <main> so it keeps its landmark. */}
        <div>
          <main id="main" tabIndex={-1}>{children}</main>
          <SiteFooter />
        </div>
      </ViewTransition>
      <AnnouncementPopup world={world} />
      <RevealObserver />
      <SmoothScroll />
    </div>
  );
}

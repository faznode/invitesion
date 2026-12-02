import '@/app/platform.css';
import { ViewTransition } from 'react';
import { discoverableTemplates } from '@/lib/catalog/discovery';
import { WORLDS, worldTemplates } from '@/lib/catalog/worlds';
import { templateStyleTagLabels, type TemplateStyleTag } from '@/lib/invitation/templates';
import { RevealObserver } from './reveal-observer';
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
 */
export function SiteShell({ children }: { children: React.ReactNode; locale?: string }) {
  const worlds: HeaderWorld[] = WORLDS.map((entry) => ({
    id: entry.id,
    path: entry.path,
    label: entry.label,
    blurb: entry.blurb,
    cover: entry.cover,
    tint: entry.tint,
    count: worldTemplates(entry.id).length,
  }));
  return (
    <div className={s.page} id="top" data-site-shell="">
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
    </div>
  );
}

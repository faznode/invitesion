import { Lock } from 'lucide-react';

/**
 * Owner brief (2026-12-02): the template's layout, fonts and colours are locked, so the editor shows them read-only where
 * the pickers used to be. The save handler refuses a change to any of them (`lib/invitation/design-lock.ts`).
 */
type Swatch = { bg: string; accent: string; ink: string };

export function DesignLockNote({ layout, palette, swatch }: { layout: string; palette: string; swatch?: Swatch }) {
  return (
    <section aria-labelledby="design-lock-title" className="mt-4 rounded-xl border border-border bg-muted/50 p-4">
      <h3 id="design-lock-title" className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Lock className="size-4 text-muted-foreground" aria-hidden="true" />
        Design locked by the template
      </h3>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">
        Layout, fonts and colours ship with the template, so every guest sees it as designed. Edit the words, dates and
        photos. Want a different look? Pick another template above.
      </p>
      <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
        <div>
          <dt className="text-muted-foreground">Layout</dt>
          <dd className="font-medium text-foreground">{layout}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Palette</dt>
          <dd className="flex items-center gap-2 font-medium text-foreground">
            {swatch ? (
              <span className="flex" aria-hidden="true">
                {[swatch.bg, swatch.accent, swatch.ink].map((color, index) => (
                  <span key={index} className="-ml-1 size-4 rounded-full border border-border first:ml-0" style={{ backgroundColor: color }} />
                ))}
              </span>
            ) : null}
            {palette}
          </dd>
        </div>
      </dl>
    </section>
  );
}

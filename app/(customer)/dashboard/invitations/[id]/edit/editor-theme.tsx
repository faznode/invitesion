'use client';

import Link from 'next/link';
import { useId } from 'react';
import { Check, Lock } from 'lucide-react';
import type { PublicThemeOption } from '@/lib/invitation/theme-presentation';
import type { Tier } from '@/lib/pricing';

/**
 * B-036 (D-054): switch the catalog theme without paying again. Choosing a theme sets its catalog id and its palette;
 * the content, layout and cover stay. Premium themes above the entitled tier are shown locked: the upgrade belongs to
 * U6's checkout, and the writers refuse them anyway (`premium-template`).
 */
export function ThemeSwitch({
  options,
  tier,
  design,
  onPick,
}: {
  options: PublicThemeOption[];
  tier: Tier;
  design?: string | null;
  onPick: (option: PublicThemeOption) => void;
}) {
  const group = useId();
  if (!options.length) return <p className="text-sm text-muted-foreground">There is no catalog theme for this kind of event yet.</p>;

  const current = options.find((option) => option.name === design);
  const someLocked = tier !== 'premium' && options.some((option) => option.tier === 'premium');
  const summary = current
    ? `In use: ${current.name}`
    : design !== undefined
      ? 'Your current design is no longer in the catalog.'
      : 'No catalog theme is in use yet.';

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-xs font-semibold text-foreground">Catalog theme</legend>
      <div className="grid max-h-80 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
        {options.map((option) => {
          const locked = option.tier === 'premium' && tier !== 'premium';
          const chosen = option.name === design;
          const tone = chosen
            ? 'cursor-pointer border-foreground bg-butter/45 text-foreground'
            : locked
              ? 'cursor-not-allowed border-border bg-muted/60 text-muted-foreground opacity-75'
              : 'cursor-pointer border-border bg-card text-foreground hover:border-foreground/30 hover:bg-muted/40 active:scale-[0.99]';
          return (
            <label
              key={option.name}
              className={`flex min-h-11 items-center gap-3 rounded-lg border p-3 transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-spring)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none ${tone}`}
            >
              <input
                type="radio"
                name={group}
                value={option.name}
                checked={chosen}
                disabled={locked}
                onChange={() => onPick(option)}
                className="sr-only"
              />
              <span aria-hidden="true" className="flex size-8 shrink-0 overflow-hidden rounded-full border border-border">
                {option.swatch.map((color, index) => (
                  <span key={index} className="h-full flex-1" style={{ backgroundColor: color }} />
                ))}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block text-sm leading-5 font-medium text-pretty ${locked ? 'text-muted-foreground' : 'text-foreground'}`}>{option.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {option.tier === 'premium' ? 'Premium' : 'Standard'}
                  {locked ? <span className="sr-only">, needs an upgrade</span> : null}
                </span>
              </span>
              {chosen ? (
                <Check aria-hidden="true" className="size-4 shrink-0 text-foreground" />
              ) : locked ? (
                <Lock aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              ) : null}
            </label>
          );
        })}
      </div>
      <p className="text-xs leading-5 text-pretty text-muted-foreground">
        {summary}{current ? '.' : ''}{someLocked ? ' Premium themes open after the plan is upgraded.' : ''}
      </p>
      {/* ADR-O37: the switch lists this invitation's own occasion; every other occasion's themes are in the theme list. */}
      <p className="text-xs leading-5 text-pretty text-muted-foreground">
        Planning a different kind of event? Its themes are in the{' '}
        <Link href="/dashboard/templates" className="inline-flex min-h-11 items-center font-medium text-foreground underline decoration-border underline-offset-4 transition-colors duration-150 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none">
          theme list
        </Link>
        . Picking one there starts a new invitation.
      </p>
    </fieldset>
  );
}

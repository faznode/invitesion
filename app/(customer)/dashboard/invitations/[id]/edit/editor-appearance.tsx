'use client';

import { useId, type ReactNode } from 'react';
import { Check, Lock } from 'lucide-react';
import {
  DEFAULT_SECTION_ORDER,
  FAMILY_MANIFESTS,
  SECTION_ORDER_OPTIONS,
  type FontPairing,
  type SectionOrderOption,
} from '@/lib/invitation/family-manifest';
import type { FamilyId } from '@/lib/invitation/families';
import type { Tier } from '@/lib/pricing';

/**
 * G-041: the choices inside a design family's contract (`family-manifest.ts`): the section order, the font pairing and
 * the palette. Only contract-declared options are offered; the writers refuse anything else. Picking a family's default
 * stores the default's own id (`standard`, the family's first pairing), which renders exactly like no choice.
 */

/**
 * What a pick sends to the editor: always the option's own id, the family's default included. The save merges `theme`
 * into the stored one (`mergeDetailConfig` keeps every key a patch leaves out) and `sendDetailSave`'s `JSON.stringify`
 * drops an `undefined` key, so a default sent as "no value" never reached storage and the host could not return to it
 * (fixed in session 44). `familyChoices` reads the default ids exactly like an absent key.
 */
export const sectionOrderPick = (option: SectionOrderOption) => ({ sectionOrder: option });
export const fontPairingPick = (pairing: FontPairing) => ({ fontPairing: pairing });

export type PaletteOption = { id: string; tier: Tier; bg: string; accent: string; ink: string };

const ORDER_LABELS: Record<SectionOrderOption, { name: string; hint: string }> = {
  standard: { name: 'Default order', hint: 'Sections appear in the order of the layout.' },
  'story-first': { name: 'Story & gallery first', hint: 'The story and the gallery appear before the event schedule.' },
  'photos-last': { name: 'Gallery last', hint: 'The gallery appears after the other sections, before gifts and RSVP.' },
};

const FONT_LABELS: Record<FontPairing, { name: string; hint: string }> = {
  'serif-display': { name: 'Serif for headings', hint: 'Headings in a classic style, text that stays easy to read.' },
  sans: { name: 'Sans for all text', hint: 'Headings and text share one modern typeface.' },
};

const paletteName = (id: string) => id.split('-').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');

function ChoiceCard({
  group,
  value,
  chosen,
  locked = false,
  onPick,
  children,
}: {
  group: string;
  value: string;
  chosen: boolean;
  locked?: boolean;
  onPick: () => void;
  children: ReactNode;
}) {
  const tone = chosen
    ? 'cursor-pointer border-foreground bg-butter/45 text-foreground'
    : locked
      ? 'cursor-not-allowed border-border bg-muted/60 text-muted-foreground opacity-75'
      : 'cursor-pointer border-border bg-card text-foreground hover:border-foreground/30 hover:bg-muted/40 active:scale-[0.99]';
  return (
    <label
      className={`flex min-h-11 items-center gap-3 rounded-lg border p-3 transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-spring)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none ${tone}`}
    >
      <input type="radio" name={group} value={value} checked={chosen} disabled={locked} onChange={onPick} className="sr-only" />
      {children}
      {chosen ? (
        <Check aria-hidden="true" className="size-4 shrink-0 text-foreground" />
      ) : locked ? (
        <Lock aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      ) : null}
    </label>
  );
}

function Labelled({ name, hint }: { name: string; hint: string }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block text-sm leading-5 font-medium text-pretty text-foreground">{name}</span>
      <span className="block text-xs leading-5 text-pretty text-muted-foreground">{hint}</span>
    </span>
  );
}

/** Section order and font pairing; a legacy invitation (no family) has neither, so it only gets the pointer. */
export function LayoutChoices({
  familyId,
  sectionOrder,
  fontPairing,
  onChange,
}: {
  familyId?: FamilyId;
  sectionOrder?: string;
  fontPairing?: string;
  onChange: (next: { sectionOrder?: string; fontPairing?: string }) => void;
}) {
  const orderGroup = useId();
  const fontGroup = useId();
  const manifest = familyId ? FAMILY_MANIFESTS[familyId] : undefined;
  if (!manifest) {
    return <p className="text-xs leading-5 text-pretty text-muted-foreground">Choose a design layout to set the order of sections and the font pairing.</p>;
  }
  const currentOrder = (SECTION_ORDER_OPTIONS as readonly string[]).includes(sectionOrder ?? '') ? sectionOrder : DEFAULT_SECTION_ORDER;
  const defaultPairing = manifest.fontPairings[0];
  const currentPairing = manifest.fontPairings.find((pairing) => pairing === fontPairing) ?? defaultPairing;
  return (
    <div className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-xs font-semibold text-foreground">Section order</legend>
        {SECTION_ORDER_OPTIONS.map((option) => (
          <ChoiceCard
            key={option}
            group={orderGroup}
            value={option}
            chosen={currentOrder === option}
            onPick={() => onChange(sectionOrderPick(option))}
          >
            <Labelled {...ORDER_LABELS[option]} />
          </ChoiceCard>
        ))}
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-xs font-semibold text-foreground">Font pairing</legend>
        {manifest.fontPairings.map((pairing) => (
          <ChoiceCard
            key={pairing}
            group={fontGroup}
            value={pairing}
            chosen={currentPairing === pairing}
            onPick={() => onChange(fontPairingPick(pairing))}
          >
            <span aria-hidden="true" className={`w-8 shrink-0 text-center text-xl text-foreground ${pairing === 'sans' ? 'font-sans font-semibold' : 'font-serif'}`}>
              Aa
            </span>
            <Labelled {...FONT_LABELS[pairing]} />
          </ChoiceCard>
        ))}
      </fieldset>
    </div>
  );
}

/** Every registered palette; a Premium one is locked below a Premium entitlement, as the writers judge it. */
export function PaletteChoice({
  options,
  tier,
  paletteId,
  onPick,
}: {
  options: PaletteOption[];
  tier: Tier;
  paletteId?: string;
  onPick: (id: string) => void;
}) {
  const group = useId();
  const known = options.some((option) => option.id === paletteId);
  const someLocked = tier !== 'premium' && options.some((option) => option.tier === 'premium');
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-xs font-semibold text-foreground">Colour palette</legend>
      <div className="grid max-h-80 grid-cols-2 gap-2 overflow-y-auto pr-1">
        {options.map((option) => {
          const locked = option.tier === 'premium' && tier !== 'premium';
          return (
            <ChoiceCard key={option.id} group={group} value={option.id} chosen={option.id === paletteId} locked={locked} onPick={() => onPick(option.id)}>
              <span aria-hidden="true" className="flex size-8 shrink-0 overflow-hidden rounded-full border border-border">
                <span className="h-full flex-1" style={{ backgroundColor: option.bg }} />
                <span className="h-full flex-1" style={{ backgroundColor: option.accent }} />
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block text-sm leading-5 font-medium ${locked ? 'text-muted-foreground' : 'text-foreground'}`}>{paletteName(option.id)}</span>
                <span className="block text-xs text-muted-foreground">
                  {option.tier === 'premium' ? 'Premium' : 'Standard'}
                  {locked ? <span className="sr-only">, needs an upgrade</span> : null}
                </span>
              </span>
            </ChoiceCard>
          );
        })}
      </div>
      <p className="text-xs leading-5 text-pretty text-muted-foreground">
        {paletteId && !known ? `The palette "${paletteId}" is not known; the invitation uses Ivory until you choose a palette. ` : ''}
        {someLocked ? 'Premium palettes open after the plan is upgraded.' : 'Every palette is available on your plan.'}
      </p>
    </fieldset>
  );
}

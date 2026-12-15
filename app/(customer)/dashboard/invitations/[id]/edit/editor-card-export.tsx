'use client';

import Link from 'next/link';
import { useId } from 'react';

/**
 * G-055 (I-30): the host's opt-in to printable cards and the public e-card (`settings.cardExport`), saved through the
 * normal save as an explicit boolean (the save merge keeps a key a save leaves out). Unset reads as off. The cards
 * themselves live on their own owner page, reached from here once the opt-in is saved.
 */
export function CardExportChoice({ value, cardsHref, onChange }: { value?: boolean; cardsHref: string; onChange: (on: boolean) => void }) {
  const hintId = useId();
  return (
    <div className="flex flex-col gap-2">
      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm font-medium text-foreground transition-[background-color,border-color] duration-150 hover:bg-muted/50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring motion-reduce:transition-none">
        <span>Allow printed cards & e-cards</span>
        <input
          type="checkbox"
          checked={value === true}
          onChange={(event) => onChange(event.target.checked)}
          aria-describedby={hintId}
          className="size-4 shrink-0 accent-primary"
        />
      </label>
      <p id={hintId} className="text-pretty text-xs leading-5 text-muted-foreground">
        A6 cards ready to print, with a QR code to the invitation once it is live. The general e-card carries only the names, the date and the
        colours of the invitation; a card per guest, with the name and personal link of that guest, can be downloaded by the owner only.
      </p>
      {value === true && (
        <Link
          href={cardsHref}
          className="inline-flex min-h-11 w-fit items-center rounded-lg text-sm font-semibold text-foreground underline decoration-border underline-offset-4 transition-colors duration-150 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
        >
          Open the cards page (save your changes first)
        </Link>
      )}
    </div>
  );
}

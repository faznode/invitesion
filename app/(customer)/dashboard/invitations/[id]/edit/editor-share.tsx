'use client';

import { useId } from 'react';

/**
 * G-035 (I-16): whether the guest page offers its share actions and Status / Story image (`settings.guestShare`), saved
 * through the normal save as an explicit boolean, because the save merge keeps a key a save leaves out. Unset reads as
 * shown. The classic layout is frozen (D-041) and never shows them, so the hint says so until a design family is chosen.
 */
export function GuestShareChoice({ value, classic, onChange }: { value?: boolean; classic: boolean; onChange: (shown: boolean) => void }) {
  const hintId = useId();
  return (
    <div className="flex flex-col gap-2">
      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm font-medium text-foreground transition-[background-color,border-color] duration-150 hover:bg-muted/50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring motion-reduce:transition-none">
        <span>Show the share button on the guest page</span>
        <input
          type="checkbox"
          checked={value !== false}
          onChange={(event) => onChange(event.target.checked)}
          aria-describedby={hintId}
          className="size-4 shrink-0 accent-primary"
        />
      </label>
      <p id={hintId} className="text-pretty text-xs leading-5 text-muted-foreground">
        {classic
          ? 'The classic layout has no share button. You can still copy the invitation link.'
          : 'Guests share the general link of the invitation, never their personal link. The Status / Story image carries only the names, the date and the colours of the invitation, the same as the link preview.'}
      </p>
    </div>
  );
}

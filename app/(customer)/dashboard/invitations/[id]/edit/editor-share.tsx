'use client';

import { useId } from 'react';
import { familyOf } from '@/lib/invitation/families';

/**
 * G-035 (I-16): whether the guest page offers its share actions and Status / Story image (`settings.guestShare`), saved
 * through the normal save as an explicit boolean, because the save merge keeps a key a save leaves out. Unset reads as
 * shown. The classic layout is frozen (D-041) and never shows them, so the hint says so until a design family is chosen.
 */
export function GuestShareChoice({ value, familyId, onChange }: { value?: boolean; familyId?: string; onChange: (shown: boolean) => void }) {
  const hintId = useId();
  const classic = !familyOf(familyId);
  return (
    <div className="flex flex-col gap-2">
      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 text-sm font-medium has-focus-visible:ring-2 has-focus-visible:ring-brand-200">
        <span>Show the share button on the guest page</span>
        <input
          type="checkbox"
          checked={value !== false}
          onChange={(event) => onChange(event.target.checked)}
          aria-describedby={hintId}
          className="h-4 w-4 shrink-0 accent-brand-600"
        />
      </label>
      <p id={hintId} className="text-pretty text-xs leading-5 text-slate-500">
        {classic
          ? 'The classic layout has no share button. Choose the Gapura, Kartu, Riang or Lontar layout above to show it.'
          : 'Guests share the general link of the invitation, never their personal link. The Status / Story image carries only the names, the date and the colours of the invitation, the same as the link preview.'}
      </p>
    </div>
  );
}

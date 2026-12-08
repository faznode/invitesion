'use client';

import { useId, useState } from 'react';
import { fromDateTimeLocal, pickerZoneFor, pickerZoneLabel, toDateTimeLocal } from '@/lib/invitation/datetime-local';

const UNREADABLE_NOTE = 'Waktu yang tersimpan tidak terbaca. Pilih ulang waktunya.';

/**
 * Step B.15, part 3 (CW-23, CW-29): a date and a time chosen from the browser's picker and kept as the value the
 * schema requires, an ISO string with an offset. The conversion is the tested pair in `lib/invitation/datetime-local.ts`;
 * the zone is the event's, never the one the host's device happens to be in.
 *
 * The caller decides what an emptied field means: it receives `undefined`, passes a `note` for the empty field, and
 * sets `invalid` where an empty field is a save the server refuses rather than a field not filled in yet. A stored
 * value nobody can read says so here.
 */
export function DateTimeInput({ label, value, zone, note, invalid = false, onChange }: {
  label: string;
  /** The stored value, or nothing. */
  value?: string | null;
  /** The invitation's zone as stored (`eventOperations.timezone`). */
  zone?: string | null;
  /** Shown under an empty field. */
  note?: string;
  /** The empty field is refused by the save, so its note is a problem and not a hint. */
  invalid?: boolean;
  /** The new stored value; `undefined` when the picker was emptied. */
  onChange: (next: string | undefined) => void;
}) {
  const id = useId();
  // Clearing one part of the picker empties its value for a moment. The zone is remembered across that, so the time
  // typed next still belongs to the same event in the same zone.
  const [lastZone, setLastZone] = useState(() => pickerZoneFor(value, zone));
  const timeZone = value ? pickerZoneFor(value, lastZone) : lastZone;
  const shown = toDateTimeLocal(value, timeZone);
  const unreadable = !shown && Boolean(value);
  const text = shown ? undefined : unreadable ? UNREADABLE_NOTE : note;
  const problem = Boolean(text) && (unreadable || invalid);
  const noteId = `${id}-note`;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="flex flex-wrap items-baseline gap-x-1.5 text-xs font-semibold text-slate-700">
        <span>{label}</span>
        <span className="font-normal text-slate-500">{`(${pickerZoneLabel(timeZone)})`}</span>
      </label>
      <input
        id={id}
        type="datetime-local"
        value={shown}
        aria-describedby={text ? noteId : undefined}
        aria-invalid={problem ? true : undefined}
        onChange={(event) => {
          setLastZone(timeZone);
          onChange(fromDateTimeLocal(event.target.value, timeZone));
        }}
        className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-100 aria-invalid:border-rose-400"
      />
      {text && <p id={noteId} className={`text-xs leading-relaxed ${problem ? 'text-rose-700' : 'text-slate-500'}`}>{text}</p>}
    </div>
  );
}

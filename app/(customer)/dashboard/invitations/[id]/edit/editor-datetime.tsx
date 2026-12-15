'use client';

import { useId, useState } from 'react';
import { cn } from '@/lib/utils';
import { ClockOccurrence } from '@/components/invitation/clock-occurrence';
import { localTimeChoices, pickerZoneFor, pickerZoneLabel, toDateTimeLocal } from '@/lib/invitation/datetime-local';

const UNREADABLE_NOTE = 'The saved time cannot be read. Choose the time again.';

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
  const [rejected, setRejected] = useState(false);
  const choices = localTimeChoices(shown, timeZone);
  const later = Boolean(value && choices[1] && Math.abs(Date.parse(value) - Date.parse(choices[1])) < 60_000);
  const text = rejected ? 'That time does not exist here because the clock changes. The previous value was kept.'
    : shown ? undefined : unreadable ? UNREADABLE_NOTE : note;
  const problem = Boolean(text) && (rejected || unreadable || invalid);
  const noteId = `${id}-note`;

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="flex flex-wrap items-baseline gap-x-1.5 text-sm font-semibold text-foreground">
        <span>{label}</span>
        <span className="break-all font-normal text-muted-foreground">{`(${pickerZoneLabel(timeZone)})`}</span>
      </label>
      <input
        id={id}
        type="datetime-local"
        value={shown}
        aria-describedby={text ? noteId : undefined}
        aria-invalid={problem ? true : undefined}
        onChange={(event) => {
          const local = event.target.value;
          const options = localTimeChoices(local, timeZone);
          if (local && !options.length) {
            setRejected(true);
            return;
          }
          setRejected(false);
          setLastZone(timeZone);
          onChange(later && options[1] ? options[1] : options[0]);
        }}
        className="min-h-11 w-full min-w-0 rounded-lg border border-input bg-card px-3 text-base text-foreground transition-[border-color] duration-150 hover:border-foreground/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:border-destructive motion-reduce:transition-none"
      />
      {text && <p id={noteId} role={problem ? 'alert' : undefined} className={cn('text-sm leading-relaxed', problem ? 'text-destructive' : 'text-muted-foreground')}>{text}</p>}
      {choices.length === 2 && (
        <ClockOccurrence label={label} choices={choices} later={later} onChange={(second) => {
          setRejected(false);
          onChange(choices[second ? 1 : 0]);
        }} />
      )}
    </div>
  );
}

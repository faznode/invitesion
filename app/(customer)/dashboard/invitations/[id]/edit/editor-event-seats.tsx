'use client';

import { useId } from 'react';
import { eventWithFullRule, eventWithSeats, seatsCannotBeSaved } from '@/lib/invitation/event-seats-field';
import { CAPACITY_MAX, readWhenFull } from '@/lib/invitation/rsvp-capacity';

type EventFields = Record<string, unknown>;

const FIELD = 'h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-100';

/**
 * Step E.4, slice 3, part 3: the seats of one event and what a reply meets once they are taken. The rule is shown only
 * beside a number, since it decides nothing without one. What each choice writes is `event-seats-field.ts`.
 */
export function EventSeatsField({ event, onChange }: { event: EventFields; onChange: (next: EventFields) => void }) {
  const id = useId();
  const limited = event.capacity !== undefined;
  const invalid = seatsCannotBeSaved(event.capacity);
  const queue = readWhenFull(event.whenFull) === 'queue';
  const shown = typeof event.capacity === 'number' && Number.isFinite(event.capacity) ? event.capacity : '';

  return (
    <fieldset className="mt-3 rounded-lg border border-slate-200 p-3">
      <legend className="px-1 text-xs font-semibold text-slate-700">Seats</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1.5" htmlFor={`${id}-seats`}>
          <span className="text-xs font-semibold text-slate-700">Seats at this event (optional)</span>
          <input
            id={`${id}-seats`}
            type="number"
            inputMode="numeric"
            min={1}
            max={CAPACITY_MAX}
            step={1}
            placeholder="No limit"
            value={shown}
            aria-invalid={invalid || undefined}
            aria-describedby={`${id}-help`}
            onChange={(e) => onChange(eventWithSeats(event, e.target.value))}
            className={FIELD}
          />
        </label>
        {limited && (
          <label className="block space-y-1.5" htmlFor={`${id}-rule`}>
            <span className="text-xs font-semibold text-slate-700">When every seat is taken</span>
            <select id={`${id}-rule`} value={queue ? 'queue' : 'refuse'} onChange={(e) => onChange(eventWithFullRule(event, e.target.value))} className={FIELD}>
              <option value="refuse">New replies are refused</option>
              <option value="queue">Guests join a waiting list</option>
            </select>
          </label>
        )}
      </div>
      <p id={`${id}-help`} className="mt-2 text-xs leading-relaxed text-slate-600">
        {!limited
          ? 'Leave this empty for an event without a limit.'
          : queue
            ? 'Each reply that says yes takes one seat per guest it brings. A party that no longer fits waits on a list, and you seat it from the Guests page.'
            : 'Each reply that says yes takes one seat per guest it brings. A reply that no longer fits is not saved, and the guest is told how many seats are left.'}
      </p>
      {invalid && (
        <p role="alert" className="mt-2 text-xs leading-relaxed text-rose-700">
          Seats are a whole number from 1 to {CAPACITY_MAX.toLocaleString('en-US')}, so this schedule is not saved. Change the number or clear the field.
        </p>
      )}
    </fieldset>
  );
}

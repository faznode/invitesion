'use client';

import { useId, useState } from 'react';
import { eventWithFullRule, eventWithSeats, ruleShown, ruleToRemember, seatsCannotBeSaved } from '@/lib/invitation/event-seats-field';
import { CAPACITY_MAX, readWhenFull, type WhenFull } from '@/lib/invitation/rsvp-capacity';

type EventFields = Record<string, unknown>;

const FIELD =
  'min-h-11 h-11 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground tabular-nums transition-[border-color] duration-150 hover:border-foreground/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:border-destructive motion-reduce:transition-none';

/**
 * Step E.4, slice 3, part 3: the seats of one event and what a reply meets once they are taken. The rule is shown only
 * beside a number, since it decides nothing without one, and it is always the rule the event stores (`ruleShown`).
 * What each choice writes is `event-seats-field.ts`.
 *
 * Slice 4 (D-137): the choice for a full event is remembered here while the host edits, never in the stored event, so
 * deleting the number and typing another keeps a waiting list a waiting list. The card is keyed by the event's id
 * (`editor.tsx`), so what is remembered stays with its event through moves and removals.
 *
 * The two notes say what a saved number does to the waiting list since D-139 and D-141: the pass after the save seats
 * the parties that fit. The field itself still reads and writes no guest; the pass is the content facade's.
 *
 * `offered` is the occasion's profile (`eventSeatsOffered`). A stored limit is shown whatever the profile, so it can be
 * read and lifted; once the host has typed in the field it stays for this visit, so an emptied number can be typed
 * again instead of the field vanishing under the cursor.
 */
export function EventSeatsField({ event, offered, onChange }: { event: EventFields; offered: boolean; onChange: (next: EventFields) => void }) {
  const id = useId();
  const [remembered, setRemembered] = useState<WhenFull>(() => readWhenFull(event.whenFull));
  const [edited, setEdited] = useState(false);
  const limited = event.capacity !== undefined;
  if (!offered && !limited && !edited) return null;

  const invalid = seatsCannotBeSaved(event.capacity);
  const queue = ruleShown(event) === 'queue';
  const shown = typeof event.capacity === 'number' && Number.isFinite(event.capacity) ? event.capacity : '';

  const typeSeats = (typed: string) => {
    const rule = ruleToRemember(event, remembered);
    setRemembered(rule);
    setEdited(true);
    onChange(eventWithSeats(event, typed, rule));
  };
  const chooseRule = (rule: string) => {
    setRemembered(readWhenFull(rule));
    setEdited(true);
    onChange(eventWithFullRule(event, rule));
  };

  return (
    <fieldset className="mt-3 rounded-lg border border-border bg-muted/35 p-3.5">
      <legend className="px-1 text-xs font-semibold text-foreground">Seats</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1.5" htmlFor={`${id}-seats`}>
          <span className="text-xs font-semibold text-foreground">Seats at this event (optional)</span>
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
            onChange={(e) => typeSeats(e.target.value)}
            className={FIELD}
          />
        </label>
        {limited && (
          <label className="block space-y-1.5" htmlFor={`${id}-rule`}>
            <span className="text-xs font-semibold text-foreground">When every seat is taken</span>
            <select id={`${id}-rule`} value={queue ? 'queue' : 'refuse'} onChange={(e) => chooseRule(e.target.value)} className={FIELD}>
              <option value="refuse">New replies are refused</option>
              <option value="queue">Guests join a waiting list</option>
            </select>
          </label>
        )}
      </div>
      <p id={`${id}-help`} className="mt-2 text-xs leading-relaxed text-muted-foreground">
        {!limited
          ? 'Leave this empty for an event without a limit.'
          : queue
            ? 'Each reply that says yes takes one seat per guest it brings. A party that no longer fits waits on a list. Seats that become free go to the list in the order it was joined, and a party is seated together once it fits.'
            : 'Each reply that says yes takes one seat per guest it brings. A reply that no longer fits is not saved, and the guest is told how many seats are left.'}
      </p>
      {limited && (
        <p data-seats-edit-note className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Saving a larger number seats the waiting parties that now fit, in the order they joined. Clearing the number seats the whole list. A smaller number unseats nobody: it changes only what new replies meet.
        </p>
      )}
      {invalid && (
        <p role="alert" className="mt-2 text-xs leading-relaxed font-medium text-destructive">
          Seats are a whole number from 1 to {CAPACITY_MAX.toLocaleString('en-US')}, so this schedule is not saved. Change the number or clear the field.
        </p>
      )}
    </fieldset>
  );
}

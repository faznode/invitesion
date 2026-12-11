/**
 * Step E.4, slice 3, part 3: what the editor's seats field writes into one event, and when it says the number cannot
 * be saved. The stored fields are `events[].capacity` and `events[].whenFull` (`detail-config.ts`); what they mean to a
 * reply is `rsvp-capacity.ts`, and both reply writers follow them (D-134, D-135).
 *
 * The events array is replaced whole by a save, so a key this file removes is gone from the stored event: that is how a
 * limit is lifted. Both content writers store the two keys as sent and refuse what the schema refuses
 * (`scripts/verify-content-api.ts`, the check that names E.4).
 *
 * Slice 4 (D-137): the host's choice for a full event outlives the number. An event without seats still stores no rule,
 * since a rule without seats decides nothing; the field remembers the choice (`ruleToRemember`) and `eventWithSeats`
 * puts it back with the next number. Deleting the number to type another one passes through the empty field, and before
 * this it silently turned a waiting list into "refused".
 *
 * Nothing here reads or writes a guest's row. The waiting list is `guests.rsvp_waiting`; a save of the events never
 * touches it (`scripts/verify-content-api.ts`, the check that names the waiting list).
 */
import { readCapacity, readWhenFull, type WhenFull } from './rsvp-capacity';

type EventFields = Record<string, unknown>;

/**
 * The event after the host typed into the seats field. An empty field lifts the limit and takes the stored rule with
 * it. Any other text is kept as the number it reads as, also one the schema refuses, so the field keeps showing what
 * was typed and `seatsCannotBeSaved` can say why the save will not take it. `rule` is the choice in force for a full
 * event: the event's own while it has seats, else the one the field remembers from before the number was emptied.
 */
export function eventWithSeats<T extends EventFields>(event: T, typed: string, rule: WhenFull = readWhenFull(event.whenFull)): T {
  const text = typed.trim();
  if (text === '') {
    const { capacity: _capacity, whenFull: _whenFull, ...open } = event;
    return open as T;
  }
  return eventWithFullRule({ ...event, capacity: Number(text) }, rule);
}

/**
 * The event after the host chose what a full event does. `queue` is stored; refusing is the meaning of an event without
 * the key (`readWhenFull`), so it is stored as no key, as every event was before the field existed.
 */
export function eventWithFullRule<T extends EventFields>(event: T, rule: string): T {
  if (rule === 'queue') return { ...event, whenFull: 'queue' };
  const { whenFull: _whenFull, ...refusing } = event;
  return refusing as T;
}

/**
 * The choice the field keeps while the host edits: the event's own rule while it has seats (so the remembered choice
 * can never disagree with what is stored and shown), else what was remembered before the number was emptied.
 */
export function ruleToRemember(event: EventFields, remembered: WhenFull): WhenFull {
  return event.capacity !== undefined ? readWhenFull(event.whenFull) : remembered;
}

/**
 * The rule the field may show: only beside seats, and only the one the event stores. An event without seats shows no
 * choice, whatever is remembered, because no choice applies to it.
 */
export function ruleShown(event: EventFields): WhenFull | null {
  return event.capacity !== undefined ? readWhenFull(event.whenFull) : null;
}

/** A capacity is present and is not one the schema stores: the save refuses the schedule, and the field says so first. */
export function seatsCannotBeSaved(capacity: unknown): boolean {
  return capacity !== undefined && readCapacity(capacity) === null;
}

/**
 * Step E.4, slice 3, part 3: what the editor's seats field writes into one event, and when it says the number cannot
 * be saved. The stored fields are `events[].capacity` and `events[].whenFull` (`detail-config.ts`); what they mean to a
 * reply is `rsvp-capacity.ts`, and both reply writers follow them (D-134, D-135).
 *
 * The events array is replaced whole by a save, so a key this file removes is gone from the stored event: that is how a
 * limit is lifted. Both content writers store the two keys as sent and refuse what the schema refuses
 * (`scripts/verify-content-api.ts`, the check that names E.4).
 */
import { readCapacity } from './rsvp-capacity';

type EventFields = Record<string, unknown>;

/**
 * The event after the host typed into the seats field. An empty field lifts the limit and takes the rule with it, since
 * a rule without seats decides nothing. Any other text is kept as the number it reads as, also one the schema refuses,
 * so the field keeps showing what was typed and `seatsCannotBeSaved` can say why the save will not take it.
 */
export function eventWithSeats<T extends EventFields>(event: T, typed: string): T {
  const text = typed.trim();
  if (text === '') {
    const { capacity: _capacity, whenFull: _whenFull, ...open } = event;
    return open as T;
  }
  return { ...event, capacity: Number(text) };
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

/** A capacity is present and is not one the schema stores: the save refuses the schedule, and the field says so first. */
export function seatsCannotBeSaved(capacity: unknown): boolean {
  return capacity !== undefined && readCapacity(capacity) === null;
}

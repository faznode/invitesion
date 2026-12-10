/**
 * Step E.4, slices 1 and 2: the capacity rule of an event, as pure functions over plain data, and the setting an event
 * stores (`events[].capacity`, `events[].whenFull` in `detail-config.ts`, which reads this file's two constants). No
 * reply writer and no screen reads it yet: the count under the invitation's row lock in both reply writers, the
 * editor's field and the host's promotion are the slices after it (`docs/build/progress.md` §2). The engine's port is `services/api/src/rsvp/capacity.rs`, and
 * `contracts/vectors/rsvp-capacity.json` runs against both, so a change to the rule starts with the vectors.
 *
 * The rule in one paragraph: a capacity is a number of seats, and an "attending" answer holds as many seats as people it
 * brings. An answer is accepted while the seats it asks for fit beside the seats the other guests hold. When it does not
 * fit, the host's setting decides: the answer is refused and the guest reads how many seats they may still have, or the
 * whole party waits on the list and holds no seat. A guest never loses a seat they hold: keeping or lowering an answer
 * is always accepted, even after the host lowered the capacity, and a seated guest who asks for more than fits is
 * refused and stays seated, never moved to the waiting list. The host's own override is not asked this rule: promoting
 * a guest from the list is the host's decision, and `capacityStanding` tells them where the event stands.
 */

/** The largest capacity a host may set. Above it the number is no capacity at all. */
export const CAPACITY_MAX = 100_000;

export const WHEN_FULL = ['refuse', 'queue'] as const;
/** What happens to an answer that no longer fits: it is refused, or the party waits on the list. */
export type WhenFull = (typeof WHEN_FULL)[number];

/** A stored capacity is a whole number from 1 to `CAPACITY_MAX`. Anything else means the event has no limit. */
export function readCapacity(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= CAPACITY_MAX ? value : null;
}

/** Only the exact word `queue` opens a waiting list; any other stored value refuses. */
export function readWhenFull(value: unknown): WhenFull {
  return value === 'queue' ? 'queue' : 'refuse';
}

/** The setting one event carries: its seats, `null` without a limit, and what an answer that no longer fits meets. */
export type CapacitySetting = { capacity: number | null; whenFull: WhenFull };

/**
 * Step E.4, slice 2: the setting of a stored event (`events[].capacity`, `events[].whenFull`). The schema lets only a
 * capacity and one of the two words through, so on a config that passed a read this changes nothing; it is written the
 * lenient way all the same, so a caller that holds a raw event cannot turn a damaged value into a limit.
 */
export function capacitySettingOf(event: { capacity?: unknown; whenFull?: unknown }): CapacitySetting {
  return { capacity: readCapacity(event.capacity), whenFull: readWhenFull(event.whenFull) };
}

/**
 * The seats stored answers hold. A CONFIRMED row holds its attending count, and one seat when no usable count is stored
 * (an answer from before B-007): one is the least it can hold. Every other status holds none, a waiting guest included.
 */
export function seatsTaken(rows: readonly { rsvpStatus: string; attendingCount: number | null }[]): number {
  let seats = 0;
  for (const { rsvpStatus, attendingCount } of rows) {
    if (rsvpStatus !== 'CONFIRMED') continue;
    seats += typeof attendingCount === 'number' && Number.isInteger(attendingCount) && attendingCount >= 1 ? attendingCount : 1;
  }
  return seats;
}

export type CapacityQuestion = {
  capacity: number | null;
  whenFull: WhenFull;
  /** `seatsTaken` over every row but this guest's own, read under the lock that also covers the write. */
  seatsTakenByOthers: number;
  /** The seats this guest's stored answer holds; 0 when it holds none. */
  seatsHeld: number;
  /** The seats the new answer asks for; 0 for a decline or a "maybe". */
  seatsAsked: number;
};

export type CapacityDecision =
  | { kind: 'accept' }
  /** Nothing is written. `seatsAvailable` is the most this guest may hold now, never less than what they hold. */
  | { kind: 'full'; seatsAvailable: number }
  /** The whole party waits on the list and holds no seat; a party is never split between seats and the list. */
  | { kind: 'queue' };

export function decideCapacity(question: CapacityQuestion): CapacityDecision {
  if (question.capacity === null) return { kind: 'accept' };
  const seatsAvailable = Math.max(question.seatsHeld, question.capacity - question.seatsTakenByOthers, 0);
  if (question.seatsAsked <= seatsAvailable) return { kind: 'accept' };
  if (question.whenFull === 'queue' && question.seatsHeld === 0) return { kind: 'queue' };
  return { kind: 'full', seatsAvailable };
}

/** Where an event stands for its host: the seats left, or by how many the answers exceed the capacity. */
export function capacityStanding(capacity: number | null, seats: number): { seatsLeft: number | null; seatsOver: number } {
  if (capacity === null) return { seatsLeft: null, seatsOver: 0 };
  return { seatsLeft: Math.max(0, capacity - seats), seatsOver: Math.max(0, seats - capacity) };
}

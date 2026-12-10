// Step E.4, slice 1: the capacity rule as shared vectors (`contracts/vectors/rsvp-capacity.json`), run here against
// the TypeScript rule. The engine's port passes the same file (`services/api/tests/rsvp_capacity_vectors.rs`). No reply
// writer calls the rule yet; the last test holds that, so the slice that wires it changes this file on purpose.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  CAPACITY_MAX,
  capacityStanding,
  decideCapacity,
  readCapacity,
  readWhenFull,
  seatsTaken,
  type CapacityDecision,
  type WhenFull,
} from '../lib/invitation/rsvp-capacity';

type Vectors = {
  capacityMax: number;
  capacity: { value: unknown; expected: number | null }[];
  whenFull: { value: unknown; expected: WhenFull }[];
  seats: { name: string; rows: { rsvpStatus: string; attendingCount: number | null }[]; expected: number }[];
  decisions: {
    name: string;
    capacity: number | null;
    whenFull: WhenFull;
    seatsTakenByOthers: number;
    seatsHeld: number;
    seatsAsked: number;
    expected: CapacityDecision;
  }[];
  standing: { capacity: number | null; seats: number; expected: { seatsLeft: number | null; seatsOver: number } }[];
};

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const vectors = JSON.parse(source('contracts/vectors/rsvp-capacity.json')) as Vectors;

test('E.4: a stored capacity is a whole number of seats, and anything else is no limit', () => {
  assert.equal(vectors.capacityMax, CAPACITY_MAX);
  assert.ok(vectors.capacity.length >= 12);
  for (const { value, expected } of vectors.capacity) assert.equal(readCapacity(value), expected, JSON.stringify(value));
});

test('E.4: only the exact word opens a waiting list', () => {
  for (const { value, expected } of vectors.whenFull) assert.equal(readWhenFull(value), expected, JSON.stringify(value));
});

test('E.4: only an attending answer holds seats', () => {
  for (const { name, rows, expected } of vectors.seats) assert.equal(seatsTaken(rows), expected, name);
});

test('E.4: every decision of the vectors', () => {
  assert.ok(vectors.decisions.length >= 19);
  for (const { name, expected, ...question } of vectors.decisions) assert.deepEqual(decideCapacity(question), expected, name);
  const kinds = new Set(vectors.decisions.map((vector) => vector.expected.kind));
  assert.deepEqual([...kinds].sort(), ['accept', 'full', 'queue']);
});

test('E.4: where an event stands for its host', () => {
  for (const { capacity, seats, expected } of vectors.standing) assert.deepEqual(capacityStanding(capacity, seats), expected);
});

test('E.4: an accepted answer never takes a seat that is not there, and no guest loses a seat they hold', () => {
  for (let capacity = 1; capacity <= 6; capacity += 1) {
    for (let others = 0; others <= 8; others += 1) {
      for (let held = 0; held <= 4; held += 1) {
        for (let asked = 0; asked <= 6; asked += 1) {
          for (const whenFull of ['refuse', 'queue'] as const) {
            const decision = decideCapacity({ capacity, whenFull, seatsTakenByOthers: others, seatsHeld: held, seatsAsked: asked });
            const where = JSON.stringify({ capacity, others, held, asked, whenFull });
            if (asked <= held) assert.equal(decision.kind, 'accept', `keeping or lowering is always accepted: ${where}`);
            if (decision.kind === 'accept' && asked > held) assert.ok(others + asked <= capacity, `accepted past the capacity: ${where}`);
            if (decision.kind === 'queue') assert.equal(held, 0, `a seated guest was moved to the list: ${where}`);
            if (decision.kind === 'full') {
              assert.ok(decision.seatsAvailable >= held, `the guest was told fewer seats than they hold: ${where}`);
              assert.ok(asked > decision.seatsAvailable, `refused although it fits: ${where}`);
            }
          }
        }
      }
    }
  }
});

test('E.4, slices 1 and 2: the schema reads the rule\'s two constants; no reply writer and no page calls the rule yet', () => {
  const callers: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.tsx?$/.test(name) && path !== join('lib', 'invitation', 'rsvp-capacity.ts') && /from '[^']*rsvp-capacity'/.test(readFileSync(path, 'utf8'))) callers.push(path);
    }
  };
  for (const root of ['app', 'components', 'lib']) walk(root);
  // Slice 3, part 1 adds the count over the guests' rows, which asks the rule. Part 2 (D-134) adds the reply writer's
  // transaction (it asks whether any event has a capacity before it reads the other guests) and the waiting list (the
  // seats a queued party asked for); `tests/e4-event-seats.test.ts` holds that the transaction is the count's one caller.
  assert.deepEqual(
    callers,
    [join('lib', 'invitation', 'detail-config.ts'), join('lib', 'invitation', 'rsvp-commit.ts'), join('lib', 'invitation', 'rsvp-event-seats.ts'), join('lib', 'invitation', 'rsvp-waiting.ts')],
    'the slice that wires the rule into a writer changes this expectation and adds its own proof',
  );
});

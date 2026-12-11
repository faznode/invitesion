// Step E.4, slice 3, part 1: how an event's seats are counted and what a whole reply meets, as shared vectors (the
// lists `eventSeats` and `writes` of `contracts/vectors/rsvp-capacity.json`), run here against the TypeScript rule. The
// engine's port passes the same lists (`services/api/tests/rsvp_capacity_vectors.rs`). Since part 2 the TypeScript reply
// writer's transaction is the count's one caller; the last test holds that and the transaction's lock order.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { eventRsvpSummary } from '../lib/invitation/rsvp-events';
import { decideSeats, seatsHeldAt, type SeatEvent, type SeatMode, type SeatRow, type SeatsDecision } from '../lib/invitation/rsvp-event-seats';

type Vectors = {
  eventSeats: { name: string; row: SeatRow; event: SeatEvent & { title: string }; mode: SeatMode; expected: number }[];
  writes: {
    name: string;
    events: (SeatEvent & { title: string })[];
    mode: SeatMode;
    others: SeatRow[];
    stored: SeatRow;
    next: SeatRow;
    expected: SeatsDecision;
  }[];
};

const vectors = JSON.parse(readFileSync(join(process.cwd(), 'contracts/vectors/rsvp-capacity.json'), 'utf8')) as Vectors;

test('E.4: the seats one stored row holds at one event', () => {
  assert.ok(vectors.eventSeats.length >= 21);
  for (const { name, row, event, mode, expected } of vectors.eventSeats) assert.equal(seatsHeldAt(row, event, mode), expected, name);
  const names = vectors.eventSeats.map((vector) => vector.name);
  assert.equal(new Set(names).size, names.length, 'every case has its own name');
});

test('E.4: every write of the vectors is accepted, refused or queued', () => {
  assert.ok(vectors.writes.length >= 19);
  for (const { name, expected, ...question } of vectors.writes) assert.deepEqual(decideSeats(question), expected, name);
  assert.deepEqual([...new Set(vectors.writes.map((vector) => vector.expected.kind))].sort(), ['accept', 'full', 'queue']);
  const names = vectors.writes.map((vector) => vector.name);
  assert.equal(new Set(names).size, names.length, 'every case has its own name');
});

test('E.4: an accepted reply never takes a seat that is not there at any event, and a refusal names only events that do not fit', () => {
  const mode: SeatMode = { perEvent: false, inviteOnly: false };
  const pending: SeatRow = { rsvpStatus: 'PENDING', attendingCount: null };
  const party = (seats: number): SeatRow => (seats === 0 ? pending : { rsvpStatus: 'CONFIRMED', attendingCount: seats });
  let asked = 0;
  for (const first of [1, 2, 3]) {
    for (const second of [null, 1, 2, 3]) {
      for (const whenFull of ['refuse', 'queue'] as const) {
        for (let others = 0; others <= 4; others += 1) {
          for (let held = 0; held <= 3; held += 1) {
            for (let want = 0; want <= 4; want += 1) {
              const events: SeatEvent[] = [{ id: 'a', capacity: first, whenFull }, { id: 'b', ...(second !== null && { capacity: second }) }];
              const decision = decideSeats({ events, mode, others: [party(others)], stored: party(held), next: party(want) });
              const where = JSON.stringify({ first, second, whenFull, others, held, want });
              const limits = [first, ...(second === null ? [] : [second])];
              asked += 1;
              if (want <= held) assert.equal(decision.kind, 'accept', `keeping or lowering is always accepted: ${where}`);
              if (decision.kind === 'accept' && want > held) for (const limit of limits) assert.ok(others + want <= limit, `accepted past a capacity: ${where}`);
              if (decision.kind === 'queue') {
                assert.equal(held, 0, `a seated guest was moved to a list: ${where}`);
                assert.deepEqual(decision.eventIds, ['a'], `only the event with a list queues: ${where}`);
                if (second !== null) assert.ok(others + want <= second, `queued although the other event refuses: ${where}`);
              }
              if (decision.kind === 'full') {
                assert.ok(decision.events.length >= 1);
                for (const { seatsAvailable } of decision.events) assert.ok(seatsAvailable >= held && want > seatsAvailable, `named an event that fits: ${where}`);
              }
            }
          }
        }
      }
    }
  }
  assert.equal(asked, 3 * 4 * 2 * 5 * 4 * 5);
});

test('E.4: with an answer per event each event is decided on its own seats, and a refusal wins over a waiting list', () => {
  const mode: SeatMode = { perEvent: true, inviteOnly: false };
  const answer = (seats: number) => (seats > 0 ? { status: 'CONFIRMED', attending: seats } : { status: 'DECLINED', attending: 0 });
  const row = (a: number, b: number): SeatRow => ({
    rsvpStatus: a + b > 0 ? 'CONFIRMED' : 'DECLINED',
    attendingCount: Math.max(a, b),
    rsvpEventAnswers: { a: answer(a), b: answer(b) },
  });
  const fits = (capacity: number, others: number, held: number, want: number) => want <= Math.max(held, capacity - others, 0);
  let asked = 0;
  for (const whenFull of ['refuse', 'queue'] as const) {
    for (const capA of [1, 2]) {
      for (const capB of [1, 2]) {
        // Event `a` follows the host's setting; event `b` always refuses.
        const events: SeatEvent[] = [{ id: 'a', capacity: capA, whenFull }, { id: 'b', capacity: capB }];
        for (let oa = 0; oa <= 2; oa += 1) for (let ob = 0; ob <= 2; ob += 1) for (let ha = 0; ha <= 2; ha += 1) for (let hb = 0; hb <= 2; hb += 1) for (let wa = 0; wa <= 3; wa += 1) for (let wb = 0; wb <= 3; wb += 1) {
          const decision = decideSeats({ events, mode, others: [row(oa, ob)], stored: row(ha, hb), next: row(wa, wb) });
          const where = JSON.stringify({ whenFull, capA, capB, oa, ob, ha, hb, wa, wb });
          const fitsA = fits(capA, oa, ha, wa);
          const fitsB = fits(capB, ob, hb, wb);
          const refusedAtA = !fitsA && (whenFull === 'refuse' || ha > 0);
          asked += 1;
          if (fitsA && fitsB) assert.deepEqual(decision, { kind: 'accept' }, where);
          else if (refusedAtA || !fitsB) {
            assert.equal(decision.kind, 'full', where);
            if (decision.kind === 'full') assert.deepEqual(decision.events.map((event) => event.eventId), [...(refusedAtA ? ['a'] : []), ...(fitsB ? [] : ['b'])], where);
          } else assert.deepEqual(decision, { kind: 'queue', eventIds: ['a'] }, where);
        }
      }
    }
  }
  assert.equal(asked, 2 * 2 * 2 * 3 ** 4 * 4 ** 2);
});

test('E.4: the count agrees with the host\'s per-event summary wherever every attending answer carries its count', () => {
  const events = [{ id: 'talk', title: 'Talk' }, { id: 'vip', title: 'Reception', inviteOnly: true }];
  const rows: (SeatRow & { rsvpEventAnswers: unknown })[] = [
    { rsvpStatus: 'CONFIRMED', attendingCount: 4, rsvpEventAnswers: { talk: { status: 'CONFIRMED', attending: 2 }, vip: { status: 'CONFIRMED', attending: 4 } }, invitedEventIds: ['vip'] },
    { rsvpStatus: 'CONFIRMED', attendingCount: 3, rsvpEventAnswers: { talk: { status: 'CONFIRMED', attending: 3 }, vip: { status: 'CONFIRMED', attending: 3 } }, invitedEventIds: [] },
    { rsvpStatus: 'DECLINED', attendingCount: 0, rsvpEventAnswers: { talk: { status: 'DECLINED', attending: 0 } } },
    // Answered once before the host asked per event: no answer for either event, so no seat at either.
    { rsvpStatus: 'CONFIRMED', attendingCount: 5, rsvpEventAnswers: null },
  ];
  const summary = eventRsvpSummary(rows, events, true);
  for (const event of events) {
    const counted = rows.reduce((seats, row) => seats + seatsHeldAt(row, event, { perEvent: true, inviteOnly: true }), 0);
    assert.equal(counted, summary.find((entry) => entry.id === event.id)?.seats, event.id);
  }
});

test('E.4, slice 3, part 2, slices 4 and 5: the decision is asked under the invitation\'s lock only; the host\'s standing only counts', () => {
  const callers: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.tsx?$/.test(name) && /from '[^']*rsvp-event-seats'/.test(readFileSync(path, 'utf8'))) callers.push(path);
    }
  };
  for (const root of ['app', 'components', 'lib']) walk(root);
  // Part 2 (D-134): `commitGuestRsvp` asks the count under the invitation's lock; its proof on a database is
  // `scripts/verify-rsvp-capacity.ts`. A second caller of the decision would be a decision outside that lock.
  // Slice 4 adds one reader: the host's standing (`rsvp-standing.ts`) counts each row's seats with `seatsHeldAt`, so the
  // number the host reads is the number a reply is held to. It shows; it never decides whether a reply fits.
  // Slice 5 (D-139): the rule that seats the waiting list (`rsvp-promotion.ts`) asks the same count for each party. It is
  // pure; the one file that stores its answer (`rsvp-seat-waiting.ts`) runs inside the reply's or the override's
  // transaction, or takes the invitation's lock itself, so this second caller is still a decision under that lock.
  assert.deepEqual(callers, [join('lib', 'invitation', 'rsvp-commit.ts'), join('lib', 'invitation', 'rsvp-promotion.ts'), join('lib', 'invitation', 'rsvp-standing.ts')]);
  const promotion = readFileSync(join('lib', 'invitation', 'rsvp-promotion.ts'), 'utf8');
  assert.doesNotMatch(promotion, /drizzle|@\/lib\/db|\bawait\b/, 'the seating rule is pure: no database, nothing to wait for');
  const ruleCallers: string[] = [];
  const walkRule = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walkRule(path);
      else if (/\.tsx?$/.test(name) && /\bseatWaitingList\(/.test(readFileSync(path, 'utf8')) && !path.endsWith('rsvp-promotion.ts')) ruleCallers.push(path);
    }
  };
  for (const root of ['app', 'components', 'lib']) walkRule(root);
  assert.deepEqual(ruleCallers, [join('lib', 'invitation', 'rsvp-seat-waiting.ts')], 'one file stores what the seating rule answers');
  const seating = readFileSync(join('lib', 'invitation', 'rsvp-seat-waiting.ts'), 'utf8');
  const pass = seating.slice(seating.indexOf('export async function seatWaitingListOf'), seating.indexOf('export async function seatWaitingAfterSave'));
  assert.ok(pass.indexOf(".for('no key update')") > 0 && pass.indexOf(".for('no key update')") < pass.indexOf('seatWaitingInTransaction(tx'), 'the pass of its own takes the invitation\'s lock before it seats anybody');
  const standing = readFileSync(join('lib', 'invitation', 'rsvp-standing.ts'), 'utf8');
  assert.match(standing, /import \{ seatsHeldAt, type SeatEvent, type SeatMode, type SeatRow \} from '\.\/rsvp-event-seats';/);
  assert.doesNotMatch(standing, /decideSeats|decideCapacity/, 'the standing decides nothing');
  const writer = readFileSync(join('app', 'i', '[slug]', 'actions.ts'), 'utf8');
  assert.match(writer, /commitGuestRsvp\(db, /, 'the public reply action writes through the locked transaction');
  assert.doesNotMatch(writer, /tx\.update\(guests\)/, 'and holds no reply write of its own');
  const commit = readFileSync(join('lib', 'invitation', 'rsvp-commit.ts'), 'utf8');
  const order = ['.from(invitations)', '.from(guests)', 'decideSeats(', 'recordIdempotent(', '.update(guests)'].map((needle) => commit.indexOf(needle));
  assert.ok(order.every((at, i) => at > 0 && (i === 0 || order[i - 1] < at)), 'lock order: the invitation, the guest, the count, the key, then the write');
});

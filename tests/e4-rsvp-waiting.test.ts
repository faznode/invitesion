// Step E.4, slice 3, part 2 (D-134): the waiting list as a guest's row stores it, the row a queued reply stores, what
// the host's answer does to the list, and that the follow-up lists leave a waiting party out. The writer's transaction
// itself is proven on a database by `scripts/verify-rsvp-capacity.ts`.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { analyticsTotals, followUpKind, followUpLists, type AnalyticsGuest } from '../lib/invitation/host-analytics';
import { normalizeStoredConfig } from '../lib/invitation/content-read';
import { seatsTaken } from '../lib/invitation/rsvp-capacity';
import { decideHostRsvp } from '../lib/invitation/rsvp-decision';
import { seatsHeldAt } from '../lib/invitation/rsvp-event-seats';
import type { AskedEvent } from '../lib/invitation/rsvp-events';
import { seatWaitingList, type PromotionRow } from '../lib/invitation/rsvp-promotion';
import { isWaiting, queuedReply, readWaiting, waitingAfterHostAnswer, waitingListOf, type ReplyWrite } from '../lib/invitation/rsvp-waiting';

const JOINED = '2026-12-10T08:00:00.000Z';
const NOW = new Date('2026-12-10T09:30:00.000Z');
const asked = [{ id: 'gala', title: 'Gala' }, { id: 'tour', title: 'Tour' }] as AskedEvent[];

test('E.4: the stored waiting list is read leniently, entry by entry', () => {
  assert.deepEqual(readWaiting({ joinedAt: JOINED, events: [{ id: 'gala', party: 2 }] }), { joinedAt: JOINED, events: [{ id: 'gala', party: 2 }] });
  for (const raw of [null, undefined, 'gala', 7, [], {}, { joinedAt: JOINED }, { joinedAt: 'soon', events: [{ id: 'gala', party: 1 }] }, { joinedAt: JOINED, events: [] }, { joinedAt: JOINED, events: 'gala' }]) {
    assert.equal(readWaiting(raw), null, JSON.stringify(raw));
  }
  // A damaged entry costs only itself; a repeated event is read once.
  const mixed = { joinedAt: JOINED, events: [{ id: 'gala', party: 0 }, { id: '', party: 1 }, { id: 'tour', party: 1.5 }, null, { id: 'tour', party: 3 }, { id: 'tour', party: 9 }, { id: 'big', party: 100_001 }] };
  assert.deepEqual(readWaiting(mixed), { joinedAt: JOINED, events: [{ id: 'tour', party: 3 }] });
  assert.equal(isWaiting({ rsvpWaiting: mixed }), true);
  assert.equal(isWaiting({ rsvpWaiting: { joinedAt: JOINED, events: [{ id: 'gala', party: 0 }] } }), false);
  assert.equal(isWaiting({}), false);
});

test('E.4: one answer for the invitation queues as "no answer yet", holding no seat at any event', () => {
  const stored = queuedReply({ write: { status: 'CONFIRMED', attendingCount: 3 }, eventIds: ['gala'], asked: [], storedWaiting: null, now: NOW });
  assert.deepEqual(stored, { rsvpStatus: 'PENDING', attendingCount: null, rsvpWaiting: { joinedAt: NOW.toISOString(), events: [{ id: 'gala', party: 3 }] } });
  for (const id of ['gala', 'tour']) assert.equal(seatsHeldAt(stored, { id, capacity: 1 }, { perEvent: false, inviteOnly: false }), 0, id);
  // An attending answer with no usable count asked for one seat (D-131), and per-event answers of an earlier setting are cleared.
  const legacy = queuedReply({ write: { status: 'CONFIRMED', attendingCount: null, rsvpEventAnswers: { gala: { status: 'CONFIRMED', attending: 2 } } }, eventIds: ['gala', 'tour'], asked: [], storedWaiting: null, now: NOW });
  assert.deepEqual(legacy.rsvpWaiting.events, [{ id: 'gala', party: 1 }, { id: 'tour', party: 1 }]);
  assert.equal(legacy.rsvpEventAnswers, null);
});

test('E.4: with an answer per event the queued events are not stored and the others keep their seats', () => {
  const answers = { gala: { status: 'CONFIRMED' as const, attending: 2 }, tour: { status: 'CONFIRMED' as const, attending: 4 } };
  const stored = queuedReply({ write: { status: 'CONFIRMED', attendingCount: 4, rsvpEventAnswers: answers }, eventIds: ['tour'], asked, storedWaiting: null, now: NOW });
  assert.deepEqual(stored, {
    rsvpStatus: 'CONFIRMED',
    attendingCount: 2,
    rsvpEventAnswers: { gala: { status: 'CONFIRMED', attending: 2 } },
    rsvpWaiting: { joinedAt: NOW.toISOString(), events: [{ id: 'tour', party: 4 }] },
  });
  const mode = { perEvent: true, inviteOnly: false };
  assert.equal(seatsHeldAt(stored, { id: 'gala' }, mode), 2);
  assert.equal(seatsHeldAt(stored, { id: 'tour' }, mode), 0);
  // Every answered event queued: nothing is left, so the overall answer is "no answer yet".
  const all = queuedReply({ write: { status: 'CONFIRMED', attendingCount: 4, rsvpEventAnswers: answers }, eventIds: ['gala', 'tour'], asked, storedWaiting: null, now: NOW });
  assert.deepEqual([all.rsvpStatus, all.attendingCount, all.rsvpEventAnswers], ['PENDING', null, null]);
  // Declining the other event while waiting for one: the decline is stored, the overall answer stays open.
  const declined = queuedReply({ write: { status: 'CONFIRMED', attendingCount: 4, rsvpEventAnswers: { gala: { status: 'DECLINED', attending: 0 }, tour: answers.tour } }, eventIds: ['tour'], asked, storedWaiting: null, now: NOW });
  assert.deepEqual([declined.rsvpStatus, declined.attendingCount], ['PENDING', null]);
});

test('E.4: a party that already waits keeps the time it joined', () => {
  const waiting = { joinedAt: JOINED, events: [{ id: 'gala', party: 1 }] };
  const again = queuedReply({ write: { status: 'CONFIRMED', attendingCount: 2 }, eventIds: ['gala'], asked: [], storedWaiting: waiting, now: NOW });
  assert.deepEqual(again.rsvpWaiting, { joinedAt: JOINED, events: [{ id: 'gala', party: 2 }] });
});

test('E.4: the host\'s answer ends the wait, for one event when one event is answered', () => {
  const waiting = { joinedAt: JOINED, events: [{ id: 'gala', party: 2 }, { id: 'tour', party: 2 }] };
  assert.equal(waitingAfterHostAnswer(waiting, undefined), null);
  assert.deepEqual(waitingAfterHostAnswer(waiting, 'gala'), { joinedAt: JOINED, events: [{ id: 'tour', party: 2 }] });
  assert.equal(waitingAfterHostAnswer({ joinedAt: JOINED, events: [{ id: 'gala', party: 2 }] }, 'gala'), null);
  assert.deepEqual(waitingAfterHostAnswer(waiting, 'other'), waiting);
  assert.equal(waitingAfterHostAnswer(null, 'gala'), null);
});

test('E.4: the host\'s list for an event is ordered by the time each party joined', () => {
  const rows = [
    { id: 3, rsvpWaiting: { joinedAt: '2026-12-10T08:00:02.000Z', events: [{ id: 'gala', party: 1 }] } },
    { id: 9, rsvpWaiting: { joinedAt: '2026-12-10T08:00:01.000Z', events: [{ id: 'gala', party: 4 }, { id: 'tour', party: 4 }] } },
    { id: 2, rsvpWaiting: { joinedAt: '2026-12-10T08:00:01.000Z', events: [{ id: 'gala', party: 2 }] } },
    { id: 5, rsvpWaiting: { joinedAt: '2026-12-10T07:00:00.000Z', events: [{ id: 'tour', party: 1 }] } },
    { id: 6, rsvpWaiting: null },
  ];
  assert.deepEqual(waitingListOf(rows, 'gala').map((entry) => [entry.guest.id, entry.party]), [[2, 2], [9, 4], [3, 1]]);
  assert.deepEqual(waitingListOf(rows, 'tour').map((entry) => entry.guest.id), [5, 9]);
  assert.deepEqual(waitingListOf(rows, 'none'), []);
});

test('E.4: a waiting party is in neither follow-up list and gets no reminder, while its status stays one of the four words', () => {
  const guest = (id: number, extra: Partial<AnalyticsGuest>): AnalyticsGuest => ({ id, name: `Guest ${id}`, slug: `g${id}`, linkToken: null, phone: null, category: null, rsvpStatus: 'PENDING', attendingCount: null, openedCount: 1, openedAt: null, sentAt: null, ...extra });
  const waiting = { joinedAt: JOINED, events: [{ id: 'gala', party: 2 }] };
  const rows = [guest(1, {}), guest(2, { rsvpWaiting: waiting }), guest(3, { openedCount: 0 }), guest(4, { openedCount: 0, rsvpWaiting: waiting }), guest(5, { rsvpWaiting: { joinedAt: JOINED, events: [] } })];
  assert.deepEqual(rows.map((row) => followUpKind(row)), ['unanswered', null, 'unopened', null, 'unanswered']);
  const lists = followUpLists(rows);
  assert.deepEqual([lists.unanswered.map((row) => row.id), lists.unopened.map((row) => row.id)], [[1, 5], [3]]);
  const totals = analyticsTotals(rows);
  assert.deepEqual([totals.unanswered, totals.unopened, totals.rsvp.counts.PENDING], [2, 1, 5]);
});

// Step E.4, slice 3, part 2, the engine's half (D-135): the three lists both writers run. The engine's port runs the
// same file in `services/api/tests/rsvp_capacity_vectors.rs`; `scripts/api/rsvp-waiting-vectors.ts` writes it.
type WaitingVectors = {
  waitingRead: { name: string; value: unknown; expected: unknown }[];
  queued: { name: string; write: ReplyWrite; eventIds: string[]; asked: string[]; storedWaiting: unknown; now: string; expected: unknown }[];
  hostAnswer: { name: string; stored: unknown; eventId?: string; expected: unknown }[];
};
const shared = JSON.parse(readFileSync(join(process.cwd(), 'contracts/vectors/rsvp-capacity.json'), 'utf8')) as WaitingVectors;
const plain = (value: unknown) => JSON.parse(JSON.stringify(value ?? null));

test('E.4 (D-135): the stored waiting list is read as the shared vectors say', () => {
  assert.ok(shared.waitingRead.length >= 18);
  for (const entry of shared.waitingRead) assert.deepEqual(plain(readWaiting(entry.value)), entry.expected, entry.name);
  // A date `Date.parse` would take and the engine would not is no time joined for either writer.
  assert.equal(readWaiting({ joinedAt: 'December 10, 2026 08:00:00', events: [{ id: 'gala', party: 1 }] }), null);
  assert.equal(shared.waitingRead.filter((entry) => entry.expected !== null).length, 4);
});

test('E.4 (D-135): a queued reply stores the row the shared vectors say', () => {
  assert.ok(shared.queued.length >= 15);
  for (const entry of shared.queued) {
    const stored = queuedReply({
      write: entry.write,
      eventIds: entry.eventIds,
      asked: entry.asked.map((id) => ({ id, title: id })) as AskedEvent[],
      storedWaiting: entry.storedWaiting,
      now: new Date(entry.now),
    });
    assert.deepEqual(plain(stored), entry.expected, entry.name);
  }
  // Both ways of asking are in the list, and a queued reply never stores an attending answer for a queued event.
  assert.ok(shared.queued.some((entry) => entry.asked.length === 0) && shared.queued.some((entry) => entry.asked.length > 0));
});

test('E.4 (D-135): the host\'s answer changes the waiting list as the shared vectors say', () => {
  assert.ok(shared.hostAnswer.length >= 6);
  for (const entry of shared.hostAnswer) assert.deepEqual(plain(waitingAfterHostAnswer(entry.stored, entry.eventId)), entry.expected, entry.name);
});

// Step E.4, slice 4 (D-137): seating a waiting party keeps its size. Before this the override stored "attending" with
// no count, so a party of three counted as one seat of unknown size at its event.
type HostSeatsVector = { name: string; config: Record<string, unknown>; guest: Parameters<typeof decideHostRsvp>[0]['guest']; status: string; eventId?: string; flags: { perEvent: boolean; inviteOnlyEvents: boolean }; expected: unknown };

test('E.4 (D-137): the host seats a waiting party with the seats it asked for, as the shared vectors say', () => {
  const list = (shared as unknown as { hostSeats: HostSeatsVector[] }).hostSeats;
  assert.ok(list.length >= 14);
  const decide = (entry: HostSeatsVector) => decideHostRsvp({ config: normalizeStoredConfig(entry.config).config, guest: entry.guest, status: entry.status, eventId: entry.eventId, flags: entry.flags });
  for (const entry of list) assert.deepEqual(plain(decide(entry)), entry.expected, entry.name);

  // The case the owner named, typed out: a waiting party of three, confirmed, holds three seats and no longer waits.
  const party = list[0];
  const seated = decide(party);
  assert.deepEqual(seated, { rsvpStatus: 'CONFIRMED', attendingCount: 3 });
  assert.equal(seatsTaken([{ rsvpStatus: seated!.rsvpStatus, attendingCount: seated!.attendingCount }]), 3);
  assert.equal(waitingAfterHostAnswer(party.guest.rsvpWaiting, undefined), null);
  // Every way of answering is in the list, and only "attending" ever carries a size.
  assert.ok(list.some((entry) => entry.eventId !== undefined) && list.some((entry) => entry.eventId === undefined));
  for (const entry of list.filter((entry) => entry.status !== 'CONFIRMED')) assert.ok([0, null].includes((entry.expected as { attendingCount: number | null }).attendingCount), entry.name);
});

// Step E.4, slice 4 (D-137): a capacity edit never touches the stored waiting list. The running proof is
// `scripts/verify-content-api.ts` (each content writer, six saves, both waiting guests' rows compared whole). This is the
// standing one: the places that can set the column are these and no others, and a content save writes the config and its
// versions. A new writer of the column, or a content save that reaches a guest, has to change this list in the open.
test('E.4 (D-137): only the reply writers and the host\'s override set a waiting list; no content save reaches a guest', () => {
  const under = (dir: string, extension: RegExp) =>
    readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((name) => extension.test(name)).map((name) => join(dir, name).replaceAll('\\', '/'));
  const typescript = [...under('app', /\.tsx?$/), ...under('lib', /\.tsx?$/)].filter((file) => file !== 'lib/db/schema.ts');
  // `rsvpWaiting: guests.rsvpWaiting` is a column read; anything else after the colon builds or stores the column.
  const setters = typescript.filter((file) => /rsvpWaiting:(?!\s*guests\.rsvpWaiting\b)/.test(readFileSync(file, 'utf8'))).sort();
  assert.deepEqual(setters, [
    'app/(customer)/dashboard/invitations/[id]/guests/actions.ts', // the host's override
    'lib/invitation/rsvp-commit.ts', // the guest's reply
    'lib/invitation/rsvp-promotion.ts', // the rule that says which party is seated, and with which row (D-139)
    'lib/invitation/rsvp-seat-waiting.ts', // the statement that seats a party from the list (D-139)
    'lib/invitation/rsvp-waiting.ts', // the rule that builds the row both of them store
  ]);
  const engine = under('services/api/src', /\.rs$/);
  // `promotion.rs` (D-139) assigns the field on its working copy of a row, in memory; the statements are all in `http.rs`.
  assert.deepEqual(engine.filter((file) => /rsvp_waiting\s*=/.test(readFileSync(file, 'utf8'))), ['services/api/src/rsvp/http.rs', 'services/api/src/rsvp/promotion.rs']);
  assert.doesNotMatch(readFileSync('services/api/src/rsvp/promotion.rs', 'utf8'), /sqlx|query!|\.await/, 'the engine\'s seating rule is pure');

  // The TypeScript content writer: three statements, on the invitation and its versions.
  const contentWriter = readFileSync('lib/invitation/content-next.ts', 'utf8');
  assert.deepEqual([...contentWriter.matchAll(/\.(?:update|insert|delete)\((\w+)\)/g)].map((match) => match[1]).sort(), ['invitationVersions', 'invitationVersions', 'invitations']);
  assert.doesNotMatch(contentWriter, /\bguests\b|rsvpWaiting|tx\.execute|sql`/);
  // The engine's content writer does not know the table or the column at all.
  const engineContent = engine.filter((file) => file.startsWith('services/api/src/content/'));
  assert.ok(engineContent.length >= 3);
  for (const file of engineContent) assert.doesNotMatch(readFileSync(file, 'utf8'), /\bguests\b|rsvp_waiting/, file);
});

test('E.4 (D-135): the committed lists are the ones the rule writes', () => {
  const result = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/api/rsvp-waiting-vectors.ts', '--check'], { cwd: process.cwd(), encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test('E.4 (AR-79): both overrides read the schedule under the invitation\'s lock, before the guest\'s row', () => {
  // The engine's override always did. The TypeScript one decided from the schedule its page had loaded before the lock,
  // so a schedule saved in between could make the two writers ask different events of the same guest.
  const action = readFileSync(join('app', '(customer)', 'dashboard', 'invitations', '[id]', 'guests', 'actions.ts'), 'utf8');
  const lock = action.indexOf('await tx.execute(sql`select config from invitations where id = ${invitationId} and deleted_at is null for no key update`)');
  const schedule = action.indexOf('const config = normalizeStoredConfig(stored ?? {}).config;');
  const guestLock = action.indexOf(".for('update');\n      const seated = locked ? decideHostRsvp({ config, guest: locked, status, eventId, flags }) : null;");
  assert.ok(lock > 0 && schedule > lock && guestLock > schedule, 'the invitation\'s lock, the schedule read from it, then the guest\'s row and the decision');
  assert.doesNotMatch(action, /select id from invitations where id = \$\{invitationId\}/, 'no lock that throws the schedule away');
  assert.match(action, /if \(!lockedInvitation\) return false;/, 'a removed invitation takes no answer');
  const engine = readFileSync(join('services', 'api', 'src', 'rsvp', 'http.rs'), 'utf8');
  const override = engine.slice(engine.indexOf('override_lock') - 400, engine.indexOf('override_lock'));
  assert.match(override, /"select config from invitations where id = \$1 and deleted_at is null for no key update"/);
});

// Step E.4, slice 5 (D-139; the owner's answer to Q-O28): seats that free up go to the waiting list by themselves.
type PromotionVector = { name: string; config: Record<string, unknown>; rows: PromotionRow[]; flags: { perEvent: boolean; inviteOnlyEvents: boolean }; expected: unknown };

test('E.4 (D-139): the waiting list is seated oldest first and only whole parties, as the shared vectors say', () => {
  const list = (shared as unknown as { promotion: PromotionVector[] }).promotion;
  assert.ok(list.length >= 30);
  for (const entry of list) assert.deepEqual(plain(seatWaitingList({ config: normalizeStoredConfig(entry.config).config, rows: entry.rows, flags: entry.flags })), entry.expected, entry.name);
});

test('E.4: promotion is independent of row order and reaches a fixed point in a single pass', () => {
  const list = (shared as unknown as { promotion: PromotionVector[] }).promotion;
  for (const { name, config, rows, flags } of list) {
    const run = (guests: PromotionRow[]) => seatWaitingList({ config: normalizeStoredConfig(config).config, rows: guests, flags });
    const before = structuredClone(rows);
    const changes = run(rows);
    assert.deepEqual(run([...rows].reverse()), changes, name);
    assert.deepEqual(rows, before, name);
    const byGuest = new Map(changes.map((change) => [change.guestId, change]));
    assert.equal(byGuest.size, changes.length, name);
    const saved = rows.map((row) => {
      const change = byGuest.get(row.id);
      if (!change) return row;
      const waiting = readWaiting(row.rsvpWaiting);
      assert.ok(waiting, name);
      assert.deepEqual(change.eventIds, waiting.events
        .filter(({ id }) => !change.rsvpWaiting?.events.some((event) => event.id === id))
        .map(({ id }) => id), name);
      if (change.rsvpWaiting) assert.equal(change.rsvpWaiting.joinedAt, waiting.joinedAt, name);
      return {
        ...row,
        rsvpStatus: change.rsvpStatus,
        attendingCount: change.attendingCount,
        rsvpWaiting: change.rsvpWaiting,
        ...(change.rsvpEventAnswers !== undefined && { rsvpEventAnswers: change.rsvpEventAnswers }),
      };
    });
    assert.deepEqual(run(saved), [], name);
  }
});

test('E.4 (D-139): the owner\u2019s four sentences, typed out', () => {
  const flags = { perEvent: false, inviteOnlyEvents: false };
  const config = (capacity?: number) => normalizeStoredConfig({ rsvp: { enabled: true }, events: [{ id: 'gala', title: 'Gala', ...(capacity !== undefined && { capacity, whenFull: 'queue' }) }] }).config;
  const row = (id: number, rsvpStatus: string, attendingCount: number | null, rsvpWaiting: unknown = null): PromotionRow => ({ id, rsvpStatus, attendingCount, rsvpEventAnswers: null, invitedEventIds: null, rsvpWaiting });
  const waits = (id: number, party: number, minute: string) => row(id, 'PENDING', null, { joinedAt: `2026-12-10T08:${minute}:00.000Z`, events: [{ id: 'gala', party }] });

  // Oldest first: one free seat, two single parties; the one that joined first is seated, whatever the row order.
  const oldest = seatWaitingList({ config: config(2), rows: [row(1, 'CONFIRMED', 1), waits(7, 1, '20'), waits(8, 1, '10')], flags });
  assert.deepEqual(oldest, [{ guestId: 8, eventIds: ['gala'], rsvpStatus: 'CONFIRMED', attendingCount: 1, rsvpWaiting: null }]);

  // A party that does not fit keeps its place (its row is not in the result, so nothing of it is written) and is never
  // split: the party of three takes none of the two free seats, and the single party behind it takes one.
  const kept = seatWaitingList({ config: config(4), rows: [row(1, 'CONFIRMED', 2), waits(2, 3, '00'), waits(3, 1, '05')], flags });
  assert.deepEqual(kept.map((seated) => [seated.guestId, seated.attendingCount]), [[3, 1]]);

  // Raising the limit seats it whole; lifting the limit seats everybody.
  const raised = seatWaitingList({ config: config(5), rows: [row(1, 'CONFIRMED', 2), waits(2, 3, '00')], flags });
  assert.deepEqual(raised.map((seated) => [seated.guestId, seated.attendingCount, seated.rsvpWaiting]), [[2, 3, null]]);
  const lifted = seatWaitingList({ config: config(), rows: [row(1, 'CONFIRMED', 2), waits(2, 30, '00'), waits(3, 4, '05')], flags });
  assert.deepEqual(lifted.map((seated) => seated.guestId), [2, 3]);

  // The seats never exceed the limit after a pass, whatever waits.
  const seats = (rows: PromotionRow[], seatedNow: ReturnType<typeof seatWaitingList>) =>
    seatsTaken(rows.map((entry) => seatedNow.find((seated) => seated.guestId === entry.id) ?? entry));
  const crowd = [row(1, 'CONFIRMED', 2), waits(2, 2, '00'), waits(3, 2, '01'), waits(4, 1, '02'), waits(5, 1, '03')];
  assert.equal(seats(crowd, seatWaitingList({ config: config(5), rows: crowd, flags })), 5);
});

test('E.4 (D-139): every writer that can free a seat seats the list in its own transaction, and no content writer does', () => {
  const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
  const commit = read('lib/invitation/rsvp-commit.ts');
  const reply = commit.slice(commit.indexOf('export async function commitGuestRsvp'));
  assert.ok(reply.indexOf('.update(guests)') < reply.indexOf('seatWaitingInTransaction(tx'), 'the reply writer seats the list after its own statement, in the same transaction');
  const override = read('app/(customer)/dashboard/invitations/[id]/guests/actions.ts');
  assert.ok(override.indexOf('tx.update(guests).set(answer)') < override.indexOf('seatWaitingInTransaction(tx'), 'the override seats the list after its own statement');
  // The pass after a save belongs to the facade, after the writer returned: neither content writer names it or a guest.
  for (const writer of ['lib/invitation/content-next.ts', 'lib/invitation/content-api.ts']) assert.doesNotMatch(read(writer), /seatWaiting|rsvp-commit|rsvp-promotion|rsvp-seat-waiting/, writer);
  const facade = read('lib/invitation/content.ts');
  assert.ok(facade.indexOf("if (outcome.kind !== 'saved') return outcome;") < facade.indexOf('await seatWaitingAfterSave('), 'the pass runs only after a save that committed');
  // Item 5 (D-141): the pass goes to the one writer `BACKEND_RSVP` selects, whichever writer stored the content: the
  // engine's pass or the TypeScript pass, never both and never neither.
  const afterSave = facade.slice(facade.indexOf("if (outcome.kind !== 'saved') return outcome;"), facade.indexOf("return { kind: 'saved', version: outcome.version, config: request.config };"));
  assert.match(afterSave, /if \(backendFor\('RSVP', env\) === 'rust'\) await seatWaitingListThroughApi\(\{ invitationId: request\.invitationId, flags \}, env\);\s*else await seatWaitingAfterSave\(db, \{ invitationId: request\.invitationId, flags \}\);/);
  assert.equal(afterSave.match(/await seatWaiting/g)?.length, 2, 'two passes are named, one per writer, and one runs');
  // The engine's pass: beside the override, under the reply writers' lock, through the one function that stores a seating.
  const engine = read('services/api/src/rsvp/http.rs');
  const enginePass = engine.slice(engine.indexOf('pub async fn seat_waiting_pass('));
  assert.ok(enginePass.indexOf('for no key update') > 0 && enginePass.indexOf('for no key update') < enginePass.indexOf('seat_waiting_in('), "the engine's pass takes the invitation's lock before it seats anybody");
  assert.doesNotMatch(enginePass, /update guests|insert into/, "the engine's pass has no statement of its own on a guest's row");
  assert.match(read('services/api/src/app.rs'), /\.route\("\/v1\/invitations\/\{invitation\}\/waiting-list\/seat", post\(rsvp::http::seat_waiting_pass\)\)/);
});

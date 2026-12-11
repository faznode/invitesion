/**
 * Step E.4, slice 3 part 3 and slice 4: the editor's seats field (what it writes, when it warns, which profiles are
 * offered it) and the host's standing (seats taken per event as the reply writers count them, who waits, and the two
 * dashboard counts). The stored fields and their meaning to a reply are tested in `e4-rsvp-capacity` and
 * `e4-rsvp-waiting`; the save path through both content writers is `scripts/verify-content-api.ts`.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { eventItemSchema } from '@/lib/invitation/detail-config';
import { eventWithFullRule, eventWithSeats, ruleShown, ruleToRemember, seatsCannotBeSaved } from '@/lib/invitation/event-seats-field';
import { CAPACITY_MAX } from '@/lib/invitation/rsvp-capacity';
import { eventStandings, replyStanding, waitingWithoutStanding } from '@/lib/invitation/rsvp-standing';
import { eventSeatsOffered, SEAT_LIMIT_PROFILES } from '@/lib/occasions/profiles';
import { OCCASIONS } from '@/lib/occasions/registry';

const party: Record<string, unknown> = { id: 'party', title: 'Party' };

test('the seats field stores a number, and an empty field lifts the limit and its rule', () => {
  assert.deepEqual(eventWithSeats(party, '40'), { ...party, capacity: 40 });
  assert.deepEqual(eventWithSeats({ ...party, capacity: 40, whenFull: 'queue' }, '25'), { ...party, capacity: 25, whenFull: 'queue' });
  const lifted = eventWithSeats({ ...party, capacity: 40, whenFull: 'queue', inviteOnly: true }, '  ');
  assert.deepEqual(lifted, { ...party, inviteOnly: true });
  assert.equal('capacity' in lifted, false);
  assert.equal('whenFull' in lifted, false);
});

// Slice 4 (D-137): the host's choice for a full event outlives the number. What the field does on each keystroke is
// these three functions in this order (`editor-event-seats.tsx`): remember, write, show.
function typing(start: Record<string, unknown>, keystrokes: string[]) {
  let event = start;
  let remembered = ruleToRemember(start, 'refuse');
  const shown: Array<string | null> = [];
  for (const typed of keystrokes) {
    remembered = ruleToRemember(event, remembered);
    event = eventWithSeats(event, typed, remembered);
    shown.push(ruleShown(event));
  }
  return { event, shown, remembered };
}

test('retyping the seat number keeps the waiting list, through an emptied field too (D-137)', () => {
  const queued = { ...party, capacity: 40, whenFull: 'queue' };
  // Select all and type: the field never passes through empty.
  assert.deepEqual(typing(queued, ['2', '25']).event, { ...party, capacity: 25, whenFull: 'queue' });
  // Backspace to nothing, then type: the stored event has no limit and no rule while empty, and the rule comes back.
  const retyped = typing(queued, ['4', '', '2', '25']);
  assert.deepEqual(retyped.event, { ...party, capacity: 25, whenFull: 'queue' });
  assert.deepEqual(retyped.shown, ['queue', null, 'queue', 'queue'], 'no rule is shown while no rule applies');
  const emptied = typing(queued, ['']);
  assert.deepEqual(emptied.event, party);
  assert.equal('whenFull' in emptied.event, false, 'an event without seats stores no rule');
  assert.equal(emptied.remembered, 'queue');
  // Emptied twice in a row (a stray key the number field reads as nothing) still keeps the choice.
  assert.deepEqual(typing(queued, ['', '', '7']).event, { ...party, capacity: 7, whenFull: 'queue' });
  // A number the schema refuses is on the way to a valid one: the choice survives it as well.
  assert.deepEqual(typing(queued, ['0', '', '12']).event, { ...party, capacity: 12, whenFull: 'queue' });
});

test('refusing survives an emptied field as refusing, and a remembered choice never overrides the stored one (D-137)', () => {
  const refusing = { ...party, capacity: 40 };
  const retyped = typing(refusing, ['', '30']);
  assert.deepEqual(retyped.event, { ...party, capacity: 30 });
  assert.equal('whenFull' in retyped.event, false);
  // The host switches the rule, then retypes: the latest choice is the one kept.
  const switched = eventWithFullRule({ ...party, capacity: 40, whenFull: 'queue' }, 'refuse');
  assert.deepEqual(typing(switched, ['', '30']).event, { ...party, capacity: 30 });
  // While the event has seats the rule in force is its own, whatever was remembered before.
  assert.equal(ruleToRemember(refusing, 'queue'), 'refuse');
  assert.equal(ruleToRemember({ ...party, capacity: 40, whenFull: 'queue' }, 'refuse'), 'queue');
  assert.equal(ruleToRemember(party, 'queue'), 'queue');
  // Shown only beside seats, and only what the event stores: a stray stored rule without seats is not shown.
  assert.equal(ruleShown({ ...party, whenFull: 'queue' }), null);
  assert.equal(ruleShown(refusing), 'refuse');
  assert.equal(ruleShown({ ...party, capacity: 40, whenFull: 'overbook' }), 'refuse');
  // Every event the field can produce on the way is one the schema stores or one the field warns about.
  for (const typed of ['', '5', '0']) {
    const event = eventWithSeats({ ...party, capacity: 40, whenFull: 'queue' }, typed, 'queue');
    assert.equal(eventItemSchema.safeParse(JSON.parse(JSON.stringify(event))).success, !seatsCannotBeSaved(event.capacity), `typed "${typed}"`);
  }
});

test('the seats field never reads or writes a guest: the waiting list is not its to change (D-137)', () => {
  for (const file of ['lib/invitation/event-seats-field.ts', 'app/(customer)/dashboard/invitations/[id]/edit/editor-event-seats.tsx']) {
    const code = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    // Code that could reach a guest's row: the column, the table, the database, a server action. The copy may say "guests".
    assert.doesNotMatch(code, /rsvpWaiting|rsvp_waiting|\bguests\.|\(guests\)|@\/lib\/db|drizzle|server-only|use server|fetch\(/, file);
  }
  const field = readFileSync('app/(customer)/dashboard/invitations/[id]/edit/editor-event-seats.tsx', 'utf8');
  assert.match(field, /value=\{queue \? 'queue' : 'refuse'\}/);
  assert.match(field, /const queue = ruleShown\(event\) === 'queue'/, 'the select shows the stored rule, never the remembered one');
  assert.match(field, /\{limited && \(\s*<label[^>]*-rule/, 'the select exists only beside seats');
});

test('the rule is stored only as a waiting list; refusing is the event without the key', () => {
  assert.deepEqual(eventWithFullRule({ ...party, capacity: 40 }, 'queue'), { ...party, capacity: 40, whenFull: 'queue' });
  const refusing = eventWithFullRule({ ...party, capacity: 40, whenFull: 'queue' }, 'refuse');
  assert.deepEqual(refusing, { ...party, capacity: 40 });
  assert.equal('whenFull' in refusing, false);
  assert.deepEqual(eventWithFullRule({ ...party, capacity: 40, whenFull: 'queue' }, 'overbook'), { ...party, capacity: 40 });
});

test('the field warns exactly where the schema refuses the event', () => {
  for (const typed of ['1', '40', String(CAPACITY_MAX), '0', '-3', '2.5', String(CAPACITY_MAX + 1), 'abc']) {
    const event = eventWithSeats(party, typed);
    const stored = eventItemSchema.safeParse(JSON.parse(JSON.stringify(event))).success;
    assert.equal(seatsCannotBeSaved(event.capacity), !stored, `typed ${typed}`);
  }
  assert.equal(seatsCannotBeSaved(undefined), false, 'an event without a limit has nothing to warn about');
  assert.equal(eventItemSchema.safeParse(eventWithSeats({ ...party, capacity: 40, whenFull: 'queue' }, '')).success, true);
});

test('the field is offered to the Organisation and Community profiles and to no other', () => {
  assert.deepEqual([...SEAT_LIMIT_PROFILES], ['organisation', 'community']);
  for (const occasion of OCCASIONS) {
    assert.equal(eventSeatsOffered(occasion), occasion.nicheProfile === 'organisation' || occasion.nicheProfile === 'community', occasion.id);
  }
  assert.equal(eventSeatsOffered(null), false);
  assert.equal(OCCASIONS.some((occasion) => eventSeatsOffered(occasion)), true, 'at least one occasion is offered the field');
});

test('the editor draws the field for an offered profile and for any event that already stores a limit', () => {
  const editor = readFileSync('app/(customer)/dashboard/invitations/[id]/edit/editor.tsx', 'utf8');
  // Always mounted since D-137, so it keeps the host's choice; the field itself hides unless offered, limited or edited.
  assert.match(editor, /<EventSeatsField offered=\{eventSeats\} event=\{e\} /);
  assert.match(readFileSync('app/(customer)/dashboard/invitations/[id]/edit/editor-event-seats.tsx', 'utf8'), /if \(!offered && !limited && !edited\) return null;/);
  const page = readFileSync('app/(customer)/dashboard/invitations/[id]/edit/page.tsx', 'utf8');
  assert.match(page, /eventSeats=\{eventSeatsOffered\(ownOccasion\)\}/);
});

const guest = (id: number, name: string, rsvpStatus: string, attendingCount: number | null, extra: Record<string, unknown> = {}) => ({ id, name, rsvpStatus, attendingCount, ...extra });
const waitingFor = (eventId: string, size: number, joinedAt: string) => ({ rsvpWaiting: { joinedAt, events: [{ id: eventId, party: size }] } });

test('an event stands at the seats the reply writers count, and lists who waits in the order they joined', () => {
  const events = [{ id: 'talk', title: ' Talk ', capacity: 5, whenFull: 'queue' }, { id: 'dinner', title: 'Dinner' }, { id: 'tour', capacity: 2 }];
  const rows = [
    guest(1, 'Budi', 'CONFIRMED', 3),
    guest(2, 'Sari', 'CONFIRMED', 2),
    guest(3, 'Dewi', 'DECLINED', null),
    guest(4, 'Agus', 'PENDING', null, waitingFor('talk', 2, '2026-12-01T10:05:00+07:00')),
    guest(5, 'Rina', 'PENDING', null, waitingFor('talk', 1, '2026-12-01T09:00:00+07:00')),
    guest(6, 'Tono', 'MAYBE', 4),
  ];
  const standings = eventStandings(events, rows, { perEvent: false, inviteOnly: false });
  assert.deepEqual(standings.map((s) => s.id), ['talk', 'tour'], 'an event without a capacity has no standing');
  const [talk, tour] = standings;
  assert.deepEqual({ title: talk.title, capacity: talk.capacity, whenFull: talk.whenFull, taken: talk.seatsTaken, left: talk.seatsLeft, over: talk.seatsOver },
    { title: 'Talk', capacity: 5, whenFull: 'queue', taken: 5, left: 0, over: 0 });
  assert.deepEqual(talk.waiting.map((w) => [w.guestId, w.name, w.party]), [[5, 'Rina', 1], [4, 'Agus', 2]]);
  assert.deepEqual({ title: tour.title, whenFull: tour.whenFull, taken: tour.seatsTaken, left: tour.seatsLeft, over: tour.seatsOver, waiting: tour.waiting },
    { title: 'Event', whenFull: 'refuse', taken: 5, left: 0, over: 3, waiting: [] });
  assert.deepEqual(eventStandings([{ id: 'dinner', title: 'Dinner' }], rows, { perEvent: false, inviteOnly: false }), []);
});

test('a party that waits for an event without a limit, or for a removed one, is still listed for the host (D-138)', () => {
  const twoEvents = (first: string, second: string, joinedAt: string) => ({ rsvpWaiting: { joinedAt, events: [{ id: first, party: 2 }, { id: second, party: 4 }] } });
  const rows = [
    guest(1, 'Budi', 'CONFIRMED', 3),
    guest(2, 'Agus', 'PENDING', null, waitingFor('dinner', 2, '2026-12-01T10:05:00+07:00')),
    guest(3, 'Rina', 'PENDING', null, waitingFor('dinner', 1, '2026-12-01T09:00:00+07:00')),
    guest(4, 'Tono', 'PENDING', null, waitingFor('talk', 3, '2026-12-01T08:00:00+07:00')),
    guest(5, 'Dewi', 'PENDING', null, twoEvents('talk', 'zz-gone', '2026-12-01T11:00:00+07:00')),
    guest(6, 'Sari', 'PENDING', null, waitingFor('aa-gone', 5, '2026-12-01T12:00:00+07:00')),
    guest(7, 'Wati', 'PENDING', null, { rsvpWaiting: { joinedAt: 'soon', events: [{ id: 'dinner', party: 2 }] } }),
  ];
  // `talk` keeps its limit, `dinner` lost it, `tour` never had one and nobody waits for it; two events left the schedule.
  const events = [{ id: 'tour', title: 'Tour' }, { id: 'talk', title: 'Talk', capacity: 5, whenFull: 'queue' }, { id: 'dinner', title: ' Dinner ' }];
  const unlisted = waitingWithoutStanding(events, rows);
  assert.deepEqual(
    unlisted.map((event) => [event.eventId, event.title, event.waiting.map((w) => [w.guestId, w.name, w.party])]),
    [
      ['dinner', 'Dinner', [[3, 'Rina', 1], [2, 'Agus', 2]]],
      ['aa-gone', null, [[6, 'Sari', 5]]],
      ['zz-gone', null, [[5, 'Dewi', 4]]],
    ],
    'the schedule\'s events first, in its order; then the removed ones by id; a damaged list is nobody\'s wait',
  );
  // Every waiting entry is listed exactly once across the standings and the unlisted events: none is out of sight.
  const standings = eventStandings(events, rows, { perEvent: false, inviteOnly: false });
  const listed = [...standings.flatMap((s) => s.waiting.map((w) => `${s.id}:${w.guestId}`)), ...unlisted.flatMap((e) => e.waiting.map((w) => `${e.eventId}:${w.guestId}`))].sort();
  assert.deepEqual(listed, ['aa-gone:6', 'dinner:2', 'dinner:3', 'talk:4', 'talk:5', 'zz-gone:5']);
  assert.deepEqual(waitingWithoutStanding([{ id: 'talk', capacity: 5 }], rows.slice(0, 1)), [], 'nobody waits: nothing to list');
  assert.deepEqual(waitingWithoutStanding([], []), []);
});

test('the guests page draws the unlisted waiting parties, and free seats beside a waiting list are named (D-138)', () => {
  const page = readFileSync('app/(customer)/dashboard/invitations/[id]/guests/page.tsx', 'utf8');
  assert.match(page, /const unlistedWaiting=waitingWithoutStanding\(eventsWithIds\(config\.events\),rows\);/);
  assert.match(page, /<SeatsPanel standings=\{standings\} unlisted=\{unlistedWaiting\}\/>/);
  const panel = readFileSync('app/(customer)/dashboard/invitations/[id]/guests/event-seats.tsx', 'utf8');
  assert.match(panel, /if \(standings\.length === 0 && unlisted\.length === 0\) return null;/, 'a panel with only unlisted parties is still drawn');
  assert.match(panel, /data-waiting-without-limit/);
  assert.match(panel, /standing\.seatsLeft > 0 && \(\s*<p data-seats-free-while-waiting/, 'free seats are named only beside a waiting list');
  // The panel shows; it never seats. No form, no action and no writer is in it.
  assert.doesNotMatch(panel, /<form|action=|use server|@\/lib\/db/);
  const standing = readFileSync('lib/invitation/rsvp-standing.ts', 'utf8');
  assert.doesNotMatch(standing, /@\/lib\/db|drizzle|\.update\(|\.insert\(/, 'the standing reads rows it is given and writes nothing');
});

test('with an answer per event, each event counts its own answers', () => {
  const events = [{ id: 'talk', title: 'Talk', capacity: 4 }, { id: 'dinner', title: 'Dinner', capacity: 4 }];
  const answers = (talk: number | null, dinner: number | null) => ({
    rsvpEventAnswers: {
      ...(talk === null ? {} : { talk: { status: 'CONFIRMED', attending: talk } }),
      ...(dinner === null ? {} : { dinner: { status: 'CONFIRMED', attending: dinner } }),
    },
  });
  const rows = [guest(1, 'Budi', 'CONFIRMED', 3, answers(3, 1)), guest(2, 'Sari', 'CONFIRMED', 2, answers(null, 2))];
  const [talk, dinner] = eventStandings(events, rows, { perEvent: true, inviteOnly: false });
  assert.deepEqual([talk.seatsTaken, talk.seatsLeft, dinner.seatsTaken, dinner.seatsLeft], [3, 1, 3, 1]);
});

test('a waiting party is not "No reply yet"', () => {
  const rows = [
    { rsvpStatus: 'PENDING' },
    { rsvpStatus: 'PENDING', rsvpWaiting: null },
    { rsvpStatus: 'PENDING', ...waitingFor('talk', 2, '2026-12-01T10:05:00+07:00') },
    { rsvpStatus: 'CONFIRMED', ...waitingFor('dinner', 1, '2026-12-01T10:06:00+07:00') },
    { rsvpStatus: 'CONFIRMED' },
    { rsvpStatus: 'PENDING', rsvpWaiting: { joinedAt: 'yesterday', events: [{ id: 'talk', party: 2 }] } },
  ];
  assert.deepEqual(replyStanding(rows), { noReply: 3, waiting: 2 }, 'a waiting value no reader accepts is not a wait');
  assert.deepEqual(replyStanding([]), { noReply: 0, waiting: 0 });
});

test('the dashboards read "No reply yet" from the standing, not from the stored status alone', () => {
  for (const file of ['app/(customer)/dashboard/page.tsx', 'app/(customer)/dashboard/guests/page.tsx']) {
    const source = readFileSync(file, 'utf8');
    assert.doesNotMatch(source, /summary\.counts\.PENDING/, file);
    assert.match(source, /standing\.noReply/, file);
  }
  assert.match(readFileSync('app/(customer)/dashboard/guests/page.tsx', 'utf8'), /rsvpWaiting: guests\.rsvpWaiting/);
});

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
import { eventWithFullRule, eventWithSeats, seatsCannotBeSaved } from '@/lib/invitation/event-seats-field';
import { CAPACITY_MAX } from '@/lib/invitation/rsvp-capacity';
import { eventStandings, replyStanding } from '@/lib/invitation/rsvp-standing';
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
  assert.match(editor, /\(eventSeats\|\|e\.capacity!==undefined\)&&<EventSeatsField /);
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

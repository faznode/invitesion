/**
 * Database-backed proof of step E.4, slice 3, part 2, for the TypeScript reply writer (`commitGuestRsvp`), on a
 * migrated scratch database:
 *
 *   POSTGRES_URL=postgres://postgres@127.0.0.1:5433/scratch npx tsx scripts/verify-rsvp-capacity.ts
 *
 * Replies are sent at the same time, each on its own connection, and the stored rows are then counted with independent
 * SQL. (1) An event that refuses: more parties than seats, and the seated people never exceed the capacity; a refusal
 * writes no answer, no key and no analytics row. (2) An event with a waiting list: the parties without a seat are
 * stored as waiting, read `PENDING`, hold no seat, keep their place when they reply again, and are in neither
 * follow-up list. (3) An answer per event: a party is seated at the event with room and waits for the other.
 * (4) The same key twice writes once. (7) AR-87, the window the owner accepted (D-154): of a host's change committed
 * after the reply was decided, the commit applies what it reads under its lock (a lowered capacity, a deletion) and
 * not what only the decision read (the invitation unpublished). (8) AR-89 and AR-90 (D-157): a reply to events and
 * questions named `__proto__` and `constructor`, decided by the rules, is stored under those ids and read back whole.
 * Temporary rows are removed at the end.
 *
 * Not covered here, and proven in `scripts/verify-rsvp-api.ts` through the real action and the real engine (D-135):
 * the engine's writer (`guest_rsvp`), both writers on one invitation at the same time, and the host's override.
 */
import Module from 'node:module';

const load = (Module as unknown as { _load: (r: string, ...rest: unknown[]) => unknown })._load;
(Module as unknown as { _load: unknown })._load = function (this: unknown, request: string, ...rest: unknown[]) {
  if (request === 'server-only') return {};
  return load.call(this, request, ...rest);
};

let failures = 0;
function check(label: string, ok: boolean, detail = '') {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? ` (${detail})` : ''}`);
}

async function main() {
  const { eq, inArray, sql } = await import('drizzle-orm');
  const { client, db } = await import('../lib/db/drizzle');
  const { analyticsEvents, guests, invitations, users } = await import('../lib/db/schema');
  const { commitGuestRsvp } = await import('../lib/invitation/rsvp-commit');
  const { guestWriteScope } = await import('../lib/invitation/guest-write-keys');
  const { followUpKind } = await import('../lib/invitation/host-analytics');
  const { readWaiting, waitingListOf } = await import('../lib/invitation/rsvp-waiting');
  const { randomUUID } = await import('node:crypto');

  const suffix = `${Date.now()}`;
  const HASH = 'e4'.repeat(32);
  const flagsOff = { perEvent: false, inviteOnlyEvents: false };
  const createdInvitations: number[] = [];
  let hostId = 0;
  const scopes: string[] = [];

  const invitationWith = async (name: string, config: Record<string, unknown>, people: number) => {
    const [row] = await db
      .insert(invitations)
      .values({ userId: hostId, slug: `e4-${name}-${suffix}`, eventType: 'corporate', status: 'PUBLISHED', config: { settings: { title: `E4 ${name}` }, ...config } })
      .returning({ id: invitations.id });
    createdInvitations.push(row.id);
    const rows = await db
      .insert(guests)
      .values(Array.from({ length: people }, (_, i) => ({ invitationId: row.id, slug: `e4-${name}-${i}-${suffix}`, name: `Guest ${i + 1}`, guestCount: 4, openedCount: 1 })))
      .returning({ id: guests.id });
    return { id: row.id, guestIds: rows.map((guest) => guest.id) };
  };
  const reply = (invitationId: number, guestId: number, write: Record<string, unknown>, flags = flagsOff, key: string = randomUUID()) => {
    const scope = guestWriteScope('rsvp', guestId);
    scopes.push(scope);
    return commitGuestRsvp(db, { invitationId, guestId, write: { kind: 'write', ...write } as never, flags, scope, key, hash: HASH, now: new Date() });
  };
  const attending = (people: number) => ({ status: 'CONFIRMED', attendingCount: people });
  const seated = async (invitationId: number) =>
    Number((await db.execute<{ seats: string }>(sql`select coalesce(sum(attending_count), 0) as seats from guests where invitation_id = ${invitationId} and rsvp_status = 'CONFIRMED'`))[0].seats);
  const tally = (outcomes: { kind: string }[]) => outcomes.reduce<Record<string, number>>((counts, { kind }) => ({ ...counts, [kind]: (counts[kind] ?? 0) + 1 }), {});

  try {
    const [host] = await db.insert(users).values({ email: `e4-${suffix}@example.com`, name: 'Host E4' }).returning({ id: users.id });
    hostId = host.id;

    // (1) Refuse: 5 seats, 12 single guests at once, then 6 parties of two on a fresh invitation.
    const event = (extra: Record<string, unknown>) => ({ title: 'Gala', startAt: '2027-01-12T19:00:00+07:00', ...extra });
    const refuse = await invitationWith('refuse', { events: [event({ id: 'gala', capacity: 5 })] }, 12);
    const first = await Promise.all(refuse.guestIds.map((guestId) => reply(refuse.id, guestId, attending(1))));
    check('refuse: 12 replies at once for 5 seats seat exactly 5', tally(first).saved === 5 && tally(first).full === 7, JSON.stringify(tally(first)));
    check('refuse: the stored seats equal the capacity', (await seated(refuse.id)) === 5, `${await seated(refuse.id)} seats`);
    const refusedGuest = refuse.guestIds[first.findIndex((outcome) => outcome.kind === 'full')];
    const [refusedRow] = await db.select().from(guests).where(eq(guests.id, refusedGuest));
    const refusedEvents = await db.select({ id: analyticsEvents.id }).from(analyticsEvents).where(eq(analyticsEvents.guestId, refusedGuest));
    const refusedKeys = await db.execute(sql`select 1 from api_idempotency_keys where scope = ${guestWriteScope('rsvp', refusedGuest)}`);
    check('refuse: a refused reply writes no answer, no key and no analytics row', refusedRow.rsvpStatus === 'PENDING' && refusedRow.attendingCount === null && refusedEvents.length === 0 && refusedKeys.length === 0);
    const fullOutcome = first.find((outcome) => outcome.kind === 'full');
    check('refuse: the refusal names the event and 0 seats left', fullOutcome?.kind === 'full' && fullOutcome.events.length === 1 && fullOutcome.events[0].eventId === 'gala' && fullOutcome.events[0].seatsAvailable === 0);
    const seatedGuest = refuse.guestIds[first.findIndex((outcome) => outcome.kind === 'saved')];
    check('refuse: a seated guest who asks for more than fits is refused and stays seated', (await reply(refuse.id, seatedGuest, attending(2))).kind === 'full' && (await seated(refuse.id)) === 5);
    check('refuse: a seated guest may decline', (await reply(refuse.id, seatedGuest, { status: 'DECLINED', attendingCount: 0 })).kind === 'saved' && (await seated(refuse.id)) === 4);
    check('refuse: the freed seat can be taken', (await reply(refuse.id, refusedGuest, attending(1))).kind === 'saved' && (await seated(refuse.id)) === 5);

    const pairs = await invitationWith('pairs', { events: [event({ id: 'gala', capacity: 5 })] }, 6);
    const second = await Promise.all(pairs.guestIds.map((guestId) => reply(pairs.id, guestId, attending(2))));
    check('refuse: 6 parties of two at once for 5 seats seat 2 parties', tally(second).saved === 2 && tally(second).full === 4 && (await seated(pairs.id)) === 4, JSON.stringify(tally(second)));
    const oneLeft = second.find((outcome) => outcome.kind === 'full');
    check('refuse: every refused party of two reads at most 1 seat left', second.every((outcome) => outcome.kind !== 'full' || outcome.events[0].seatsAvailable <= 1) && oneLeft !== undefined);

    // (2) Waiting list: 2 seats, 6 single guests at once.
    const queue = await invitationWith('queue', { events: [event({ id: 'gala', capacity: 2, whenFull: 'queue' })] }, 7);
    const repliers = queue.guestIds.slice(0, 6);
    const third = await Promise.all(repliers.map((guestId) => reply(queue.id, guestId, attending(1))));
    check('queue: 6 replies at once for 2 seats seat 2 and queue 4', tally(third).saved === 2 && tally(third).waiting === 4 && (await seated(queue.id)) === 2, JSON.stringify(tally(third)));
    const queueRows = await db.select().from(guests).where(eq(guests.invitationId, queue.id));
    const waitingRows = queueRows.filter((row) => readWaiting(row.rsvpWaiting));
    check('queue: a waiting party reads PENDING with no count and names the event with its size', waitingRows.length === 4 && waitingRows.every((row) => row.rsvpStatus === 'PENDING' && row.attendingCount === null && JSON.stringify(readWaiting(row.rsvpWaiting)?.events) === '[{"id":"gala","party":1}]'));
    const silent = queueRows.find((row) => row.id === queue.guestIds[6]);
    check('queue: no waiting party is in a follow-up list, and the guest who never answered is', waitingRows.every((row) => followUpKind(row) === null) && silent !== undefined && followUpKind(silent) === 'unanswered');
    const list = waitingListOf(queueRows, 'gala');
    check('queue: the host list has the 4 parties, oldest first', list.length === 4 && list.every((entry, i) => i === 0 || Date.parse(list[i - 1].joinedAt) <= Date.parse(entry.joinedAt)));
    const keeper = list[0].guest.id;
    await new Promise((resolve) => setTimeout(resolve, 15));
    const again = await reply(queue.id, keeper, attending(2));
    const [kept] = await db.select().from(guests).where(eq(guests.id, keeper));
    check('queue: a waiting party that replies again keeps its place and stores its new size', again.kind === 'waiting' && readWaiting(kept.rsvpWaiting)?.joinedAt === list[0].joinedAt && readWaiting(kept.rsvpWaiting)?.events[0].party === 2);
    const leaver = list[1].guest.id;
    const left = await reply(queue.id, leaver, { status: 'DECLINED', attendingCount: 0 });
    const [gone] = await db.select().from(guests).where(eq(guests.id, leaver));
    check('queue: a waiting party that declines leaves the list', left.kind === 'saved' && gone.rsvpStatus === 'DECLINED' && gone.rsvpWaiting === null);
    check('queue: the seats never moved while the list changed', (await seated(queue.id)) === 2);

    // (3) An answer per event: gala has room for all three, the tour seats one and queues the rest.
    const perEventOn = { perEvent: true, inviteOnlyEvents: false };
    const both = await invitationWith('events', { rsvp: { perEvent: true }, events: [event({ id: 'gala', capacity: 3 }), { title: 'Tour', startAt: '2027-01-13T09:00:00+07:00', id: 'tour', capacity: 1, whenFull: 'queue' }] }, 3);
    const answers = { gala: { status: 'CONFIRMED', attending: 1 }, tour: { status: 'CONFIRMED', attending: 1 } };
    const fourth = await Promise.all(both.guestIds.map((guestId) => reply(both.id, guestId, { status: 'CONFIRMED', attendingCount: 1, rsvpEventAnswers: answers }, perEventOn)));
    const bothRows = await db.select().from(guests).where(eq(guests.invitationId, both.id));
    const held = (id: string) => bothRows.filter((row) => (row.rsvpEventAnswers as Record<string, { status: string }> | null)?.[id]?.status === 'CONFIRMED').length;
    check('per event: one party is seated at both events and two wait for the tour', tally(fourth).saved === 1 && tally(fourth).waiting === 2, JSON.stringify(tally(fourth)));
    check('per event: all three hold their gala seat and one holds the tour seat', held('gala') === 3 && held('tour') === 1);
    check('per event: a party waiting for the tour still reads attending, for the gala', bothRows.filter((row) => readWaiting(row.rsvpWaiting)).every((row) => row.rsvpStatus === 'CONFIRMED' && readWaiting(row.rsvpWaiting)?.events[0].id === 'tour'));

    // (4) The same key twice writes once.
    const key = randomUUID();
    const once = await invitationWith('key', { events: [event({ id: 'gala', capacity: 5 })] }, 1);
    const twins = await Promise.all([reply(once.id, once.guestIds[0], attending(1), flagsOff, key), reply(once.id, once.guestIds[0], attending(1), flagsOff, key)]);
    const written = await db.select({ id: analyticsEvents.id }).from(analyticsEvents).where(eq(analyticsEvents.guestId, once.guestIds[0]));
    check('key: two requests with one key store one answer', tally(twins).saved === 1 && tally(twins).twin === 1 && written.length === 1, JSON.stringify(tally(twins)));

    // (5) No capacity anywhere: the reply is stored as before.
    const open = await invitationWith('open', { events: [event({ id: 'gala' })] }, 3);
    const fifth = await Promise.all(open.guestIds.map((guestId) => reply(open.id, guestId, attending(4))));
    check('no capacity: every reply is stored', tally(fifth).saved === 3 && (await seated(open.id)) === 12);

    // (6) D-139 (the owner's answer to Q-O28): the waiting list is seated by itself. 3 seats: two parties hold them
    // (2 + 1), then a party of three and two single parties join the list, 15 ms apart so the order is not a tie.
    const { seatWaitingListOf } = await import('../lib/invitation/rsvp-seat-waiting');
    const pause = () => new Promise((resolve) => setTimeout(resolve, 15));
    const rowOf = async (guestId: number) => (await db.select().from(guests).where(eq(guests.id, guestId)))[0];
    const whole = async (guestId: number) => JSON.stringify((await db.execute(sql`select to_jsonb(g) as row from guests g where id = ${guestId}`))[0].row);
    const declines = { status: 'DECLINED', attendingCount: 0 };
    const limited = (capacity?: number) => ({ events: [event({ id: 'gala', ...(capacity !== undefined && { capacity, whenFull: 'queue' }) })] });
    const promo = await invitationWith('promo', limited(3), 5);
    const [pair, solo, trio, fourth1, fifth1] = promo.guestIds;
    await reply(promo.id, pair, attending(2));
    await reply(promo.id, solo, attending(1));
    const joined = [];
    for (const [guestId, people] of [[trio, 3], [fourth1, 1], [fifth1, 1]] as const) {
      joined.push(await reply(promo.id, guestId, attending(people)));
      await pause();
    }
    check('promotion: three parties join the list of a full event', joined.every((outcome) => outcome.kind === 'waiting') && (await seated(promo.id)) === 3, JSON.stringify(tally(joined)));
    const trioBefore = await whole(trio);

    // One seat frees. The party of three does not fit; the single party that joined after it does.
    const freed = await reply(promo.id, solo, declines);
    const fourthRow = await rowOf(fourth1);
    check(
      'promotion: a decline seats the next party that fits, with its size, and ends its wait',
      freed.kind === 'saved' && fourthRow.rsvpStatus === 'CONFIRMED' && fourthRow.attendingCount === 1 && fourthRow.rsvpWaiting === null && (await seated(promo.id)) === 3,
      `${fourthRow.rsvpStatus} ${fourthRow.attendingCount}, ${await seated(promo.id)} seats`,
    );
    check('promotion: the party of three that did not fit keeps its place: no column of its row changed', (await whole(trio)) === trioBefore);
    check('promotion: the party that joined last still waits', readWaiting((await rowOf(fifth1)).rsvpWaiting) !== null && (await rowOf(fifth1)).rsvpStatus === 'PENDING');
    const seatedEvents = await db.select({ meta: analyticsEvents.meta }).from(analyticsEvents).where(eq(analyticsEvents.guestId, fourth1));
    const lastMeta = seatedEvents[seatedEvents.length - 1]?.meta as { source?: string; status?: string; guestCount?: number; seated?: string[] } | undefined;
    check(
      'promotion: the seated party gets an analytics row with the source waiting-list',
      seatedEvents.length === 2 && seatedEvents.filter((row) => (row.meta as { source?: string }).source === 'waiting-list').length === 1 && lastMeta !== undefined,
      JSON.stringify(seatedEvents.map((row) => row.meta)),
    );

    // Two seats free. A party is never split: the three take neither seat, the last single party takes one.
    await reply(promo.id, pair, declines);
    check('promotion: two free seats seat nobody of the party of three, and the single party behind it', (await rowOf(fifth1)).rsvpStatus === 'CONFIRMED' && (await whole(trio)) === trioBefore && (await seated(promo.id)) === 2);

    // The host raises the limit to 5. The save itself writes no guest; the pass after it seats the three whole.
    await db.update(invitations).set({ config: { settings: { title: 'E4 promo' }, ...limited(5) } }).where(eq(invitations.id, promo.id));
    check('promotion: a raised limit alone moves nobody (no content writer writes a guest)', (await whole(trio)) === trioBefore);
    const pass = await seatWaitingListOf(db, { invitationId: promo.id, flags: flagsOff });
    const trioRow = await rowOf(trio);
    check(
      'promotion: the pass after a raised limit seats the party of three whole',
      pass.length === 1 && pass[0].guestId === trio && trioRow.rsvpStatus === 'CONFIRMED' && trioRow.attendingCount === 3 && trioRow.rsvpWaiting === null && (await seated(promo.id)) === 5,
      `${pass.length} seated, ${await seated(promo.id)} seats`,
    );
    check('promotion: a second pass seats nobody and writes nothing', (await seatWaitingListOf(db, { invitationId: promo.id, flags: flagsOff })).length === 0 && (await seated(promo.id)) === 5);

    // A lifted limit seats the whole list, each party with its size.
    const lift = await invitationWith('lift', limited(1), 3);
    await reply(lift.id, lift.guestIds[0], attending(1));
    await reply(lift.id, lift.guestIds[1], attending(4));
    await pause();
    await reply(lift.id, lift.guestIds[2], attending(2));
    await db.update(invitations).set({ config: { settings: { title: 'E4 lift' }, ...limited() } }).where(eq(invitations.id, lift.id));
    const lifted = await seatWaitingListOf(db, { invitationId: lift.id, flags: flagsOff });
    const liftRows = await db.select().from(guests).where(eq(guests.invitationId, lift.id));
    check(
      'promotion: the pass after a lifted limit seats the whole list, oldest first',
      lifted.length === 2 && lifted[0].guestId === lift.guestIds[1] && liftRows.every((row) => row.rsvpStatus === 'CONFIRMED' && row.rsvpWaiting === null) && (await seated(lift.id)) === 7,
      `${lifted.length} seated, ${await seated(lift.id)} seats`,
    );

    // The same transaction: one seat, one party waiting, and at one moment the seated guest declines while a third
    // guest asks for the seat. Whichever commits first, the freed seat is the waiting party's and the event is never
    // over its limit: the decline and the seating are one commit, so the later reply finds the event full.
    let raceOk = true;
    let raceDetail = '';
    for (let round = 0; round < 8 && raceOk; round++) {
      const race = await invitationWith(`race${round}`, limited(1), 3);
      const [holder, waiter, late] = race.guestIds;
      await reply(race.id, holder, attending(1));
      await reply(race.id, waiter, attending(1));
      await pause();
      const outcomes = await Promise.all([reply(race.id, holder, declines), reply(race.id, late, attending(1))]);
      const [waiterRow, lateRow] = [await rowOf(waiter), await rowOf(late)];
      raceOk = outcomes[0].kind === 'saved' && outcomes[1].kind === 'waiting' && waiterRow.rsvpStatus === 'CONFIRMED' && waiterRow.rsvpWaiting === null && readWaiting(lateRow.rsvpWaiting) !== null && (await seated(race.id)) === 1;
      if (!raceOk) raceDetail = `round ${round}: ${JSON.stringify(tally(outcomes))}, waiter ${waiterRow.rsvpStatus}, late ${lateRow.rsvpStatus}, ${await seated(race.id)} seats`;
    }
    check('promotion: a decline and a new reply at one moment, 8 rounds: the freed seat is always the waiting party\u2019s', raceOk, raceDetail);

    // (7) AR-87, the window the owner accepted (D-154). `submitRsvp` decides a reply on rows it read before this
    // transaction, so each reply below stands for one decided ("attending") before the host's change and committed
    // after it. What the commit reads under its lock is applied to that reply; what only the decision read is not.
    const windowOf = await invitationWith('window', { events: [event({ id: 'gala', capacity: 5 })] }, 3);
    const [afterLowering, afterUnpublishing, afterDeleting] = windowOf.guestIds;
    await db
      .update(invitations)
      .set({ config: { settings: { title: 'E4 window' }, events: [event({ id: 'gala', capacity: 1 })] } })
      .where(eq(invitations.id, windowOf.id));
    const lowered = await reply(windowOf.id, afterLowering, attending(2));
    check(
      'window (AR-87): a capacity the host lowered before the lock is applied, and the reply is refused',
      lowered.kind === 'full' && lowered.events[0]?.seatsAvailable === 1 && (await rowOf(afterLowering)).rsvpStatus === 'PENDING',
      JSON.stringify(lowered),
    );
    await db.update(invitations).set({ status: 'DRAFT' }).where(eq(invitations.id, windowOf.id));
    const unpublished = await reply(windowOf.id, afterUnpublishing, attending(1));
    check(
      'window (AR-87): an invitation unpublished after the decision still stores the reply (accepted; the engine asks `check_open` under its lock)',
      unpublished.kind === 'saved' && (await rowOf(afterUnpublishing)).rsvpStatus === 'CONFIRMED',
      JSON.stringify(unpublished),
    );
    const deletedAt = new Date();
    await db
      .update(invitations)
      .set({ deletedAt, purgeAfter: new Date(deletedAt.getTime() + 30 * 86_400_000) })
      .where(eq(invitations.id, windowOf.id));
    const deleted = await reply(windowOf.id, afterDeleting, attending(1));
    check(
      'window (AR-87): an invitation the host deleted before the lock stores nothing',
      deleted.kind === 'gone' && (await rowOf(afterDeleting)).rsvpStatus === 'PENDING',
      JSON.stringify(deleted),
    );

    // (8) AR-89, AR-90 (D-157): events and questions whose ids every plain object inherits. Each reply is decided by
    // the rules on the stored config and the stored row, then stored by this writer; the columns are read with
    // independent SQL and through the readers. Every value with such a key is JSON text: a literal would write no entry.
    const { decideGuestRsvp } = await import('../lib/invitation/rsvp-decision');
    const { normalizeStoredConfig } = await import('../lib/invitation/content-read');
    const { eventAnswerOf, readEventAnswers } = await import('../lib/invitation/rsvp-events');
    const { answerOf, readStoredAnswers } = await import('../lib/invitation/rsvp-questions');
    const names = await invitationWith(
      'names',
      JSON.parse(
        '{"rsvp":{"perEvent":true},"events":[{"id":"__proto__","title":"Dinner","startAt":"2027-01-12T19:00:00+07:00"},{"id":"constructor","title":"Dance","startAt":"2027-01-12T21:00:00+07:00"}],' +
          '"registrationForm":{"enabled":true,"customQuestions":[{"id":"__proto__","label":"First dance","type":"select","options":["Waltz","Tango"]},{"id":"partner","label":"Dance partner","type":"text","conditional":{"questionId":"__proto__","equals":"Waltz"}}]}}',
      ),
      1,
    );
    const [namedGuest] = names.guestIds;
    const decideAndStore = async (submission: string) => {
      const [invitation] = await db.select({ config: invitations.config }).from(invitations).where(eq(invitations.id, names.id));
      const row = await rowOf(namedGuest);
      const decision = decideGuestRsvp({
        config: normalizeStoredConfig(invitation.config).config,
        guest: { guestCount: row.guestCount, invitedEventIds: row.invitedEventIds, rsvpEventAnswers: row.rsvpEventAnswers } as never,
        submission: JSON.parse(submission),
        flags: { maybe: true, perEvent: true, inviteOnlyEvents: false, questions: true },
        now: Date.now(),
      });
      return decision.kind === 'write' ? reply(names.id, namedGuest, decision, perEventOn) : { kind: `not stored: ${decision.kind}` };
    };
    const columnsOf = async () =>
      (
        await db.execute<{ event_ids: string[]; dinner: string | null; dance: string | null; question_ids: string[] | null; first_dance: string | null }>(sql`
          select array(select jsonb_object_keys(rsvp_event_answers) order by 1) as event_ids,
                 rsvp_event_answers -> '__proto__' ->> 'status' as dinner,
                 rsvp_event_answers -> 'constructor' ->> 'status' as dance,
                 case when rsvp_answers is null then null else array(select jsonb_object_keys(rsvp_answers) order by 1) end as question_ids,
                 rsvp_answers ->> '__proto__' as first_dance
          from guests where id = ${namedGuest}`)
      )[0];
    const firstNamed = await decideAndStore(
      '{"status":"","guestCount":null,"events":{"__proto__":{"status":"CONFIRMED","guestCount":"2"},"constructor":{"status":"DECLINED","guestCount":null}},"answers":{"__proto__":["Waltz"],"partner":["Sam"]}}',
    );
    const firstColumns = await columnsOf();
    const firstRow = await rowOf(namedGuest);
    check(
      'names (AR-89): a reply to the events named __proto__ and constructor is stored under both ids, attending with 2 people overall',
      firstNamed.kind === 'saved' && firstColumns.event_ids.join() === '__proto__,constructor' && firstColumns.dinner === 'CONFIRMED' && firstColumns.dance === 'DECLINED' && firstRow.rsvpStatus === 'CONFIRMED' && firstRow.attendingCount === 2,
      `${firstNamed.kind}; ${JSON.stringify(firstColumns)}; ${firstRow.rsvpStatus} ${firstRow.attendingCount}`,
    );
    check(
      'names (AR-90): the answer to the question named __proto__ and the answer that depends on it are stored',
      firstColumns.question_ids?.join() === '__proto__,partner' && firstColumns.first_dance === 'Waltz',
      JSON.stringify(firstColumns),
    );
    const eventsBack = readEventAnswers(firstRow.rsvpEventAnswers);
    const answersBack = readStoredAnswers(firstRow.rsvpAnswers);
    check(
      'names: the readers give both columns back whole',
      eventAnswerOf(eventsBack, '__proto__')?.attending === 2 && eventAnswerOf(eventsBack, 'constructor')?.status === 'DECLINED' && answerOf(answersBack, '__proto__') === 'Waltz' && answerOf(answersBack, 'partner') === 'Sam',
      `${JSON.stringify(eventsBack)} ${JSON.stringify(answersBack)}`,
    );
    const secondNamed = await decideAndStore(
      '{"status":"","guestCount":null,"events":{"__proto__":{"status":"DECLINED","guestCount":null},"constructor":{"status":"CONFIRMED","guestCount":"1"}},"answers":{"__proto__":["Tango"],"partner":["Sam"]}}',
    );
    const secondColumns = await columnsOf();
    check(
      'names: a second reply, decided on the stored row, replaces both answers and drops the answer whose condition no longer holds',
      secondNamed.kind === 'saved' && secondColumns.dinner === 'DECLINED' && secondColumns.dance === 'CONFIRMED' && secondColumns.question_ids?.join() === '__proto__' && secondColumns.first_dance === 'Tango',
      `${secondNamed.kind}; ${JSON.stringify(secondColumns)}`,
    );
  } finally {
    if (createdInvitations.length) {
      await db.delete(analyticsEvents).where(inArray(analyticsEvents.invitationId, createdInvitations));
      await db.delete(guests).where(inArray(guests.invitationId, createdInvitations));
      await db.delete(invitations).where(inArray(invitations.id, createdInvitations));
    }
    for (const scope of new Set(scopes)) await db.execute(sql`delete from api_idempotency_keys where scope = ${scope}`);
    if (hostId) await db.delete(users).where(eq(users.id, hostId));
    await client.end();
  }
  console.log(failures ? `verify-rsvp-capacity: ${failures} FAILED` : 'verify-rsvp-capacity: all checks passed');
  process.exit(failures ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

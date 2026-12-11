/**
 * Step E.4, slice 3, part 2 (D-133 point 7, D-134): the TypeScript reply writer's one transaction. `submitRsvp`
 * (`app/i/[slug]/actions.ts`) decides the reply as before and hands the write here; this file is where the capacity
 * is asked, on rows read after the invitation's lock, so two guests can never both take the last seat.
 *
 * Lock order, the same in every writer: the invitation's row, then the guest's row, then the idempotency key. Two
 * guests of one invitation queue on the first lock and never wait on each other's second. The first lock is
 * `for no key update`, never `for update`: every insert of a row that names the invitation (an analytics row, a view,
 * a new guest) takes `for key share` on the invitation's row, which `for update` blocks. The engine's writer inserts
 * its analytics row while it holds the guest's row, so `for update` here deadlocked against it (found by job `rust`'s
 * end-to-end step on tree `bf3e932`); `for no key update` still queues every writer that takes it and blocks no insert.
 * The config the capacity is
 * asked with is the one the locked read returns. The key, the answer, the waiting list and the analytics row commit
 * together or not at all; a refusal (`full`) and a twin write nothing.
 *
 * Kept free of `next/*` so a script can call it against a scratch database (`scripts/verify-rsvp-capacity.ts`).
 */
import { and, eq, isNull, ne } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { analyticsEvents, guests, invitations } from '@/lib/db/schema';
import type * as schema from '@/lib/db/schema';
import { recordIdempotent } from '@/lib/idempotency';
import { normalizeStoredConfig } from '@/lib/invitation/content-read';
import { eventsWithIds } from '@/lib/invitation/event-ids';
import { rsvpSavedBody } from '@/lib/invitation/guest-write-keys';
import { capacitySettingOf } from '@/lib/invitation/rsvp-capacity';
import type { GuestRsvpDecision } from '@/lib/invitation/rsvp-decision';
import { decideSeats } from '@/lib/invitation/rsvp-event-seats';
import { perEventRsvpEvents } from '@/lib/invitation/rsvp-events';
import { seatWaitingInTransaction } from '@/lib/invitation/rsvp-seat-waiting';
import { isWaiting, queuedReply } from '@/lib/invitation/rsvp-waiting';

export type RsvpCommit =
  | { kind: 'saved' }
  /** Stored: the party waits for these events and holds no seat there. */
  | { kind: 'waiting'; eventIds: string[] }
  /** Nothing is written: every refusing event with the seats this guest may still have. */
  | { kind: 'full'; events: { eventId: string; seatsAvailable: number }[] }
  /** Another request with this key committed first: nothing is written. */
  | { kind: 'twin' }
  /** The invitation or the guest is no longer there. */
  | { kind: 'gone' };

export type RsvpCommitInput = {
  invitationId: number;
  guestId: number;
  write: Extract<GuestRsvpDecision, { kind: 'write' }>;
  /** The deployment's switches the reply was decided with. */
  flags: { perEvent: boolean; inviteOnlyEvents: boolean };
  scope: string;
  key: string;
  hash: string;
  now: Date;
};

const seatColumns = {
  rsvpStatus: guests.rsvpStatus,
  attendingCount: guests.attendingCount,
  rsvpEventAnswers: guests.rsvpEventAnswers,
  invitedEventIds: guests.invitedEventIds,
};

export async function commitGuestRsvp(database: PostgresJsDatabase<typeof schema>, input: RsvpCommitInput): Promise<RsvpCommit> {
  const { invitationId, guestId, write } = input;
  return database.transaction(async (tx): Promise<RsvpCommit> => {
    // B-031: only a live row is locked, so a reply sent after the owner deleted the invitation writes nothing.
    const [invitation] = await tx
      .select({ config: invitations.config })
      .from(invitations)
      .where(and(eq(invitations.id, invitationId), isNull(invitations.deletedAt)))
      .for('no key update');
    if (!invitation) return { kind: 'gone' };
    const [stored] = await tx
      .select({ ...seatColumns, rsvpWaiting: guests.rsvpWaiting })
      .from(guests)
      .where(and(eq(guests.id, guestId), eq(guests.invitationId, invitationId)))
      .for('update');
    if (!stored) return { kind: 'gone' };

    const { config } = normalizeStoredConfig(invitation.config ?? {});
    const events = eventsWithIds(config.events);
    // The same reading as the decision (`decideGuestRsvp`): the host's switch is `rsvp.perEvent`.
    const asked = perEventRsvpEvents({ perEvent: config.rsvp?.perEvent, events: config.events }, input.flags.perEvent);
    let queued: string[] = [];
    let someoneWaits = false;
    // Without a capacity on any event the other guests' rows are not read: the reply costs what it cost before.
    if (events.some((event) => capacitySettingOf(event).capacity !== null)) {
      const others = await tx
        .select({ ...seatColumns, rsvpWaiting: guests.rsvpWaiting })
        .from(guests)
        .where(and(eq(guests.invitationId, invitationId), ne(guests.id, guestId)));
      someoneWaits = others.some(isWaiting);
      const seats = decideSeats({
        events,
        mode: { perEvent: asked.length > 0, inviteOnly: input.flags.inviteOnlyEvents },
        others,
        stored,
        next: {
          rsvpStatus: write.status,
          attendingCount: write.attendingCount,
          rsvpEventAnswers: write.rsvpEventAnswers !== undefined ? write.rsvpEventAnswers : stored.rsvpEventAnswers,
          invitedEventIds: stored.invitedEventIds,
        },
      });
      if (seats.kind === 'full') return { kind: 'full', events: seats.events };
      if (seats.kind === 'queue') queued = seats.eventIds;
    }

    const waiting = queued.length ? queuedReply({ write, eventIds: queued, asked, storedWaiting: stored.rsvpWaiting, now: input.now }) : null;
    const status = waiting ? waiting.rsvpStatus : write.status;
    const attendingCount = waiting ? waiting.attendingCount : write.attendingCount;
    const rsvpEventAnswers = waiting ? waiting.rsvpEventAnswers : write.rsvpEventAnswers;
    if (!(await recordIdempotent(tx, input.scope, input.key, input.hash, 200, rsvpSavedBody(status, attendingCount), input.now))) return { kind: 'twin' };
    // One statement: status, headcount, question answers, per-event answers and the waiting list never disagree after a
    // write (D-034, D-036). Every stored reply that does not queue ends a wait.
    await tx
      .update(guests)
      .set({
        rsvpStatus: status,
        attendingCount,
        ...(write.rsvpAnswers !== undefined && { rsvpAnswers: write.rsvpAnswers }),
        ...(rsvpEventAnswers !== undefined && { rsvpEventAnswers }),
        rsvpWaiting: waiting ? waiting.rsvpWaiting : null,
      })
      .where(eq(guests.id, guestId));
    await tx.insert(analyticsEvents).values({
      invitationId,
      guestId,
      eventType: 'RSVP',
      // `guestCount` in event meta has always meant the people attending for this answer; kept for readers.
      meta: { status, guestCount: attendingCount, source: 'public', ...(waiting && { waiting: queued }) },
    });
    // D-139: the seats this reply freed go to the waiting list, oldest first, in this same transaction.
    if (someoneWaits) await seatWaitingInTransaction(tx, { invitationId, config, flags: input.flags });
    return waiting ? { kind: 'waiting', eventIds: queued } : { kind: 'saved' };
  });
}

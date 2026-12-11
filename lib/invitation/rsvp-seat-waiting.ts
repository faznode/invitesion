/**
 * Step E.4, slice 5 (D-139; the owner's answer to Q-O28): the statements that seat a party from the waiting list. The
 * rule is `rsvp-promotion.ts`; this file is where its answer is stored. It has three callers and no others: the guest's
 * reply (`rsvp-commit.ts`) and the host's override (`guests/actions.ts`), each inside its own transaction, and the pass
 * after a content save (`content.ts`), in a transaction of its own.
 *
 * Kept free of `next/*` so a script can call it against a scratch database (`scripts/verify-rsvp-capacity.ts`).
 */
import { and, eq, isNotNull, isNull } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { analyticsEvents, guests, invitations } from '@/lib/db/schema';
import type * as schema from '@/lib/db/schema';
import { normalizeStoredConfig } from '@/lib/invitation/content-read';
import type { DetailConfig } from '@/lib/invitation/detail-config';
import { seatWaitingList, type Promotion, type PromotionFlags } from '@/lib/invitation/rsvp-promotion';
import { isWaiting } from '@/lib/invitation/rsvp-waiting';

type Transaction = Parameters<Parameters<PostgresJsDatabase<typeof schema>['transaction']>[0]>[0];

const rowColumns = {
  id: guests.id,
  rsvpStatus: guests.rsvpStatus,
  attendingCount: guests.attendingCount,
  rsvpEventAnswers: guests.rsvpEventAnswers,
  invitedEventIds: guests.invitedEventIds,
  rsvpWaiting: guests.rsvpWaiting,
};

/**
 * Seats the waiting list inside a transaction that already holds the invitation's lock, on the rows as that
 * transaction left them. Every writer that can free a seat calls it after its own statement, so the freed seat and the
 * party that takes it commit together: no later reply can take the seat ahead of the list. Each seated party gets the
 * analytics row a reply gets, with the source `waiting-list`. Nobody waiting = one read and no write.
 */
export async function seatWaitingInTransaction(tx: Transaction, input: { invitationId: number; config: DetailConfig; flags: PromotionFlags }): Promise<Promotion[]> {
  const { invitationId } = input;
  const rows = await tx.select(rowColumns).from(guests).where(eq(guests.invitationId, invitationId));
  if (!rows.some(isWaiting)) return [];
  const promotions = seatWaitingList({ config: input.config, rows, flags: input.flags });
  for (const seated of promotions) {
    await tx
      .update(guests)
      .set({
        rsvpStatus: seated.rsvpStatus,
        attendingCount: seated.attendingCount,
        ...(seated.rsvpEventAnswers !== undefined && { rsvpEventAnswers: seated.rsvpEventAnswers }),
        rsvpWaiting: seated.rsvpWaiting,
      })
      .where(and(eq(guests.id, seated.guestId), eq(guests.invitationId, invitationId)));
    await tx.insert(analyticsEvents).values({
      invitationId,
      guestId: seated.guestId,
      eventType: 'RSVP',
      meta: { status: seated.rsvpStatus, guestCount: seated.attendingCount, source: 'waiting-list', seated: seated.eventIds },
    });
  }
  return promotions;
}

/**
 * The pass of its own, for a change that frees seats without a reply: a content save that raised or lifted a limit. It
 * runs after that save has committed, in its own transaction under the invitation's lock, and is never part of a
 * content writer. A pass with nobody to seat writes nothing, so running it twice is safe.
 */
export async function seatWaitingListOf(database: PostgresJsDatabase<typeof schema>, input: { invitationId: number; flags: PromotionFlags }): Promise<Promotion[]> {
  const [someone] = await database
    .select({ id: guests.id })
    .from(guests)
    .where(and(eq(guests.invitationId, input.invitationId), isNotNull(guests.rsvpWaiting)))
    .limit(1);
  if (!someone) return [];
  return database.transaction(async (tx): Promise<Promotion[]> => {
    const [invitation] = await tx
      .select({ config: invitations.config })
      .from(invitations)
      .where(and(eq(invitations.id, input.invitationId), isNull(invitations.deletedAt)))
      .for('no key update');
    if (!invitation) return [];
    const { config } = normalizeStoredConfig(invitation.config ?? {});
    return seatWaitingInTransaction(tx, { invitationId: input.invitationId, config, flags: input.flags });
  });
}

/**
 * The pass as the content facade calls it. The save is already stored when it runs, so a pass that fails does not fail
 * the save: the next save or host's override seats the same parties, and so does the next reply while an event still
 * stores a limit (a reply reads the other rows only then; AR-80). Only the error's class is logged, never a row.
 */
export async function seatWaitingAfterSave(database: PostgresJsDatabase<typeof schema>, input: { invitationId: number; flags: PromotionFlags }): Promise<void> {
  try {
    await seatWaitingListOf(database, input);
  } catch (error) {
    console.error('[rsvp] the waiting-list pass after a content save failed:', error instanceof Error ? error.name : 'unknown error');
  }
}

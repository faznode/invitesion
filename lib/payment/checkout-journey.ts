import type { OrderStatus, PaymentRail } from './types';

/**
 * Where one invitation stands on its way from draft to live (owner brief, dashboards continuation 2026-12-02).
 *
 * Read only from stored state: the invitation row, its latest order and the issued receipt number. Nothing here takes a
 * return URL (`?paid=1`) or any other browser input, so a step can only show as done when the database says it is done;
 * the same invariant the checkout page and `lib/payment/types.ts` keep (the webhook is the source of truth).
 */

export type JourneyStepId = 'draft' | 'order' | 'payment' | 'receipt' | 'live';
export type JourneyStepState = 'done' | 'current' | 'failed' | 'upcoming' | 'skipped';
export type JourneyPhase = 'quote' | 'awaiting' | 'over' | 'settling' | 'live';

export type JourneyOrder = {
  status: OrderStatus;
  rail: PaymentRail;
  createdAt: Date;
  paidAt: Date | null;
  expiresAt: Date | null;
};

export type JourneyInput = {
  invitationStatus: string;
  publishedAt: Date | null;
  order: JourneyOrder | null;
  receiptsEnabled: boolean;
  receiptNumber: number | null;
};

export type JourneyStep = { id: JourneyStepId; state: JourneyStepState; at: Date | null };
export type Journey = { phase: JourneyPhase; steps: JourneyStep[] };

export function journeyPhase(input: Pick<JourneyInput, 'invitationStatus' | 'order'>): JourneyPhase {
  if (input.invitationStatus === 'PUBLISHED') return 'live';
  const status = input.order?.status;
  if (!status) return 'quote';
  if (status === 'FAILED' || status === 'EXPIRED') return 'over';
  if (status === 'PENDING') return 'awaiting';
  return 'settling';
}

export function checkoutJourney(input: JourneyInput): Journey {
  const phase = journeyPhase(input);
  const order = input.order;
  const paid = order?.status === 'PAID';
  // A live invitation whose latest order is not the paid one (published another way, or a later attempt) has no payment
  // this page can vouch for: those steps read "not recorded" instead of claiming a payment.
  const unrecorded = phase === 'live' && !paid;

  const steps: JourneyStep[] = [{ id: 'draft', state: 'done', at: null }];

  if (phase === 'quote') steps.push({ id: 'order', state: 'current', at: null });
  else if (order && !unrecorded) steps.push({ id: 'order', state: 'done', at: order.createdAt });
  else steps.push({ id: 'order', state: 'skipped', at: null });

  if (phase === 'quote') steps.push({ id: 'payment', state: 'upcoming', at: null });
  else if (phase === 'awaiting') steps.push({ id: 'payment', state: 'current', at: null });
  else if (phase === 'over') steps.push({ id: 'payment', state: 'failed', at: null });
  else if (paid) steps.push({ id: 'payment', state: 'done', at: order?.paidAt ?? null });
  else steps.push({ id: 'payment', state: 'skipped', at: null });

  if (input.receiptsEnabled) {
    if (paid) steps.push({ id: 'receipt', state: input.receiptNumber !== null ? 'done' : 'current', at: null });
    else if (unrecorded) steps.push({ id: 'receipt', state: 'skipped', at: null });
    else steps.push({ id: 'receipt', state: 'upcoming', at: null });
  }

  if (phase === 'live') steps.push({ id: 'live', state: 'done', at: input.publishedAt });
  else if (phase === 'settling') steps.push({ id: 'live', state: 'current', at: null });
  else steps.push({ id: 'live', state: 'upcoming', at: null });

  return { phase, steps };
}

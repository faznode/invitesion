import { isFlagOn } from '@/lib/flags';

/**
 * AR-71: how a visitor pays, as a public page says it. The card rail is closed until `FLAG_CARD_RAIL=on` (ADR-O26;
 * `lib/payment/types.ts` refuses an order on it), so a page names the card as a way to pay only while an order can be
 * paid by card. Until then it says what the checkout says. The homepage's questions and the pricing page's plans read
 * this one sentence, so the two cannot drift apart or promise a rail that takes no order.
 */
export function howYouPay(env: Record<string, string | undefined> = process.env): string {
  return isFlagOn('CARD_RAIL', env)
    ? 'QRIS when you pay in rupiah, a card through Stripe otherwise.'
    : 'QRIS when you pay in rupiah. Card payment for customers outside Indonesia isn’t open yet.';
}

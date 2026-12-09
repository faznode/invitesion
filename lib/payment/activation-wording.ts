/**
 * The words the checkout's activation panel shows while an order waits for its payment (AR-57).
 *
 * The panel sits beside the pay panel and must describe the pay panel the customer sees. A waiting QRIS charge is paid
 * in one of three ways, and each has its own pay panel on the checkout page:
 *   - `code`:  a QRIS code rendered on our page (the manual driver, or an acquirer that hands back a payload);
 *   - `page`:  the acquirer hosts the code on its own payment page (Mayar), and the order stores that page's address;
 *   - `retry`: such an acquirer has no page for this order yet (its answer was lost), and the customer can ask again.
 * `paymentOpen` alone cannot tell them apart: it is true for a code and a page alike, and false for the retry.
 *
 * Pure, so the words are tested as data (`tests/ar57-activation-wording.test.ts`).
 */
import type { PaymentRail } from './types';

export type QrisCharge = 'code' | 'page' | 'retry';

/** Which pay panel the checkout page renders for a waiting QRIS charge, in the page's own order of precedence. */
export function qrisChargeShown(shown: { qrSvg: string | null; payUrl: string | null; payRetry: boolean }): QrisCharge | null {
  if (shown.qrSvg !== null) return 'code';
  if (shown.payUrl !== null) return 'page';
  return shown.payRetry ? 'retry' : null;
}

type Waiting = {
  /** False while the waiting order's rail cannot take money, and for the retry (nothing to pay on yet). */
  paymentOpen: boolean;
  rail: PaymentRail;
  /** How the waiting QRIS charge is paid; null when the order is not a waiting QRIS charge the page could show. */
  qrisCharge: QrisCharge | null;
};

/** The line under "Waiting for payment" in the panel's steps. `due` is the payment window's end, already formatted. */
export function waitingStepLine({ paymentOpen, rail, qrisCharge, due }: Waiting & { due: string | null }): string {
  if (rail === 'qris' && qrisCharge === 'retry') return 'Payment page is being prepared';
  if (!paymentOpen) return 'Payment isn’t open yet';
  if (rail !== 'qris') return 'Finish on Stripe';
  if (qrisCharge === 'page') return due ? `Payment page · pay by ${due}` : 'Pay on the payment page';
  return due ? `Scan the QR · pay by ${due}` : 'Scan the QR to pay';
}

/** The panel's "Next" line while the order waits. */
export function waitingNextLine({ paymentOpen, rail, qrisCharge }: Waiting): string {
  if (rail === 'qris' && qrisCharge === 'retry') {
    return 'The payment page is still being prepared. Nothing was charged. Press “Try again” in a minute.';
  }
  if (!paymentOpen) return 'Nothing to do yet. Your order is saved and nothing was charged.';
  if (rail !== 'qris') return 'Finish paying on Stripe.';
  return qrisCharge === 'page'
    ? 'Open the payment page and scan its QRIS code with any banking or e-wallet app.'
    : 'Scan the QR with any banking or e-wallet app.';
}

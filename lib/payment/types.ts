import { isFlagOn } from '../flags';
import type { Currency, Money } from './money';

/**
 * Payment provider boundary.
 *
 * Two rails, chosen by where the customer is paying from, not by preference:
 *
 *  - **QRIS** for Indonesian customers. QRIS is an interoperable standard, not a
 *    payment company: issuing a *dynamic* QR and receiving an automatic
 *    settlement callback requires an acquirer (Xendit, DOKU, Flip, Midtrans, a
 *    bank). Which acquirer is a business decision, so the QRIS side is written
 *    against `QrisAcquirer` and ships with a manual driver that works today.
 *  - **Stripe** for international customers.
 *
 * The invariant both share, and the reason this interface exists at all:
 * **the webhook is the source of truth, never the browser redirect.** A
 * customer closing the tab after paying must still end up with a paid order, and
 * a customer reaching the success page must not be able to grant themselves one.
 */

export type PaymentRail = 'qris' | 'stripe';

export type OrderStatus = 'PENDING' | 'PAID' | 'FAILED' | 'EXPIRED';

/** What we ask a provider to collect. */
export type ChargeRequest = {
  /** Our own reference. Unique, and the idempotency anchor on both sides. */
  reference: string;
  price: Money;
  /** Shown to the customer on the provider's surface. */
  description: string;
  customerEmail: string;
  /** Where the provider should send the browser afterwards. */
  successUrl: string;
  cancelUrl: string;
  /**
   * What the order already stores about its charge, when the order is not new: a repeated submit, or the checkout page
   * showing a waiting order. A provider that opens a record of its own per order (Mayar's payment request) reads the
   * stored one back instead of opening a second; a provider whose charge is a pure function of the request ignores it.
   *
   * `providerRequestId` and `checkoutUrl` are what the order stores in columns of their own since step M1: the
   * provider's record of this order's charge, and the address of the page where it is paid.
   *
   * `readOnly` is set by a caller that stores nothing afterwards (the checkout page): such a call hands back what the
   * order stores and must never open a new record, because the new record's id would be lost.
   */
  resume?: {
    providerPaymentId: string | null;
    providerRequestId?: string | null;
    checkoutUrl?: string | null;
    expiresAt: Date | null;
    readOnly?: boolean;
  } | null;
};

/** What the customer needs in order to pay. */
export type ChargeHandle = {
  rail: PaymentRail;
  /** Provider-side identifier, stored for reconciliation. */
  providerPaymentId: string | null;
  /**
   * The provider's own payment page, for a charge that is paid there: Stripe Checkout, and a QRIS charge through
   * Mayar. Null for a charge rendered in-app (the merchant-QR driver), and null while a provider cannot name its page.
   */
  redirectUrl: string | null;
  /**
   * Raw QRIS payload to render as a QR code, for the QRIS rail. Null otherwise.
   * This is the EMVCo string, not an image — rendering belongs to the UI.
   */
  qrisPayload: string | null;
  /** When the payment window closes, if the rail imposes one. */
  expiresAt: Date | null;
};

/**
 * A settlement event, normalised across rails.
 *
 * `eventId` is what makes webhook handling idempotent: providers retry, and a
 * retry must not be able to pay an order twice or create a second account.
 */
export type SettlementEvent = {
  rail: PaymentRail;
  /** Provider's unique id for this delivery. */
  eventId: string;
  /** Our reference, echoed back by the provider. */
  reference: string;
  providerPaymentId: string | null;
  status: 'PAID' | 'FAILED' | 'EXPIRED';
  /** What the provider says was actually collected. Verified against the order. */
  paid: Money | null;
  raw: unknown;
};

export class WebhookVerificationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WebhookVerificationError';
  }
}

export class ProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProviderError';
  }
}

/**
 * A notification could not be checked with its provider right now (the provider is unreachable or limits the rate).
 * Not a `ProviderError` on purpose: nothing is wrong with the rail, so the webhook answers 500 and the notification
 * can be sent again, where a `ProviderError` answers 400.
 */
export class VerificationUnavailableError extends Error {
  constructor(
    message: string,
    readonly retryAfterSeconds: number | null = null,
  ) {
    super(message);
    this.name = 'VerificationUnavailableError';
  }
}

/**
 * Where the webhook route hands an adapter the token of the address it was called at (`?token=`). For a provider whose
 * notifications carry no signature (Mayar), the token is the gate in front of the handler. The route removes a header
 * of this name that a caller sent, so only the address can carry the token.
 */
export const WEBHOOK_TOKEN_HEADER = 'x-invitesion-webhook-token';

export interface PaymentProvider {
  readonly rail: PaymentRail;
  /** Currencies this rail may be used for. */
  readonly currencies: readonly Currency[];

  createCharge(request: ChargeRequest): Promise<ChargeHandle>;

  /**
   * Verifies an inbound webhook and normalises it.
   *
   * Must throw `WebhookVerificationError` on any signature, timestamp, or shape
   * problem — returning null would let a forged body be treated as "nothing to
   * do", which is indistinguishable from success to the caller.
   * Returns null only for authentic events we do not act on.
   */
  parseWebhook(rawBody: string, headers: Headers): Promise<SettlementEvent | null>;
}

/**
 * Rail selection.
 *
 * IDR is collected over QRIS; everything else goes to the card rail. Driven by
 * the currency of the order and by nothing else: the visitor's country decides
 * the currency once (`currencyForCountry` in `lib/pricing.ts`, ADR-O26), and the
 * rail follows the amount that was quoted, so the two can never disagree.
 */
export function railForCurrency(currency: Currency): PaymentRail {
  return currency === 'IDR' ? 'qris' : 'stripe';
}

/**
 * The launch switch (step B.8, ADR-O26; closes AR-21).
 *
 * QRIS through Mayar is the launch rail and is always open. The card rail, which collects from visitors outside
 * Indonesia, opens with `FLAG_CARD_RAIL=on`. Until then it is unreachable: `createOrder` writes no order on it,
 * `getProvider` builds no provider for it, its webhook is refused, and the checkout page says card payment is not open
 * yet instead of offering a payment.
 */
export function isRailOpen(rail: PaymentRail, env: Record<string, string | undefined> = process.env): boolean {
  return rail === 'qris' || isFlagOn('CARD_RAIL', env);
}

/** A rail the launch switch keeps closed. A `ProviderError`, so every caller that handles an unusable rail handles it. */
export class RailClosedError extends ProviderError {
  constructor(readonly rail: PaymentRail) {
    super(`The ${rail} rail is closed (FLAG_CARD_RAIL); no order is taken on it`);
    this.name = 'RailClosedError';
  }
}

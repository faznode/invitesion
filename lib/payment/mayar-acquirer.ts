import { timingSafeEqual } from 'node:crypto';
import { isMayarId, MayarApiError, type MayarClient, type MayarPaymentRequest } from './mayar-client';
import { money } from './money';
import type { QrisAcquirer } from './qris-provider';
import {
  ProviderError,
  VerificationUnavailableError,
  WEBHOOK_TOKEN_HEADER,
  WebhookVerificationError,
  type ChargeRequest,
  type SettlementEvent,
} from './types';

/**
 * Mayar as the QRIS acquirer (Phase D, steps M2 and M8; ADR-O14). Chosen with `QRIS_ACQUIRER=mayar`.
 *
 * **Not accepted: nothing here has run against Mayar.** It is written from Mayar's public pages and proven against
 * labelled fictional answers (`tests/mayar-adapter.test.ts`). The sandbox steps (M3 to M7) confirm what the pages do
 * not state; `docs/systems/payment.md` lists those points.
 *
 * The shape of the adapter:
 *  - **One payment request per order**, restricted to QRIS, for the order's exact amount, with a payment window. The
 *    customer pays on Mayar's hosted page; this adapter hands the page's address to the checkout.
 *  - **A notification is a hint, never a proof.** Mayar's webhook page documents no signature. So the address Mayar
 *    calls carries a token of ours, and whatever the notification says, the adapter asks Mayar with the server's key
 *    and builds the settlement event from that answer alone. A forged notification can at most make us ask.
 *  - **The order is named by Mayar's own record.** The request is created with the order's reference in its
 *    description and its extra data; the event's reference is read back from there, never from the notification.
 *  - **The adapter writes nothing.** It returns a `SettlementEvent`; the one settlement writer (`settle`, behind
 *    `BACKEND_PAYMENT`) compares the amount with the order and does the rest in one transaction.
 *
 * Since step M1 the order stores the request's id and the hosted page's address in columns of their own
 * (`orders.provider_request_id`, `orders.provider_checkout_url`), and this adapter is handed both: a view of the
 * checkout page asks Mayar nothing. `orders.provider_payment_id` is written as before: the request's id while the
 * order waits, the transaction's id once it is paid (the settlement stores the event's id, and reconciliation is by
 * transaction). `orders.provider_transaction_id` waits for a step that changes both settlement writers.
 */
export const MAYAR_PAYMENT_WINDOW_MINUTES = 60;

/** The shape `newReference` gives an order's reference (`lib/payment/service.ts`); pinned by the adapter's test. */
const ORDER_REFERENCE = /vne_[0-9a-f]{24}/;

/** Statuses of a Mayar transaction that mean the money arrived. */
const PAID = new Set(['paid', 'settled']);

/** What asking Mayar about a payment found. Only `paid` carries an event, and only an event can pay an order. */
export type MayarCheck =
  | { state: 'paid'; event: SettlementEvent }
  | { state: 'unpaid' }
  | { state: 'closed' }
  /** Mayar answered, and the answer names no order of ours or no usable payment. Nothing is written; a person looks. */
  | { state: 'unresolved'; reason: string };

type Created = Awaited<ReturnType<QrisAcquirer['createQr']>>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function referenceIn(value: string | null): string | null {
  return value?.match(ORDER_REFERENCE)?.[0] ?? null;
}

/** A stored address is handed out only when it is an https address, as the one Mayar gave was. */
function hostedPage(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).protocol === 'https:' ? value : null;
  } catch {
    return null;
  }
}

function tokenMatches(given: string | null, expected: string): boolean {
  if (!given) return false;
  const a = Buffer.from(given, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

export class MayarQrisAcquirer implements QrisAcquirer {
  readonly name = 'mayar';
  readonly supportsWebhook = true;

  private readonly now: () => Date;

  constructor(
    private readonly client: MayarClient,
    private readonly options: {
      /** The secret the registered webhook address carries (`?token=`). */
      webhookToken: string;
      /**
       * Ask Mayar to send the customer back to the checkout after paying. Off by default: the create page says a
       * request can be refused when the return address cannot be stored. Turn on once the sandbox shows it is kept.
       */
      returnToCheckout?: boolean;
      now?: () => Date;
    },
  ) {
    if (options.webhookToken.length < 32) {
      throw new ProviderError('MAYAR_WEBHOOK_TOKEN must be at least 32 characters; it is the only gate in front of the webhook');
    }
    this.now = options.now ?? (() => new Date());
  }

  /**
   * The payment page for an order: the stored request's when the order has one, a new request otherwise.
   *
   * Called on every submit and on every view of a waiting order, so it must never open a second request for an order
   * that has one. A view (`resume.readOnly`) hands back what the order stores and asks Mayar nothing (step M1); a
   * submit asks Mayar about the stored request before it sends the customer there. When Mayar cannot say whether a
   * request was created (a 409, a 429, no answer), the order keeps waiting without a page: the next submit reads the
   * stored id, or creates once Mayar's duplicate window has passed. That is safe because a request whose address was
   * never handed out cannot be paid.
   */
  async createQr(request: ChargeRequest): Promise<Created> {
    if (request.price.currency !== 'IDR') {
      throw new ProviderError(`QRIS collects IDR only, got ${request.price.currency}`);
    }
    if (request.price.amount <= 0) throw new ProviderError('A payment request needs an amount above zero');

    // The request of this order, as the order stores it in its own column (step M1). `resume.providerPaymentId` is not
    // read: the settlement overwrites that column with the transaction's id.
    const stored = request.resume?.providerRequestId ?? null;
    const storedPage = hostedPage(request.resume?.checkoutUrl);
    // A caller that stores nothing (the checkout page) may not open a request: its id would be lost and the next view
    // would open another. It asks Mayar nothing either: it hands back the stored page of the stored request. An order
    // without one waits; a submit under the order's key opens or reads the request, and the order writer stores it.
    if (request.resume?.readOnly) {
      const expiresAt = request.resume.expiresAt;
      if (!isMayarId(stored)) return { payload: null, redirectUrl: null, providerPaymentId: null, expiresAt };
      return { payload: null, redirectUrl: storedPage, providerPaymentId: stored, expiresAt };
    }
    if (isMayarId(stored)) return this.resume(stored, storedPage, request);

    const expiresAt = new Date(this.now().getTime() + MAYAR_PAYMENT_WINDOW_MINUTES * 60_000);
    try {
      const created = await this.client.createPaymentRequest({
        name: request.description,
        amount: request.price.amount,
        description: `Order ${request.reference}`,
        expiredAt: expiresAt,
        email: request.customerEmail,
        extraData: { reference: request.reference },
        ...(this.options.returnToCheckout && request.successUrl.startsWith('https://') ? { redirectUrl: request.successUrl } : {}),
      });
      return { payload: null, redirectUrl: created.link, providerPaymentId: created.id, expiresAt };
    } catch (error) {
      if (error instanceof MayarApiError && error.kind === 'outcome-unknown') {
        console.warn(`[payments] mayar: the outcome of creating a payment request is unknown (${error.status ?? 'no answer'}); the order keeps waiting`);
        return { payload: null, redirectUrl: null, providerPaymentId: null, expiresAt: null };
      }
      throw error;
    }
  }

  private async resume(requestId: string, storedPage: string | null, request: ChargeRequest): Promise<Created> {
    const expiresAt = request.resume?.expiresAt ?? null;
    let existing: MayarPaymentRequest;
    try {
      existing = await this.client.getPaymentRequest(requestId);
    } catch (error) {
      if (error instanceof MayarApiError && error.kind === 'unavailable') {
        // Mayar cannot be asked right now. The order and its request stand, and the page the order stores is the one
        // Mayar gave for this request (step M1); with no stored page there is nothing to press.
        return { payload: null, redirectUrl: storedPage, providerPaymentId: requestId, expiresAt };
      }
      throw error;
    }
    if (existing.status === 'closed') throw new ProviderError('The payment request of this order is closed at Mayar');
    if (existing.amount !== request.price.amount) {
      // Never send a customer to pay an amount the order does not say.
      throw new ProviderError('The payment request at Mayar holds another amount than the order');
    }
    return { payload: null, redirectUrl: existing.link, providerPaymentId: requestId, expiresAt };
  }

  /**
   * A notification from Mayar. Returns a settlement event only for a payment Mayar itself confirms.
   *
   * Throws `WebhookVerificationError` for a request that is not Mayar's notification (the route answers 400), and
   * `VerificationUnavailableError` when Mayar cannot be asked (the route answers 500, so the notification can be sent
   * again). Returns null for everything that is real and pays nothing: another event, an unpaid transaction, a
   * payment that names no order of ours.
   */
  async parseCallback(rawBody: string, headers: Headers): Promise<SettlementEvent | null> {
    if (!tokenMatches(headers.get(WEBHOOK_TOKEN_HEADER), this.options.webhookToken)) {
      throw new WebhookVerificationError('the notification does not carry the webhook token');
    }
    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      throw new WebhookVerificationError('the notification is not JSON');
    }
    if (!isRecord(body) || typeof body.event !== 'string' || !isRecord(body.data)) {
      throw new WebhookVerificationError('the notification has no event and data');
    }
    if (body.event !== 'payment.received') return null;

    // The page does not say which field names the transaction and which the request, so each plausible one is asked.
    const { data } = body;
    const transactionIds = [...new Set([data.transactionId, data.id].filter(isMayarId))];
    const requestIds = [...new Set([data.productId, data.paymentLinkId].filter(isMayarId))];

    for (const id of transactionIds) {
      const check = await this.checkTransaction(id);
      if (check) return this.eventOf(check);
    }
    for (const id of requestIds) {
      const check = await this.checkPaymentRequest(id);
      if (check.state !== 'unresolved') return this.eventOf(check);
    }
    console.warn('[payments] mayar: a notification named no payment Mayar confirms; nothing was written');
    return null;
  }

  /**
   * Asks Mayar about an order's payment request: the pull that the expiry sweep (M5) and the administrator's "check
   * with Mayar" (M7) use, so a payment whose notification never arrived is still honoured.
   */
  async checkPaymentRequest(requestId: string): Promise<MayarCheck> {
    const request = await this.read(() => this.client.getPaymentRequest(requestId));
    if (!request) return { state: 'unresolved', reason: 'Mayar holds no such payment request' };
    if (request.status === 'closed') return { state: 'closed' };
    if (request.status === 'unpaid') return { state: 'unpaid' };
    if (request.status !== 'paid') return { state: 'unresolved', reason: `the payment request is "${request.status}"` };
    for (const id of request.transactionIds) {
      const check = await this.checkTransaction(id, request);
      if (check?.state === 'paid') return check;
    }
    return { state: 'unresolved', reason: 'the payment request is paid and names no paid transaction' };
  }

  /** Closes an order's payment request so it cannot be paid after the order ended (the expiry sweep, M5). */
  async closePaymentRequest(requestId: string): Promise<boolean> {
    return this.client.closePaymentRequest(requestId);
  }

  /** Null when Mayar holds no such transaction, so the next candidate id is asked. */
  private async checkTransaction(id: string, known?: MayarPaymentRequest): Promise<MayarCheck | null> {
    const transaction = await this.read(() => this.client.getTransaction(id));
    if (!transaction) return null;
    if (!PAID.has(transaction.status)) return { state: 'unpaid' };
    if (transaction.amount === null || transaction.amount <= 0) {
      return { state: 'unresolved', reason: 'the paid transaction carries no amount' };
    }

    let reference = referenceIn(transaction.reference);
    if (!reference && transaction.paymentRequestId) {
      const request = known?.id === transaction.paymentRequestId ? known : await this.read(() => this.client.getPaymentRequest(transaction.paymentRequestId as string));
      reference = request ? (referenceIn(request.description) ?? referenceIn(request.name)) : null;
    }
    if (!reference && known) reference = referenceIn(known.description) ?? referenceIn(known.name);
    if (!reference) return { state: 'unresolved', reason: 'the paid transaction names no order' };

    return {
      state: 'paid',
      event: {
        rail: 'qris',
        // From the verified transaction and its state: a repeated, late or replayed notification is the same event.
        eventId: `mayar:${transaction.id}:paid`,
        reference,
        providerPaymentId: transaction.id,
        status: 'PAID',
        // What Mayar says was collected. The settlement writer compares it with the order and refuses a difference.
        paid: money(transaction.amount, 'IDR'),
        // Ids and state only: a customer's name, e-mail and phone are not copied out of Mayar's answer.
        raw: {
          provider: 'mayar',
          transactionId: transaction.id,
          paymentRequestId: transaction.paymentRequestId ?? known?.id ?? null,
          status: transaction.status,
          amount: transaction.amount,
          paymentMethod: transaction.paymentMethod,
        },
      },
    };
  }

  private eventOf(check: MayarCheck): SettlementEvent | null {
    if (check.state === 'paid') return check.event;
    if (check.state === 'unresolved') console.warn(`[payments] mayar: ${check.reason}; nothing was written`);
    return null;
  }

  /** A read that maps "no such record" to null and "cannot ask now" to the error the webhook answers 500 for. */
  private async read<T>(call: () => Promise<T>): Promise<T | null> {
    try {
      return await call();
    } catch (error) {
      if (error instanceof MayarApiError && error.kind === 'not-found') return null;
      if (error instanceof MayarApiError && error.kind === 'unavailable') {
        throw new VerificationUnavailableError(error.message, error.retryAfterSeconds);
      }
      throw error;
    }
  }
}

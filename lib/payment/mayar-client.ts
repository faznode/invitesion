import { ProviderError } from './types';

/**
 * Mayar's Headless API V2, over `fetch` and without an SDK (Phase D, step M2; ADR-O14).
 *
 * Written from Mayar's public pages as read on 2026-12-08 (`docs.mayar.id`, the "api-reference-v2" pages: introduction,
 * single payment request create / detail / change status, transaction detail, rate limit). **Nothing here has been
 * called against Mayar:** the owner's account is not usable yet. Every point the pages do not state is listed as
 * pending in `docs/systems/payment.md` and is confirmed in the sandbox (steps M3 to M7).
 *
 * What the pages state, and this file relies on:
 *  - one Bearer key per environment, and two base addresses (production and sandbox);
 *  - every answer is one envelope, `{ statusCode, messages, data }` (some write endpoints say `message`);
 *  - 50 requests a minute per key; a 429 carries `Retry-After`;
 *  - creating a payment request answers 409 ("already exist") or 429 ("Duplicate request detected") when it sees a
 *    duplicate, so after either the request may exist: the outcome is unknown, not refused.
 *
 * V1 is not used: its pages announce its end.
 *
 * No `server-only` and no environment read: the key arrives through the constructor (`lib/payment/registry.ts` reads
 * it), so the mapping of answers is directly testable with a fake transport.
 */
export const MAYAR_BASE_URLS = {
  production: 'https://api.mayar.id/hl/v2',
  sandbox: 'https://api.mayar.io/hl/v2',
} as const;

export type MayarEnvironment = keyof typeof MAYAR_BASE_URLS;

export function isMayarEnvironment(value: string | undefined): value is MayarEnvironment {
  return value === 'production' || value === 'sandbox';
}

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Whether a value has the shape of a Mayar id. Ids reach this client from notifications, which anyone can send, and
 * are written into an address: nothing that is not an id may get there.
 */
export function isMayarId(value: unknown): value is string {
  return typeof value === 'string' && ID.test(value);
}

/**
 * How a call failed, by what the caller may do next:
 *  - `refused`: Mayar answered and will answer the same again (a bad body, a bad key);
 *  - `not-found`: Mayar holds no such record;
 *  - `unavailable`: a read got no usable answer; asking again later may work;
 *  - `outcome-unknown`: a write got no usable answer, or a duplicate was reported; it may have taken effect.
 */
export type MayarFailure = 'refused' | 'not-found' | 'unavailable' | 'outcome-unknown';

export class MayarApiError extends ProviderError {
  constructor(
    readonly operation: string,
    readonly kind: MayarFailure,
    readonly status: number | null,
    readonly retryAfterSeconds: number | null = null,
    detail: string | null = null,
  ) {
    super(`Mayar ${operation}: ${kind}${status === null ? '' : ` (${status})`}${detail ? `: ${detail}` : ''}`);
    this.name = 'MayarApiError';
  }
}

export type MayarTransport = (
  url: string,
  init: { method: 'GET' | 'POST'; headers: Record<string, string>; body?: string; signal: AbortSignal },
) => Promise<{ status: number; headers: { get(name: string): string | null }; text(): Promise<string> }>;

// Never cached: every answer is the state of a payment at this moment.
const defaultTransport: MayarTransport = (url, init) => fetch(url, { ...init, cache: 'no-store' });

export type MayarCreatedRequest = { id: string; transactionId: string | null; link: string };

export type MayarPaymentRequest = {
  id: string;
  /** `unpaid`, `paid` or `closed` by Mayar's pages; lower case; anything else is passed through. */
  status: string;
  amount: number | null;
  name: string | null;
  description: string | null;
  /** The hosted payment page. */
  link: string | null;
  /** Ids of the transactions the request lists. The shape of that list is not documented; ids are read where present. */
  transactionIds: string[];
};

export type MayarTransaction = {
  id: string;
  /** `paid`, `unpaid`, `created` or `expired` by Mayar's pages; lower case; anything else is passed through. */
  status: string;
  amount: number | null;
  paymentMethod: string | null;
  /** The payment request (Mayar: payment link) the transaction belongs to. */
  paymentRequestId: string | null;
  /** `extraData.reference`, where Mayar returns the extra data the request was created with. */
  reference: string | null;
};

type Envelope = { messages: string | null; data: unknown };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value !== '' ? value : null;
}

function integer(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) ? value : null;
}

function httpsUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    return new URL(value).protocol === 'https:' ? value : null;
  } catch {
    return null;
  }
}

function failureFor(status: number, write: boolean): MayarFailure {
  if (status === 404) return 'not-found';
  const noAnswer = status === 429 || status >= 500 || status < 300;
  if (noAnswer || (status === 409 && write)) return write ? 'outcome-unknown' : 'unavailable';
  return 'refused';
}

export class MayarClient {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly transport: MayarTransport;
  private readonly timeoutMs: number;

  constructor(config: { apiKey: string; environment: MayarEnvironment; transport?: MayarTransport; timeoutMs?: number }) {
    this.baseUrl = MAYAR_BASE_URLS[config.environment];
    this.apiKey = config.apiKey;
    this.transport = config.transport ?? defaultTransport;
    this.timeoutMs = config.timeoutMs ?? 10_000;
  }

  /**
   * One payment request for one order, restricted to QRIS. The page states that the setting which charges fees to the
   * customer does not apply to payment requests, so the amount paid should equal the amount asked.
   */
  async createPaymentRequest(input: {
    name: string;
    amount: number;
    description: string;
    expiredAt: Date;
    email?: string;
    redirectUrl?: string;
    extraData?: Record<string, string>;
  }): Promise<MayarCreatedRequest> {
    const operation = 'create payment request';
    const answer = await this.call(operation, 'POST', '/payments/create', {
      name: input.name,
      amount: input.amount,
      description: input.description,
      expiredAt: input.expiredAt.toISOString(),
      paymentMethod: 'qris',
      ...(input.email ? { email: input.email } : {}),
      ...(input.redirectUrl ? { redirectUrl: input.redirectUrl } : {}),
      ...(input.extraData ? { extraData: input.extraData } : {}),
    });
    const data = isRecord(answer.data) ? answer.data : {};
    const link = httpsUrl(data.link);
    if (!isMayarId(data.id) || !link) {
      // Mayar said yes, so a request exists, and it cannot be read: the same position as a lost answer.
      throw new MayarApiError(operation, 'outcome-unknown', 200, null, 'the answer names no request id or no link');
    }
    return { id: data.id, transactionId: isMayarId(data.transactionId) ? data.transactionId : null, link };
  }

  async getPaymentRequest(id: string): Promise<MayarPaymentRequest> {
    const operation = 'read payment request';
    this.requireId(operation, id);
    const answer = await this.call(operation, 'GET', `/payments/${id}`);
    const data = isRecord(answer.data) ? answer.data : {};
    if (!isMayarId(data.id)) throw new MayarApiError(operation, 'unavailable', 200, null, 'the answer names no request');
    const listed = Array.isArray(data.transactions) ? data.transactions : [];
    return {
      id: data.id,
      status: (text(data.status) ?? 'unknown').toLowerCase(),
      amount: integer(data.amount),
      name: text(data.name),
      description: text(data.description),
      link: httpsUrl(data.linkPayment) ?? httpsUrl(data.linkUrl),
      transactionIds: listed.map((entry) => (isRecord(entry) ? entry.id : entry)).filter(isMayarId),
    };
  }

  async getTransaction(id: string): Promise<MayarTransaction> {
    const operation = 'read transaction';
    this.requireId(operation, id);
    const answer = await this.call(operation, 'GET', `/transactions/${id}`);
    const data = isRecord(answer.data) ? answer.data : {};
    if (!isMayarId(data.id)) throw new MayarApiError(operation, 'unavailable', 200, null, 'the answer names no transaction');
    return {
      id: data.id,
      status: (text(data.status) ?? 'unknown').toLowerCase(),
      amount: integer(data.amount),
      paymentMethod: text(data.paymentMethod),
      paymentRequestId: isRecord(data.paymentLink) && isMayarId(data.paymentLink.id) ? data.paymentLink.id : null,
      reference: isRecord(data.extraData) ? text(data.extraData.reference) : null,
    };
  }

  /** Closes a payment request so it can no longer be paid. True when Mayar says it did. */
  async closePaymentRequest(id: string): Promise<boolean> {
    const operation = 'close payment request';
    this.requireId(operation, id);
    const answer = await this.call(operation, 'POST', `/payments/${id}/close`);
    return answer.messages === 'success';
  }

  private requireId(operation: string, id: string): void {
    if (!isMayarId(id)) throw new MayarApiError(operation, 'refused', null, null, 'not a Mayar id');
  }

  private async call(operation: string, method: 'GET' | 'POST', path: string, body?: unknown): Promise<Envelope> {
    const write = method === 'POST';
    let response;
    try {
      response = await this.transport(`${this.baseUrl}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          Accept: 'application/json',
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch {
      // The cause can carry the address and the body; neither belongs in a log.
      throw new MayarApiError(operation, write ? 'outcome-unknown' : 'unavailable', null);
    }

    let parsed: unknown = null;
    try {
      parsed = JSON.parse(await response.text());
    } catch {
      parsed = null;
    }
    const envelope = isRecord(parsed) ? parsed : null;
    const stated = envelope && typeof envelope.statusCode === 'number' ? envelope.statusCode : response.status;
    // The transport's status wins when it is an error; otherwise the envelope's own.
    const status = response.status >= 400 ? response.status : stated;
    const messages = envelope ? (text(envelope.messages) ?? text(envelope.message)) : null;

    if (envelope && status >= 200 && status < 300) return { messages, data: envelope.data };

    const retryAfter = Number(response.headers.get('retry-after'));
    throw new MayarApiError(
      operation,
      failureFor(status, write),
      status,
      Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : null,
      messages ? messages.slice(0, 120) : null,
    );
  }
}

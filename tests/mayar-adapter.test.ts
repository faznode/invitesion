// Phase D, steps M2 and M8 (ADR-O14): Mayar as the QRIS acquirer, proven against LABELLED FICTIONAL provider answers.
// Nothing in this file has been sent to Mayar, and no answer below was returned by Mayar: each is written from the
// shapes on Mayar's public pages (Headless API V2, read 2026-12-08). The sandbox steps replace them with observed ones.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { MAYAR_PAYMENT_WINDOW_MINUTES, MayarQrisAcquirer } from '../lib/payment/mayar-acquirer';
import { isMayarEnvironment, isMayarId, MAYAR_BASE_URLS, MayarApiError, MayarClient, type MayarTransport } from '../lib/payment/mayar-client';
import { money } from '../lib/payment/money';
import {
  ProviderError,
  VerificationUnavailableError,
  WEBHOOK_TOKEN_HEADER,
  WebhookVerificationError,
  type ChargeRequest,
} from '../lib/payment/types';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

// Fictional throughout. Step M8: the ids and the three base answers exist once, in the shared vector file, with the cases
// of the step and what an adapter must conclude from each. This file reads them, so a second adapter (the engine's, if
// D-081 is approved) is held to the same answers; no file under `services/api` names Mayar today.
type BaseAnswer = 'created' | 'paymentRequest' | 'transaction';
type VectorAnswer = { base: BaseAnswer; over?: Record<string, unknown> } | { status: number; body?: unknown; headers?: Record<string, string> } | 'no answer';
type VectorCase = {
  name: string;
  operation: 'create' | 'submit' | 'pullCheck' | 'notification';
  answers: Record<string, VectorAnswer>;
  expect: Record<string, unknown>;
};
const VECTORS = JSON.parse(source('contracts/vectors/mayar-answers.json')) as {
  fictional: boolean;
  ids: { requestId: string; transactionId: string; otherId: string; reference: string; link: string };
  amount: number;
  answers: Record<BaseAnswer, { fictional: boolean; writtenFrom: string; data: Record<string, unknown> }>;
  cases: VectorCase[];
};
const { requestId: REQUEST_ID, transactionId: TRANSACTION_ID, otherId: OTHER_ID, reference: REFERENCE, link: LINK } = VECTORS.ids;
const TOKEN = 'fictional-webhook-token-0123456789abcdef';
const NOW = new Date('2026-12-08T10:00:00.000Z');
const WINDOW_END = new Date(NOW.getTime() + MAYAR_PAYMENT_WINDOW_MINUTES * 60_000);

type Answer = { status: number; body?: unknown; headers?: Record<string, string> } | 'no answer';
type Call = { method: string; path: string; headers: Record<string, string>; body: Record<string, unknown> | null };

/** A stand-in for Mayar: answers by method and path; an address it does not know is "not found". */
function fakeMayar(routes: Record<string, Answer | Answer[]>, environment: 'sandbox' | 'production' = 'sandbox') {
  const calls: Call[] = [];
  const transport: MayarTransport = async (url, init) => {
    const path = url.replace(MAYAR_BASE_URLS[environment], '');
    calls.push({ method: init.method, path, headers: init.headers, body: init.body ? JSON.parse(init.body) : null });
    const route = routes[`${init.method} ${path}`];
    const answer: Answer = (Array.isArray(route) ? route.shift() : route) ?? { status: 404, body: { statusCode: 404, messages: 'not found' } };
    if (answer === 'no answer') throw new Error('socket hang up');
    return {
      status: answer.status,
      headers: { get: (name: string) => answer.headers?.[name.toLowerCase()] ?? null },
      text: async () => JSON.stringify(answer.body ?? {}),
    };
  };
  return { calls, client: new MayarClient({ apiKey: 'fictional-key', environment, transport }) };
}

const ok = (data: unknown): Answer => ({ status: 200, body: { statusCode: 200, messages: 'success', data } });
// The three base answers, each wrapped as Mayar wraps an answer; a test names only what it changes.
const base = (name: BaseAnswer, over: Record<string, unknown> = {}): Answer => ok({ ...VECTORS.answers[name].data, ...over });
const created = base('created');
const paymentRequest = (over: Record<string, unknown> = {}): Answer => base('paymentRequest', over);
const transaction = (over: Record<string, unknown> = {}): Answer => base('transaction', over);

const charge = (over: Partial<ChargeRequest> = {}): ChargeRequest => ({
  reference: REFERENCE,
  price: money(149_000, 'IDR'),
  description: 'Invitation activation /budi-sari',
  customerEmail: 'budi@example.com',
  successUrl: 'https://invitesion.example/checkout?paid=1',
  cancelUrl: 'https://invitesion.example/checkout?cancelled=1',
  ...over,
});
const acquirerFor = (client: MayarClient, over: { returnToCheckout?: boolean } = {}) =>
  new MayarQrisAcquirer(client, { webhookToken: TOKEN, now: () => NOW, ...over });
const notification = (data: Record<string, unknown>, event = 'payment.received') => JSON.stringify({ event, data });
const fromAddress = (token: string | null = TOKEN) => new Headers(token === null ? {} : { [WEBHOOK_TOKEN_HEADER]: token });

test('the client speaks to Mayar’s V2 addresses only, one per environment, with the key as a Bearer token', async () => {
  assert.deepEqual(MAYAR_BASE_URLS, { production: 'https://api.mayar.id/hl/v2', sandbox: 'https://api.mayar.io/hl/v2' });
  assert.equal(isMayarEnvironment('sandbox') && isMayarEnvironment('production'), true);
  for (const bad of [undefined, '', 'live', 'Sandbox']) assert.equal(isMayarEnvironment(bad), false, String(bad));
  const { calls, client } = fakeMayar({ [`GET /payments/${REQUEST_ID}`]: paymentRequest() }, 'production');
  await client.getPaymentRequest(REQUEST_ID);
  assert.equal(calls[0].headers.Authorization, 'Bearer fictional-key');
  assert.doesNotMatch(source('lib/payment/mayar-client.ts'), /\/hl\/v1['"`/]/, 'V1 is not used');
});

test('one payment request per order: the exact amount, QRIS only, a window, and the order named in Mayar’s own record', async () => {
  const { calls, client } = fakeMayar({ 'POST /payments/create': created });
  const result = await acquirerFor(client).createQr(charge());
  assert.deepEqual(result, { payload: null, redirectUrl: LINK, providerPaymentId: REQUEST_ID, expiresAt: WINDOW_END });
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].body, {
    name: 'Invitation activation /budi-sari',
    amount: 149_000,
    description: `Order ${REFERENCE}`,
    expiredAt: WINDOW_END.toISOString(),
    paymentMethod: 'qris',
    email: 'budi@example.com',
    extraData: { reference: REFERENCE },
  });
  assert.equal(MAYAR_PAYMENT_WINDOW_MINUTES, 60);
});

test('the return address is sent only when it is switched on, and only over https', async () => {
  const on = fakeMayar({ 'POST /payments/create': created });
  await acquirerFor(on.client, { returnToCheckout: true }).createQr(charge());
  assert.equal(on.calls[0].body?.redirectUrl, 'https://invitesion.example/checkout?paid=1');
  const plain = fakeMayar({ 'POST /payments/create': created });
  await acquirerFor(plain.client, { returnToCheckout: true }).createQr(charge({ successUrl: 'http://localhost:3000/checkout?paid=1' }));
  assert.equal('redirectUrl' in (plain.calls[0].body ?? {}), false);
});

test('QRIS collects rupiah above zero and nothing else', async () => {
  const { calls, client } = fakeMayar({ 'POST /payments/create': created });
  await assert.rejects(acquirerFor(client).createQr(charge({ price: money(811, 'USD') })), ProviderError);
  await assert.rejects(acquirerFor(client).createQr(charge({ price: money(0, 'IDR') })), ProviderError);
  assert.equal(calls.length, 0, 'Mayar is not asked');
});

test('a 409, a 429 or no answer on create is an unknown outcome: the order keeps waiting, with no page and no id', async () => {
  const unknown: Answer[] = [
    { status: 409, body: { statusCode: 409, messages: 'already exist' } },
    { status: 429, body: { statusCode: 429, messages: 'Duplicate request detected. Please wait 1 minute before trying again.' }, headers: { 'retry-after': '60' } },
    { status: 502, body: {} },
    'no answer',
    ok({ id: 'not-an-id', link: LINK }),
    ok({ id: REQUEST_ID, link: 'http://plain.example/pay' }),
  ];
  for (const answer of unknown) {
    const { client } = fakeMayar({ 'POST /payments/create': answer });
    await assert.rejects(client.createPaymentRequest({ name: 'n', amount: 1, description: 'd', expiredAt: NOW }), (error: unknown) => {
      assert.ok(error instanceof MayarApiError);
      assert.equal(error.kind, 'outcome-unknown', JSON.stringify(answer));
      return true;
    });
    const again = fakeMayar({ 'POST /payments/create': answer });
    assert.deepEqual(await acquirerFor(again.client).createQr(charge()), { payload: null, redirectUrl: null, providerPaymentId: null, expiresAt: null });
  }
});

test('a refusal on create is an operator’s problem and is raised, with the wait Mayar names on a 429', async () => {
  for (const status of [400, 401, 403]) {
    const { client } = fakeMayar({ 'POST /payments/create': { status, body: { statusCode: status, messages: 'Validation Error' } } });
    await assert.rejects(acquirerFor(client).createQr(charge()), (error: unknown) => error instanceof MayarApiError && error.kind === 'refused' && error instanceof ProviderError);
  }
  const limited = fakeMayar({ [`GET /payments/${REQUEST_ID}`]: { status: 429, body: {}, headers: { 'retry-after': '42' } } });
  await assert.rejects(limited.client.getPaymentRequest(REQUEST_ID), (error: unknown) => error instanceof MayarApiError && error.kind === 'unavailable' && error.retryAfterSeconds === 42);
});

// Step M1: the order stores the request's id and the hosted page's address in columns of their own
// (`provider_request_id`, `provider_checkout_url`); the adapter is handed both as `providerRequestId` and `checkoutUrl`.
const STORED = { providerPaymentId: REQUEST_ID, providerRequestId: REQUEST_ID, checkoutUrl: LINK, expiresAt: WINDOW_END };

test('an order that has a payment request reads it back on a submit and never opens a second', async () => {
  const { calls, client } = fakeMayar({ [`GET /payments/${REQUEST_ID}`]: paymentRequest(), 'POST /payments/create': created });
  const acquirer = acquirerFor(client);
  assert.deepEqual(await acquirer.createQr(charge({ resume: STORED })), { payload: null, redirectUrl: LINK, providerPaymentId: REQUEST_ID, expiresAt: WINDOW_END });
  assert.deepEqual(
    calls.map((call) => `${call.method} ${call.path}`),
    [`GET /payments/${REQUEST_ID}`],
    'a submit asks Mayar about the stored request and creates nothing',
  );
});

test('M1: a view of the checkout page hands back what the order stores and asks Mayar nothing', async () => {
  const { calls, client } = fakeMayar({ [`GET /payments/${REQUEST_ID}`]: paymentRequest(), 'POST /payments/create': created });
  const acquirer = acquirerFor(client);
  const view = (over: Record<string, unknown> = {}) => acquirer.createQr(charge({ resume: { ...STORED, readOnly: true, ...over } }));
  const nothing = { payload: null, redirectUrl: null, providerPaymentId: null, expiresAt: WINDOW_END };

  assert.deepEqual(await view(), { payload: null, redirectUrl: LINK, providerPaymentId: REQUEST_ID, expiresAt: WINDOW_END });
  // A request whose page was never stored (its answer was lost): the order waits, and a submit under its key reads the page.
  assert.deepEqual(await view({ checkoutUrl: null }), { ...nothing, providerPaymentId: REQUEST_ID });
  // A stored address is handed out only over https.
  for (const bad of ['http://fictional-merchant.myr.id/pl/rqp9x2k7m3a', 'javascript:alert(1)', 'not an address']) {
    assert.equal((await view({ checkoutUrl: bad })).redirectUrl, null, bad);
  }
  // And only beside a stored request: an address alone names no charge of this order.
  assert.deepEqual(await view({ providerRequestId: null }), nothing);
  // The column the settlement overwrites with the transaction's id is not read as the request.
  assert.deepEqual(await view({ providerRequestId: null, providerPaymentId: TRANSACTION_ID }), nothing);
  assert.equal(calls.length, 0, 'no view reached Mayar');
});

test('a caller that stores nothing never opens a request; a submit under the order’s key does', async () => {
  const { calls, client } = fakeMayar({ 'POST /payments/create': created });
  const acquirer = acquirerFor(client);
  const waiting = await acquirer.createQr(charge({ resume: { providerPaymentId: null, expiresAt: null, readOnly: true } }));
  assert.deepEqual(waiting, { payload: null, redirectUrl: null, providerPaymentId: null, expiresAt: null });
  assert.equal(calls.length, 0);
  const opened = await acquirer.createQr(charge({ resume: { providerPaymentId: null, expiresAt: null } }));
  assert.equal(opened.providerPaymentId, REQUEST_ID);
  assert.equal(calls.length, 1);
});

test('on a submit, a stored request that is closed, or holds another amount, is never offered for payment', async () => {
  const closed = fakeMayar({ [`GET /payments/${REQUEST_ID}`]: paymentRequest({ status: 'closed' }) });
  await assert.rejects(acquirerFor(closed.client).createQr(charge({ resume: STORED })), /closed at Mayar/);
  const other = fakeMayar({ [`GET /payments/${REQUEST_ID}`]: paymentRequest({ amount: 1_000 }) });
  await assert.rejects(acquirerFor(other.client).createQr(charge({ resume: STORED })), /another amount/);

  const down = () => fakeMayar({ [`GET /payments/${REQUEST_ID}`]: 'no answer' });
  assert.deepEqual(
    await acquirerFor(down().client).createQr(charge({ resume: STORED })),
    { payload: null, redirectUrl: LINK, providerPaymentId: REQUEST_ID, expiresAt: WINDOW_END },
    'when Mayar cannot be asked, the order and its request stand, and the page the order stores is the one offered (M1)',
  );
  assert.deepEqual(
    await acquirerFor(down().client).createQr(charge({ resume: { ...STORED, checkoutUrl: null } })),
    { payload: null, redirectUrl: null, providerPaymentId: REQUEST_ID, expiresAt: WINDOW_END },
    'and with no stored page nothing is offered',
  );
});

test('a notification without the token of the address is refused before Mayar is asked', async () => {
  const { calls, client } = fakeMayar({ [`GET /transactions/${TRANSACTION_ID}`]: transaction() });
  const acquirer = acquirerFor(client);
  const body = notification({ id: TRANSACTION_ID });
  for (const token of [null, '', 'wrong', `${TOKEN}x`, TOKEN.slice(0, -1)]) {
    await assert.rejects(acquirer.parseCallback(body, fromAddress(token)), WebhookVerificationError, String(token));
  }
  await assert.rejects(acquirer.parseCallback('not json', fromAddress()), WebhookVerificationError);
  await assert.rejects(acquirer.parseCallback(JSON.stringify({ event: 'payment.received' }), fromAddress()), WebhookVerificationError);
  assert.equal(calls.length, 0);
  assert.throws(() => new MayarQrisAcquirer(client, { webhookToken: 'short' }), ProviderError, 'a guessable token is not accepted');
});

test('a notification is a hint: the settlement event is built from what Mayar answers, never from the notification', async () => {
  const { calls, client } = fakeMayar({ [`GET /transactions/${TRANSACTION_ID}`]: transaction() });
  // The notification lies about everything it can: another amount, another order, a paid status.
  const body = notification({ id: TRANSACTION_ID, status: true, amount: 1, productId: OTHER_ID, extraData: { reference: 'vne_ffffffffffffffffffffffff' } });
  const event = await acquirerFor(client).parseCallback(body, fromAddress());
  assert.deepEqual(event, {
    rail: 'qris',
    eventId: `mayar:${TRANSACTION_ID}:paid`,
    reference: REFERENCE,
    providerPaymentId: TRANSACTION_ID,
    status: 'PAID',
    paid: money(149_000, 'IDR'),
    raw: { provider: 'mayar', transactionId: TRANSACTION_ID, paymentRequestId: REQUEST_ID, status: 'paid', amount: 149_000, paymentMethod: 'QRIS' },
  });
  assert.deepEqual(calls.map((call) => `${call.method} ${call.path}`), [`GET /transactions/${TRANSACTION_ID}`]);
  assert.doesNotMatch(JSON.stringify(event), /budi|0812/i, 'no customer detail leaves Mayar’s answer');
});

test('the amount of the event is what Mayar says was collected, so the settlement writer can refuse a difference', async () => {
  const { client } = fakeMayar({ [`GET /transactions/${TRANSACTION_ID}`]: transaction({ amount: 150_500 }) });
  const event = await acquirerFor(client).parseCallback(notification({ id: TRANSACTION_ID }), fromAddress());
  assert.deepEqual(event?.paid, money(150_500, 'IDR'));
});

test('the order is read from the payment request when the transaction carries no extra data', async () => {
  const { calls, client } = fakeMayar({
    [`GET /transactions/${TRANSACTION_ID}`]: transaction({ extraData: null }),
    [`GET /payments/${REQUEST_ID}`]: paymentRequest({ status: 'paid' }),
  });
  const event = await acquirerFor(client).parseCallback(notification({ transactionId: TRANSACTION_ID }), fromAddress());
  assert.equal(event?.reference, REFERENCE);
  assert.equal(calls.length, 2);
});

test('a repeated, late or replayed notification is the same event', async () => {
  const { client } = fakeMayar({ [`GET /transactions/${TRANSACTION_ID}`]: [transaction(), transaction()] });
  const acquirer = acquirerFor(client);
  const first = await acquirer.parseCallback(notification({ id: TRANSACTION_ID }), fromAddress());
  const second = await acquirer.parseCallback(notification({ id: TRANSACTION_ID, productId: REQUEST_ID }), fromAddress());
  assert.equal(first?.eventId, second?.eventId);
});

test('what pays nothing answers null: another event, an unpaid transaction, a payment that names no order, an unknown id', async () => {
  const cases: Array<{ label: string; routes: Record<string, Answer>; body: string; asked: number }> = [
    { label: 'another event', routes: {}, body: notification({ id: TRANSACTION_ID }, 'payment.reminder'), asked: 0 },
    { label: 'unpaid at Mayar', routes: { [`GET /transactions/${TRANSACTION_ID}`]: transaction({ status: 'unpaid' }) }, body: notification({ id: TRANSACTION_ID }), asked: 1 },
    { label: 'expired at Mayar', routes: { [`GET /transactions/${TRANSACTION_ID}`]: transaction({ status: 'expired' }) }, body: notification({ id: TRANSACTION_ID }), asked: 1 },
    { label: 'a status the pages do not name', routes: { [`GET /transactions/${TRANSACTION_ID}`]: transaction({ status: 'refunded' }) }, body: notification({ id: TRANSACTION_ID }), asked: 1 },
    { label: 'paid without an amount', routes: { [`GET /transactions/${TRANSACTION_ID}`]: transaction({ amount: null }) }, body: notification({ id: TRANSACTION_ID }), asked: 1 },
    {
      label: 'a payment of something that is not an order',
      routes: { [`GET /transactions/${TRANSACTION_ID}`]: transaction({ extraData: null }), [`GET /payments/${REQUEST_ID}`]: paymentRequest({ description: 'A course', name: 'A course' }) },
      body: notification({ id: TRANSACTION_ID }),
      asked: 2,
    },
    { label: 'an id Mayar does not hold', routes: {}, body: notification({ id: OTHER_ID }), asked: 1 },
    { label: 'no id at all', routes: {}, body: notification({ status: true, amount: 149_000 }), asked: 0 },
  ];
  for (const { label, routes, body, asked } of cases) {
    const { calls, client } = fakeMayar(routes);
    assert.equal(await acquirerFor(client).parseCallback(body, fromAddress()), null, label);
    assert.equal(calls.length, asked, `${label}: calls to Mayar`);
  }
});

test('an id from a notification reaches an address only when it has the shape of an id', async () => {
  for (const bad of ['../payments/create', `${TRANSACTION_ID}/close`, 'a b', '', 42, null, { id: TRANSACTION_ID }]) assert.equal(isMayarId(bad), false, JSON.stringify(bad));
  assert.equal(isMayarId(TRANSACTION_ID), true);
  const { calls, client } = fakeMayar({});
  const body = notification({ id: '../payments/create', transactionId: `${TRANSACTION_ID}/close`, productId: '..', paymentLinkId: 7 });
  assert.equal(await acquirerFor(client).parseCallback(body, fromAddress()), null);
  assert.equal(calls.length, 0);
  await assert.rejects(client.getTransaction('../payments/create'), MayarApiError);
  await assert.rejects(client.closePaymentRequest('x/close'), MayarApiError);
  assert.equal(calls.length, 0);
});

test('when Mayar cannot be asked, the notification is neither settled nor dropped: it can be sent again', async () => {
  for (const answer of ['no answer', { status: 429, body: {}, headers: { 'retry-after': '30' } }, { status: 503, body: {} }] as Answer[]) {
    const { client } = fakeMayar({ [`GET /transactions/${TRANSACTION_ID}`]: answer });
    await assert.rejects(acquirerFor(client).parseCallback(notification({ id: TRANSACTION_ID }), fromAddress()), VerificationUnavailableError);
  }
  const route = source('app/api/payments/[rail]/webhook/route.ts');
  assert.match(route, /error instanceof VerificationUnavailableError[\s\S]{0,400}?, 500\)/, 'the route answers 500 for it');
  assert.ok(!(new VerificationUnavailableError('x') instanceof ProviderError), 'and it is not the error the route answers 400 for');
});

test('the pull check: what asking Mayar about an order’s request finds', async () => {
  const unpaid = fakeMayar({ [`GET /payments/${REQUEST_ID}`]: paymentRequest() });
  assert.deepEqual(await acquirerFor(unpaid.client).checkPaymentRequest(REQUEST_ID), { state: 'unpaid' });
  const closed = fakeMayar({ [`GET /payments/${REQUEST_ID}`]: paymentRequest({ status: 'closed' }) });
  assert.deepEqual(await acquirerFor(closed.client).checkPaymentRequest(REQUEST_ID), { state: 'closed' });
  const paid = fakeMayar({
    [`GET /payments/${REQUEST_ID}`]: paymentRequest({ status: 'paid', transactions: [{ id: TRANSACTION_ID, status: 'paid' }] }),
    [`GET /transactions/${TRANSACTION_ID}`]: transaction({ extraData: null }),
  });
  const check = await acquirerFor(paid.client).checkPaymentRequest(REQUEST_ID);
  assert.equal(check.state, 'paid');
  assert.equal(check.state === 'paid' && check.event.reference, REFERENCE, 'the order is read from the request already in hand');
  assert.equal(paid.calls.length, 2, 'and the request is not read a second time');
  const bare = fakeMayar({ [`GET /payments/${REQUEST_ID}`]: paymentRequest({ status: 'paid' }) });
  assert.equal((await acquirerFor(bare.client).checkPaymentRequest(REQUEST_ID)).state, 'unresolved', 'paid with no transaction named needs a person');
  const gone = fakeMayar({});
  assert.equal((await acquirerFor(gone.client).checkPaymentRequest(REQUEST_ID)).state, 'unresolved');
});

test('M8: every case of the shared vectors concludes what the file says, from answers labelled fictional', async () => {
  assert.equal(VECTORS.fictional, true);
  assert.equal(VECTORS.amount, 149_000);
  for (const [name, answer] of Object.entries(VECTORS.answers)) {
    assert.equal(answer.fictional, true, name);
    assert.match(answer.writtenFrom, /Mayar's public pages/, `${name} names what it was written from`);
  }
  // The cases the step's row names are each present under their own name.
  const names = VECTORS.cases.map((c) => c.name);
  assert.equal(new Set(names).size, names.length, 'each case is named once');
  const needed = ['paid', 'unpaid', 'expired', 'closed', 'another amount', 'an unknown status', 'another method', 'a 409 on a create', 'a 429 on a create', 'no answer on a create'];
  for (const name of needed) assert.ok(names.includes(name), name);

  const routeOf = (key: string) => key.replace('{requestId}', REQUEST_ID).replace('{transactionId}', TRANSACTION_ID);
  const answerOf = (answer: VectorAnswer): Answer => (answer === 'no answer' ? answer : 'base' in answer ? base(answer.base, answer.over) : answer);
  for (const c of VECTORS.cases) {
    const routes = Object.fromEntries(Object.entries(c.answers).map(([key, answer]) => [routeOf(key), answerOf(answer)]));
    const acquirer = acquirerFor(fakeMayar(routes).client);
    let concluded: Record<string, unknown>;
    if (c.operation === 'create') {
      const result = await acquirer.createQr(charge());
      concluded = result.providerPaymentId ? { outcome: 'opened', providerPaymentId: result.providerPaymentId, redirectUrl: result.redirectUrl } : { outcome: 'unknown' };
      if (!result.providerPaymentId) assert.deepEqual(result, { payload: null, redirectUrl: null, providerPaymentId: null, expiresAt: null }, c.name);
    } else if (c.operation === 'submit') {
      concluded = await acquirer.createQr(charge({ resume: STORED })).then(
        (result) => ({ outcome: 'offered', redirectUrl: result.redirectUrl }),
        (error: Error) => ({ outcome: 'refused', why: /closed at Mayar/.test(error.message) ? 'closed' : /another amount/.test(error.message) ? 'another amount' : error.message }),
      );
    } else if (c.operation === 'pullCheck') {
      concluded = { state: (await acquirer.checkPaymentRequest(REQUEST_ID)).state };
    } else {
      const event = await acquirer.parseCallback(notification({ id: TRANSACTION_ID }), fromAddress()).catch((error: unknown) => {
        if (error instanceof VerificationUnavailableError) return 'ask again' as const;
        throw error;
      });
      if (event === 'ask again') concluded = { outcome: 'ask again' };
      else if (event === null) concluded = { outcome: 'nothing' };
      else {
        assert.equal(event.status, 'PAID', c.name);
        assert.deepEqual(event.paid, money(Number(c.expect.amount), 'IDR'), `${c.name}: the amount is the one Mayar says was collected`);
        concluded = {
          outcome: 'paid',
          amount: c.expect.amount,
          currency: 'IDR',
          reference: event.reference,
          providerPaymentId: event.providerPaymentId,
          eventId: event.eventId,
          paymentMethod: (event.raw as unknown as Record<string, unknown>).paymentMethod,
        };
      }
    }
    assert.deepEqual(concluded, c.expect, c.name);
  }
});

test('closing a request reports what Mayar says', async () => {
  const done = fakeMayar({ [`POST /payments/${REQUEST_ID}/close`]: { status: 200, body: { statusCode: 200, messages: 'success' } } });
  assert.equal(await acquirerFor(done.client).closePaymentRequest(REQUEST_ID), true);
  const failed = fakeMayar({ [`POST /payments/${REQUEST_ID}/close`]: { status: 200, body: { statusCode: 200, messages: 'failed' } } });
  assert.equal(await acquirerFor(failed.client).closePaymentRequest(REQUEST_ID), false);
});

test('the adapter is wired: the registry, the webhook address, the order writer and the checkout page', () => {
  const registry = source('lib/payment/registry.ts');
  assert.match(registry, /configured === 'mayar'/);
  for (const variable of ['MAYAR_API_KEY', 'MAYAR_ENV', 'MAYAR_WEBHOOK_TOKEN']) {
    assert.match(registry, new RegExp(`process\\.env\\.${variable}`), variable);
    assert.match(source('.env.example'), new RegExp(variable), `${variable} is documented`);
  }
  const route = source('app/api/payments/[rail]/webhook/route.ts');
  assert.ok(route.indexOf('headers.delete(WEBHOOK_TOKEN_HEADER)') < route.indexOf("searchParams.get('token')"), 'a token header sent by the caller is dropped before the address is read');
  assert.match(route, /provider\.parseWebhook\(rawBody, headers\)/);
  const service = source('lib/payment/service.ts');
  assert.match(service, /vne_\$\{randomBytes\(12\)\.toString\('hex'\)\}/, 'the reference shape the adapter reads back');
  // What a resumed order hands the provider, and what the page hands it, are pinned field by field in
  // `tests/m1-order-provider-columns.test.ts` (step M1 added the request's id and the page's address).
  assert.match(service, /resume:\s+resumed && existing\s+\? \{[^}]*providerRequestId: existing\.providerRequestId,[^}]*\}\s+: null,/);
  const page = source('app/(customer)/dashboard/invitations/[id]/checkout/page.tsx');
  assert.match(page, /resume: \{[^}]*providerRequestId: order\.providerRequestId,[^}]*readOnly: true,\s+\}/, 'the page reads and never opens');
});

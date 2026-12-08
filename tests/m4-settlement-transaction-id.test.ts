// Phase D, step M4 (the part that needs no account), its first half: the rule for the id a paid settlement stores in
// `orders.provider_transaction_id`, as one pure function per settlement writer, pinned by the `transactionId` cases of
// `contracts/vectors/payment-settlement.json`. `services/api/tests/payment_vectors.rs` runs the same cases against the
// engine's function. The writers themselves do not store the column yet: both start in one step, or neither does.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { settledTransactionId } from '../lib/payment/settlement-decision';

const root = process.cwd();
const source = (path: string) => readFileSync(join(root, path), 'utf8');

type Case = {
  name: string;
  eventProviderPaymentId: string | null;
  orderProviderRequestId: string | null;
  expect: string | null;
};
const vectors = JSON.parse(source('contracts/vectors/payment-settlement.json')) as { transactionId: { cases: Case[] } };

test('M4: every transaction-id vector matches the Next.js writer’s rule', () => {
  const cases = vectors.transactionId.cases;
  assert.ok(cases.length >= 8, `${cases.length} cases`);
  for (const c of cases) {
    assert.equal(settledTransactionId(c.eventProviderPaymentId, c.orderProviderRequestId), c.expect, c.name);
  }
});

test('M4: the vectors cover a stored id, a kept column, an empty id and the order’s own request handed back', () => {
  const cases = vectors.transactionId.cases;
  const named = (c: Case) => c.eventProviderPaymentId !== null && c.eventProviderPaymentId !== '';
  assert.ok(cases.some((c) => c.expect !== null && named(c) && c.orderProviderRequestId), 'a transaction beside a stored request');
  assert.ok(cases.some((c) => c.expect !== null && c.orderProviderRequestId === null), 'a transaction on an order with no stored request');
  assert.ok(cases.some((c) => c.eventProviderPaymentId === null && c.expect === null), 'an event that names no id');
  assert.ok(cases.some((c) => c.eventProviderPaymentId === '' && c.expect === null), 'an empty id');
  assert.ok(
    cases.some((c) => named(c) && c.eventProviderPaymentId === c.orderProviderRequestId && c.expect === null),
    'the order’s own request handed back',
  );
  // Fictional ids only: nothing in the shared vectors is a provider's real id.
  for (const c of cases) {
    for (const id of [c.eventProviderPaymentId, c.orderProviderRequestId]) {
      assert.ok(id === null || id === '' || /fictional/i.test(id), `${c.name}: "${id}" is labelled fictional`);
    }
  }
});

test('M4: a stored id is what the event named, never a rewritten one', () => {
  for (const c of vectors.transactionId.cases) {
    if (c.expect !== null) assert.equal(c.expect, c.eventProviderPaymentId, c.name);
  }
});

test('M4: an undefined id reads as none, as a missing column does', () => {
  assert.equal(settledTransactionId(undefined, undefined), null);
  assert.equal(settledTransactionId('txn_fictional_0009', undefined), 'txn_fictional_0009');
});

test('M4: the engine holds the same rule and runs the same cases', () => {
  const engine = source('services/api/src/payment/decision.rs');
  assert.match(
    engine,
    /pub fn settled_transaction_id<'a>\(event_id: Option<&'a str>, request_id: Option<&str>\) -> Option<&'a str>/,
    'the engine’s rule takes the event’s id and the order’s stored request',
  );
  const harness = source('services/api/tests/payment_vectors.rs');
  assert.match(harness, /vectors\["transactionId"\]\["cases"\]/, 'the engine’s suite reads the transactionId cases');
  assert.match(harness, /settled_transaction_id\(/, 'and runs them through the engine’s rule');
});

test('M4: until one step changes both, neither settlement writer stores the column', () => {
  // The Next.js writer and the engine's write the same columns. A column one fills and the other leaves empty would make
  // an order depend on which writer settled it (`tests/m1-order-provider-columns.test.ts` holds "both or neither").
  // When this test is replaced, the replacement pins both writers calling the shared rule, and the two checks that run
  // on a database (`scripts/verify-payment.ts`, `scripts/verify-payment-api.ts`) read the column.
  const next = /providerTransactionId:/.test(source('lib/payment/service.ts'));
  const engine = /provider_transaction_id =/.test(source('services/api/src/payment/http.rs'));
  assert.deepEqual({ next, engine }, { next: false, engine: false });
});

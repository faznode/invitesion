// Phase D, step M4 (the part that needs no account): the rule for the id a paid settlement stores in
// `orders.provider_transaction_id`, as one pure function per settlement writer, pinned by the `transactionId` cases of
// `contracts/vectors/payment-settlement.json`. `services/api/tests/payment_vectors.rs` runs the same cases against the
// engine's function. Its second half: both writers store the column through that rule, in the statement that pays the
// order; the two checks that run on a database read what each writer leaves, and the engine's query metadata follows.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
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

test('M4: both settlement writers store the column through the shared rule, in the statement that pays the order', () => {
  // The Next.js writer and the engine's write the same columns. A column one fills and the other leaves empty would make
  // an order depend on which writer settled it (`tests/m1-order-provider-columns.test.ts` holds "both or neither").
  const next = source('lib/payment/service.ts');
  assert.match(
    next,
    /const transactionId = settledTransactionId\(event\.providerPaymentId, order\.providerRequestId\);/,
    'the Next.js writer asks the shared rule with the event’s id and the order’s stored request',
  );
  assert.match(
    next,
    /status: 'PAID',\s+paidAt,\s+providerPaymentId: event\.providerPaymentId \?\? order\.providerPaymentId,\s+providerTransactionId: transactionId \?\? order\.providerTransactionId,/,
    'and stores the answer in the update that pays the order; no answer leaves the column as it is',
  );
  assert.equal(next.match(/providerTransactionId:/g)?.length, 1, 'one statement of the Next.js writer writes the column');

  const engine = source('services/api/src/payment/http.rs');
  assert.match(
    engine,
    /select id, status, rail, amount, currency, invitation_id, template_id, provider_request_id \\\s+from orders where reference = \$1 for update/,
    'the engine reads the stored request with the order, under the same lock',
  );
  // `tests/b039-payment-writer.test.ts` reads the engine's statements in their order by this literal text: a line break
  // inside it failed job `app` once (2026-12-08, tree `ef38a73`), so the break sits before it.
  assert.ok(engine.includes('from orders where reference = $1 for update'), 'the locked read keeps the text the order pin reads');
  assert.match(
    engine,
    /settled_transaction_id\(request\.provider_payment_id\.as_deref\(\), request_id\)/,
    'the engine’s writer asks the shared rule with the event’s id and the order’s stored request',
  );
  assert.match(
    engine,
    /update orders set status = 'PAID', paid_at = \$2, provider_payment_id = coalesce\(\$3, provider_payment_id\), \\\s+provider_transaction_id = coalesce\(\$4, provider_transaction_id\) where id = \$1 and status = 'PENDING'/,
    'and stores the answer in the update that pays the order; no answer leaves the column as it is',
  );
  assert.equal(engine.match(/provider_transaction_id = /g)?.length, 1, 'one statement of the engine writes the column');
});

test('M4: the checks that run on a database read the column each writer leaves', () => {
  const single = source('scripts/verify-payment.ts');
  assert.match(
    single,
    /order\.providerTransactionId === event\.providerPaymentId/,
    'the Next.js writer’s check compares the stored id with the event’s',
  );
  const both = source('scripts/verify-payment-api.ts');
  assert.match(both, /provider_transaction_id, provider_request_id from orders where id =/, 'the two-writer check reads the column');
  assert.match(both, /hands back the order’s own request/, 'and holds the case of the order’s own request handed back');
});

test('M4: the engine’s query metadata describes the two changed statements', () => {
  // `services/api/.sqlx` is what the engine compiles against without a database. A writer changed without it fails the
  // contract check of job `rust`; this test says so earlier, in the unit suite.
  const dir = join(root, 'services/api/.sqlx');
  const queries = readdirSync(dir)
    .filter((name) => name.startsWith('query-'))
    .map((name) => (JSON.parse(readFileSync(join(dir, name), 'utf8')) as { query: string }).query);
  assert.ok(
    queries.some((q) => /provider_transaction_id = coalesce\(\$4, provider_transaction_id\)/.test(q)),
    'the update that pays the order',
  );
  assert.ok(
    queries.some((q) => /template_id, provider_request_id from orders where reference = \$1 for update/.test(q)),
    'the order read under its lock',
  );
});

// Checkout journey (owner brief, dashboards continuation 2026-12-02): the activation panel on the checkout page is derived
// from stored state only (invitation, latest order, receipt), and every state the contracts support reads honestly.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { checkoutJourney, journeyPhase, type JourneyInput, type JourneyOrder } from '../lib/payment/checkout-journey';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const created = new Date('2026-12-01T03:00:00Z');
const paidAt = new Date('2026-12-01T03:05:00Z');
const publishedAt = new Date('2026-12-01T03:05:01Z');

const order = (status: JourneyOrder['status'], rail: JourneyOrder['rail'] = 'qris'): JourneyOrder => ({
  status,
  rail,
  createdAt: created,
  paidAt: status === 'PAID' ? paidAt : null,
  expiresAt: null,
});

const run = (input: Partial<JourneyInput>) =>
  checkoutJourney({ invitationStatus: 'DRAFT', publishedAt: null, order: null, receiptsEnabled: true, receiptNumber: null, ...input });

const states = (input: Partial<JourneyInput>) => Object.fromEntries(run(input).steps.map((step) => [step.id, step.state]));

test('journey: a draft without an order is a quote, with the order step current', () => {
  assert.equal(run({}).phase, 'quote');
  assert.deepEqual(states({}), { draft: 'done', order: 'current', payment: 'upcoming', receipt: 'upcoming', live: 'upcoming' });
});

test('journey: a pending order waits on payment and dates the order step', () => {
  const journey = run({ order: order('PENDING') });
  assert.equal(journey.phase, 'awaiting');
  assert.deepEqual(states({ order: order('PENDING') }), { draft: 'done', order: 'done', payment: 'current', receipt: 'upcoming', live: 'upcoming' });
  assert.equal(journey.steps.find((step) => step.id === 'order')?.at, created);
});

test('journey: failed and expired attempts end the payment step without claiming anything later', () => {
  for (const status of ['FAILED', 'EXPIRED'] as const) {
    assert.equal(run({ order: order(status) }).phase, 'over');
    assert.deepEqual(states({ order: order(status) }), { draft: 'done', order: 'done', payment: 'failed', receipt: 'upcoming', live: 'upcoming' });
  }
});

test('journey: paid but not yet published is settling; the receipt and live steps are in progress', () => {
  const journey = run({ order: order('PAID') });
  assert.equal(journey.phase, 'settling');
  assert.deepEqual(states({ order: order('PAID') }), { draft: 'done', order: 'done', payment: 'done', receipt: 'current', live: 'current' });
  assert.equal(journey.steps.find((step) => step.id === 'payment')?.at, paidAt);
});

test('journey: paid, receipted and published is fully done and dates going live', () => {
  const input = { invitationStatus: 'PUBLISHED', publishedAt, order: order('PAID'), receiptNumber: 12 };
  const journey = run(input);
  assert.equal(journey.phase, 'live');
  assert.deepEqual(states(input), { draft: 'done', order: 'done', payment: 'done', receipt: 'done', live: 'done' });
  assert.equal(journey.steps.at(-1)?.at, publishedAt);
});

test('journey: a live invitation without a paid latest order never claims a payment', () => {
  for (const latest of [null, order('PENDING'), order('FAILED')]) {
    const input = { invitationStatus: 'PUBLISHED', publishedAt, order: latest };
    assert.deepEqual(states(input), { draft: 'done', order: 'skipped', payment: 'skipped', receipt: 'skipped', live: 'done' });
  }
});

test('journey: with receipts switched off there is no receipt step', () => {
  assert.deepEqual(run({ order: order('PAID'), receiptsEnabled: false }).steps.map((step) => step.id), ['draft', 'order', 'payment', 'live']);
  assert.equal(journeyPhase({ invitationStatus: 'DRAFT', order: order('PAID', 'stripe') }), 'settling');
});

test('journey: the page feeds the panel from stored rows and quotes with the server price the action charges', () => {
  const page = source('app/(customer)/dashboard/invitations/[id]/checkout/page.tsx');
  const action = source('app/(customer)/dashboard/invitations/[id]/checkout/actions.ts');
  const call = page.slice(page.indexOf('checkoutJourney({'), page.indexOf('});', page.indexOf('checkoutJourney({')));
  assert.ok(call.length > 0, 'the page derives the journey');
  assert.doesNotMatch(call, /query\.|searchParams|paid=/, 'no browser input reaches the journey');
  assert.match(page, /activationPrice\(template\?\.isPremium \?\? false, quoteCurrency\)/, 'the quote uses the server price');
  assert.match(page, /const quoteCurrency = await getVisitorCurrency\(\);/, 'in the currency the action charges');
  assert.match(action, /activationPrice\(isPremium, currency\)/, 'the action still computes its own price');
  assert.doesNotMatch(source('lib/payment/checkout-journey.ts'), /searchParams|URLSearchParams|formData/);
});

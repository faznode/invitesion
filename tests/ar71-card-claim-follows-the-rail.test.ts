// AR-71: a public page names the card as a way to pay only while the card rail takes orders (ADR-O26, FLAG_CARD_RAIL).
//
// Found on 2026-12-10 by reading the pricing page's own words: the homepage's "How do I pay?" and the pricing page's
// plans both said "a card through Stripe otherwise" to every visitor, while the rail is closed by default, the order
// writer refuses an order on it and the checkout says card payment is not open yet. No claims check read either line.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { isFlagOn } from '../lib/flags';
import { howYouPay } from '../lib/marketing/payment-claim';

const root = process.cwd();
const source = (path: string) => readFileSync(join(root, path), 'utf8');
function files(dir: string): string[] {
  return readdirSync(join(root, dir)).flatMap((name) => {
    const path = `${dir}/${name}`;
    return statSync(join(root, path)).isDirectory() ? files(path) : /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

test('AR-71: with the card rail closed, the sentence names QRIS and says card payment is not open yet', () => {
  assert.equal(isFlagOn('CARD_RAIL', {}), false, 'the rail is closed by default');
  const closed = howYouPay({});
  assert.match(closed, /QRIS when you pay in rupiah/);
  assert.match(closed, /Card payment for customers outside Indonesia isn’t open yet/);
  assert.doesNotMatch(closed, /Stripe|a card through/);
  assert.equal(howYouPay({ FLAG_CARD_RAIL: 'off' }), closed);
});

test('AR-71: with the card rail open, the sentence names the card', () => {
  const open = howYouPay({ FLAG_CARD_RAIL: 'on' });
  assert.match(open, /QRIS when you pay in rupiah, a card through Stripe otherwise\./);
  assert.doesNotMatch(open, /isn’t open yet/);
});

test('AR-71: the homepage and the pricing page read the one sentence, and no public page writes the claim itself', () => {
  assert.match(source('components/site/home/sections.tsx'), /\['How do I pay\?', `\$\{howYouPay\(\)\} One payment per invitation, never a subscription\.`\]/);
  assert.match(source('components/site/pricing/plan-sheets.tsx'), /<p>One payment per invitation, never a subscription\. \{howYouPay\(\)\}<\/p>/);
  const publicFiles = [...files('components/site'), ...files('app').filter((path) => !/^app\/(\(customer\)|\(admin\)|api)\//.test(path))];
  const writers = publicFiles.filter((path) => /a card through Stripe|pay by card|card on Stripe/i.test(source(path)));
  assert.deepEqual(writers, [], 'the claim is written once, in lib/marketing/payment-claim.ts');
});

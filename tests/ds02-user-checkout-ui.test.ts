// DS-02 / DS-03: semantic tokens, 44px touch targets, reduced-motion discipline, and checkout UI craft across
// `app/(customer)/dashboard/invitations/[id]/checkout/*`.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { CheckoutProgress } from '../app/(customer)/dashboard/invitations/[id]/checkout/checkout-progress';
import { OrderSummary } from '../app/(customer)/dashboard/invitations/[id]/checkout/order-summary';
import type { Journey } from '../lib/payment/checkout-journey';

const ROOT = process.cwd();
const CHECKOUT_DIR = 'app/(customer)/dashboard/invitations/[id]/checkout';
const CHECKOUT_FILES = readdirSync(join(ROOT, CHECKOUT_DIR))
  .filter((name) => /\.tsx?$/.test(name))
  .sort()
  .map((name) => `${CHECKOUT_DIR}/${name}`);

const UI_FILES = CHECKOUT_FILES.filter((file) => file.endsWith('.tsx'));
const source = (path: string) => readFileSync(join(ROOT, path), 'utf8');

const RAW_PALETTE =
  /\b(?:bg|text|border|ring|divide|outline|from|to|via)-(?:white|black|slate|gray|zinc|neutral|stone|red|rose|pink|fuchsia|purple|violet|indigo|blue|sky-\d|cyan|teal|emerald|green|lime|yellow|amber|orange|brand)(?:-\d{2,3})?(?:\/\d+)?\b/;

const DISALLOWED_SMALL_TARGET = /\b(?:min-h-8|min-h-9|min-h-10|h-10)\b/;
const DISALLOWED_MOTION = /\btransition-all\b|transition:\s*all\b/;
const DISALLOWED_EYEBROW = /\buppercase\s+tracking-(?:wide|wider|widest)\b/;
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

test('DS-02: every checkout file uses semantic platform tokens only (zero raw palette, dark:, glass, or shadow-sm)', () => {
  assert.equal(CHECKOUT_FILES.length, 5, 'covers all 5 checkout files');
  for (const file of CHECKOUT_FILES) {
    const code = source(file);
    assert.doesNotMatch(code, RAW_PALETTE, `${file} carries a raw Tailwind palette or legacy brand class`);
    assert.doesNotMatch(code, /\bdark:/, `${file} carries a dark: variant on a light-only surface (DS-06)`);
    assert.doesNotMatch(code, /\bbackdrop-blur\b/, `${file} uses glass/backdrop-blur`);
    assert.doesNotMatch(code, /\bshadow-sm\b/, `${file} combines shadow-sm with flat hairline surfaces`);
  }
});

test('DS-03 & Hallmark Floor: 44px controls, focus-visible rings, reduced-motion guards, no transition-all, no emoji, no tracked eyebrows', () => {
  for (const file of UI_FILES) {
    const code = source(file);
    assert.doesNotMatch(code, DISALLOWED_SMALL_TARGET, `${file} keeps a sub-44px control size class`);
    assert.doesNotMatch(code, DISALLOWED_MOTION, `${file} uses transition-all`);
    assert.doesNotMatch(code, DISALLOWED_EYEBROW, `${file} uses a tracked-uppercase eyebrow`);
    assert.doesNotMatch(code, EMOJI, `${file} contains an emoji icon`);
    if (/\btransition-/.test(code)) {
      assert.match(code, /\bmotion-reduce:transition-none\b/, `${file} transitions without a reduced-motion guard`);
    }
    if (/\bactive:scale-/.test(code)) {
      assert.match(code, /\bmotion-reduce:transform-none\b/, `${file} scales on press without motion-reduce:transform-none`);
    }
  }

  for (const file of [`${CHECKOUT_DIR}/page.tsx`, `${CHECKOUT_DIR}/checkout-progress.tsx`]) {
    const code = source(file);
    assert.match(code, /\bmin-h-11\b/, `${file} sizes interactive controls to >=44px`);
    assert.match(code, /\bfocus-visible:outline-2\b/, `${file} sets visible keyboard focus outlines`);
    assert.match(code, /\bfocus-visible:outline-ring\b/, `${file} uses the semantic ring token`);
  }
});

test('checkout page integrates shared Wave 1 primitives including tactile reference copy', () => {
  const page = source(`${CHECKOUT_DIR}/page.tsx`);
  assert.match(page, /from '@\/components\/dashboard\/copy-button'/);
  assert.match(page, /<DashboardCopyButton[\s\S]*value=\{order\.reference\}/, 'order reference offers one-tap copy');
  assert.match(page, /from '@\/components\/dashboard\/dashboard-primitives'/);
  assert.match(page, /<DashboardNotice\b/, 'checkout alerts/status use shared DashboardNotice');
  assert.match(page, /<DashboardStatusBadge\b/, 'order status uses shared DashboardStatusBadge');
  assert.match(page, /tabular-nums/, 'pricing figures use tabular-nums');
});

test('OrderSummary renders semantic markup across QRIS, open card rail, and closed card rail states', () => {
  const qrisHtml = renderToStaticMarkup(
    createElement(OrderSummary, {
      en: true,
      slug: 'budi-sari',
      templateName: 'Kencana',
      thumbnail: null,
      premium: true,
      quote: 'IDR 299,000',
      rail: 'qris',
      railOpen: true,
      couponsEnabled: true,
    }),
  );
  assert.doesNotMatch(qrisHtml, RAW_PALETTE);
  assert.match(qrisHtml, /What you’re paying for/);
  assert.match(qrisHtml, /Kencana/);
  assert.match(qrisHtml, /\/budi-sari/);
  assert.match(qrisHtml, /Premium/);
  assert.match(qrisHtml, /tabular-nums[^>]*>IDR 299,000</);
  assert.match(qrisHtml, /Pay with QRIS from any banking or e-wallet app/);
  assert.match(qrisHtml, /Have a coupon\? Add it below; the discount shows before you pay\./);

  const closedCardHtml = renderToStaticMarkup(
    createElement(OrderSummary, {
      en: true,
      slug: 'budi-sari',
      templateName: 'Sederhana',
      thumbnail: '/templates/demo.webp',
      premium: false,
      quote: '$19',
      rail: 'stripe',
      railOpen: false,
      couponsEnabled: true,
    }),
  );
  assert.doesNotMatch(closedCardHtml, RAW_PALETTE);
  assert.match(closedCardHtml, /Standard/);
  assert.match(closedCardHtml, /Card payment opens later/);
  assert.doesNotMatch(closedCardHtml, /Have a coupon/, 'coupon hint stays hidden while the rail is closed');
});

test('CheckoutProgress renders semantic step timeline and >=44px links across quote, over, and live phases', () => {
  const quoteJourney: Journey = {
    phase: 'quote',
    steps: [
      { id: 'draft', state: 'done', at: null },
      { id: 'order', state: 'current', at: null },
      { id: 'payment', state: 'upcoming', at: null },
      { id: 'live', state: 'upcoming', at: null },
    ],
  };
  const quoteHtml = renderToStaticMarkup(
    createElement(CheckoutProgress, {
      journey: quoteJourney,
      en: true,
      slug: 'budi-sari',
      invitationId: 42,
      orderStatus: null,
      rail: 'qris',
      reference: null,
      expiresAt: null,
      templateLabel: 'Kencana, Standard',
      receiptLabel: null,
      amountLabel: 'IDR 149,000',
      paymentOpen: true,
      qrisCharge: null,
    }),
  );
  assert.doesNotMatch(quoteHtml, RAW_PALETTE);
  assert.match(quoteHtml, /Not paid yet/);
  assert.match(quoteHtml, /aria-current="step"/);
  assert.match(quoteHtml, /aria-live="polite"/);
  assert.match(quoteHtml, /min-h-11[^>]*>[\s\S]*Preview/);
  assert.match(quoteHtml, /min-h-11[^>]*>[\s\S]*Edit content/);
  assert.doesNotMatch(quoteHtml, /Open live page/);

  const liveJourney: Journey = {
    phase: 'live',
    steps: [
      { id: 'draft', state: 'done', at: null },
      { id: 'order', state: 'done', at: new Date('2026-12-01T03:00:00Z') },
      { id: 'payment', state: 'done', at: new Date('2026-12-01T03:05:00Z') },
      { id: 'live', state: 'done', at: new Date('2026-12-01T03:05:01Z') },
    ],
  };
  const liveHtml = renderToStaticMarkup(
    createElement(CheckoutProgress, {
      journey: liveJourney,
      en: true,
      slug: 'budi-sari',
      invitationId: 42,
      orderStatus: 'PAID',
      rail: 'qris',
      reference: 'vne_demo_0001',
      expiresAt: null,
      templateLabel: 'Kencana, Standard',
      receiptLabel: null,
      amountLabel: 'IDR 149,000',
      paymentOpen: true,
      qrisCharge: null,
    }),
  );
  assert.doesNotMatch(liveHtml, RAW_PALETTE);
  assert.match(liveHtml, /text-yes[^>]*>Live</);
  assert.match(liveHtml, /href="\/i\/budi-sari"/);
  assert.match(liveHtml, /Open live page/);
});

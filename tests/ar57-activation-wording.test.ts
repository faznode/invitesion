// AR-57: the activation panel beside the pay panel words a waiting QRIS charge by how it is paid.
// Before this step the panel knew one thing, `paymentOpen`, which is true for a code rendered on our page and for an
// acquirer's hosted page alike, and false for the retry. So with Mayar selected it said "Scan the QR" beside a button
// that opens Mayar's page, and "Nothing to do yet" beside a "Try again" button. The words now live in one pure module,
// and the page tells the panel which of the three it shows.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CheckoutProgress } from '../app/(customer)/dashboard/invitations/[id]/checkout/checkout-progress';
import { type QrisCharge, qrisChargeShown, waitingNextLine, waitingStepLine } from '../lib/payment/activation-wording';
import type { Journey } from '../lib/payment/checkout-journey';

const root = process.cwd();
const source = (path: string) => readFileSync(join(root, path), 'utf8');
const CHECKOUT = 'app/(customer)/dashboard/invitations/[id]/checkout';
const DUE = '8 Dec, 23:10';

test('AR-57: a code rendered on our page keeps its words', () => {
  const input = { paymentOpen: true, rail: 'qris', qrisCharge: 'code' } as const;
  assert.equal(waitingStepLine({ ...input, due: DUE }), `Scan the QR · pay by ${DUE}`);
  assert.equal(waitingStepLine({ ...input, due: null }), 'Scan the QR to pay');
  assert.equal(waitingNextLine(input), 'Scan the QR with any banking or e-wallet app.');
});

test('AR-57: on an acquirer that hosts its page the panel sends the customer to that page, not to a code that is not here', () => {
  const input = { paymentOpen: true, rail: 'qris', qrisCharge: 'page' } as const;
  const withDue = waitingStepLine({ ...input, due: DUE });
  const withoutDue = waitingStepLine({ ...input, due: null });
  const next = waitingNextLine(input);

  assert.equal(withDue, `Payment page · pay by ${DUE}`);
  assert.equal(withoutDue, 'Pay on the payment page');
  assert.equal(next, 'Open the payment page and scan its QRIS code with any banking or e-wallet app.');
  for (const line of [withDue, withoutDue]) {
    assert.doesNotMatch(line, /scan the qr/i, 'the step line names no code: our page shows none');
  }
  assert.match(next, /Open the payment page/, 'the next line names the button the pay panel shows');
});

test('AR-57: when the page is not known yet the panel names the retry instead of saying there is nothing to do', () => {
  // The page computes `paymentOpen` as false for the retry: there is neither a code nor a page to pay on.
  const input = { paymentOpen: false, rail: 'qris', qrisCharge: 'retry' } as const;
  const step = waitingStepLine({ ...input, due: DUE });
  const next = waitingNextLine(input);

  assert.equal(step, 'Payment page is being prepared');
  assert.equal(next, 'The payment page is still being prepared. Nothing was charged. Press “Try again” in a minute.');
  assert.doesNotMatch(next, /nothing to do/i, 'there is something to do: the pay panel shows "Try again"');
  assert.doesNotMatch(step, /pay by/i, 'no deadline is promised while there is nothing to pay on');
});

test('AR-57: a waiting order whose rail cannot take money keeps "not open yet", on either rail', () => {
  for (const rail of ['qris', 'stripe'] as const) {
    const input = { paymentOpen: false, rail, qrisCharge: null } as const;
    assert.equal(waitingStepLine({ ...input, due: DUE }), 'Payment isn’t open yet');
    assert.equal(waitingNextLine(input), 'Nothing to do yet. Your order is saved and nothing was charged.');
  }
});

test('AR-57: the card rail keeps its words, and how a QRIS charge is paid never leaks into them', () => {
  for (const qrisCharge of [null, 'code', 'page', 'retry'] as const) {
    const input = { paymentOpen: true, rail: 'stripe', qrisCharge } as const;
    assert.equal(waitingStepLine({ ...input, due: DUE }), 'Finish on Stripe');
    assert.equal(waitingNextLine(input), 'Finish paying on Stripe.');
  }
});

test('AR-57: a QRIS charge the page could not classify falls back to the code’s words only while payment is open', () => {
  // `qrisCharge` is null for an order that is not a waiting QRIS charge. The panel words the waiting step only for a
  // waiting order, so null with an open QRIS rail can only be an older caller: it keeps the words it always had.
  const input = { paymentOpen: true, rail: 'qris', qrisCharge: null } as const;
  assert.equal(waitingStepLine({ ...input, due: null }), 'Scan the QR to pay');
});

test('AR-57: the page’s three pay panels map to the three ways, in the page’s own order of precedence', () => {
  assert.equal(qrisChargeShown({ qrSvg: '<svg/>', payUrl: null, payRetry: false }), 'code');
  assert.equal(qrisChargeShown({ qrSvg: null, payUrl: 'https://pay.example/abc', payRetry: false }), 'page');
  assert.equal(qrisChargeShown({ qrSvg: null, payUrl: null, payRetry: true }), 'retry');
  assert.equal(qrisChargeShown({ qrSvg: null, payUrl: null, payRetry: false }), null, 'nothing to pay on and nothing to press');
  // The page renders the code first, then the hosted page, then the retry: the panel must describe the one shown.
  assert.equal(qrisChargeShown({ qrSvg: '<svg/>', payUrl: 'https://pay.example/abc', payRetry: true }), 'code');
  assert.equal(qrisChargeShown({ qrSvg: null, payUrl: 'https://pay.example/abc', payRetry: true }), 'page');
});

/** The panel as the server renders it for a waiting QRIS order (fictional data), in the state the page hands it. */
function renderPanel(qrisCharge: QrisCharge | null, paymentOpen: boolean): string {
  const journey: Journey = {
    phase: 'awaiting',
    steps: [
      { id: 'draft', state: 'done', at: null },
      { id: 'order', state: 'done', at: null },
      { id: 'payment', state: 'current', at: null },
      { id: 'receipt', state: 'upcoming', at: null },
      { id: 'live', state: 'upcoming', at: null },
    ],
  };
  return renderToStaticMarkup(
    createElement(CheckoutProgress, {
      journey,
      en: true,
      slug: 'budi-sari',
      invitationId: 2,
      orderStatus: 'PENDING',
      rail: 'qris',
      reference: 'vne_fictional_reference_0001',
      expiresAt: new Date('2099-01-01T10:00:00.000Z'),
      templateLabel: 'Fictional theme · Standard',
      receiptLabel: null,
      amountLabel: 'IDR 149,000',
      paymentOpen,
      qrisCharge,
    }),
  );
}

test('AR-57: the rendered panel names the acquirer’s page, the retry, the code or the closed rail, one at a time', () => {
  const page = renderPanel('page', true);
  assert.match(page, /Payment page · pay by [^<]+</, 'the waiting step names the payment page and its deadline');
  assert.ok(page.includes('Open the payment page and scan its QRIS code with any banking or e-wallet app.'));
  assert.ok(!page.includes('Scan the QR'), 'no code is named beside a button that opens the acquirer’s page');

  const retry = renderPanel('retry', false);
  assert.ok(retry.includes('Payment page is being prepared'));
  assert.ok(retry.includes('Press “Try again” in a minute.'));
  assert.ok(!retry.includes('Nothing to do yet'), 'the retry is something to do');
  assert.ok(!retry.includes('pay by'), 'no deadline while there is nothing to pay on');

  const code = renderPanel('code', true);
  assert.match(code, /Scan the QR · pay by [^<]+</);
  assert.ok(code.includes('Scan the QR with any banking or e-wallet app.'));

  const closed = renderPanel(null, false);
  assert.ok(closed.includes('Payment isn’t open yet'));
  assert.ok(closed.includes('Nothing to do yet. Your order is saved and nothing was charged.'));

  for (const html of [page, retry, code, closed]) {
    assert.ok(html.includes('Awaiting payment'), 'every one of them is a waiting order');
    assert.ok(html.includes('Waiting for payment'));
  }
});

test('AR-57: the buttons the panel names exist on the page under those names', () => {
  // The panel tells the customer which button to press. Rename a button on the page and the panel would point at
  // nothing: this is the finding again, from the other side.
  const page = source(`${CHECKOUT}/page.tsx`);
  const hosted = waitingNextLine({ paymentOpen: true, rail: 'qris', qrisCharge: 'page' });
  const retry = waitingNextLine({ paymentOpen: false, rail: 'qris', qrisCharge: 'retry' });

  assert.ok(hosted.startsWith('Open the payment page'), 'the panel names the link to the acquirer’s page');
  assert.match(page, />\s*Open the payment page\s*</, 'and the pay panel’s link carries exactly those words');
  assert.ok(retry.includes('“Try again”'), 'the panel names the retry’s button');
  assert.match(page, />\s*Try again\s*</, 'and the retry’s button carries exactly those words');
});

test('AR-57: the panel takes its waiting words from the one module, and the page tells it which pay panel it shows', () => {
  const panel = source(`${CHECKOUT}/checkout-progress.tsx`);
  assert.match(panel, /from '@\/lib\/payment\/activation-wording'/, 'the panel imports the wording module');
  assert.match(panel, /waitingStepLine\(/, 'the waiting step line comes from the module');
  assert.match(panel, /waitingNextLine\(/, 'the next line comes from the module');
  for (const words of ['Scan the QR', 'Nothing to do yet', 'Finish on Stripe', 'Payment isn’t open yet']) {
    assert.ok(!panel.includes(words), `"${words}" has one home, lib/payment/activation-wording.ts, not the panel`);
  }
  assert.match(panel, /qrisCharge: QrisCharge \| null;/, 'the panel takes how the waiting QRIS charge is paid');

  const page = source(`${CHECKOUT}/page.tsx`);
  assert.match(page, /qrisChargeShown\(\{ qrSvg, payUrl, payRetry \}\)/, 'the page classifies what it shows from its own three values');
  assert.match(page, /qrisCharge=\{qrisCharge\}/, 'and hands that to the panel');
  // The order of the pay panels in the page is the order `qrisChargeShown` assumes.
  const code = page.indexOf(') : qrSvg ? (');
  const hosted = page.indexOf(') : payUrl ? (');
  const retry = page.indexOf(') : payRetry ? (');
  assert.ok(code > 0 && hosted > code && retry > hosted, 'the page renders the code, then the hosted page, then the retry');
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { siteVerdict, type PageCensus } from '../tools/template-harness/product-bytes';
import { SITE_PAGE_BUDGETS } from '../tools/template-harness/policy';

const budget = { totalKiB: 2, totalTransferKiB: 1 };
const document = { type: 'Document', url: 'https://example.test/', decodedBytes: 1024, transferBytes: 512, status: 200 };
const script = { ...document, type: 'Script', url: 'https://example.test/app.js' };
const page: PageCensus = {
  label: 'home', url: document.url, status: 200, payloadBytes: 500,
  counted: [document, script], excluded: [{ ...script, type: 'Fetch' }],
};

test('E.7: one site page pays for every counted resource once, including the shell and inline payload', () => {
  assert.deepEqual(siteVerdict(page, budget), { verdict: 'PASS', reasons: [], totalBytes: 2048, totalTransferBytes: 1024 });
  for (const field of ['decodedBytes', 'transferBytes'] as const) {
    const over = siteVerdict({ ...page, counted: [document, { ...script, [field]: script[field] + 1 }] }, budget);
    assert.equal(over.verdict, 'FAIL', `one extra byte of ${field}`);
    assert.equal(over.reasons.length, 1);
  }
});

test('E.7: an incomplete page cannot pass by weighing less', () => {
  for (const change of [{ status: 404 }, { error: 'timeout' }, { counted: [script] }, { counted: [document, { ...script, status: 500 }] }, { counted: [{ ...document, decodedBytes: 0 }] }]) {
    assert.equal(siteVerdict({ ...page, ...change }, budget).verdict, 'INCOMPLETE');
  }
});

test('E.7: product-gates requests the home page separately from the guest families', () => {
  const ceiling = (bytes: number) => Math.ceil((bytes * 1.02) / (32 * 1024)) * 32;
  assert.deepEqual(SITE_PAGE_BUDGETS, { totalKiB: ceiling(1513861), totalTransferKiB: ceiling(714009) });
  const job = readFileSync('scripts/ci/product-gates.sh', 'utf8');
  assert.match(job, /^step "site bytes: home" .*product-bytes\.ts .*--site "\$BASE\/"/m);
  assert.equal(job.match(/^step "product bytes:/gm)?.length, 3);
});

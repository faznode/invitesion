// AR-84 (closed in the fifty-fourth session, 2026-12-11): the fixture flows run against `localhost`.
//
// FX-02 stopped at its fourth step for two sessions. The cause was the address, not the editor: the runner ignored the
// plan's `base` and opened the preview on `127.0.0.1`. A Next 16 dev server refuses its dev resources to a page opened
// by IP address, so the page never hydrated; a plain form post still worked (FX-03, FX-04, FX-05) and the one press
// on a client control did nothing. These tests hold the address in the three places it is decided.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DEFAULT_BASE, hydratesInDev, resolveBase } from '../tools/research/fixture-flow.mjs';

const plan = JSON.parse(readFileSync(new URL('../tools/research/fixture-flows.json', import.meta.url), 'utf8')) as { base?: string; flows: { id: string }[] };
const runner = readFileSync(new URL('../tools/research/fixture-flow.mjs', import.meta.url), 'utf8');

test('AR-84: the runner takes --base, else the plan’s own address, else the preview’s', () => {
  assert.equal(resolveBase('http://localhost:3100/', 'http://localhost:3000'), 'http://localhost:3100');
  assert.equal(resolveBase(undefined, 'http://localhost:3000/'), 'http://localhost:3000');
  assert.equal(resolveBase(undefined, undefined), DEFAULT_BASE);
  // `--base` without a value parses as `true`; it must not become the text "true".
  assert.equal(resolveBase(true, undefined), DEFAULT_BASE);
});

test('AR-84: the default address and the recorded plan both name localhost, which a dev server hydrates', () => {
  assert.equal(hydratesInDev(DEFAULT_BASE), true);
  assert.equal(typeof plan.base, 'string', 'the plan names its address');
  assert.equal(hydratesInDev(plan.base as string), true, 'the plan runs where a client control answers a press');
  assert.equal(hydratesInDev('http://127.0.0.1:3000'), false, 'the address FX-02 failed on');
});

test('AR-84: no code path of the runner falls back to an IP address for the preview', () => {
  assert.match(runner, /const base = resolveBase\(args\.base, plan\?\.base\);/);
  assert.doesNotMatch(runner, /args\.base \?\? /, 'the old default, which skipped the plan');
  assert.doesNotMatch(runner, /['"`]http:\/\/127\.0\.0\.1:3000/, 'the preview is never named by IP address');
});

// FX-06 joined in the fifty-fifth session (step E.7, D-149): the wizard before sign-in, with FLAG_CREATION_WIZARD on.
// FX-07 joined in the fifty-seventh session (step E.7, D-153 and D-154): the home page's quick start into the wizard.
test('AR-84: the plan still holds the seven flows the steps name as their proof', () => {
  assert.deepEqual(plan.flows.map((flow) => flow.id), ['FX-01', 'FX-02', 'FX-03', 'FX-04', 'FX-05', 'FX-06', 'FX-07']);
});

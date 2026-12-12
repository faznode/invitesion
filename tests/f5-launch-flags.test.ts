import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { flagNames, isFlagOn } from '../lib/flags';
import { reviewLaunchFlags } from '../scripts/verify-launch-flags';

const overview = readFileSync('docs/PROJECT_OVERVIEW.md', 'utf8');
const decisions = readFileSync('docs/build/decisions.md', 'utf8');
const review = (text = overview, env: Record<string, string> = {}) => reviewLaunchFlags(text, decisions, env);

test('F.5: the owner sheet accounts for every default without turning a default into consent', () => {
  const { total, pending, problems } = review();
  assert.deepEqual(problems, []);
  assert.equal(total, flagNames.length);
  assert.equal(flagNames.filter((name) => isFlagOn(name, {})).length, 16);
  assert.deepEqual(pending, flagNames.filter((name) => name !== 'CARD_RAIL' && name !== 'GUEST_LANGUAGE'));
  assert.match(overview, /\| CARD_RAIL \| off \| off \| ADR-O26 \|/);
  assert.match(overview, /\| GUEST_LANGUAGE \| off \| off \| ADR-O33 \|/);
});

test('F.5: missing, repeated, unrecognized, unsigned and stale rows cannot pass', () => {
  const row = overview.split('\n').find((line) => line.startsWith('| GUEST_PASS |'))!;
  assert.throws(() => review(overview.replace(row, `${row}\n${row}`)), /Duplicate flag/);
  assert.throws(() => review(overview.replace(row, row.replace('GUEST_PASS', 'STALE'))), /Invalid F.5 row/);
  for (const replacement of ['', row.replace('off', 'on'), row.replace('pending', 'on'), row.replace('pending | —', 'on | ADR-O99999')]) {
    assert.match(review(overview.replace(row, replacement)).problems.join('\n'), /GUEST_PASS/);
  }
});

test('F.5: compare effective values, reject malformed overrides and never report their contents', () => {
  for (const off of ['off', '0', ' FALSE ']) assert.deepEqual(review(overview, { FLAG_CARD_RAIL: off }).problems, []);
  for (const on of ['on', '1', ' TRUE ']) assert.match(review(overview, { FLAG_CARD_RAIL: on }).problems.join(''), /differs from ADR-O26/);
  const bad = review(overview, { FLAG_GUEST_PASS: 'not-a-boolean', FLAG_GUEST_PAS: 'on' });
  assert.deepEqual(bad.problems, ['GUEST_PASS: invalid override', 'Unknown flag: FLAG_GUEST_PAS']);
  assert.ok(bad.pending.includes('GUEST_PASS'));
});

test('F.5: an isolated, fully decided matrix matches only when all runtime values agree', () => {
  const inputs = flagNames.map((name) => `| ${name} | ${isFlagOn(name, {}) ? 'on' : 'off'} | off | ADR-O999 | Test |`);
  const document = ['## Launch flag matrix (F.5)', '| Flag | Default | Launch | Decision | What to verify before relying on the setting |', '|---|---|---|---|---|', ...inputs].join('\r\n');
  const evidence = '| **ADR-O999** | Test |';
  const env = Object.fromEntries(flagNames.map((name) => [`FLAG_${name}`, '0']));
  assert.deepEqual(reviewLaunchFlags(document, evidence, env), { total: flagNames.length, pending: [], problems: [] });
  assert.equal(reviewLaunchFlags(document, evidence, {}).problems.length, 16);
});

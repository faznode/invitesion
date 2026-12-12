#!/usr/bin/env node
// Coverage is a documentation invariant. Never infer implementation or release approval from an ID or test name.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../docs/${path}.md`, import.meta.url), 'utf8');
const guide = (name) => read(`build/${name}`);
const ids = (text, pattern) => Array.from(text.matchAll(pattern), (match) => match[1]);
const rows = (text) => text.split(/\r?\n/).filter((line) => line.startsWith('| ') && line.endsWith(' |'))
  .map((line) => line.slice(2, -2).split(' | '));

function compare(label, expected, actual, repeated = false) {
  const source = new Set(expected);
  assert.ok(source.size > 0, `${label}: source empty`);
  if (!repeated) assert.equal(actual.length, new Set(actual).size, `${label}: duplicate coverage`);
  assert.deepEqual(new Set(actual), source, `${label}: reconcile with the maintained source`);
}

const coverage = guide('coverage');
const table = rows(coverage);
const steps = table.filter(([key]) => /^(?:[ABEF]\.\d+|[CM]\d+)\b/.test(key));
const counts = { Complete: 0, Held: 0, Open: 0 };
const mapped = [];
for (const [keys, state, evidence, exit] of steps) {
  assert.ok(Object.hasOwn(counts, state) && evidence && exit, `Incomplete disposition: ${keys}`);
  for (const key of keys.split(', ')) {
    assert.equal(state === 'Held', /^[CM]/.test(key), `${key}: reconcile the two owner holds`);
    counts[state]++;
    mapped.push(key);
  }
}
const plan = ids(guide('phases'), /^(?:### |\| )(?:\*\*)?([ABEF]\.\d+|[CM]\d+)\b/gm);
compare('Steps', plan, mapped);
assert.ok(coverage.includes(`${counts.Open} plan steps are not closed`));
assert.ok(coverage.includes(`Of ${mapped.length} unique step IDs, ${counts.Held} belong`));
assert.ok(coverage.includes(`other ${mapped.length - counts.Held}, ${counts.Complete} meet`));

const matrix = guide('comparison-matrix');
const journeys = table.filter(([label]) => /^\d+\. /.test(label));
compare('Journeys', ids(matrix, /^\| \*\*(\d+)\. /gm), journeys.map(([label]) => label.split('.')[0]));
const findings = ids(`${guide('competitor-workflows')}\n${matrix}`, /^\| \*\*(CW-\d+)\*\*/gm);
compare('Competitor findings', findings, journeys.flatMap(([, references]) => references.split(', ')), true);
for (const [name, , evidence, gap] of journeys) assert.ok(evidence && gap, `Missing evidence or disposition: ${name}`);

const pending = rows(read('PROJECT_OVERVIEW')).filter(([, , value]) => value === 'pending').map(([key]) => key);
const assignments = table.flatMap(([, cell]) => ids(cell ?? '', /`([A-Z][A-Z_0-9]+)`/g));
compare('Pending choices', pending, assignments);
const [current, original] = guide('design-system').split('### Original session 13 observations');
assert.ok(original, 'Missing design baseline');
const issues = ids(current, /^\| (DS-\d+) \|/gm);
compare('Design findings', [...ids(original, /^\| (DS-\d+) \|/gm), ...ids(guide('audit-register'), /\b(DS-\d+)\b/g)], issues);
console.log('Coverage only, not release approval:', { ...counts, journeys: journeys.length, findings: new Set(findings).size, settings: pending.length, design: issues.length });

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

const coverage = guide('coverage').replaceAll('\r\n', '\n');
const lines = coverage.split('\n');
assert.equal(lines[0], '<!-- SUMMARY (first 7 lines — greppable) -->');
assert.doesNotMatch(lines.slice(1).join('\n'), /<|^\s*(?:```|~~~)/m, 'Use visible Markdown, not HTML or fenced examples');

function table(header, width) {
  const positions = lines.flatMap((line, index) => line.startsWith(`| ${header} | `) ? [index] : []);
  assert.equal(positions.length, 1, `${header}: expected one table`);
  const start = positions[0];
  assert.equal(lines[start - 1], '', `${header}: start the table after a blank line`);
  assert.equal(lines[start + 1], `|${'---|'.repeat(width)}`, `${header}: invalid column separator`);
  const records = [];
  for (let i = start; lines[i]?.trim(); i++) {
    if (i === start + 1) continue;
    const line = lines[i];
    const cells = line.slice(1, -1).split('|').map((cell) => cell.trim());
    assert.ok(line.startsWith('| ') && line.endsWith(' |') && !line.includes('\\|') && cells.length === width && cells.every(Boolean),
      `${header}: expected ${width} nonempty cells on line ${i + 1}`);
    if (i !== start) records.push(cells);
  }
  return records;
}

// Update this baseline only with the recorded exit for the specific step. Equal totals can hide a swap.
const localExits = new Set(Object.entries({ A: 15, B: 18, E: 6 }).flatMap(([phase, last]) =>
  Array.from({ length: last }, (_, j) => `${phase}.${j + 1}`)));
const steps = table('Step', 4);
const counts = { Complete: 0, Held: 0, Open: 0 };
const mapped = [];
for (const [keys, state] of steps) {
  for (const key of keys.split(', ')) {
    const expected = /^[CM]/.test(key) ? 'Held' : localExits.has(key) ? 'Complete' : 'Open';
    assert.equal(state, expected, `${key}: expected ${expected} in the reviewed disposition baseline`);
    counts[state]++;
    mapped.push(key);
  }
}
const plan = ids(guide('phases'), /^(?:### |\| )(?:\*\*)?([ABEF]\.\d+|[CM]\d+)\b/gm);
compare('Steps', plan, mapped);
const headline = lines[lines.indexOf('## Answer for the owner') + 2];
assert.ok(headline.startsWith(`**No. Even excluding C and D, ${counts.Open} plan steps are not closed.** Of ${mapped.length} unique step IDs, ${counts.Held} belong to the two holds. Of the other ${mapped.length - counts.Held}, ${counts.Complete} meet`), 'Reconcile the owner summary with the ledger');

const matrix = guide('comparison-matrix');
const journeys = table('Journey', 4);
compare('Journeys', ids(matrix, /^\| \*\*(\d+)\. /gm), journeys.map(([label]) => /^(\d+)\. \S/.exec(label)?.[1]));
const findings = ids(`${guide('competitor-workflows')}\n${matrix}`, /^\| \*\*(CW-\d+)\*\*/gm);
compare('Competitor findings', findings, journeys.flatMap(([, references]) => references.split(', ')), true);

const acceptance = rows(read('PROJECT_OVERVIEW')).filter(([, , value, decision]) => value === 'pending' || decision === 'ADR-O50').map(([key]) => key);
const assignments = table('Acceptance group', 3).flatMap(([, cell]) => cell.split(', ').map((entry) => {
  assert.match(entry, /^`[A-Z][A-Z_0-9]+`$/, `Invalid pending setting: ${entry}`);
  return entry.slice(1, -1);
}));
compare('Pending choices', acceptance, assignments);
// Rows outside their actual tables must not be able to contradict a checked disposition.
const allRows = rows(coverage);
assert.equal(allRows.filter(([label]) => /^(?:[ABEF]\.\d+|[CM]\d+)\b/.test(label)).length, steps.length, 'Stray step row');
assert.equal(allRows.filter(([label]) => /^\d+\. /.test(label)).length, journeys.length, 'Stray journey row');
assert.equal(allRows.flatMap(([, cell]) => ids(cell ?? '', /`([A-Z][A-Z_0-9]+)`/g)).length, acceptance.length, 'Stray setting row');
assert.ok(lines.includes(`## Proposed acceptance order for the ${acceptance.length} ADR-O50 settings`), 'Reconcile the pending setting count');
const [current, original] = guide('design-system').split('### Original session 13 observations');
assert.ok(original, 'Missing design baseline');
const issues = ids(current, /^\| (DS-\d+) \|/gm);
compare('Design findings', [...ids(original, /^\| (DS-\d+) \|/gm), ...ids(guide('audit-register'), /\b(DS-\d+)\b/g)], issues);
console.log('Coverage only, not release approval:', { ...counts, journeys: journeys.length, findings: new Set(findings).size, settings: acceptance.length, design: issues.length });

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { flagNames, isFlagOn } from '../lib/flags';
import { reviewLaunchFlags } from '../scripts/verify-launch-flags';

const overview = readFileSync('docs/PROJECT_OVERVIEW.md', 'utf8');
const decisions = readFileSync('docs/build/decisions.md', 'utf8');
const LAUNCH_OVERRIDES: Record<string, string> = {
  FLAG_OPAQUE_GUEST_LINKS: 'on',
  FLAG_GUEST_READING: 'off',
  FLAG_POST_EVENT_MEMORY: 'on',
  FLAG_SELF_REGISTRATION: 'on',
  FLAG_EDITOR_AUTOSAVE: 'on',
  FLAG_CREATION_WIZARD: 'on',
  FLAG_GUEST_PASS: 'on',
  FLAG_TEAM_ACCESS: 'on',
  FLAG_HOST_LOGS: 'on',
  FLAG_WISHES_BOOK: 'on',
  FLAG_INVITATION_DELETION: 'on',
  FLAG_RECEIPTS: 'on',
  FLAG_COUPONS: 'on',
  FLAG_WORKSPACES: 'on',
  FLAG_OCCASION_PROFILES: 'on',
};
const review = (text = overview, env: Record<string, string> = LAUNCH_OVERRIDES) => reviewLaunchFlags(text, decisions, env);

test('F.5: the owner sheet accounts for every default without turning a default into consent', () => {
  const { total, pending, problems } = review();
  assert.deepEqual(problems, []);
  assert.equal(total, flagNames.length);
  assert.equal(flagNames.filter((name) => isFlagOn(name, {})).length, 16);
  assert.deepEqual(pending, []);
  assert.equal(review(overview, {}).problems.length, Object.keys(LAUNCH_OVERRIDES).length);
  assert.match(overview, /\| CARD_RAIL \| off \| off \| ADR-O26 \|/);
  assert.match(overview, /\| GUEST_LANGUAGE \| off \| off \| ADR-O33 \|/);
  assert.match(overview, /\| GUEST_READING \| on \| off \| ADR-O50 \|/);
  assert.match(overview, /\| COUPONS \| off \| on \| ADR-O50 \|/);
});

test('F.5: missing, repeated, unrecognized, unsigned and stale rows cannot pass', () => {
  const row = overview.split('\n').find((line) => line.startsWith('| GUEST_PASS |'))!;
  assert.throws(() => review(overview.replace(row, `${row}\n${row}`)), /Duplicate flag/);
  assert.throws(() => review(overview.replace(row, row.replace('GUEST_PASS', 'STALE'))), /Invalid F.5 row/);
  for (const replacement of ['', row.replace('off | on', 'on | on'), row.replace('on | ADR-O50', 'pending | —'), row.replace('ADR-O50', 'ADR-O99999')]) {
    assert.match(review(overview.replace(row, replacement)).problems.join('\n'), /GUEST_PASS/);
  }
});

test('F.5: compare effective values, reject malformed overrides and never report their contents', () => {
  for (const off of ['off', '0', ' FALSE ']) assert.deepEqual(review(overview, { ...LAUNCH_OVERRIDES, FLAG_CARD_RAIL: off }).problems, []);
  for (const on of ['on', '1', ' TRUE ']) assert.match(review(overview, { ...LAUNCH_OVERRIDES, FLAG_CARD_RAIL: on }).problems.join(''), /differs from ADR-O26/);
  const bad = review(overview, { ...LAUNCH_OVERRIDES, FLAG_GUEST_PASS: 'not-a-boolean', FLAG_GUEST_PAS: 'on' });
  assert.deepEqual(bad.problems, ['GUEST_PASS: invalid override', 'GUEST_PASS: effective value differs from ADR-O50', 'Unknown flag: FLAG_GUEST_PAS']);
  assert.deepEqual(bad.pending, []);
});

test('F.5: an unrelated, swapped, contradictory or duplicate decision is not consent', () => {
  const borrowed = overview.replace(/\| (on|off) \| ADR-O50 \|/g, '| $1 | ADR-O26 |');
  assert.equal(review(borrowed).problems.length, 30);
  const wrongId = overview.replace('off | ADR-O26', 'off | ADR-O33');
  const wrongState = overview.replace('off | ADR-O26', 'on | ADR-O26');
  for (const input of [review(wrongId), review(wrongState, { ...LAUNCH_OVERRIDES, FLAG_CARD_RAIL: 'on' })]) {
    assert.match(input.problems.join('\n'), /CARD_RAIL.*decision/);
  }
  const repeated = decisions + '\n| **ADR-O900** | Test | F.5: `FLAG_CARD_RAIL=off` |';
  assert.throws(() => reviewLaunchFlags(overview, repeated, LAUNCH_OVERRIDES), /Duplicate.*CARD_RAIL/);
  const row = overview.split('\n').find((line) => line.startsWith('| CARD_RAIL |'))!;
  assert.throws(() => review(overview.replace(row, `${row}\n  ${row}`)), /Duplicate flag/);
  assert.throws(() => review(overview.replace(row, `${row}\n${row.slice(1)}`)), /Invalid F.5 row/);
});

test('F.5: a draft, malformed binding or compact duplicate in the decision register stops approval', () => {
  const binding = 'F.5: `FLAG_CARD_RAIL=off`';
  assert.ok(decisions.includes(binding));
  for (const replacement of [
    `DRAFT-${binding}`, `Not approved: ${binding}`, `${binding} (proposed)`,
    `Draft only. ${binding}`, `Not approved. ${binding}`, `Example. ${binding}`,
    `${binding}; F.5: \`FLAG_CARD_RAIL=ON\``, `${binding}; F.5: \`FLAG_STALE=off\``,
    `${binding} |\n|**ADR-O26**|Changed|F.5: \`FLAG_CARD_RAIL=on\``,
    `${binding} |\n| **ADR-O901** | ${binding} | Draft`,
  ]) {
    assert.throws(() => reviewLaunchFlags(overview, decisions.replace(binding, replacement), {}), /decision|binding|Unknown flag/);
  }
  const approval = decisions.split('\n').find((row) => row.includes(binding))!;
  for (const example of [`<!--\n${approval}\n-->`, `~~~md\n${approval}\n~~~`, `    ${approval}`]) {
    assert.throws(() => reviewLaunchFlags(overview, decisions.replace(approval, example), {}), /decision/);
  }
  assert.match(reviewLaunchFlags(overview, decisions.replace(approval, `<!-- ${approval} -->`), {}).problems.join(''), /CARD_RAIL/);
  const compact = decisions.replace('| **ADR-O26** |', '|**ADR-O26**|');
  assert.deepEqual(reviewLaunchFlags(overview, compact, LAUNCH_OVERRIDES), review());
});

const ownerHeading = "## 2. The owner's decisions";
const ownerHeader = [ownerHeading, '| ID | Decision | State |', '|---|---|---|'].join('\n');

test('F.5: approval belongs to the owner table, not an example elsewhere in the document', () => {
  const row = decisions.split('\n').find((line) => line.includes('FLAG_CARD_RAIL=off'))!;
  const removed = decisions.replace(`${row}\n`, '');
  for (const document of [
    `${row}\n${removed}`, `${removed}\n## Discarded proposals\n${row}`,
    decisions.replace(row, `\n${row}`), decisions.replace(row, `### Draft\n${row}`),
  ]) assert.match(reviewLaunchFlags(overview, document, {}).problems.join(' '), /CARD_RAIL/);
  for (const document of [decisions.replace(ownerHeading, '## Draft'), decisions.replace(ownerHeader, ownerHeading),
    `${decisions}\n${ownerHeader}`]) assert.throws(() => reviewLaunchFlags(overview, document, {}), /decision table/);
});

test('F.5: the matrix and decision register must be visible plain tables, not examples', () => {
  const heading = '## Launch flag matrix (F.5)';
  for (const [open, close] of [['<!--', '-->'], ['```md', '```'], ['~~~', '~~~'], ['<pre>', '</pre>']]) {
    const hidden = `${overview.replace(heading, `${open}\n${heading}`)}\n${close}`;
    assert.throws(() => review(hidden), /matrix/);
    const example = decisions.replace(ownerHeading, `${open}\n${ownerHeading}`).replace('## 3. Architecture', `${close}\n## 3. Architecture`);
    assert.throws(() => reviewLaunchFlags(overview, example, {}), /decision/);
  }
  for (const prefix of ['### Example: ', '    ', '> ']) {
    assert.throws(() => review(overview.replace(heading, prefix + heading)), /matrix/);
  }
  assert.throws(() => review(overview.replace('| Flag | Default |', '    | Flag | Default |')), /matrix/);
  assert.match(review(overview.replace('| CARD_RAIL |', '    | CARD_RAIL |')).problems.join(' '), /CARD_RAIL/);
});

test('F.5: escaped separators and conflicting plain decision IDs cannot stand in for a status cell', () => {
  const binding = 'F.5: `FLAG_CARD_RAIL=off`';
  const approval = decisions.split('\n').find((row) => row.includes(binding))!;
  const escaped = approval.replace(`| ${binding}`, `\\| ${binding}`);
  const conflict = '| ADR-O26 | Contradiction | F.5: `FLAG_CARD_RAIL=on` |';
  for (const replacement of [escaped, `${approval}\n${conflict}`, `${conflict}\n${approval}`,
    `${approval}\n${conflict.replace('ADR-O26', 'Draft')}`, `${approval}\n${conflict.replace('ADR-O26', 'ADR-O999')}`]) {
    assert.throws(() => reviewLaunchFlags(overview, decisions.replace(approval, replacement), {}), /decision/i);
  }
  assert.throws(() => review(overview.replace('ADR-O26 | Keep', 'ADR-O26 \\| Keep')), /F\.5/);
});

test('F.5: a visible owner row without its outer pipes cannot hide a contradictory decision', () => {
  const start = decisions.indexOf(ownerHeader);
  const end = decisions.indexOf('\n\n', start);
  assert.ok(start >= 0 && end > start);
  for (const id of ['ADR-O26', '**ADR-O26**']) {
    const row = `${id} | Opposite setting | F.5: \`FLAG_CARD_RAIL=on\``;
    for (const line of [row, `${row} |`, `| ${row}`, `  ${row}`, `${id} | Superseded | Closed`, id, `Note\n${row}`]) {
      const appended = `${decisions.slice(0, end)}\n${line}${decisions.slice(end)}`;
      assert.throws(() => reviewLaunchFlags(overview, appended, {}), /decision/i, line);
    }
  }
});

test('F.5: an isolated, fully decided matrix matches only when all runtime values agree', () => {
  const inputs = flagNames.map((name) => `| ${name} | ${isFlagOn(name, {}) ? 'on' : 'off'} | off | ADR-O999 | Test |`);
  const document = ['## Launch flag matrix (F.5)', '| Flag | Default | Launch | Decision | What to verify before relying on the setting |', '|---|---|---|---|---|', ...inputs].join('\r\n');
  const bindings = flagNames.map((name) => 'F.5: `FLAG_' + name + '=off`').join('; ');
  const evidence = `${ownerHeader}\n| **ADR-O999** | Test | ${bindings} |`.replaceAll('\n', '\r\n');
  const env = Object.fromEntries(flagNames.map((name) => [`FLAG_${name}`, '0']));
  assert.deepEqual(reviewLaunchFlags(document, evidence, env), { total: flagNames.length, pending: [], problems: [] });
  assert.equal(reviewLaunchFlags(document, evidence, {}).problems.length, 16);
});

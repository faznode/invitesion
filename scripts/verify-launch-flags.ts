import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { flagNames, isFlagOn, parseFlagOverride, type FlagName } from '../lib/flags';

const heading = '## Launch flag matrix (F.5)';
const state = (on: boolean) => on ? 'on' : 'off';

function plainRegister(text: string, label: string) {
  // A standalone summary comment is fine. Do not join fragments on either side of an inline comment into evidence.
  const source = text.replaceAll('\r\n', '\n').replace(/^<!--[^\n]*?-->[ \t]*$/gm, '');
  if (/<!--|-->|^[ \t]*(?:`{3,}|~{3,}|<\/?[a-z])/im.test(source)) {
    throw new Error(`Use plain Markdown in the ${label}, not block comments, HTML or fenced examples.`);
  }
  return source.split('\n');
}

/** Compare the owner's documented decisions with the web process. Never write settings or echo override values. */
export function reviewLaunchFlags(overview: string, decisions: string, env: Record<string, string | undefined>) {
  const register = plainRegister(decisions, 'owner decision register');
  const document = plainRegister(overview, 'F.5 flag matrix');
  const section = document.indexOf(heading);
  if (section < 0 || document.lastIndexOf(heading) !== section) throw new Error('Expected exactly one F.5 flag matrix.');
  const next = document.findIndex((line, index) => index > section && line.startsWith('## '));
  const body = document.slice(section + 1, next < 0 ? undefined : next);
  const header = body.findIndex((line) => line.trimStart().startsWith('|'));
  const lines = body.slice(header).map((line) => line.trimEnd());
  while (lines.at(-1) === '') lines.pop();
  if (lines[0] !== '| Flag | Default | Launch | Decision | What to verify before relying on the setting |' || lines[1] !== '|---|---|---|---|---|') {
    throw new Error('Invalid F.5 flag matrix header.');
  }
  const rows = new Set<FlagName>();
  const pending: FlagName[] = [];
  const problems: string[] = [];
  for (const line of lines.slice(2)) {
    if (/^\s+\|/.test(line)) problems.push(`${line.split('|')[1].trim()}: indented F.5 matrix row`);
  }
  const ownerHeading = "## 2. The owner's decisions";
  const start = register.indexOf(ownerHeading);
  if (start < 0 || register.lastIndexOf(ownerHeading) !== start ||
      register[start + 1] !== '| ID | Decision | State |' || register[start + 2] !== '|---|---|---|') {
    throw new Error('Expected exactly one owner decision table in section 2.');
  }
  // Markdown also renders rows without outer pipes. Never mistake a malformed row for the end of the table.
  let end = start + 3;
  while (register[end]?.trim() && !/^#{1,6}(?:\s|$)/.test(register[end])) {
    const row = register[end].trimEnd();
    if (!row.startsWith('|') || !row.endsWith('|') || row.includes('\\|') || row.split('|').length !== 5) {
      throw new Error(`Invalid owner decision row at line ${end + 1}: use three cells with plain outer pipes.`);
    }
    end++;
  }
  const approvals = new Map<string, { id: string; launch: string }>();
  const ids = new Set<string>();
  for (const [position, row] of register.entries()) {
    const cells = row.trim().split('|').map((cell) => cell.trim());
    const markedId = /^\*\*(ADR-O\d+)\*\*$/.exec(cells[1] ?? '')?.[1];
    const id = markedId ?? /^ADR-O\d+$/.exec(cells[1] ?? '')?.[0];
    // Older plain IDs reserve their number but cannot confer an approval. Escaped pipes are not cell boundaries.
    if (row.includes('F.5:') && (id || (position >= start + 3 && position < end)) && (!markedId || row.includes('\\|'))) {
      throw new Error('Invalid F.5 decision row: use a marked owner ID and plain cell separators.');
    }
    if (!id) continue;
    if (ids.has(id)) throw new Error(`Duplicate owner decision: ${id}`);
    ids.add(id);
    if (!row.includes('F.5:')) continue;
    const [, , decision, status] = cells;
    if (!row.startsWith('|') || cells.length !== 5 || cells[0] || cells[4] || !decision || decision.includes('F.5:')) {
      throw new Error(`Invalid F.5 decision row: ${id}`);
    }
    // Prose belongs in the decision cell: even a complete sentence can negate the binding that follows it.
    for (const text of status.split(';')) {
      const binding = /^F\.5: `FLAG_([A-Z_0-9]+)=(on|off)`$/.exec(text.trim());
      if (!binding) throw new Error(`Invalid F.5 binding in ${id}`);
      const [, key, launch] = binding;
      if (!flagNames.some((name) => name === key)) throw new Error(`Unknown flag in ${id}: ${key}`);
      if (approvals.has(key)) throw new Error(`Duplicate owner decision for ${key}`);
      if (position < start + 3 || position >= end) {
        problems.push(`${key}: ${id} binding outside the owner decision table`);
        continue;
      }
      approvals.set(key, { id, launch });
    }
  }
  for (const line of lines.slice(2)) {
    if (!line) {
      problems.push('Unexpected blank line in the F.5 table');
      continue;
    }
    const cells = line.split('|').map((cell) => cell.trim());
    const [, key, defaultValue, launch, decision, evidence] = cells;
    const name = flagNames.find((flag) => flag === key);
    if (line.includes('\\|') || cells.length !== 7 || cells[0] || cells[6] || !evidence || !name) throw new Error(`Invalid F.5 row: ${key}`);
    if (rows.has(name)) throw new Error(`Duplicate flag: ${name}`);
    rows.add(name);
    if (state(isFlagOn(name, {})) !== defaultValue) problems.push(`${name}: documented default differs from runtime`);
    const override = env[`FLAG_${name}`];
    if (override !== undefined && parseFlagOverride(override) === undefined) {
      problems.push(`${name}: invalid override`);
    }
    const approval = approvals.get(name);
    if (launch === 'pending' && decision === '—') {
      pending.push(name);
      if (approval) problems.push(`${name}: pending row conflicts with ${approval.id}`);
    } else if (!approval || approval.id !== decision || approval.launch !== launch) {
      problems.push(`${name}: no matching owner decision for this flag and launch value`);
    } else if (state(isFlagOn(name, env)) !== launch) {
      problems.push(`${name}: effective value differs from ${decision}`);
    }
  }
  for (const name of flagNames) if (!rows.has(name)) problems.push(`${name}: missing row`);
  for (const key of Object.keys(env)) {
    if (/^FLAG_/i.test(key) && !flagNames.some((name) => `FLAG_${name}` === key)) problems.push(`Unknown flag: ${key}`);
  }
  return { total: rows.size, pending, problems };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = reviewLaunchFlags(
    readFileSync('docs/PROJECT_OVERVIEW.md', 'utf8'), readFileSync('docs/build/decisions.md', 'utf8'), process.env,
  );
  const blocked = result.pending.length > 0 || result.problems.length > 0;
  console.log(`F.5 web flags: ${blocked ? 'BLOCKED' : 'MATCH'}; ${result.total} rows, ${result.pending.length} pending, ${result.problems.length} issues.`);
  if (result.pending.length) console.log(`Awaiting decisions: ${result.pending.join(', ')}`);
  for (const problem of result.problems) console.error(problem);
  if (blocked) process.exitCode = 1;
}

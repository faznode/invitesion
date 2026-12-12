import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { flagNames, isFlagOn, type FlagName } from '../lib/flags';

const heading = '## Launch flag matrix (F.5)';
const state = (on: boolean) => on ? 'on' : 'off';

/** Compare the owner's documented decisions with the web process. Never write settings or echo override values. */
export function reviewLaunchFlags(overview: string, decisions: string, env: Record<string, string | undefined>) {
  const sections = overview.replaceAll('\r\n', '\n').split(`${heading}\n`);
  if (sections.length !== 2) throw new Error('Expected exactly one F.5 flag matrix.');
  const lines = sections[1].split('\n## ')[0].split('\n').filter((line) => line.startsWith('|'));
  if (lines[0] !== '| Flag | Default | Launch | Decision | What to verify before relying on the setting |' || lines[1] !== '|---|---|---|---|---|') {
    throw new Error('Invalid F.5 flag matrix header.');
  }
  const rows = new Set<FlagName>();
  const pending: FlagName[] = [];
  const problems: string[] = [];
  const knownDecisions = new Set(Array.from(decisions.matchAll(/^\| \*\*(ADR-O\d+)\*\* \|/gm), (match) => match[1]));
  for (const line of lines.slice(2)) {
    const cells = line.split('|').map((cell) => cell.trim());
    const [, key, defaultValue, launch, decision, evidence] = cells;
    const name = flagNames.find((flag) => flag === key);
    if (cells.length !== 7 || cells[6] || !evidence || !name) throw new Error(`Invalid F.5 row: ${key}`);
    if (rows.has(name)) throw new Error(`Duplicate flag: ${name}`);
    rows.add(name);
    if (state(isFlagOn(name, {})) !== defaultValue) problems.push(`${name}: documented default differs from runtime`);
    const override = env[`FLAG_${name}`];
    if (override !== undefined && !/^(on|off|true|false|1|0)$/i.test(override.trim())) {
      problems.push(`${name}: invalid override`);
    }
    if (launch === 'pending' && decision === '—') pending.push(name);
    else if (!['on', 'off'].includes(launch) || !knownDecisions.has(decision)) {
      problems.push(`${name}: expected a launch value and recorded owner decision, or pending`);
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

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const releaseJobs = ['app', 'database', 'rust', 'product-gates'] as const;
type Job = typeof releaseJobs[number];
const minimumSteps: Record<Job, number> = { app: 8, database: 16, rust: 23, 'product-gates': 19 };
const omittedExperiment = 'ci: research archive absent; the frozen s26 experiment is skipped (A.6)';

/** Cross-check retained local logs against the job declarations, not a remembered number of passing lines. */
export function verifyReceipt(job: Job, tree: string, definition: string, receipt: string) {
  if (!/^[a-f0-9]{40}$/.test(tree)) throw new Error('A full Git tree ID is required');
  const lines = receipt.trimEnd().split(/\r?\n/);
  const header = `ci: input tree=${tree} (committed source; research excluded=1)`;
  if (lines[0] !== header || lines.filter((line) => line.startsWith('ci: input tree=')).length !== 1) {
    throw new Error(`${job}: missing, repeated or different pinned tree`);
  }
  const verdict = /^job (\S+) +PASS in (\d+)s \(log .+\) exit=0$/.exec(lines.at(-1) ?? '');
  if (verdict?.[1] !== job || lines.filter((line) => line.startsWith('job ')).length !== 1) {
    throw new Error(`${job}: expected one complete PASS ending in exit=0`);
  }

  const expected = [...definition.matchAll(/^[ \t]*step "([^"\n]+)"/gm)]
    .map((match) => match[1].replaceAll('$SERVICE', 'services/api'))
    .filter((name) => !(job === 'rust' && name === 'test ($EXPERIMENT)'));
  if (expected.length < minimumSteps[job] || new Set(expected).size !== expected.length) {
    throw new Error(`${job}: review the step declarations before accepting this job`);
  }
  const steps = lines.slice(1, -1).filter((line) => line.startsWith('ci: '));
  if (job === 'rust' && definition.includes('step "test ($EXPERIMENT)"') && steps.pop() !== omittedExperiment) {
    throw new Error('rust: expected the archive-free experiment notice after the last step');
  }
  if (steps.length !== expected.length) throw new Error(`${job}: expected ${expected.length} step results, found ${steps.length}`);
  for (const [index, name] of expected.entries()) {
    const actual = /^ci: (.+?) +ok \(\d+s\)$/.exec(steps[index])?.[1];
    if (name === 'serve on :$APP_PORT' ? !/^serve on :\d+$/.test(actual ?? '') : actual !== name) {
      throw new Error(`${job}: step ${index + 1} missing, out of order or not successful`);
    }
  }
  if (job === 'app') {
    const totals = /^ℹ (?:tests|pass|fail|cancelled|skipped|todo) \d+$/;
    const suites: { summary: string[]; names: string[] }[] = [];
    let start = 1;
    for (const [index, name] of expected.entries()) {
      const end = lines.indexOf(steps[index], start);
      if (name === 'unit tests' || name === 'unit tests on a skewed clock (A.11)') {
        const output = lines.slice(start, end);
        const names = output.flatMap((line) => {
          const pass = /^\s*✔ (.+) \(\d+(?:\.\d+)?ms\)$/.exec(line);
          return pass ? [pass[1]] : [];
        });
        suites.push({ summary: output.filter((line) => totals.test(line)), names });
      }
      start = end + 1;
    }
    const count = suites[0]?.names.length;
    const complete = [`ℹ tests ${count}`, `ℹ pass ${count}`, 'ℹ fail 0', 'ℹ cancelled 0', 'ℹ skipped 0', 'ℹ todo 0'];
    if (!(count > 0) || suites.length !== 2 || new Set(suites[0].names).size !== count ||
        lines.filter((line) => totals.test(line)).length !== 12 ||
        suites.some(({ summary, names }) => summary.join('|') !== complete.join('|') || names.length !== count ||
          names.some((name, i) => name !== suites[0].names[i]))) {
      throw new Error('app: both test clocks must pass the same full suite in their own steps');
    }
    if (definition.includes('scripts/ci/check-client-catalog.ts')) {
      const build = expected.indexOf('production build (with proxy), free of warnings');
      const proof = lines.filter((line) => line.startsWith('ADR-O49:'));
      const index = lines.indexOf(proof[0]);
      if (build <= 0 || proof.length !== 1 || !/^ADR-O49: checked [1-9]\d* client scripts for private catalog records and mood IDs\.$/.test(proof[0]) ||
          index <= lines.indexOf(steps[build - 1]) || index >= lines.indexOf(steps[build])) {
        throw new Error('app: expected one nonzero count of client scripts inside the production build step');
      }
    }
  }
  return { job, steps: expected.length, seconds: Number(verdict[2]) };
}

function main([tree, ...paths]: string[]) {
  if (!/^[a-f0-9]{40}$/.test(tree) || paths.length !== releaseJobs.length) {
    throw new Error('Usage: verify-receipts.ts TREE APP_LOG DATABASE_LOG RUST_LOG PRODUCT_GATES_LOG');
  }
  const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  if (git('cat-file', '-t', tree).trim() !== 'tree') throw new Error('Expected the candidate tree, not a commit');
  const results = releaseJobs.map((job, i) => {
    const definition = git('show', `${tree}:scripts/ci/${job}.sh`);
    return verifyReceipt(job, tree, definition, readFileSync(paths[i], 'utf8'));
  });
  for (const { job, steps, seconds } of results) console.log(`${job}: ${steps} steps in ${seconds}s`);
  console.log(`Four local receipts agree on ${tree}. Fixture evidence only, not permission to deploy.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(process.argv.slice(2)); } catch (error) {
    console.error('Release evidence incomplete:', error instanceof Error ? error.message : 'could not read the receipts');
    process.exitCode = 1;
  }
}

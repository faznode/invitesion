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
  if (job === 'rust' && steps.at(-1) === omittedExperiment) steps.pop();
  if (steps.length !== expected.length) throw new Error(`${job}: expected ${expected.length} step results, found ${steps.length}`);
  for (const [index, name] of expected.entries()) {
    const actual = /^ci: (.+?) +ok \(\d+s\)$/.exec(steps[index])?.[1];
    if (name === 'serve on :$APP_PORT' ? !/^serve on :\d+$/.test(actual ?? '') : actual !== name) {
      throw new Error(`${job}: step ${index + 1} missing, out of order or not successful`);
    }
  }
  if (job === 'app') {
    const totals = [...receipt.matchAll(/^ℹ (tests|pass|fail|cancelled|skipped|todo) (\d+)\r?$/gm)].map((m) => `${m[1]} ${m[2]}`);
    const count = Number(totals[0]?.split(' ')[1]);
    const suite = [`tests ${count}`, `pass ${count}`, 'fail 0', 'cancelled 0', 'skipped 0', 'todo 0'];
    if (!(count > 0) || totals.join('|') !== [...suite, ...suite].join('|')) throw new Error('app: both test clocks must pass the same full suite');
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

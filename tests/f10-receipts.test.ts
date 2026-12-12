import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { releaseJobs, verifyReceipt } from '../scripts/ci/verify-receipts';

const tree = '1'.repeat(40);
const suite = [
  ...Array.from({ length: 42 }, (_, i) => `✔ scenario ${i} (1.5ms)`),
  'ℹ tests 42', 'ℹ suites 0', 'ℹ pass 42', 'ℹ fail 0', 'ℹ cancelled 0', 'ℹ skipped 0', 'ℹ todo 0',
];
const header = `ci: input tree=${tree} (committed source; research excluded=1)`;

for (const job of releaseJobs) {
  const source = readFileSync(`scripts/ci/${job}.sh`, 'utf8');
  const lines = source.split('\n').filter((line) => line.trimStart().startsWith('step ') && !line.includes('$EXPERIMENT'));
  const steps = lines.map((line) => `ci: ${line.split('"')[1].replace('$SERVICE', 'services/api').replace('$APP_PORT', '3100')}   ok (1s)`);
  const archive = 'ci: research archive absent; the frozen s26 experiment is skipped (A.6)';
  const extras = job === 'rust' ? [archive] : [];
  const verdict = `job ${job}  PASS in 8s (log /tmp/example) exit=0`;
  const clientProof = 'ADR-O49: checked 84 client scripts for private catalog records and mood IDs.';
  const entries = steps.flatMap((step) => {
    if (job === 'app' && step.startsWith('ci: unit tests')) return [...suite, step];
    if (job === 'app' && step.startsWith('ci: production build')) return [clientProof, step];
    return [step];
  });
  const full = [header, ...entries, ...extras, verdict].join('\n');
  const check = (text: string) => verifyReceipt(job, tree, source, text);

  test(`F.10: ${job} needs one complete, ordered receipt from the selected tree`, () => {
    assert.deepEqual(check(full.replaceAll('\n', '\r\n')), { job, steps: steps.length, seconds: 8 });
    for (const invalid of [
      full.replace(header, ''), full.replace(tree, '2'.repeat(40)), full.replace('excluded=1', 'excluded=0'),
      full.replace(steps[0], steps[1]), full.replace(steps[0], ''), full.replace('ok (1s)', 'skipped (CI_ONLY)'),
      full.replace('ok (1s)', 'FAILED, exit 1 (1s)'), full.replace(verdict, ''), `${full}\n${full}`,
      full.replace('PASS', 'PARTIAL'), full.replace('PASS', 'REFUSED'), full.replace('PASS', 'RETIRED'),
      full.replace('exit=0', 'exit=2'), full.replace(`job ${job}`, 'job other'), `${full}\nci: interrupted`,
    ]) assert.throws(() => check(invalid));
    if (job === 'app') {
      const omitted = full.replace(`${clientProof}\n`, '');
      for (const invalid of [omitted, full.replace(clientProof, `${clientProof}\n${clientProof}`),
        full.replace(clientProof, clientProof.replace('84', '0')), omitted.replace(verdict, `${clientProof}\n${verdict}`),
        omitted.replace(header, `${header}\n${clientProof}`)]) assert.throws(() => check(invalid), /client scripts/);
      const historical = source.replace('pnpm exec tsx scripts/ci/check-client-catalog.ts', '');
      assert.doesNotThrow(() => verifyReceipt(job, tree, historical, omitted));
      assert.throws(() => check(full.replace('ℹ pass 42', 'ℹ pass 41')), /test clocks/);
      assert.throws(() => check(full.replace('scenario 0', 'another test')), /test clocks/);
      assert.throws(() => check(full.replaceAll(suite[0], '')), /test clocks/);
      assert.throws(() => check(full.replaceAll(suite[0], suite[1])), /test clocks/);
      assert.doesNotThrow(() => check(full.replace('1.5ms', '45.23ms')));
      assert.throws(() => check(full.replace('ℹ skipped 0', 'ℹ skipped 1')), /test clocks/);
      assert.throws(() => check(full.replace(suite.join('\n'), '')), /test clocks/);
      const misplaced = [header, ...steps, ...suite, ...suite, verdict].join('\n');
      assert.throws(() => check(misplaced), /test clocks/);
      const repeated = [header, steps[0], ...suite, ...suite, ...steps.slice(1), verdict].join('\n');
      assert.throws(() => check(repeated), /test clocks/);
    }
    if (job === 'rust') assert.throws(() => check(full.replace(archive, '')), /archive/);
  });
}

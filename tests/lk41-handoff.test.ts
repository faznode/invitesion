import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkHandoff } from '../scripts/dev/check-handoff.mjs';

const rules = readFileSync('.gitignore', 'utf8');
const probes = [
  'invitation-research/_private/probe.txt', '.env', '.env.development.local', 'probe.pem', '.clerk/probe',
  'storage/uploads/probe', 'invitation-research/_handoff/briefs/probe', 'invitation-research/_handoff/logs/probe',
];

test('LK-41: a replacement ignore file or a negated protection stops a handoff, even without an archive', () => {
  const tracked = ['.env.example', 'lib/storage/local-driver.ts', 'deploy/env/web.env.example'];
  checkHandoff(rules, tracked, new Set(probes));
  assert.throws(() => checkHandoff('/node_modules\n', tracked, new Set(probes)), /Missing/);
  for (const probe of probes) {
    const ignored = new Set(probes);
    ignored.delete(probe);
    assert.throws(() => checkHandoff(rules, tracked, ignored), /ineffective/);
  }
});

test('LK-41: tracked private paths fail without printing a filename', () => {
  for (const path of [
    ...probes, 'nested/.env.local', 'nested/_private', 'nested/local.pem', '.env.production', '.env.test',
    'deploy/env/web.env', 'deploy/env/engine.env', 'settings/.env.staging', 'nested/.env.production.local',
  ]) {
    assert.throws(() => checkHandoff(rules, [path], new Set(probes)), (error: Error) => {
      assert.match(error.message, /1 private path/);
      assert.ok(!error.message.includes(path));
      return true;
    });
  }
});

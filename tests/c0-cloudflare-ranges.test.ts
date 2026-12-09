// Phase C, step C0, the kit behind Cloudflare (ADR-O30): the proxy file believes the address ranges Cloudflare publishes,
// and Cloudflare changes that list now and then. `scripts/deploy/cloudflare-ranges.ts` compares the two on the server
// day; this file pins the comparison. No test here reaches the network.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { CLOUDFLARE_RANGE_SOURCES, compareRanges, parsePublishedRanges } from '../lib/deploy/cloudflare-ranges';
import { readProxyFile } from '../lib/deploy/preflight';

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

test('C0 ranges: the published list is read as Cloudflare serves it, and an answer that is no list is refused', () => {
  assert.deepEqual(CLOUDFLARE_RANGE_SOURCES, ['https://www.cloudflare.com/ips-v4', 'https://www.cloudflare.com/ips-v6']);
  // One range a line, with or without a last line break.
  assert.deepEqual(parsePublishedRanges('173.245.48.0/20\n103.21.244.0/22\n'), ['173.245.48.0/20', '103.21.244.0/22']);
  assert.deepEqual(parsePublishedRanges('2400:cb00::/32\r\n2a06:98c0::/29'), ['2400:cb00::/32', '2a06:98c0::/29']);
  // An error page, an empty answer or a list with one line that is no range: null, never "nothing is published".
  // Read as an empty list, such an answer would call every range of the file one to remove.
  for (const bad of ['', '\n\n', '<html><body>Just a moment...</body></html>', '173.245.48.0/20\nnot a range\n', '173.245.48.0\n', '173.245.48.0/33\n', '2400:cb00::/129\n']) {
    assert.equal(parsePublishedRanges(bad), null, JSON.stringify(bad));
  }
});

test('C0 ranges: the comparison names what the file lacks and what it still believes, whatever the order', () => {
  const published = ['173.245.48.0/20', '103.21.244.0/22', '2400:cb00::/32'];
  assert.deepEqual(compareRanges(published, ['2400:cb00::/32', '173.245.48.0/20', '103.21.244.0/22']), { same: true, missing: [], extra: [] });
  // Published and absent from the file: its visitors lose their country and share one address in the limits.
  assert.deepEqual(compareRanges(published, ['173.245.48.0/20', '2400:cb00::/32']), { same: false, missing: ['103.21.244.0/22'], extra: [] });
  // In the file and no longer published: whoever sends from it is still believed.
  assert.deepEqual(compareRanges(published, [...published, '198.18.0.0/15']), { same: false, missing: [], extra: ['198.18.0.0/15'] });
  // A range written twice in the file is one range.
  assert.equal(compareRanges(published, [...published, '173.245.48.0/20']).same, true);
});

test('C0 ranges: the command reads the proxy file with the check’s own reader, before it asks Cloudflare anything', () => {
  const script = read('scripts/deploy/cloudflare-ranges.ts');
  assert.match(script, /readProxyFile\(/, 'one reader for the proxy file: the preflight check, the kit’s pin and this command');
  assert.ok(script.indexOf('readProxyFile(') < script.indexOf('fetch('), 'the file is read first');
  // So a file that is absent ends the command with 2 and no request is made.
  const run = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/deploy/cloudflare-ranges.ts', 'deploy/caddy/no-such-file'], { cwd: process.cwd(), encoding: 'utf8' });
  assert.equal(run.status, 2, run.stderr);
  assert.match(run.stderr, /no-such-file/);
  // The shipped file gives the command two lists to compare.
  const { believed, kept } = readProxyFile(read('deploy/caddy/Caddyfile.behind-cdn'));
  assert.ok(believed && kept && believed.length > 0 && kept.length > 0);
});

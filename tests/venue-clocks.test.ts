import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareClocks } from '../scripts/dev/check-venue-clocks';

const zones = ['Asia/Kathmandu', 'Pacific/Kiritimati'];
const samples = [...Array(12).fill(345), ...Array(12).fill(840)];

test('venue preflight reports the exact zone, month and independent offsets for each disagreement', () => {
  assert.deepEqual(compareClocks(zones, samples, samples, samples), []);
  const browser = samples.slice();
  const database = samples.slice();
  browser[0] = 330;
  database[11] = 300;
  browser[12] = database[12] = -720;
  assert.deepEqual(compareClocks(zones, samples, browser, database), [
    { zone: zones[0], month: 1, web: 345, browser: 330, database: 345 },
    { zone: zones[0], month: 12, web: 345, browser: 345, database: 300 },
    { zone: zones[1], month: 1, web: 840, browser: -720, database: -720 },
  ]);
});

test('a missing clock, shortened list or malformed offset cannot count as agreement', () => {
  assert.throws(() => compareClocks([], [], [], []));
  assert.throws(() => compareClocks([zones[0], zones[0]], samples, samples, samples));
  for (const invalid of [null, [], samples.slice(1), [...samples, 0], Array(24), ...[null, '345', 4.5, -721, 841, NaN].map((n) => [n, ...samples.slice(1)])]) {
    assert.throws(() => compareClocks(zones, invalid, samples, samples), /web/);
    assert.throws(() => compareClocks(zones, samples, invalid, samples), /browser/);
    assert.throws(() => compareClocks(zones, samples, samples, invalid), /database/);
  }
});

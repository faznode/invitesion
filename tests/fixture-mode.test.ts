// Owner-review fixture mode: usable in a local preview, impossible to select in production.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fixtureUserId, isFixtureMode, parseFixtureRole } from '@/lib/dev/fixture-mode';

test('fixture mode needs the explicit setting and is off by default', () => {
  assert.equal(isFixtureMode({ NODE_ENV: 'development' }), false);
  assert.equal(isFixtureMode({ NODE_ENV: 'development', INVITESION_FIXTURE_MODE: 'true' }), false, 'only "1" enables it');
  assert.equal(isFixtureMode({ NODE_ENV: 'development', INVITESION_FIXTURE_MODE: '1' }), true);
  assert.equal(isFixtureMode({ NODE_ENV: 'test', INVITESION_FIXTURE_MODE: '1' }), true);
});

test('production rejects fixture mode whatever the setting says', () => {
  assert.equal(isFixtureMode({ NODE_ENV: 'production', INVITESION_FIXTURE_MODE: '1' }), false);
  assert.equal(
    isFixtureMode({ NODE_ENV: 'development', VERCEL_ENV: 'production', INVITESION_FIXTURE_MODE: '1' }),
    false,
    'a production deployment is refused even if the build mode is wrong',
  );
});

test('an unknown role cookie is nobody, never a default identity', () => {
  for (const value of [undefined, null, '', 'ADMIN', 'owner', 'customer ', '1', 'new_host', 'newhost', 'NEW-HOST']) {
    assert.equal(parseFixtureRole(value), null, String(value));
  }
  assert.equal(parseFixtureRole('customer'), 'customer');
  assert.equal(parseFixtureRole('new-host'), 'new-host');
  assert.equal(parseFixtureRole('admin'), 'admin');
  assert.ok(!fixtureUserId('admin').startsWith('user_'), 'a fixture id cannot be mistaken for a Clerk id');
});

test('the proxy only leaves Clerk when the guard allows it, and both paths share one handler', () => {
  const proxy = readFileSync(join(process.cwd(), 'proxy.ts'), 'utf8');
  assert.match(proxy, /export default isFixtureMode\(\) \? fixtureProxy : clerkProxy;/);
  assert.match(proxy, /const clerkProxy = clerkMiddleware\(/);
  assert.equal(proxy.match(/handleRequest\(/g)?.length, 3, 'one definition, one call per path');
});

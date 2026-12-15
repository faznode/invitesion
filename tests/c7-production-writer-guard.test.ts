// Phase C, step C7: production cutover guard (`BACKEND_REQUIRE_RUST`). Once all migrated domains run on the Rust
// domain API, production must refuse any domain still pointed at the legacy Next.js TypeScript writer with an explicit
// error and zero silent fallback. When the guard is off or outside production, existing default behavior stays intact.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import {
  BACKEND_DOMAINS,
  ProductionRustWriterRequiredError,
  assertProductionRustWriters,
  backendFor,
  isRustRequiredInProduction,
} from '../lib/backend';
import { preflight, type Settings } from '../lib/deploy/preflight';

const ALL_RUST: Record<string, string> = Object.fromEntries(BACKEND_DOMAINS.map((domain) => [`BACKEND_${domain}`, 'rust']));

const SECRET = 'fictional-service-secret-0123456789abcdef';
const PASS_SECRET = 'fictional-guest-pass-secret-0123456789ab';
const DATABASE = 'postgres://invitesion@127.0.0.1:5432/invitesion';
const UPLOADS = '/var/lib/invitesion/uploads';

const baseEngine = (change: Settings = {}): Settings => ({
  DATABASE_URL: DATABASE,
  INTERNAL_API_SECRET: SECRET,
  OWNER_TOKEN_ISSUER: 'https://clerk.example.invalid',
  OWNER_TOKEN_JWKS_URL: 'https://clerk.example.invalid/.well-known/jwks.json',
  GUEST_PASS_SECRET: PASS_SECRET,
  UPLOAD_ROOT: UPLOADS,
  BIND_ADDRESS: '127.0.0.1',
  FLAG_OCCASION_PROFILES: 'off',
  ...change,
});

const baseWeb = (change: Settings = {}): Settings => ({
  POSTGRES_URL: DATABASE,
  STORAGE_LOCAL_DISK_IN_PRODUCTION: '1',
  UPLOAD_ROOT: UPLOADS,
  API_BASE_URL: 'http://127.0.0.1:8080',
  INTERNAL_API_SECRET: SECRET,
  GUEST_PASS_SECRET: PASS_SECRET,
  GEO_COUNTRY_HEADER: 'cf-ipcountry',
  TRUSTED_PROXY_HOPS: '2',
  FLAG_OCCASION_PROFILES: 'off',
  ...ALL_RUST,
  ...change,
});

test('C7 guard: production with BACKEND_REQUIRE_RUST=true or 1 refuses every non-rust domain with no fallback', () => {
  for (const flag of ['true', '1', ' TRUE ', 'on']) {
    assert.equal(isRustRequiredInProduction({ NODE_ENV: 'production', BACKEND_REQUIRE_RUST: flag }), true, flag);

    for (const domain of BACKEND_DOMAINS) {
      for (const value of [undefined, '', 'next', 'NEXT', 'both', 'invalid']) {
        const env: Record<string, string | undefined> = {
          NODE_ENV: 'production',
          BACKEND_REQUIRE_RUST: flag,
          [`BACKEND_${domain}`]: value,
        };
        assert.throws(
          () => backendFor(domain, env),
          (error: unknown) => {
            assert.ok(error instanceof ProductionRustWriterRequiredError);
            assert.equal(error.domain, domain);
            assert.deepEqual(error.domains, [domain]);
            assert.match(error.message, new RegExp(`BACKEND_${domain}`));
            assert.match(error.message, /BACKEND_REQUIRE_RUST/);
            return true;
          },
          `flag=${flag} domain=${domain} value=${String(value)}`,
        );
      }

      assert.equal(
        backendFor(domain, { NODE_ENV: 'production', BACKEND_REQUIRE_RUST: flag, [`BACKEND_${domain}`]: 'rust' }),
        'rust',
      );
      assert.equal(
        backendFor(domain, { NODE_ENV: 'production', BACKEND_REQUIRE_RUST: flag, [`BACKEND_${domain}`]: ' Rust ' }),
        'rust',
      );
    }
  }
});

test('C7 guard: assertProductionRustWriters checks every migrated domain at once', () => {
  assert.doesNotThrow(() =>
    assertProductionRustWriters({ NODE_ENV: 'production', BACKEND_REQUIRE_RUST: 'true', ...ALL_RUST }),
  );
  assert.doesNotThrow(() =>
    assertProductionRustWriters({ NODE_ENV: 'production', BACKEND_REQUIRE_RUST: '1', ...ALL_RUST }),
  );

  assert.throws(
    () =>
      assertProductionRustWriters({
        NODE_ENV: 'production',
        BACKEND_REQUIRE_RUST: 'true',
        ...ALL_RUST,
        BACKEND_ROSTER: 'next',
        BACKEND_PAYMENT: undefined,
      }),
    (error: unknown) => {
      assert.ok(error instanceof ProductionRustWriterRequiredError);
      assert.deepEqual(error.domains, ['ROSTER', 'PAYMENT']);
      assert.match(error.message, /BACKEND_ROSTER/);
      assert.match(error.message, /BACKEND_PAYMENT/);
      return true;
    },
  );
});

test('C7 guard: default non-strict and non-production behavior remains 100% backward compatible', () => {
  for (const env of [
    {},
    { NODE_ENV: 'production' },
    { NODE_ENV: 'production', BACKEND_REQUIRE_RUST: 'false' },
    { NODE_ENV: 'production', BACKEND_REQUIRE_RUST: '0' },
    { NODE_ENV: 'production', BACKEND_REQUIRE_RUST: 'off' },
    { NODE_ENV: 'production', BACKEND_REQUIRE_RUST: '' },
    { NODE_ENV: 'development', BACKEND_REQUIRE_RUST: 'true' },
    { NODE_ENV: 'test', BACKEND_REQUIRE_RUST: '1' },
    { BACKEND_REQUIRE_RUST: 'true' },
  ] as Record<string, string | undefined>[]) {
    assert.equal(isRustRequiredInProduction(env), false, JSON.stringify(env));
    for (const domain of BACKEND_DOMAINS) {
      assert.equal(backendFor(domain, env), 'next', `${domain} in ${JSON.stringify(env)}`);
      assert.equal(backendFor(domain, { ...env, [`BACKEND_${domain}`]: 'next' }), 'next');
      assert.equal(backendFor(domain, { ...env, [`BACKEND_${domain}`]: 'rust' }), 'rust');
      assert.equal(backendFor(domain, { ...env, [`BACKEND_${domain}`]: 'unknown' }), 'next');
    }
    assert.doesNotThrow(() => assertProductionRustWriters(env));
  }
});

test('C7 preflight: refuses any domain left on next when BACKEND_REQUIRE_RUST is enabled', () => {
  const accepted = preflight({
    web: baseWeb({ BACKEND_REQUIRE_RUST: 'true' }),
    engine: baseEngine(),
  });
  assert.equal(accepted.ok, true);
  assert.deepEqual(
    accepted.findings.filter((f) => f.level === 'refuse'),
    [],
  );

  for (const enabled of ['true', '1']) {
    const partial = preflight({
      web: baseWeb({ BACKEND_REQUIRE_RUST: enabled, BACKEND_CONTENT: 'next', BACKEND_PAYMENT: undefined }),
      engine: baseEngine(),
    });
    assert.equal(partial.ok, false, enabled);
    const refusedSettings = partial.findings.filter((f) => f.level === 'refuse').map((f) => f.setting);
    assert.ok(refusedSettings.includes('BACKEND_CONTENT'), enabled);
    assert.ok(refusedSettings.includes('BACKEND_PAYMENT'), enabled);
  }

  const invalid = preflight({
    web: baseWeb({ BACKEND_REQUIRE_RUST: 'secret-malformed-value' }),
    engine: baseEngine(),
  });
  assert.equal(invalid.ok, false);
  assert.ok(invalid.findings.some((f) => f.level === 'refuse' && f.setting === 'BACKEND_REQUIRE_RUST'));
  assert.doesNotMatch(JSON.stringify(invalid.findings), /secret-malformed-value/);
});

test('C0/Q-O26 proxy: Caddyfile.tunnel binds loopback-only and passes preflight cleanly', () => {
  const tunnel = readFileSync('deploy/caddy/Caddyfile.tunnel', 'utf8');
  const code = tunnel.replace(/^\s*#.*$/gm, '');
  assert.match(code, /auto_https off/);
  assert.match(code, /bind 127\.0\.0\.1/);
  assert.match(code, /reverse_proxy 127\.0\.0\.1:3000/);
  assert.doesNotMatch(code, /8080/);

  const checked = preflight({
    web: baseWeb(),
    engine: baseEngine(),
    proxy: tunnel,
  });
  assert.equal(checked.ok, true);
  assert.deepEqual(
    checked.findings.filter((f) => f.where === 'together'),
    [],
  );
});

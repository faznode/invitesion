// Phase C, step C0, the part that needs no server: the preflight check. It reads the settings a server would start
// with and says what would refuse to start or silently misbehave, before anything is started. Every rule below is a
// rule the engine, the jobs runner or the web application already enforces or documents; the last test pins the
// constants to their sources so the check cannot drift from them. Fictional values only.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import {
  BACKEND_DOMAINS,
  MIN_SECRET_BYTES,
  S3_REQUIRED,
  parseEnvFile,
  preflight,
  type Finding,
  type Settings,
} from '../lib/deploy/preflight';
import { trustedCountryHeader } from '../lib/geo/country';

const SECRET = 'fictional-service-secret-0123456789abcdef';
const PASS_SECRET = 'fictional-guest-pass-secret-0123456789ab';
const DATABASE = 'postgres://invitesion@127.0.0.1:5432/invitesion';
const UPLOADS = '/var/lib/invitesion/uploads';

const engine = (change: Settings = {}): Settings => ({
  DATABASE_URL: DATABASE,
  INTERNAL_API_SECRET: SECRET,
  OWNER_TOKEN_ISSUER: 'https://clerk.example.invalid',
  OWNER_TOKEN_JWKS_URL: 'https://clerk.example.invalid/.well-known/jwks.json',
  GUEST_PASS_SECRET: PASS_SECRET,
  UPLOAD_ROOT: UPLOADS,
  BIND_ADDRESS: '127.0.0.1',
  ...change,
});

// A content network in front of Caddy (ADR-O29): it names the country, and it is the second proxy.
const web = (change: Settings = {}): Settings => ({
  POSTGRES_URL: DATABASE,
  STORAGE_LOCAL_DISK_IN_PRODUCTION: '1',
  UPLOAD_ROOT: UPLOADS,
  API_BASE_URL: 'http://127.0.0.1:8080',
  INTERNAL_API_SECRET: SECRET,
  GUEST_PASS_SECRET: PASS_SECRET,
  GEO_COUNTRY_HEADER: 'cf-ipcountry',
  TRUSTED_PROXY_HOPS: '2',
  BACKEND_VIEWS: 'rust',
  ...change,
});

const refused = (findings: Finding[]) => findings.filter((f) => f.level === 'refuse').map((f) => f.setting);
const warned = (findings: Finding[]) => findings.filter((f) => f.level === 'warn').map((f) => f.setting);

test('C0 preflight: a complete single-server configuration is accepted, with nothing refused and nothing warned', () => {
  const result = preflight({ web: web(), engine: engine() });
  assert.deepEqual(refused(result.findings), []);
  assert.deepEqual(warned(result.findings), []);
  assert.equal(result.ok, true);
});

test('C4 / F.5: the profile flag must agree when creation moves to the engine', () => {
  const flag = 'FLAG_OCCASION_PROFILES';
  const settings = (webValue?: string, engineValue?: string, writer = 'rust') => preflight({
    web: web({ BACKEND_CONTENT: writer, [flag]: webValue }), engine: engine({ [flag]: engineValue }),
  });
  for (const on of ['1', 'on', ' True ']) {
    for (const off of ['0', 'off', ' FALSE ', undefined]) {
      assert.ok(refused(settings(on, off).findings).includes(flag));
      assert.ok(refused(settings(off, on).findings).includes(flag));
      assert.ok(warned(settings(on, off, 'next').findings).includes(flag));
      assert.equal(settings('on', on).ok, true);
      assert.equal(settings(undefined, off).ok, true);
    }
  }
  for (const invalid of ['not-boolean', '', 'on # comment']) {
    for (const result of [settings(invalid), settings(undefined, invalid)]) {
      assert.ok(refused(result.findings).includes(flag));
      if (invalid) assert.ok(!JSON.stringify(result.findings).includes(invalid));
    }
  }
});

test('C0 preflight: the engine refuses what `services/api/src/config.rs` refuses', () => {
  const cases: [string, Settings, string][] = [
    ['no database', { DATABASE_URL: undefined }, 'DATABASE_URL'],
    ['no service secret', { INTERNAL_API_SECRET: undefined }, 'INTERNAL_API_SECRET'],
    ['a service secret of 31 bytes', { INTERNAL_API_SECRET: 'x'.repeat(31) }, 'INTERNAL_API_SECRET'],
    ['a previous service secret that is short', { INTERNAL_API_SECRET_PREVIOUS: 'short' }, 'INTERNAL_API_SECRET_PREVIOUS'],
    ['an issuer without its keys', { OWNER_TOKEN_JWKS_URL: undefined }, 'OWNER_TOKEN_JWKS_URL'],
    ['keys without their issuer', { OWNER_TOKEN_ISSUER: undefined }, 'OWNER_TOKEN_ISSUER'],
    ['a guest pass secret that is short', { GUEST_PASS_SECRET: 'short' }, 'GUEST_PASS_SECRET'],
    [
      'a previous guest pass secret with no current one',
      { GUEST_PASS_SECRET: undefined, GUEST_PASS_SECRET_PREVIOUS: PASS_SECRET },
      'GUEST_PASS_SECRET_PREVIOUS',
    ],
    ['a port that is not a number', { PORT: 'http' }, 'PORT'],
    ['a bind address that is a name', { BIND_ADDRESS: 'localhost' }, 'BIND_ADDRESS'],
    ['a bind address with a port', { BIND_ADDRESS: '127.0.0.1:8080' }, 'BIND_ADDRESS'],
    ['a bind address in brackets', { BIND_ADDRESS: '[::1]' }, 'BIND_ADDRESS'],
    ['a statement cache that is not a number', { DATABASE_STATEMENT_CACHE: 'on' }, 'DATABASE_STATEMENT_CACHE'],
    ['a rate limit without its window', { RATE_LIMIT_RSVP_LINK: '10' }, 'RATE_LIMIT_RSVP_LINK'],
  ];
  for (const [label, change, setting] of cases) {
    // With every domain on the web application's own writer, the engine's file is judged alone.
    const result = preflight({ web: web({ BACKEND_VIEWS: 'next', GUEST_PASS_SECRET: undefined }), engine: engine(change) });
    assert.ok(refused(result.findings).includes(setting), `${label} → ${setting}: ${JSON.stringify(result.findings)}`);
    assert.equal(result.ok, false, label);
  }
});

test('C0 preflight: the boundaries the engine accepts are accepted', () => {
  const accepted: [string, Settings][] = [
    ['a secret of exactly the minimum', { INTERNAL_API_SECRET: 'x'.repeat(MIN_SECRET_BYTES) }],
    ['POSTGRES_URL in place of DATABASE_URL', { DATABASE_URL: undefined, POSTGRES_URL: DATABASE }],
    ['no owner tokens at all', { OWNER_TOKEN_ISSUER: undefined, OWNER_TOKEN_JWKS_URL: undefined }],
    ['a rate limit as count and seconds', { RATE_LIMIT_WISH_IP: '60/600' }],
    ['a port', { PORT: '8080' }],
    ['loopback over IPv6', { BIND_ADDRESS: '::1' }],
    ['every interface, as a container needs', { BIND_ADDRESS: '0.0.0.0' }],
    ['no bind address at all', { BIND_ADDRESS: undefined }],
  ];
  for (const [label, change] of accepted) {
    const result = preflight({ web: web({ BACKEND_VIEWS: 'next', GUEST_PASS_SECRET: undefined }), engine: engine(change) });
    assert.deepEqual(refused(result.findings), [], label);
  }
});

test('C0 preflight: the jobs runner needs a database and one whole upload store', () => {
  const onlyNext = web({ BACKEND_VIEWS: 'next' });
  const s3 = { S3_BUCKET: 'fictional-media', S3_REGION: 'auto', S3_ACCESS_KEY_ID: 'fictional-id', S3_SECRET_ACCESS_KEY: 'fictional-secret' };
  const webOnS3 = web({ BACKEND_VIEWS: 'next', STORAGE_LOCAL_DISK_IN_PRODUCTION: undefined, UPLOAD_ROOT: undefined, ...s3 });

  assert.ok(refused(preflight({ web: onlyNext, engine: engine(), runner: engine({ UPLOAD_ROOT: undefined }) }).findings).includes('UPLOAD_ROOT'));
  assert.ok(
    refused(preflight({ web: webOnS3, engine: engine(), runner: engine({ UPLOAD_ROOT: undefined, ...s3, S3_REGION: undefined }) }).findings).includes('S3_REGION'),
  );
  assert.deepEqual(refused(preflight({ web: webOnS3, engine: engine(), runner: engine({ UPLOAD_ROOT: undefined, ...s3 }) }).findings), []);
  // The runner reads the engine's file unless it is given its own.
  assert.ok(refused(preflight({ web: onlyNext, engine: engine({ UPLOAD_ROOT: undefined }) }).findings).includes('UPLOAD_ROOT'));
});

test('C0 preflight: the web application refuses an unknown writer, a missing store and a moved domain with no engine', () => {
  const cases: [string, Settings, string][] = [
    ['a writer that is neither next nor rust', { BACKEND_VIEWS: 'Rust' }, 'BACKEND_VIEWS'],
    ['no database', { POSTGRES_URL: undefined }, 'POSTGRES_URL'],
    ['no upload store', { STORAGE_LOCAL_DISK_IN_PRODUCTION: undefined, UPLOAD_ROOT: undefined }, 'S3_BUCKET'],
    ['the local disk without its folder', { UPLOAD_ROOT: undefined }, 'UPLOAD_ROOT'],
    ['a folder without the written decision to use the disk', { STORAGE_LOCAL_DISK_IN_PRODUCTION: undefined }, 'STORAGE_LOCAL_DISK_IN_PRODUCTION'],
    ['a partial S3 set', { S3_BUCKET: 'fictional-media', S3_REGION: 'auto' }, 'S3_ACCESS_KEY_ID'],
    ['a moved domain with no engine address', { API_BASE_URL: undefined }, 'API_BASE_URL'],
    ['a moved domain with no service secret', { INTERNAL_API_SECRET: undefined }, 'INTERNAL_API_SECRET'],
    ['an engine address that is not an address', { API_BASE_URL: '127.0.0.1:8080' }, 'API_BASE_URL'],
  ];
  for (const [label, change, setting] of cases) {
    const result = preflight({ web: web(change), engine: engine() });
    assert.ok(refused(result.findings).includes(setting), `${label} → ${setting}: ${JSON.stringify(result.findings)}`);
  }
  // With every domain on its own writer the web application needs neither the address nor the secret.
  const alone = preflight({ web: web({ BACKEND_VIEWS: 'next', API_BASE_URL: undefined, INTERNAL_API_SECRET: undefined, GUEST_PASS_SECRET: undefined }), engine: engine() });
  assert.deepEqual(refused(alone.findings), []);
});

test('C0 preflight: the two files are read together, because each half is right alone and wrong as a pair', () => {
  const pair = (webChange: Settings, engineChange: Settings, runner?: Settings) =>
    refused(preflight({ web: web(webChange), engine: engine(engineChange), runner }).findings);

  // The address the web application calls and the port the engine listens on (8080 when PORT is unset).
  assert.ok(pair({ API_BASE_URL: 'http://127.0.0.1:8081' }, {}).includes('API_BASE_URL'), 'a port the engine does not listen on');
  assert.ok(pair({}, { PORT: '9090' }).includes('API_BASE_URL'), 'the engine listens on another port than the one called');
  assert.deepEqual(pair({ API_BASE_URL: 'http://localhost:9090' }, { PORT: '9090' }), [], 'the same port, under the other name of loopback');
  assert.deepEqual(pair({ API_BASE_URL: 'https://engine.example.invalid' }, {}), [], 'an address that is not this server is not compared');
  const unmoved = preflight({ web: web({ BACKEND_VIEWS: 'next', API_BASE_URL: 'http://127.0.0.1:8081' }), engine: engine() });
  assert.ok(warned(unmoved.findings).includes('API_BASE_URL'), 'with no domain moved it is a warning: nothing calls the engine yet');
  assert.equal(unmoved.ok, true);

  assert.ok(pair({}, { INTERNAL_API_SECRET: `${SECRET}-other` }).includes('INTERNAL_API_SECRET'), 'two different secrets');
  assert.deepEqual(pair({}, { INTERNAL_API_SECRET: `${SECRET}-new-one`, INTERNAL_API_SECRET_PREVIOUS: SECRET }), [], 'a rotation in progress');

  const noTokens = { OWNER_TOKEN_ISSUER: undefined, OWNER_TOKEN_JWKS_URL: undefined };
  assert.deepEqual(pair({ BACKEND_VIEWS: 'rust' }, noTokens), [], 'views need no owner token');
  for (const domain of ['RSVP', 'WISHES', 'ROSTER', 'CONTENT']) {
    assert.ok(pair({ [`BACKEND_${domain}`]: 'rust' }, noTokens).includes('OWNER_TOKEN_ISSUER'), `${domain} needs owner tokens`);
  }

  assert.ok(pair({ BACKEND_ROSTER: 'rust' }, { GUEST_PASS_SECRET: `${PASS_SECRET}-other` }).includes('GUEST_PASS_SECRET'), 'a pass signed with another secret');
  assert.ok(pair({ BACKEND_ROSTER: 'rust' }, { GUEST_PASS_SECRET: undefined }).includes('GUEST_PASS_SECRET'), 'a pass the engine cannot verify');

  assert.ok(pair({}, {}, engine({ UPLOAD_ROOT: '/srv/other-uploads' })).includes('UPLOAD_ROOT'), 'two different folders');
  const s3 = { S3_BUCKET: 'fictional-media', S3_REGION: 'auto', S3_ACCESS_KEY_ID: 'fictional-id', S3_SECRET_ACCESS_KEY: 'fictional-secret' };
  assert.ok(pair({}, {}, engine({ UPLOAD_ROOT: undefined, ...s3 })).includes('UPLOAD_ROOT'), 'the disk on one side, a bucket on the other');
  assert.ok(
    pair({ STORAGE_LOCAL_DISK_IN_PRODUCTION: undefined, UPLOAD_ROOT: undefined, ...s3 }, {}, engine({ UPLOAD_ROOT: undefined, ...s3, S3_BUCKET: 'another-bucket' })).includes('S3_BUCKET'),
    'two different buckets',
  );
});

test('C0 preflight: a warning names what will silently misbehave and never fails the check', () => {
  const noCountry = preflight({ web: web({ GEO_COUNTRY_HEADER: undefined }), engine: engine() });
  assert.ok(warned(noCountry.findings).includes('GEO_COUNTRY_HEADER'));
  assert.match(noCountry.findings.find((f) => f.setting === 'GEO_COUNTRY_HEADER')!.reason, /rupiah/);
  assert.equal(noCountry.ok, true);

  const noHops = preflight({ web: web({ TRUSTED_PROXY_HOPS: undefined }), engine: engine() });
  assert.ok(warned(noHops.findings).includes('TRUSTED_PROXY_HOPS'));
  assert.equal(noHops.ok, true);

  const settlement = preflight({ web: web({ BACKEND_PAYMENT: 'rust' }), engine: engine() });
  assert.match(settlement.findings.find((f) => f.setting === 'BACKEND_PAYMENT')!.reason, /invitesion-jobs\.timer/);
  assert.equal(settlement.ok, true);

  const otherDatabase = preflight({ web: web(), engine: engine({ DATABASE_URL: 'postgres://invitesion@127.0.0.1:5432/another' }) });
  assert.ok(warned(otherDatabase.findings).includes('DATABASE_URL'));

  const half = preflight({ web: web({ BACKEND_VIEWS: 'next' }), engine: engine({ INVITATION_RETENTION_DAYS_AFTER_EXPIRY: '30' }) });
  assert.ok(warned(half.findings).includes('INVITATION_DELETION_WINDOW_DAYS'));
});

test('C0 preflight: a domain moved before the step it waits for is named, in the order of the cutover', () => {
  const order = (change: Settings) => warned(preflight({ web: web({ BACKEND_VIEWS: 'next', ...change }), engine: engine() }).findings);

  // `phases.md`: C2 (replies and wishes) waits for C1 (views), C3 (the roster) for C2, C4 (content) for C3.
  assert.ok(order({ BACKEND_RSVP: 'rust' }).includes('BACKEND_RSVP'), 'replies before views');
  assert.ok(order({ BACKEND_VIEWS: 'rust', BACKEND_ROSTER: 'rust' }).includes('BACKEND_ROSTER'), 'the roster before replies and wishes');
  assert.ok(order({ BACKEND_VIEWS: 'rust', BACKEND_RSVP: 'rust', BACKEND_ROSTER: 'rust' }).includes('BACKEND_ROSTER'), 'the roster before wishes');
  assert.ok(order({ BACKEND_CONTENT: 'rust' }).includes('BACKEND_CONTENT'), 'content before everything');

  const inOrder: Settings[] = [
    { BACKEND_VIEWS: 'rust' },
    { BACKEND_VIEWS: 'rust', BACKEND_RSVP: 'rust' },
    { BACKEND_VIEWS: 'rust', BACKEND_RSVP: 'rust', BACKEND_WISHES: 'rust' },
    { BACKEND_VIEWS: 'rust', BACKEND_RSVP: 'rust', BACKEND_WISHES: 'rust', BACKEND_ROSTER: 'rust' },
    { BACKEND_VIEWS: 'rust', BACKEND_RSVP: 'rust', BACKEND_WISHES: 'rust', BACKEND_ROSTER: 'rust', BACKEND_CONTENT: 'rust' },
  ];
  for (const step of inOrder) assert.deepEqual(order(step).filter((name) => name.startsWith('BACKEND_')), [], JSON.stringify(step));

  // Settlement moves with Phase D, not after content: its place in the order is not this check's to say.
  assert.deepEqual(order({ BACKEND_PAYMENT: 'rust' }), ['BACKEND_PAYMENT']);
  // A warning, never a refusal: the order is the owner's to change (Q-O17).
  assert.equal(preflight({ web: web({ BACKEND_VIEWS: 'next', BACKEND_CONTENT: 'rust' }), engine: engine() }).ok, true);
  assert.match(
    preflight({ web: web({ BACKEND_VIEWS: 'next', BACKEND_RSVP: 'rust' }), engine: engine() }).findings.find((f) => f.setting === 'BACKEND_RSVP')!.reason,
    /BACKEND_VIEWS.*Q-O17/,
  );
});

test('C0 preflight: the engine answers where the web application calls it, and it is said when it answers everywhere (AR-58)', () => {
  const pair = (webChange: Settings, engineChange: Settings) => preflight({ web: web(webChange), engine: engine(engineChange) });
  const elsewhere = { API_BASE_URL: 'https://engine.example.invalid' };

  // Unset, the engine binds every interface. It works, and its port is then the firewall's alone to close.
  for (const open of [undefined, '0.0.0.0', '::', '10.0.0.5']) {
    const result = pair(elsewhere, { BIND_ADDRESS: open });
    assert.ok(warned(result.findings).includes('BIND_ADDRESS'), `${open} is said`);
    assert.equal(result.ok, true, `${open} is not refused`);
  }
  for (const closed of ['127.0.0.1', '::1']) {
    assert.ok(!warned(pair(elsewhere, { BIND_ADDRESS: closed }).findings).includes('BIND_ADDRESS'), closed);
  }

  // Loopback has two addresses and the engine binds one: the web application has to call the one that answers.
  const answers: [string, string | undefined, boolean][] = [
    ['http://127.0.0.1:8080', '127.0.0.1', true],
    ['http://127.0.0.1:8080', undefined, true],
    ['http://127.0.0.1:8080', '0.0.0.0', true],
    ['http://127.0.0.1:8080', '::', true],
    ['http://127.0.0.1:8080', '::1', false],
    ['http://127.0.0.1:8080', '10.0.0.5', false],
    ['http://[::1]:8080', '::1', true],
    ['http://[::1]:8080', '::', true],
    ['http://[::1]:8080', '127.0.0.1', false],
    ['http://[::1]:8080', undefined, false],
    ['http://localhost:8080', '127.0.0.1', true],
    ['http://localhost:8080', '::1', true],
    ['http://localhost:8080', undefined, true],
    ['http://localhost:8080', '10.0.0.5', false],
  ];
  for (const [called, bound, reached] of answers) {
    const result = pair({ API_BASE_URL: called }, { BIND_ADDRESS: bound });
    assert.equal(refused(result.findings).includes('BIND_ADDRESS'), !reached, `${called} with ${bound}: ${JSON.stringify(result.findings)}`);
  }

  // With no domain moved nothing calls the engine yet: a warning, as for the port.
  const unmoved = pair({ BACKEND_VIEWS: 'next' }, { BIND_ADDRESS: '::1' });
  assert.ok(warned(unmoved.findings).includes('BIND_ADDRESS'));
  assert.equal(unmoved.ok, true);
});

test('C0 preflight: behind a content network the count of proxies and the country header are read together (ADR-O29)', () => {
  const edge = (change: Settings) => preflight({ web: web(change), engine: engine() });

  // The network that names the country also stands in X-Forwarded-For, in front of Caddy: two proxies, not one.
  for (const hops of ['1', '0']) {
    const result = edge({ TRUSTED_PROXY_HOPS: hops });
    assert.deepEqual(warned(result.findings), ['TRUSTED_PROXY_HOPS'], hops);
    assert.match(result.findings.find((f) => f.setting === 'TRUSTED_PROXY_HOPS')!.reason, /Caddyfile\.behind-cdn/);
    assert.equal(result.ok, true);
  }
  assert.deepEqual(warned(edge({ TRUSTED_PROXY_HOPS: '2' }).findings), []);
  // Unset is said once, not twice.
  assert.deepEqual(warned(edge({ TRUSTED_PROXY_HOPS: undefined }).findings), ['TRUSTED_PROXY_HOPS']);
  // Caddy alone, with no network in front: one proxy is right, and only the missing country is said.
  assert.deepEqual(warned(edge({ GEO_COUNTRY_HEADER: undefined, TRUSTED_PROXY_HOPS: '1' }).findings), ['GEO_COUNTRY_HEADER']);

  // A name the web application cannot read as a header is believed for nothing, and nothing says so when it starts.
  const unreadable = edge({ GEO_COUNTRY_HEADER: 'CF IPCountry' });
  assert.ok(warned(unreadable.findings).includes('GEO_COUNTRY_HEADER'));
  assert.match(unreadable.findings.find((f) => f.setting === 'GEO_COUNTRY_HEADER')!.reason, /rupiah/);
  assert.equal(unreadable.ok, true);
  // The rule is the web application's own (`lib/geo/country.ts`), in a production process.
  assert.equal(trustedCountryHeader({ GEO_COUNTRY_HEADER: 'CF IPCountry', NODE_ENV: 'production' }), null);
  assert.equal(trustedCountryHeader({ GEO_COUNTRY_HEADER: 'CF-IPCountry', NODE_ENV: 'production' }), 'cf-ipcountry');
});

test('C0 preflight: the proxy file is read beside the country header, because a visitor must not write his own country', () => {
  const plain = readFileSync('deploy/caddy/Caddyfile', 'utf8');
  const network = readFileSync('deploy/caddy/Caddyfile.behind-cdn', 'utf8');
  // As shipped the file holds Cloudflare's published ranges (ADR-O30). `blank` is the same file with the documentation
  // addresses it held before the network was chosen, which belong to nobody.
  const list = /trusted_proxies static (.+)$/m.exec(network)![1];
  const entered = network;
  const blank = network.split(list).join('192.0.2.0/24 2001:db8::/32');
  assert.notEqual(list, '192.0.2.0/24 2001:db8::/32', 'the shipped file names a real network');
  const said = (proxy: string, change: Settings = {}) =>
    preflight({ web: web(change), engine: engine(), proxy }).findings.filter((f) => f.where === 'together');
  const reasons = (findings: Finding[]) => findings.map((f) => f.reason).join(' ');

  // The ranges entered and one header named in both files: nothing is said.
  assert.deepEqual(said(entered), []);
  // The plain file hands a visitor's own header on (seen with Caddy in the sandbox). With a header named, that is said.
  assert.match(reasons(said(plain)), /Caddyfile\.behind-cdn/);
  // With no header named nothing a visitor writes is believed, whichever file is installed.
  assert.deepEqual(said(plain, { GEO_COUNTRY_HEADER: undefined, TRUSTED_PROXY_HOPS: '1' }), []);
  // A file that still holds the documentation addresses believes nobody, so every visitor is quoted in rupiah.
  assert.match(reasons(said(blank)), /documentation addresses.*rupiah/);
  // Another header named than the one the file takes away.
  assert.match(reasons(said(entered, { GEO_COUNTRY_HEADER: 'x-country' })), /another header/);
  // The two lists are one list.
  assert.match(reasons(said(entered.replace(`trusted_proxies static ${list}`, 'trusted_proxies static 198.19.0.0/16'))), /two lists differ/);

  // Warnings all: the proxy file never fails the check, and a check that is given no proxy file says nothing of one.
  for (const proxy of [plain, network, entered]) assert.equal(preflight({ web: web(), engine: engine(), proxy }).ok, true);
  assert.deepEqual(preflight({ web: web(), engine: engine() }).findings, []);
});

test('C0 preflight: the command ends with 0, 1 or 2, and prints a setting and a reason and no value', () => {
  const folder = mkdtempSync(join(tmpdir(), 'c0-preflight-'));
  const file = (name: string, settings: Settings) => {
    const path = join(folder, name);
    const lines = Object.entries(settings).filter(([, text]) => text !== undefined).map(([key, text]) => `${key}=${text}`);
    writeFileSync(path, `# fictional settings\n${lines.join('\n')}\n`);
    return path;
  };
  // The same runner the unit suite uses, from the folder the suite runs in: no shell and no git.
  const run = (...args: string[]) => spawnSync(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'scripts/deploy/preflight.ts', ...args], { encoding: 'utf8' });

  const accepted = run('--web', file('web.env', web()), '--engine', file('engine.env', engine()));
  assert.equal(accepted.status, 0, accepted.stderr);
  assert.match(accepted.stdout, /preflight: accepted \(0 warning\(s\)\)/);

  const refusedRun = run(
    '--web',
    file('web-moved.env', web({ BACKEND_RSVP: 'rust' })),
    '--engine',
    file('engine-bare.env', engine({ OWNER_TOKEN_ISSUER: undefined, OWNER_TOKEN_JWKS_URL: undefined })),
  );
  assert.equal(refusedRun.status, 1, refusedRun.stderr);
  assert.match(refusedRun.stdout, /^REFUSE\s+together\s+OWNER_TOKEN_ISSUER: /m);
  assert.match(refusedRun.stdout, /preflight: REFUSED \(1 setting\(s\) to correct\)/);
  assert.doesNotMatch(refusedRun.stdout + refusedRun.stderr, new RegExp(`${SECRET}|${PASS_SECRET}`));

  // The installed proxy file is a third argument: read as text, a warning at most.
  const withProxy = run('--web', file('web.env', web()), '--engine', file('engine.env', engine()), '--proxy', 'deploy/caddy/Caddyfile');
  assert.equal(withProxy.status, 0, withProxy.stderr);
  assert.match(withProxy.stdout, /^WARN\s+together\s+GEO_COUNTRY_HEADER: /m);
  assert.equal(run('--web', file('web.env', web()), '--engine', file('engine.env', engine()), '--proxy', join(folder, 'absent.Caddyfile')).status, 2, 'a proxy file that cannot be read');

  assert.equal(run('--web', file('web.env', web())).status, 2, 'no engine file is named');
  assert.equal(run('--web', join(folder, 'absent.env'), '--engine', file('engine.env', engine())).status, 2, 'a file that cannot be read');
});

test('C0 preflight: a finding names a setting and a reason, and never a value', () => {
  const marker = 'never-printed-fictional-value-0123456789';
  const result = preflight({
    web: web({ INTERNAL_API_SECRET: `${marker}-web`, GUEST_PASS_SECRET: `${marker}-pass`, BACKEND_ROSTER: 'rust', POSTGRES_URL: `postgres://user:${marker}@127.0.0.1/db` }),
    engine: engine({ INTERNAL_API_SECRET: `${marker}-engine`, GUEST_PASS_SECRET: 'short', DATABASE_URL: `postgres://user:${marker}@127.0.0.1/other` }),
  });
  assert.equal(result.ok, false);
  assert.ok(result.findings.length >= 3);
  assert.doesNotMatch(JSON.stringify(result.findings), new RegExp(marker));
  for (const finding of result.findings) {
    assert.match(finding.setting, /^[A-Z][A-Z0-9_]+$/);
    assert.ok(['web', 'engine', 'runner', 'together'].includes(finding.where));
    assert.ok(finding.reason.length > 20);
  }
});

test('C0 preflight: a settings file is read the way systemd reads it', () => {
  const settings = parseEnvFile(
    ['# a comment', '', 'PORT=8080', 'export RUST_LOG=info,sqlx=warn', 'DATABASE_URL="postgres://u@h/db?sslmode=require"', "QUOTED='one two'", '# S3_BUCKET=commented-out', 'EMPTY=', '  SPACED = padded  ', 'not a setting'].join('\n'),
  );
  assert.deepEqual(settings, {
    PORT: '8080',
    RUST_LOG: 'info,sqlx=warn',
    DATABASE_URL: 'postgres://u@h/db?sslmode=require',
    QUOTED: 'one two',
    EMPTY: '',
    SPACED: 'padded',
  });
});

test('C0 preflight: its constants are the ones the engine, the storage rule and the settings template hold', () => {
  for (const file of ['services/api/src/service_auth.rs', 'services/api/src/roster/pass.rs']) {
    const declared = /pub const MIN_SECRET_BYTES: usize = (\d+);/.exec(readFileSync(file, 'utf8'));
    assert.equal(Number(declared?.[1]), MIN_SECRET_BYTES, file);
  }
  const required = /const REQUIRED = \[([^\]]+)\] as const;/.exec(readFileSync('lib/storage/config.ts', 'utf8'));
  assert.deepEqual(required?.[1].split(',').map((name) => name.trim().replace(/'/g, '')), [...S3_REQUIRED]);

  const template = readFileSync('.env.example', 'utf8');
  const domains = [...template.matchAll(/^#? ?BACKEND_([A-Z]+)=/gm)].map((match) => match[1]);
  assert.deepEqual([...new Set(domains)].sort(), [...BACKEND_DOMAINS].sort());
});

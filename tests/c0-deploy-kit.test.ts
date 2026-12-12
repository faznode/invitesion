// Phase C, step C0, the part that needs no server: the deployment kit under `deploy/`. Nothing here has been started
// on a server; these tests hold the kit to the code it deploys, so a file of the kit cannot name a binary, a setting
// or a port the repository does not have, and so the engine stays private behind the one public door.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { parseEnvFile, preflight, readProxyFile } from '../lib/deploy/preflight';

const read = (path: string) => readFileSync(path, 'utf8');
const unit = (name: string) => read(`deploy/systemd/${name}`);
const directive = (text: string, key: string) => [...text.matchAll(new RegExp(`^${key}=(.*)$`, 'gm'))].map((match) => match[1].trim());

/** Every setting a template names, set or commented out. */
const named = (template: string) => new Set([...template.matchAll(/^#? ?([A-Z][A-Z0-9_]+)=/gm)].map((match) => match[1]));

const KIT = [
  'deploy/README.md',
  'deploy/systemd/invitesion-api.service',
  'deploy/systemd/invitesion-jobs.service',
  'deploy/systemd/invitesion-jobs.timer',
  'deploy/systemd/invitesion-web.service',
  'deploy/caddy/Caddyfile',
  'deploy/caddy/Caddyfile.behind-cdn',
  'deploy/env/engine.env.example',
  'deploy/env/web.env.example',
  'scripts/deploy/preflight.ts',
  'docs/build/phase-c-readiness.md',
];

test('C0 kit: every file of the kit exists', () => {
  for (const file of KIT) assert.ok(existsSync(file), file);
});

test('C0 kit: the unit files start binaries the engine declares, from one settings file', () => {
  const declared = [...read('services/api/Cargo.toml').matchAll(/\[\[bin\]\]\s*\nname = "([^"]+)"/g)].map((match) => match[1]);
  for (const [file, binary] of [
    ['invitesion-api.service', 'invitesion-api'],
    ['invitesion-jobs.service', 'invitesion-jobs'],
  ]) {
    assert.ok(declared.includes(binary), `${binary} is declared in Cargo.toml`);
    const [start] = directive(unit(file), 'ExecStart');
    assert.equal(start.split('/').pop(), binary, `${file} starts ${binary} and passes it nothing`);
    assert.deepEqual(directive(unit(file), 'EnvironmentFile'), ['/etc/invitesion/engine.env'], file);
    assert.deepEqual(directive(unit(file), 'User'), ['invitesion'], file);
    assert.deepEqual(directive(unit(file), 'NoNewPrivileges'), ['true'], file);
  }
  assert.deepEqual(directive(unit('invitesion-api.service'), 'Restart'), ['on-failure']);
});

test('C0 kit: the jobs runner is scheduled, one pass a minute, and never left watching', () => {
  const service = unit('invitesion-jobs.service');
  assert.deepEqual(directive(service, 'Type'), ['oneshot']);
  // `--watch` is the container's loop; here the timer is the schedule, so a pass that fails is simply run again.
  assert.doesNotMatch(service, /--watch/);
  assert.doesNotMatch(service, /^\[Install\]/m);

  const timer = unit('invitesion-jobs.timer');
  assert.deepEqual(directive(timer, 'Unit'), ['invitesion-jobs.service']);
  assert.deepEqual(directive(timer, 'OnUnitActiveSec'), ['1min']);
  assert.equal(directive(timer, 'OnBootSec').length, 1);
  assert.deepEqual(directive(timer, 'WantedBy'), ['timers.target']);
});

test('C0 kit: the web application listens on loopback and the proxy is the one public door', () => {
  const web = unit('invitesion-web.service');
  const [start] = directive(web, 'ExecStart');
  assert.match(start, /node_modules\/\.bin\/next start --hostname 127\.0\.0\.1 --port 3000$/);
  assert.deepEqual(directive(web, 'EnvironmentFile'), ['/etc/invitesion/web.env']);
  assert.ok(directive(web, 'Environment').includes('NODE_ENV=production'));
  assert.match(read('package.json'), /"start": "next start"/);

  const proxy = read('deploy/caddy/Caddyfile');
  const targets = [...proxy.matchAll(/^\s*reverse_proxy\s+(\S+)/gm)].map((match) => match[1]);
  assert.deepEqual(targets, ['127.0.0.1:3000']);
  // The engine's port is named nowhere in the proxy: only the web application calls it.
  assert.doesNotMatch(proxy.replace(/^\s*#.*$/gm, ''), /8080/);
});

test('C0 kit: the engine binds the address its settings name, and the kit names loopback (AR-58)', () => {
  // AR-58, closed in code: the address is a setting. Its default stays every interface, so a container keeps working.
  const main = read('services/api/src/main.rs');
  assert.match(main, /TcpListener::bind\(\(config\.bind_address, config\.port\)\)/);
  assert.doesNotMatch(main, /"0\.0\.0\.0"/);
  assert.match(read('services/api/src/config.rs'), /non_empty\(env, "BIND_ADDRESS"\)/);

  // On the owner's one server only the web application calls the engine, on loopback: the template binds it there,
  // and the web application calls that same address.
  assert.equal(parseEnvFile(read('deploy/env/engine.env.example')).BIND_ADDRESS, '127.0.0.1');
  assert.match(parseEnvFile(read('deploy/env/web.env.example')).API_BASE_URL ?? '', /^http:\/\/127\.0\.0\.1:\d+$/);
  assert.doesNotMatch(unit('invitesion-api.service'), /listens on every interface/);

  // The firewall stays, as the second lock, and both documents say which lock is which.
  for (const file of ['deploy/README.md', 'docs/build/phase-c-readiness.md']) {
    assert.match(read(file), /AR-58/, file);
    assert.match(read(file), /BIND_ADDRESS/, file);
    assert.match(read(file), /ufw default deny incoming/, file);
  }
});

// Cloudflare's published address ranges as read on 2026-12-08 at 19:36:59 UTC (15 of IPv4, 7 of IPv6).
const CLOUDFLARE_RANGES_2026_12_08 = [
  '173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22', '141.101.64.0/18', '108.162.192.0/18',
  '190.93.240.0/20', '188.114.96.0/20', '197.234.240.0/22', '198.41.128.0/17', '162.158.0.0/15', '104.16.0.0/13',
  '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
  '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32', '2405:8100::/32', '2a06:98c0::/29', '2c0f:f248::/32',
];

test('C0 kit: behind a content network the proxy believes only that network, and takes the country header from anyone else', () => {
  // The owner's answer of 2026-12-08 (ADR-O29): a content network stands in front of the server. The country it names
  // chooses the currency (ADR-O26), so a visitor who reaches the server directly must not be able to write it.
  const code = read('deploy/caddy/Caddyfile.behind-cdn').replace(/^\s*#.*$/gm, '');

  // Still one target, and the engine is still named nowhere.
  assert.deepEqual([...code.matchAll(/^\s*reverse_proxy\s+(\S+)/gm)].map((match) => match[1]), ['127.0.0.1:3000']);
  assert.doesNotMatch(code, /8080/);

  // Read with the check's own reader, so this pin and the check cannot read the file two ways.
  const { believed, kept, removed } = readProxyFile(read('deploy/caddy/Caddyfile.behind-cdn'));

  // The addresses Caddy believes a forwarded address from, and the addresses whose country header is kept, are one list.
  assert.ok(believed && believed.length > 0, 'trusted_proxies names its ranges');
  assert.deepEqual(kept, believed);
  // The owner's answer of 2026-12-08 (ADR-O30): the network is Cloudflare. The list is the one Cloudflare publishes
  // (https://www.cloudflare.com/ips-v4 and https://www.cloudflare.com/ips-v6, read 2026-12-08 at 19:36:59 UTC; its API,
  // https://api.cloudflare.com/client/v4/ips, answered the same list). It is pinned whole: a range added to the file by
  // hand would let whoever sends from it choose a visitor's currency, and a range dropped would cost its visitors theirs.
  // When Cloudflare changes its list, the file and this pin change in one commit, from those two addresses.
  assert.deepEqual([...(believed ?? [])].sort(), [...CLOUDFLARE_RANGES_2026_12_08].sort());
  // No documentation address is left behind (RFC 5737, RFC 3849): one would be a range that belongs to nobody.
  for (const range of believed ?? []) assert.doesNotMatch(range, /^(192\.0\.2\.|198\.51\.100\.|203\.0\.113\.|2001:db8:)/, range);

  // The header taken away is the header the web template names: the two files cannot name two different ones.
  const named = /^# GEO_COUNTRY_HEADER=(\S+)$/m.exec(read('deploy/env/web.env.example'))?.[1].toLowerCase();
  assert.ok(removed && named, 'both files name a header');
  assert.equal(removed, named);
});

test('C0 kit: the engine template names every setting the engine and the runner read', () => {
  const template = named(read('deploy/env/engine.env.example'));

  // From the code: every upper-case literal of the two files that read the environment by name.
  const fromCode = new Set<string>();
  for (const file of ['services/api/src/config.rs', 'services/api/src/bin/jobs.rs']) {
    for (const match of read(file).matchAll(/"([A-Z][A-Z0-9_]{3,})"/g)) fromCode.add(match[1]);
  }
  assert.ok(fromCode.has('INTERNAL_API_SECRET') && fromCode.has('DATABASE_URL'), 'the scan reads the settings');
  for (const match of read('services/api/src/content/create.rs').matchAll(/std::env::var\("(FLAG_[A-Z_]+)"\)/g)) {
    fromCode.add(match[1]);
  }
  assert.ok(fromCode.has('FLAG_OCCASION_PROFILES'), 'creation reads a switch outside config.rs');
  for (const file of ['deploy/env/web.env.example', 'deploy/env/engine.env.example']) {
    assert.equal(parseEnvFile(read(file)).FLAG_OCCASION_PROFILES, 'off');
  }

  // From the engine's own table of settings (its README), first cell of each row.
  const section = /## Configuration\n([\s\S]*?)\n## /.exec(read('services/api/README.md'))?.[1] ?? '';
  const fromTable = new Set<string>();
  for (const row of section.split('\n').filter((line) => line.startsWith('| `'))) {
    for (const match of row.split('|')[1].matchAll(/`([A-Z][A-Z0-9_]+)`/g)) fromTable.add(match[1]);
  }
  assert.ok(fromTable.size >= 20, `the table was read (${fromTable.size} names)`);

  const missing = [...new Set([...fromCode, ...fromTable])].filter((name) => !template.has(name)).sort();
  assert.deepEqual(missing, []);
  for (const name of ['S3_BUCKET', 'S3_REGION', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY']) assert.ok(template.has(name), name);
});

test('C0 kit: the web template invents no setting, and both templates hold no secret and nothing after a value', () => {
  const known = named(read('.env.example'));
  const unknown = [...named(read('deploy/env/web.env.example'))].filter((name) => !known.has(name)).sort();
  assert.deepEqual(unknown, []);

  for (const file of ['deploy/env/engine.env.example', 'deploy/env/web.env.example']) {
    const settings = parseEnvFile(read(file));
    for (const [name, value] of Object.entries(settings)) {
      if (/SECRET|KEY|TOKEN|PASSWORD/.test(name)) assert.equal(value, '', `${file}: ${name} is left empty`);
      // systemd takes everything after `=` as the value, a trailing comment included.
      assert.doesNotMatch(value ?? '', /\s#/, `${file}: ${name} carries a comment after its value`);
    }
    assert.doesNotMatch(read(file), /:\/\/[^\s:@/]+:[^\s@/]+@/, `${file}: no address with a password`);
  }
});

test('C0 kit: the templates as shipped are refused for exactly their blanks, and accepted once those are filled', () => {
  const engine = parseEnvFile(read('deploy/env/engine.env.example'));
  const web = parseEnvFile(read('deploy/env/web.env.example'));

  const blank = preflight({ web, engine });
  assert.equal(blank.ok, false);
  const refused = [...new Set(blank.findings.filter((f) => f.level === 'refuse').map((f) => `${f.where}:${f.setting}`))].sort();
  assert.deepEqual(refused, ['engine:DATABASE_URL', 'engine:INTERNAL_API_SECRET', 'web:POSTGRES_URL']);

  const secret = 'fictional-service-secret-0123456789abcdef';
  const database = 'postgres://invitesion@127.0.0.1:5432/invitesion';
  const filled = preflight({
    web: { ...web, POSTGRES_URL: database, INTERNAL_API_SECRET: secret },
    engine: { ...engine, DATABASE_URL: database, INTERNAL_API_SECRET: secret },
  });
  assert.deepEqual(filled.findings.filter((f) => f.level === 'refuse'), []);
  assert.equal(filled.ok, true);
  // As shipped every domain stays on the web application's own writer: moving one is step C1 and later.
  for (const [name, value] of Object.entries(web)) if (name.startsWith('BACKEND_')) assert.equal(value, 'next', name);
  // One server, one disk: both sides name the same folder.
  assert.equal(web.UPLOAD_ROOT, engine.UPLOAD_ROOT);
  assert.equal(web.API_BASE_URL, `http://127.0.0.1:${engine.PORT}`);
});

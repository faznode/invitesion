// Phase C, step C0, the part that needs no server: the deployment kit under `deploy/`. Nothing here has been started
// on a server; these tests hold the kit to the code it deploys, so a file of the kit cannot name a binary, a setting
// or a port the repository does not have, and so the engine stays private behind the one public door.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { parseEnvFile, preflight } from '../lib/deploy/preflight';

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

test('C0 kit: the engine binds every interface today, so the kit says the firewall keeps it private', () => {
  // The finding this step registered (AR-58). When the engine gets a bind address this pin fails, and the kit's index,
  // the readiness document and this test are corrected together.
  assert.match(read('services/api/src/main.rs'), /TcpListener::bind\(\("0\.0\.0\.0", config\.port\)\)/);
  for (const file of ['deploy/README.md', 'docs/build/phase-c-readiness.md']) {
    assert.match(read(file), /AR-58/, file);
    assert.match(read(file), /ufw default deny incoming/, file);
  }
});

test('C0 kit: the engine template names every setting the engine and the runner read', () => {
  const template = named(read('deploy/env/engine.env.example'));

  // From the code: every upper-case literal of the two files that read the environment by name.
  const fromCode = new Set<string>();
  for (const file of ['services/api/src/config.rs', 'services/api/src/bin/jobs.rs']) {
    for (const match of read(file).matchAll(/"([A-Z][A-Z0-9_]{3,})"/g)) fromCode.add(match[1]);
  }
  assert.ok(fromCode.has('INTERNAL_API_SECRET') && fromCode.has('DATABASE_URL'), 'the scan reads the settings');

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

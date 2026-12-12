import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { solidPng } from '../tools/template-harness/files';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkSnapshot, digest, mediaDigests, schemaDigest, type Snapshot } from './dev/recovery-snapshot';
import { checkRestoredLinks, type RecoveryLink } from './dev/recovery-links';

// Never accept a database URL, upload path or dump from the caller. This is a fixture, not a production restore tool.
const audit = '097aa89e66553bff08d6e8c8b3b92070f451ea59';
const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pg = ['-w', '-h', '127.0.0.1', '-p', '5433', '-U', 'postgres'];
const baseEnv = { PATH: process.env.PATH, HOME: process.env.HOME, TZ: 'UTC', PGCONNECT_TIMEOUT: '5', PGTZ: 'UTC' };

function run(tool: string, args: string[], options: { cwd?: string; db?: string; input?: string | Buffer } = {}) {
  const result = spawnSync(tool, args, {
    cwd: options.cwd ?? project, input: options.input, maxBuffer: 32 * 1024 * 1024, timeout: 60_000,
    env: { ...baseEnv, NODE_ENV: 'test', ...(options.db ? { POSTGRES_URL: databaseUrl(options.db) } : {}) },
  });
  if (result.error || result.status !== 0) {
    const diagnostic = result.stderr?.toString().match(/(?:ERROR:|FATAL:|error:|Error:).*/)?.[0]?.split(':')[0];
    const operation = tool === 'pnpm' ? (args[0] === 'exec' ? args[2] : args[0]) : tool;
    throw new Error(`${operation} failed (${result.error?.name ?? result.status}${diagnostic ? `, ${diagnostic}` : ''})`);
  }
  return result.stdout;
}

function databaseUrl(db: string) {
  return `postgres://postgres@127.0.0.1:5433/${db}`;
}

function query(db: string, input: string) {
  return run('psql', [...pg, '-XAtq', '-v', 'ON_ERROR_STOP=1', '-d', db], { input }).toString().trim();
}

function inventory(db: string, root: string, legacyColumns = false) {
  const snapshot: Snapshot = {
    schema: schemaDigest(run('pg_dump', [...pg, '--schema-only', db]).toString()),
    tables: {}, sequences: {}, uploads: mediaDigests(root),
  };
  // The local fixture is small. Sorting the JSON rows retains duplicate rows, embedded newlines and nulls.
  if (legacyColumns && query(db, `SELECT
    EXISTS (SELECT 1 FROM orders WHERE provider_request_id IS NOT NULL OR provider_transaction_id IS NOT NULL OR provider_checkout_url IS NOT NULL)
    OR EXISTS (SELECT 1 FROM invitations WHERE occasion_id IS NOT NULL)
    OR EXISTS (SELECT 1 FROM guests WHERE rsvp_waiting IS NOT NULL)`) !== 'f') throw new Error('A new column changed an existing record');
  const lines = query(db, String.raw`
    SELECT CASE WHEN c.relkind = 'S' THEN format(
      'SELECT json_build_array(''sequence'', %L, last_value::text, is_called) FROM %I.%I',
      n.nspname || '.' || c.relname, n.nspname, c.relname)
    ELSE format(
      'SELECT json_build_array(''table'', %L, coalesce(json_agg((to_jsonb(t) - %L::text[])::text), ''[]''::json)) FROM %I.%I t',
      n.nspname || '.' || c.relname,
      CASE WHEN ${legacyColumns ? 'TRUE' : 'FALSE'} AND n.nspname='public' THEN CASE c.relname
        WHEN 'orders' THEN '{provider_request_id,provider_transaction_id,provider_checkout_url}'
        WHEN 'invitations' THEN '{occasion_id}' WHEN 'guests' THEN '{rsvp_waiting}' ELSE '{}' END ELSE '{}' END,
      n.nspname, c.relname) END
    FROM pg_class c INNER JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname IN ('public','drizzle') AND c.relkind IN ('r','S') ORDER BY 1
    \gexec
  `);
  let rows = 0;
  for (const line of lines.split('\n')) {
    const [type, table, value, called] = JSON.parse(line);
    if (type === 'sequence') {
      snapshot.sequences[table] = `${value},${called}`;
      continue;
    }
    const data: string[] = value;
    rows += data.length;
    snapshot.tables[table] = digest(JSON.stringify(data.sort()));
  }
  return { snapshot, rows };
}

function verifyUpgrade(before: Snapshot, after: Snapshot) {
  for (const [name, expected] of Object.entries(before.tables)) {
    if (name !== 'drizzle.__drizzle_migrations' && after.tables[name] !== expected) throw new Error('A pre-upgrade row changed');
  }
  for (const [name, state] of Object.entries(before.sequences)) {
    if (name.startsWith('public.') && after.sequences[name] !== state) throw new Error('An existing sequence changed');
  }
  if (after.tables['public.site_announcements'] !== digest('[]')) throw new Error('Expected a new, empty announcements table');
}

function seedFiles(db: string, root: string): RecoveryLink[] {
  // Never pass an empty or reduced drill just because both sides of the comparison lost the same case.
  const covered = query(db, `SELECT
      count(*) = 10 AND count(DISTINCT (t.category, i.expires_at < now())) = 10
      AND bool_and(t.category IN ('wedding','aqiqah-khitanan','holiday-gathering','tahlilan','syukuran'))
      AND bool_and(i.status = 'PUBLISHED' AND i.expires_at IS NOT NULL)
      AND bool_and(i.config #>> '{gift,accounts,0,number}' IS NOT DISTINCT FROM '0000000000')
      AND bool_and(i.config #> '{gift,personalOnly}' IS NULL)
      AND bool_and(EXISTS (SELECT 1 FROM guests g WHERE g.invitation_id=i.id AND g.link_token IS NULL AND g.slug='legacy'))
      AND bool_and(EXISTS (SELECT 1 FROM invitation_versions v WHERE v.invitation_id=i.id AND NOT v.is_live AND NOT (v.config ? 'theme')))
      AND bool_and(EXISTS (SELECT 1 FROM invitation_versions v WHERE v.invitation_id=i.id AND v.is_live AND v.config=i.config))
      AND (SELECT count(*) FROM orders WHERE status='PAID') = 5
      AND (SELECT count(*) FROM orders WHERE status='PENDING') = 5
    FROM invitations i JOIN templates t ON t.id=i.template_id`);
  if (covered !== 't') throw new Error('Missing legacy invitation, link, version, gift or order coverage');
  const links: RecoveryLink[] = JSON.parse(query(db, `SELECT json_agg(json_build_object(
      'slug', i.slug, 'token', g.link_token, 'expired', i.expires_at < now(), 'photo', m.url))
    FROM invitations i JOIN guests g ON g.invitation_id = i.id AND g.link_token IS NOT NULL
    JOIN media_assets m ON m.invitation_id = i.id`));
  if (links.length !== 10 || links.filter((l) => l.expired).length !== 5) throw new Error('Incomplete active and expired fixture');
  for (const { photo } of links) {
    if (!/^\/media\/\d+\/[0-9a-f]{24}\.png$/.test(photo)) throw new Error('Unexpected fixture media key');
    const key = photo.slice('/media/'.length);
    for (const folder of [root, join(root, 'protected')]) {
      mkdirSync(dirname(join(folder, key)), { recursive: true });
      const [red, green, blue] = randomBytes(3);
      writeFileSync(join(folder, key), solidPng(16, 16, [red, green, blue]));
    }
  }
  return links;
}

async function rehearse(http: boolean) {
  const dir = mkdtempSync(join(tmpdir(), 'invitesion-restore-'));
  const created: string[] = [];
  function fresh() {
    const name = `invitesion_ci_restore_${randomBytes(8).toString('hex')}`;
    run('createdb', [...pg, '-T', 'template0', name]);
    created.push(name);
    return name;
  }
  const source = join(dir, 'original');
  const destination = join(dir, 'restored');
  try {
    const historical = run('git', ['archive', audit, 'lib/db/migrations', 'drizzle.config.ts']);
    run('tar', ['-xf', '-', '-C', dir], { input: historical });
    symlinkSync(join(project, 'node_modules'), join(dir, 'node_modules'), 'dir');
    const db = fresh();
    run(join(project, 'node_modules/.bin/drizzle-kit'), ['migrate'], { cwd: dir, db });
    if (query(db, 'SELECT count(*) FROM drizzle.__drizzle_migrations') !== '32') throw new Error('Expected the audited 32 migrations');
    run('pnpm', ['db:seed:templates'], { db });
    query(db, readFileSync(join(project, 'scripts/dev/recovery-fixtures.sql'), 'utf8'));
    const links = seedFiles(db, source);
    const before = inventory(db, source);
    console.log(`F.13 fixture: 32 migrations, ${Object.keys(before.snapshot.tables).length} tables, ${before.rows} rows, ${Object.keys(before.snapshot.sequences).length} sequences, ${Object.keys(before.snapshot.uploads).length} files.`);
    const target = fresh();
    mkdirSync(destination);
    const start = performance.now();
    const dump = run('pg_dump', [...pg, '-Fc', db]);
    const files = run('tar', ['-cf', '-', '-C', source, '.']);
    const saved = performance.now();
    run('pg_restore', [...pg, '--single-transaction', '--exit-on-error', '-d', target], { input: dump });
    run('tar', ['-xf', '-', '-C', destination], { input: files });
    const restored = performance.now();
    checkSnapshot(before.snapshot, inventory(target, destination).snapshot);
    console.log(`F.13 local: backup ${Math.round(saved - start)} ms, restore ${Math.round(restored - saved)} ms. Schema, rows, sequences and upload bytes match.`);
    const migration = performance.now();
    run('pnpm', ['db:migrate'], { db: target });
    const elapsed = Math.round(performance.now() - migration);
    const applied = query(target, 'SELECT count(*) FROM drizzle.__drizzle_migrations');
    if (applied !== '36') throw new Error('Review new migrations before extending the 0031 to 0035 rehearsal');
    verifyUpgrade(before.snapshot, inventory(target, destination, true).snapshot);
    console.log(`F.8 / F.14 local: 0032–0035 in ${elapsed} ms; old values, old public sequences and new nulls checked.`);
    const current = inventory(target, destination);
    run('pnpm', ['db:migrate'], { db: target });
    checkSnapshot(current.snapshot, inventory(target, destination).snapshot);
    console.log(`Repeat migration unchanged: ${Object.keys(current.snapshot.tables).length} tables, ${current.rows} rows and ${Object.keys(current.snapshot.sequences).length} sequences.`);
    if (http) {
      for (const mode of ['on', 'off'] as const) await checkRestoredLinks(databaseUrl(target), destination, links, mode);
    } else console.log('HTTP checks not requested. Run --http from the disposable measurement build for the link walk.');
    for (const check of ['verify-payment', 'verify-view-dedupe']) {
      run('pnpm', ['exec', 'tsx', `scripts/${check}.ts`], { db: target });
      console.log(`Restored database: ${check} exit 0.`);
    }
  } finally {
    let failed = false;
    for (const db of created.reverse()) {
      try { run('dropdb', [...pg, db]); } catch { failed = true; }
    }
    rmSync(dir, { recursive: true, force: true });
    if (failed) throw new Error('A disposable recovery database could not be removed');
  }
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2).join(' ');
  if (!['--local-fixtures', '--local-fixtures --http'].includes(args) || process.env.NODE_ENV === 'production') {
    console.error('Local only: pnpm exec tsx scripts/verify-existing-data.ts --local-fixtures [--http]');
    process.exitCode = 2;
  } else {
    rehearse(args.endsWith('--http')).catch((error) => {
      console.error('Local recovery failed:', error.message);
      process.exitCode = 1;
    });
  }
}

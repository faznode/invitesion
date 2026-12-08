/**
 * Phase C, step C0, the part that needs no server: what a server's settings would do, read before anything starts.
 *
 * The engine (`services/api/src/config.rs`), the jobs runner (`services/api/src/bin/jobs.rs`) and the web application
 * (`lib/storage/config.ts`, the `BACKEND_<DOMAIN>` switches) each refuse a wrong configuration when they start. That
 * is the right place for the refusal and the wrong moment to learn of it: on a server it is a failed unit in the
 * middle of a cutover. And some mistakes refuse nothing, because each file is right alone and wrong as a pair: two
 * service secrets that differ, a runner that looks for uploads in another folder than the one the web application
 * writes to. This module repeats those rules as pure functions over the two settings files, so `scripts/deploy/
 * preflight.ts` can say all of it at once.
 *
 * It decides nothing new. Each rule is one the code or the engine's README already states, and
 * `tests/c0-deploy-preflight.test.ts` pins the constants to their sources. A finding names a setting and a reason and
 * never a value: the files hold secrets.
 */

export type Settings = Record<string, string | undefined>;
export type Where = 'web' | 'engine' | 'runner' | 'together';
export type Finding = { level: 'refuse' | 'warn'; where: Where; setting: string; reason: string };
export type PreflightInput = { web: Settings; engine: Settings; runner?: Settings };

/** `MIN_SECRET_BYTES` of `services/api/src/service_auth.rs` and of `services/api/src/roster/pass.rs`. */
export const MIN_SECRET_BYTES = 32;
/** The domains a `BACKEND_<DOMAIN>` switch moves to the engine, in the order of the cutover (`phases.md`, C1 to C5). */
export const BACKEND_DOMAINS = ['VIEWS', 'RSVP', 'WISHES', 'ROSTER', 'CONTENT', 'PAYMENT'] as const;
/** `REQUIRED` of `lib/storage/config.ts`: all four together, or none. */
export const S3_REQUIRED = ['S3_BUCKET', 'S3_REGION', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY'] as const;

/**
 * The order of the cutover (`docs/build/phases.md`, C1 to C4): views, then replies and wishes together, then the
 * roster, then content; each step waits for the checks of the one before. Settlement (C5) moves with Phase D and has
 * no place in this order.
 */
const CUTOVER_ORDER: readonly (readonly string[])[] = [['VIEWS'], ['RSVP', 'WISHES'], ['ROSTER'], ['CONTENT']];

/** The domains whose host operations carry an owner token, which the engine verifies with `OWNER_TOKEN_*`. */
const OWNER_TOKEN_DOMAINS = ['RSVP', 'WISHES', 'ROSTER', 'CONTENT'] as const;
const RATE_LIMITS = [
  'RATE_LIMIT_RSVP_LINK',
  'RATE_LIMIT_RSVP_IP',
  'RATE_LIMIT_WISH_LINK',
  'RATE_LIMIT_WISH_IP',
  'RATE_LIMIT_REGISTRATION_LINK',
  'RATE_LIMIT_REGISTRATION_IP',
] as const;

const value = (settings: Settings, name: string): string | null => {
  const raw = settings[name]?.trim();
  return raw ? raw : null;
};
const bytes = (text: string) => Buffer.byteLength(text, 'utf8');
const isCount = (text: string) => /^\d+$/.test(text);
const databaseOf = (settings: Settings) => value(settings, 'DATABASE_URL') ?? value(settings, 'POSTGRES_URL');

/**
 * Reads a settings file the way systemd's `EnvironmentFile=` and a shell both accept: one `NAME=value` per line, a
 * comment on a line of its own, an optional `export`, optional quotes around the whole value. A commented-out
 * assignment is not a setting.
 */
export function parseEnvFile(text: string): Settings {
  const settings: Settings = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (!match) continue;
    let text = match[2].trim();
    const quoted = text.length >= 2 && ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'")));
    if (quoted) text = text.slice(1, -1);
    settings[match[1]] = text;
  }
  return settings;
}

type Store = { kind: 'bucket'; bucket: string } | { kind: 'disk'; root: string } | { kind: 'none' } | { kind: 'partial'; missing: string[] };

/** Which upload store a settings file names: the four S3 settings win over a folder, as in both storage modules. */
function storeOf(settings: Settings): Store {
  const present = S3_REQUIRED.filter((name) => value(settings, name) !== null);
  if (present.length === S3_REQUIRED.length) return { kind: 'bucket', bucket: value(settings, 'S3_BUCKET')! };
  if (present.length > 0) return { kind: 'partial', missing: S3_REQUIRED.filter((name) => !present.includes(name)) };
  const root = value(settings, 'UPLOAD_ROOT');
  return root ? { kind: 'disk', root } : { kind: 'none' };
}

function checkEngine(engine: Settings): Finding[] {
  const found: Finding[] = [];
  const refuse = (setting: string, reason: string) => found.push({ level: 'refuse', where: 'engine', setting, reason });

  if (!databaseOf(engine)) refuse('DATABASE_URL', 'The engine needs DATABASE_URL (or POSTGRES_URL): it ends at once without the application database.');

  const secret = value(engine, 'INTERNAL_API_SECRET');
  if (!secret) refuse('INTERNAL_API_SECRET', 'The engine needs the service secret: every signed request is checked with it.');
  else if (bytes(secret) < MIN_SECRET_BYTES) refuse('INTERNAL_API_SECRET', `The service secret is shorter than ${MIN_SECRET_BYTES} bytes; the engine refuses a weak secret.`);
  const previous = value(engine, 'INTERNAL_API_SECRET_PREVIOUS');
  if (previous && bytes(previous) < MIN_SECRET_BYTES) {
    refuse('INTERNAL_API_SECRET_PREVIOUS', `The previous service secret is shorter than ${MIN_SECRET_BYTES} bytes; the engine refuses a weak secret.`);
  }

  const issuer = value(engine, 'OWNER_TOKEN_ISSUER');
  const keys = value(engine, 'OWNER_TOKEN_JWKS_URL');
  if (issuer && !keys) refuse('OWNER_TOKEN_JWKS_URL', 'OWNER_TOKEN_ISSUER is set without OWNER_TOKEN_JWKS_URL: the two are set together or not at all.');
  if (keys && !issuer) refuse('OWNER_TOKEN_ISSUER', 'OWNER_TOKEN_JWKS_URL is set without OWNER_TOKEN_ISSUER: the two are set together or not at all.');

  const pass = value(engine, 'GUEST_PASS_SECRET');
  if (pass && bytes(pass) < MIN_SECRET_BYTES) refuse('GUEST_PASS_SECRET', `The guest pass secret is shorter than ${MIN_SECRET_BYTES} bytes; the engine refuses a weak secret.`);
  if (value(engine, 'GUEST_PASS_SECRET_PREVIOUS') && !pass) {
    refuse('GUEST_PASS_SECRET_PREVIOUS', 'A previous guest pass secret needs a current one: GUEST_PASS_SECRET is not set.');
  }

  const port = value(engine, 'PORT');
  if (port && !(isCount(port) && Number(port) <= 65535)) refuse('PORT', 'PORT is not a port number; the engine cannot parse it.');
  const cache = value(engine, 'DATABASE_STATEMENT_CACHE');
  if (cache && !isCount(cache)) refuse('DATABASE_STATEMENT_CACHE', 'DATABASE_STATEMENT_CACHE is not a number; the engine cannot parse it.');
  for (const name of RATE_LIMITS) {
    const limit = value(engine, name);
    if (limit && !/^\d+\/\d+$/.test(limit)) refuse(name, 'A rate limit is written as <count>/<seconds>; the engine cannot parse this one.');
  }
  return found;
}

/** `own` is false when the runner reads the engine's file, so a missing database is said once, by the engine. */
function checkRunner(runner: Settings, own: boolean): Finding[] {
  const found: Finding[] = [];
  const refuse = (setting: string, reason: string) => found.push({ level: 'refuse', where: 'runner', setting, reason });

  if (own && !databaseOf(runner)) refuse('DATABASE_URL', 'The jobs runner needs DATABASE_URL (or POSTGRES_URL): it ends with code 2 without it.');
  const store = storeOf(runner);
  if (store.kind === 'none') refuse('UPLOAD_ROOT', 'The jobs runner needs the upload store: UPLOAD_ROOT, or the four S3 settings together. Without one it makes no image variant and purges nothing.');
  if (store.kind === 'partial') {
    for (const name of store.missing) refuse(name, 'The S3 settings are set together or not at all: this one is missing beside the others.');
  }
  if (value(runner, 'INVITATION_RETENTION_DAYS_AFTER_EXPIRY') && !value(runner, 'INVITATION_DELETION_WINDOW_DAYS')) {
    found.push({
      level: 'warn',
      where: 'runner',
      setting: 'INVITATION_DELETION_WINDOW_DAYS',
      reason: 'The retention sweep does nothing until both durations are set; only the days after expiry are. Neither has an approved value yet.',
    });
  }
  return found;
}

function checkWeb(web: Settings): Finding[] {
  const found: Finding[] = [];
  const refuse = (setting: string, reason: string) => found.push({ level: 'refuse', where: 'web', setting, reason });
  const warn = (setting: string, reason: string) => found.push({ level: 'warn', where: 'web', setting, reason });

  if (!value(web, 'POSTGRES_URL')) refuse('POSTGRES_URL', 'The web application needs POSTGRES_URL: every page that reads the database fails without it.');

  const moved: string[] = [];
  for (const domain of BACKEND_DOMAINS) {
    const writer = value(web, `BACKEND_${domain}`);
    if (writer === 'rust') moved.push(domain);
    else if (writer !== null && writer !== 'next') refuse(`BACKEND_${domain}`, 'A writer is exactly "next" or "rust"; there is no fallback between them.');
  }

  CUTOVER_ORDER.forEach((step, at) => {
    const waiting = CUTOVER_ORDER.slice(0, at).flat().filter((domain) => !moved.includes(domain));
    if (waiting.length === 0) return;
    for (const domain of step.filter((name) => moved.includes(name))) {
      warn(
        `BACKEND_${domain}`,
        `Moved before ${waiting.map((name) => `BACKEND_${name}`).join(' and ')}. The cutover moves views, then replies and wishes, then the roster, then content, each after the checks of the one before; the order is the owner\u2019s to change (Q-O17).`,
      );
    }
  });

  const store = storeOf({ ...web, UPLOAD_ROOT: undefined });
  const root = value(web, 'UPLOAD_ROOT');
  const disk = value(web, 'STORAGE_LOCAL_DISK_IN_PRODUCTION') === '1';
  if (store.kind === 'partial') {
    for (const name of store.missing) refuse(name, 'The S3 settings are set together or not at all: this one is missing beside the others.');
  } else if (store.kind === 'none') {
    if (disk && !root) refuse('UPLOAD_ROOT', 'STORAGE_LOCAL_DISK_IN_PRODUCTION=1 needs an explicit UPLOAD_ROOT: the folder where a production process keeps uploads.');
    else if (!disk && root) refuse('STORAGE_LOCAL_DISK_IN_PRODUCTION', 'A production process does not fall back to the local disk: with UPLOAD_ROOT and no S3 settings it refuses to start unless STORAGE_LOCAL_DISK_IN_PRODUCTION=1 says the disk stays.');
    else if (!disk) refuse('S3_BUCKET', 'A production process without an upload store refuses to start: set the four S3 settings, or STORAGE_LOCAL_DISK_IN_PRODUCTION=1 with UPLOAD_ROOT on one server whose disk stays.');
  }

  const address = value(web, 'API_BASE_URL');
  if (address) {
    let parsed: URL | null = null;
    try {
      parsed = new URL(address);
    } catch {
      parsed = null;
    }
    if (!parsed || (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')) refuse('API_BASE_URL', 'API_BASE_URL is not an http or https address; the web application cannot call the engine with it.');
  }
  if (moved.length > 0) {
    if (!address) refuse('API_BASE_URL', 'A domain is moved to the engine and the engine has no address: every write of that domain would fail.');
    const secret = value(web, 'INTERNAL_API_SECRET');
    if (!secret) refuse('INTERNAL_API_SECRET', 'A domain is moved to the engine and the web application has no service secret to sign its requests with.');
    else if (bytes(secret) < MIN_SECRET_BYTES) refuse('INTERNAL_API_SECRET', `The service secret is shorter than ${MIN_SECRET_BYTES} bytes; the engine refuses it.`);
  }
  if (moved.includes('PAYMENT')) {
    warn('BACKEND_PAYMENT', 'Settlement by the engine writes an outbox row that only the jobs runner delivers: invitesion-jobs.timer must be enabled, or a paid order gets no receipt.');
  }

  if (!value(web, 'VERCEL') && !value(web, 'GEO_COUNTRY_HEADER')) {
    warn('GEO_COUNTRY_HEADER', 'No header names the visitor\u2019s country on this host, so every visitor is quoted in rupiah. Name the header the edge in front of the server sets, or accept rupiah for everyone.');
  }
  if (!value(web, 'TRUSTED_PROXY_HOPS')) {
    warn('TRUSTED_PROXY_HOPS', 'Unset, one proxy is assumed. Count every proxy that appends to X-Forwarded-For; with a wrong count the per-address limit reads a proxy\u2019s address as every guest\u2019s.');
  }
  return found;
}

function checkTogether(web: Settings, engine: Settings, runner: Settings): Finding[] {
  const found: Finding[] = [];
  const refuse = (setting: string, reason: string) => found.push({ level: 'refuse', where: 'together', setting, reason });
  const moved = BACKEND_DOMAINS.filter((domain) => value(web, `BACKEND_${domain}`) === 'rust');

  if (moved.length > 0) {
    const signing = value(web, 'INTERNAL_API_SECRET');
    const accepted = [value(engine, 'INTERNAL_API_SECRET'), value(engine, 'INTERNAL_API_SECRET_PREVIOUS')];
    if (signing && accepted[0] && !accepted.includes(signing)) {
      refuse('INTERNAL_API_SECRET', 'The web application signs with a secret the engine does not accept: the two files hold different values, so every moved write would be refused.');
    }
    const needsTokens = moved.filter((domain) => (OWNER_TOKEN_DOMAINS as readonly string[]).includes(domain));
    if (needsTokens.length > 0 && !(value(engine, 'OWNER_TOKEN_ISSUER') && value(engine, 'OWNER_TOKEN_JWKS_URL'))) {
      refuse('OWNER_TOKEN_ISSUER', 'A moved domain carries the host\u2019s token and the engine has no OWNER_TOKEN_ISSUER and OWNER_TOKEN_JWKS_URL: its host operations would answer 503.');
    }
  }

  const signingPass = value(web, 'GUEST_PASS_SECRET');
  if (moved.includes('ROSTER') && signingPass) {
    const verifying = [value(engine, 'GUEST_PASS_SECRET'), value(engine, 'GUEST_PASS_SECRET_PREVIOUS')];
    if (!verifying.includes(signingPass)) {
      refuse('GUEST_PASS_SECRET', 'The web application signs guest passes with a secret the engine does not hold: no pass would scan at the check-in desk.');
    }
  }

  // The address the web application calls, and the port the engine listens on (`PORT`, 8080 when unset). Compared
  // only where the address names this server: elsewhere a proxy may stand between the two.
  const address = value(web, 'API_BASE_URL');
  const listening = value(engine, 'PORT') ?? '8080';
  if (address && isCount(listening)) {
    let called: URL | null = null;
    try {
      called = new URL(address);
    } catch {
      called = null;
    }
    const web_protocol = called !== null && (called.protocol === 'http:' || called.protocol === 'https:');
    if (called && web_protocol && ['127.0.0.1', 'localhost', '[::1]'].includes(called.hostname)) {
      const port = called.port || (called.protocol === 'https:' ? '443' : '80');
      if (Number(port) !== Number(listening)) {
        found.push({
          level: moved.length > 0 ? 'refuse' : 'warn',
          where: 'together',
          setting: 'API_BASE_URL',
          reason: 'The web application calls the engine on a port of this server that the engine does not listen on (PORT in the engine\u2019s file, 8080 when unset): every moved write would fail.',
        });
      }
    }
  }

  const written = storeOf(value(web, 'STORAGE_LOCAL_DISK_IN_PRODUCTION') === '1' || S3_REQUIRED.some((name) => value(web, name)) ? web : { ...web, UPLOAD_ROOT: undefined });
  const read = storeOf(runner);
  if (written.kind === 'bucket' && read.kind === 'bucket' && written.bucket !== read.bucket) {
    refuse('S3_BUCKET', 'The web application and the jobs runner name two different buckets: the runner would never find an upload.');
  } else if (written.kind === 'disk' && read.kind === 'disk' && written.root !== read.root) {
    refuse('UPLOAD_ROOT', 'The web application and the jobs runner name two different folders: the runner would never find an upload.');
  } else if ((written.kind === 'disk' && read.kind === 'bucket') || (written.kind === 'bucket' && read.kind === 'disk')) {
    refuse('UPLOAD_ROOT', 'One side keeps uploads on the disk and the other in a bucket: the runner would never find an upload.');
  }

  const names = [databaseOf(web), databaseOf(engine)].map((address) => {
    try {
      return address ? new URL(address).pathname : null;
    } catch {
      return null;
    }
  });
  if (names[0] && names[1] && names[0] !== names[1]) {
    found.push({ level: 'warn', where: 'together', setting: 'DATABASE_URL', reason: 'The web application and the engine name two different databases. They share one: check both addresses.' });
  }
  return found;
}

/** Every finding for the pair of files. `ok` is false when anything would refuse to start or to work. */
export function preflight({ web, engine, runner }: PreflightInput): { ok: boolean; findings: Finding[] } {
  const findings = [...checkWeb(web), ...checkEngine(engine), ...checkRunner(runner ?? engine, runner !== undefined), ...checkTogether(web, engine, runner ?? engine)];
  return { ok: findings.every((finding) => finding.level !== 'refuse'), findings };
}

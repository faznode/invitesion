/**
 * B-035 end to end: the editor's save (`app/api/invitations/[id]/detail`, GET and PATCH, the routes the editor calls)
 * through both content writers, against a running Rust API and a scratch database, through the typed client and the
 * service signature. Only Next.js's request primitives and Clerk's session are stubbed; invitations are made by the
 * product's `createInvitation`, so every save starts from creation's version 1.
 *
 *   POSTGRES_URL=… API_BASE_URL=http://127.0.0.1:8090 INTERNAL_API_SECRET=… OWNER_TOKEN_JWKS_PORT=8091 \
 *     OWNER_TOKEN_ISSUER=https://clerk.invitesion.test OWNER_TOKEN_AUTHORIZED_PARTIES=http://127.0.0.1:3100 \
 *     npx tsx scripts/verify-content-api.ts
 *
 * It proves, through each writer: a save stores the config and the next version, and the editor's reload reads both back;
 * two saves from one version store one and refuse the other with the stored version; a stale edit writes nothing; a
 * protected image of another invitation is refused; B-036: a switch to a Standard catalog theme is stored with the
 * content kept and `invitations.template_id` untouched, a Premium one is refused on a Standard invitation and stored,
 * with its own palette, once a Premium order is paid; another customer, an administrator and a signed-out request are
 * refused; a page loaded before B-035 (no version sent) still saves.
 *
 * The design lock (owner brief 2026-12-02, ADR-O16; `lib/invitation/design-lock.ts`): the family, its section order,
 * its font pairing and the palette are the template's design. A save that changes one of them is refused with 422
 * DESIGN_LOCKED naming the paths, before either writer, before the writers' own theme rules and before B-041's
 * entitlement check, and writes nothing; content inside the theme (the cover's headline) saves, an echo of the stored
 * design passes, a choice a save leaves out is kept, and an unchanged retired value does not block a content save. Until
 * 2026-12-02 this script expected G-041's layout choices and a paid Premium palette to be stored by a save; those
 * expectations are retired with the lock (docs/build/verification-register.md, AUD-25). A config-only restore keeps
 * every event id and the guests' RSVP rows.
 *
 * G-046 through the restore route: an older version is stored as one new live version and undone by restoring the
 * version it replaced; only the config and its version rows change; a stale page, the current, an unknown or malformed
 * version, flag off, another customer, an administrator, a signed-out request, an unreadable version and another
 * invitation's protected image (D-040) write nothing; an older version with another look is restored as content only,
 * so its Premium palette reaches no row (`keepStoredDesign`); a repeated number restores its latest row; the history
 * pages through every version once.
 *
 * LK-20 (step B.6), asserted: below the route the shared write path refuses a changed locked path for every caller
 * (`saveInvitationContent`), and each writer refuses it when asked directly with a prepared config (the engine through
 * `POST /v1/invitations/{invitation}/content`, the TypeScript writer through `writeContentNext`); nothing is stored. The
 * line per writer reads CLOSED and is a check.
 * Across
 * writers: the same answers and the same stored rows. For the Rust writer: a lost answer is retried under its key and
 * replayed, written once and never reported as a conflict; two lost answers report "unconfirmed" and the next save from
 * the old version meets the conflict. Exactly one writer per call: with the API down under `rust` nothing is written,
 * and `next` never calls it; flipping the flag back and forth keeps one version sequence. Fixture rows are fictional,
 * tagged per run and removed.
 */
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import Module from 'node:module';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { JWK } from 'jose';

const session = { clerkUserId: null as string | null, token: null as string | null };
const stubs: Record<string, unknown> = {
  'server-only': {},
  'next/navigation': { redirect: (url: string) => { throw new Error(`redirect ${url}`); }, notFound: () => { throw new Error('notFound'); } },
  'next/cache': { revalidatePath: () => {}, revalidateTag: () => {} },
  'next/headers': { headers: async () => new Headers(), cookies: async () => ({ get: () => undefined, getAll: () => [] }) },
  '@clerk/nextjs/server': { auth: async () => ({ userId: session.clerkUserId, getToken: async () => session.token }), currentUser: async () => null },
};
const load = (Module as unknown as { _load: (r: string, ...rest: unknown[]) => unknown })._load;
(Module as unknown as { _load: unknown })._load = function (this: unknown, request: string, ...rest: unknown[]) {
  if (Object.hasOwn(stubs, request)) return stubs[request];
  return load.call(this, request, ...rest);
};

const env = process.env;
function need(name: string): string {
  const value = env[name]?.trim();
  if (!value) throw new Error(`${name} must be set (see the header of this script)`);
  return value;
}
const API = need('API_BASE_URL');
const SECRET = need('INTERNAL_API_SECRET');
const JWKS_PORT = Number(need('OWNER_TOKEN_JWKS_PORT'));
const ISSUER = need('OWNER_TOKEN_ISSUER');
const AZP = need('OWNER_TOKEN_AUTHORIZED_PARTIES').split(',')[0].trim();
const HEX = '0123456789abcdef01234567';

let failures = 0;
let passes = 0;
/** Writers that still store a changed locked path below the route (LK-20): reported at the end, never a failure here. */
function check(label: string, ok: boolean, detail = '') {
  if (ok) passes++;
  else failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? ` (${detail})` : ''}`);
}
function sorted(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sorted);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, sorted(v)]));
  return value;
}
const same = (a: unknown, b: unknown) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));

const servers: http.Server[] = [];
async function listen(handler: http.RequestListener, port = 0): Promise<string> {
  const server = http.createServer(handler);
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(port, '127.0.0.1', resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}
async function bodyOf(req: http.IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString('utf8');
}
const FORWARDED = ['content-type', 'accept', 'x-invitesion-signature', 'idempotency-key', 'authorization', 'x-request-id'];
type Seen = { key?: string; status: number; replayed: string | null };
/** Forwards to the real API; `forward-drop` lets the API commit, then cuts the connection before the answer. */
function proxy(plan: Array<'forward' | 'forward-drop'>) {
  const seen: Seen[] = [];
  const handler: http.RequestListener = async (req, res) => {
    const body = await bodyOf(req);
    const step = plan.shift() ?? 'forward';
    const headers: Record<string, string> = {};
    for (const name of FORWARDED) if (typeof req.headers[name] === 'string') headers[name] = req.headers[name] as string;
    const upstream = await fetch(`${API}${req.url}`, { method: req.method, headers, body: req.method === 'POST' ? body : undefined });
    const text = await upstream.text();
    seen.push({ key: headers['idempotency-key'], status: upstream.status, replayed: upstream.headers.get('idempotent-replayed') });
    if (step === 'forward-drop') {
      req.socket.destroy();
      return;
    }
    res.writeHead(upstream.status, { 'content-type': upstream.headers.get('content-type') ?? 'application/json' });
    res.end(text);
  };
  return { seen, handler };
}

type Backend = 'next' | 'rust';

async function main() {
  const { client: sql } = await import('../lib/db/drizzle');
  const route = await import('../app/api/invitations/[id]/detail/route');
  const restoreRoute = await import('../app/api/invitations/[id]/versions/[versionNo]/restore/route');
  const { loadVersionHistory, saveInvitationContent } = await import('../lib/invitation/content');
  const { writeContentNext } = await import('../lib/invitation/content-next');
  const { writeContentThroughApi } = await import('../lib/invitation/content-api');
  const { ownerSessionToken } = await import('../lib/auth/clerk-user');
  const { createInvitation } = await import('../lib/invitation/create');
  const { invitationTemplates } = await import('../lib/invitation/templates');
  const { isExcludedCategory } = await import('../lib/catalog/discovery');
  const excludedTheme = invitationTemplates.find((template) => template.tier === 'free' && isExcludedCategory(template.category));
  if (!excludedTheme) throw new Error('the catalog holds no free theme of an excluded category; step B.3 has nothing to check');
  const jose = await import('jose');

  const tag = randomUUID().replaceAll('-', '').slice(0, 12);
  const created = { users: [] as number[], invitations: [] as number[], orders: [] as number[] };

  async function user(name: string, role: 'CUSTOMER' | 'ADMIN') {
    const clerk = `user_contentapi_${name}_${tag}`;
    const [row] = await sql`insert into users (email, clerk_user_id, role) values (${`content-api-${name}-${tag}@example.invalid`}, ${clerk}, ${role}) returning id`;
    created.users.push(row.id);
    return { id: row.id as number, clerk };
  }
  async function invitation(owner: number, name: string, eventType: 'wedding' | 'birthday' | 'tasyakuran' = 'wedding') {
    const made = await createInvitation({ userId: owner, eventType, title: `content api ${name} ${tag}` });
    created.invitations.push(made.id);
    return made.id;
  }
  /** What both writers must store alike: the config, and every version's number, live flag and config. */
  async function state(id: number) {
    const [row] = await sql`select config from invitations where id = ${id}`;
    const versions = await sql`select version_no, is_live, config from invitation_versions where invitation_id = ${id} order by version_no, id`;
    return {
      config: row.config as unknown,
      versions: versions.map((v) => [v.version_no as number, v.is_live as boolean]),
      live: versions.filter((v) => v.is_live).map((v) => v.config as unknown),
    };
  }
  type State = Awaited<ReturnType<typeof state>>;
  const coherent = (s: State) => s.live.length === 1 && same(s.live[0], s.config);

  // Owner tokens: RS256 keys served as the API's JWKS, from the key file the other acceptance scripts share for this API
  // instance (named by a hash of its secret): the API refetches its JWKS for an unknown `kid` at most once per 30 s.
  const keyFile = join(tmpdir(), `invitesion-rsvp-acceptance-${createHash('sha256').update(SECRET).digest('hex').slice(0, 16)}.json`);
  const stored = existsSync(keyFile) ? (JSON.parse(readFileSync(keyFile, 'utf8')) as { kid: string; privateJwk: JsonWebKey; publicJwk: JsonWebKey }) : null;
  const kid = stored?.kid ?? `content-api-${tag}`;
  let privateKey: CryptoKey;
  let publicJwk: JsonWebKey;
  if (stored) {
    privateKey = (await jose.importJWK(stored.privateJwk as JWK, 'RS256')) as CryptoKey;
    publicJwk = stored.publicJwk;
  } else {
    const pair = await jose.generateKeyPair('RS256', { extractable: true });
    privateKey = pair.privateKey;
    publicJwk = await jose.exportJWK(pair.publicKey);
    writeFileSync(keyFile, JSON.stringify({ kid, privateJwk: await jose.exportJWK(pair.privateKey), publicJwk }), { mode: 0o600 });
  }
  const jwks = JSON.stringify({ keys: [{ ...publicJwk, kid, alg: 'RS256', use: 'sig' }] });
  await listen((req, res) => {
    if (req.url === '/.well-known/jwks.json') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(jwks);
    } else {
      res.writeHead(404);
      res.end();
    }
  }, JWKS_PORT);
  const tokenFor = (sub: string) =>
    new jose.SignJWT({ azp: AZP, sid: `sess_${tag}` })
      .setProtectedHeader({ alg: 'RS256', kid })
      .setIssuer(ISSUER)
      .setSubject(sub)
      .setIssuedAt()
      .setExpirationTime(Math.floor(Date.now() / 1000) + 120)
      .sign(privateKey);
  async function signIn(who: { clerk: string } | null) {
    session.clerkUserId = who?.clerk ?? null;
    session.token = who ? await tokenFor(who.clerk) : null;
  }

  type Answer = { status: number; body: any };
  async function call(backend: Backend, method: 'GET' | 'PATCH', id: number, body?: unknown, apiBase = API): Promise<Answer> {
    env.BACKEND_CONTENT = backend;
    env.API_BASE_URL = apiBase;
    try {
      const request = new Request(`http://app.test/api/invitations/${id}/detail`, method === 'PATCH'
        ? { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }
        : { method });
      const response = await (method === 'GET' ? route.GET : route.PATCH)(request, { params: Promise.resolve({ id: String(id) }) });
      const text = await response.text();
      return { status: response.status, body: text ? JSON.parse(text) : null };
    } finally {
      delete env.BACKEND_CONTENT;
      env.API_BASE_URL = API;
    }
  }
  /** An answer without what differs by construction between two fixtures: ids inside messages. */
  const answerOf = (a: Answer) => JSON.stringify(sorted({ status: a.status, body: a.body })).replace(/\/media\/protected\/\d+\//g, '/media/protected/<id>/');

  const owner = await user('owner', 'CUSTOMER');
  const other = await user('other', 'CUSTOMER');
  const admin = await user('admin', 'ADMIN');

  try {
    const results: Record<Backend, { answers: string[]; states: State[] }> = { next: { answers: [], states: [] }, rust: { answers: [], states: [] } };
    for (const backend of ['next', 'rust'] as const) {
      const record = (a: Answer) => (results[backend].answers.push(answerOf(a)), a);
      await signIn(owner);
      const id = await invitation(owner.id, `flow-${backend}`);

      const loaded = record(await call(backend, 'GET', id));
      check(`${backend}: the editor loads creation's config with version 1`, loaded.status === 200 && loaded.body.version === 1);
      const quote = { enabled: true, text: 'Two hearts, one path.', author: 'Budi & Sari' };
      const saved = record(await call(backend, 'PATCH', id, { quote, expectedVersion: 1 }));
      const reload = record(await call(backend, 'GET', id));
      const afterSave = await state(id);
      results[backend].states.push(afterSave);
      check(`${backend}: a save stores the next version and the reload reads it back`,
        saved.status === 200 && saved.body.version === 2 && reload.body.version === 2 && same(reload.body.data.quote, quote) && same(afterSave.versions, [[1, false], [2, true]]) && coherent(afterSave),
        `${saved.status} v${saved.body?.version}`);

      const tabA = { quote: { ...quote, text: 'Tab A' }, expectedVersion: 2 };
      const tabB = { quote: { ...quote, text: 'Tab B' }, expectedVersion: 2 };
      const [a, b] = await Promise.all([call(backend, 'PATCH', id, tabA), call(backend, 'PATCH', id, tabB)]);
      const afterRace = await state(id);
      const winner = a.status === 200 ? tabA : tabB;
      const loser = a.status === 200 ? b : a;
      check(`${backend}: two saves from one version store exactly one, whole, and refuse the other with the stored version`,
        [a.status, b.status].sort().join() === '200,409' && loser.body?.error?.code === 'VERSION_CONFLICT' && loser.body.error.details.currentVersion === 3
          && same((afterRace.config as any).quote, winner.quote) && same(afterRace.versions, [[1, false], [2, false], [3, true]]) && coherent(afterRace),
        `${a.status}/${b.status}`);
      record({ status: loser.status, body: loser.body });
      results[backend].states.push({ ...afterRace, config: { ...(afterRace.config as object), quote: 'winner' }, live: [] });

      const stale = record(await call(backend, 'PATCH', id, { quote: { ...quote, text: 'Basi' }, expectedVersion: 2 }));
      check(`${backend}: a stale edit is refused and writes nothing`, stale.status === 409 && stale.body.error.details.currentVersion === 3 && same(await state(id), afterRace));

      const legacy = record(await call(backend, 'PATCH', id, { quote: { ...quote, text: 'No version' } }));
      check(`${backend}: a page loaded before B-035 still saves`, legacy.status === 200 && legacy.body.version === 4);

      const invalid = record(await call(backend, 'PATCH', id, { quote: { enabled: 'ya' }, expectedVersion: 4 }));
      check(`${backend}: an invalid section is refused before any writer`, invalid.status === 422 && (await state(id)).versions.length === 4);

      // The palette is the template's design (ADR-O16): sent alone it is a design change, refused by the lock before
      // either writer and before B-041's entitlement check, so a Premium palette cannot reach a Standard invitation here.
      const premium = record(await call(backend, 'PATCH', id, { theme: { paletteId: 'midnight' }, expectedVersion: 4 }));
      check(`${backend}: a Premium palette sent alone is refused by the design lock, before the entitlement check, and writes nothing (ADR-O16, B-041)`,
        premium.status === 422 && premium.body.error.code === 'DESIGN_LOCKED' && same(premium.body.error.details, { paths: ['theme.paletteId'] }) && (await state(id)).versions.length === 4,
        `${premium.status} ${premium.body?.error?.code}`);

      // B-036 (D-054): catalog ids (103 Sage Garden is free; 102 Rose Gold Romance is premium on a Standard palette).
      const switched = record(await call(backend, 'PATCH', id, { theme: { design: 'Sage Garden' }, expectedVersion: 4 }));
      const afterSwitch = await state(id);
      const [purchased] = await sql`select template_id from invitations where id = ${id}`;
      const switchedConfig = afterSwitch.config as { theme?: { templateId?: number; paletteId?: string }; quote?: { text?: string } };
      check(`${backend}: a switch to a Standard catalog theme is stored, the content kept and the purchased theme untouched (B-036)`,
        switched.status === 200 && switched.body.version === 5 && switchedConfig.theme?.templateId === 103 && switchedConfig.theme?.paletteId === 'sage'
          && switchedConfig.quote?.text === 'No version' && purchased.template_id === null && coherent(afterSwitch)
          && switched.body.data.theme.design === 'Sage Garden' && !('templateId' in switched.body.data.theme),
        `${switched.status} v${switched.body?.version}`);
      const privateSwitch = record(await call(backend, 'PATCH', id, { theme: { design: 'Rose Gold Romance' }, expectedVersion: 5 }));
      check(`${backend}: a public-name switch cannot buy a premium design or expose the private identifier`,
        privateSwitch.status === 403 && privateSwitch.body.error.code === 'THEME_NOT_ENTITLED' && !privateSwitch.body.error.details && same(await state(id), afterSwitch));
      const upgrade = record(await call(backend, 'PATCH', id, { theme: { templateId: 102, paletteId: 'rose-gold' }, expectedVersion: 5 }));
      check(`${backend}: a Premium catalog theme on a Standard invitation needs an upgrade and writes nothing (B-036)`,
        upgrade.status === 403 && upgrade.body.error.code === 'THEME_NOT_ENTITLED' && same(upgrade.body.error.details, [{ path: 'theme.templateId', reason: 'premium-template' }]) && (await state(id)).versions.length === 5);
      // Step B.3 (LK-03; ADR-O22): a theme of an excluded category, with its own palette, is refused as excluded.
      const toExcluded = record(await call(backend, 'PATCH', id, { theme: { templateId: excludedTheme.id, paletteId: excludedTheme.paletteId }, expectedVersion: 5 }));
      const afterExcluded = await state(id);
      check(`${backend}: a switch to a theme of an excluded category is refused as excluded and writes nothing (B.3)`,
        toExcluded.status === 403 && toExcluded.body.error.code === 'THEME_NOT_ENTITLED' && same(toExcluded.body.error.details, [{ path: 'theme.templateId', reason: 'excluded-template' }])
          && afterExcluded.versions.length === 5 && (afterExcluded.config as { theme?: { templateId?: number } }).theme?.templateId === 103,
        `${toExcluded.status} ${toExcluded.body?.error?.code} ${JSON.stringify(toExcluded.body?.error?.details)}`);

      const birthday = await invitation(owner.id, `birthday-${backend}`, 'birthday');
      const foreign = record(await call(backend, 'PATCH', birthday, { birthdayPerson: { photoUrl: `/media/protected/${id}/${HEX}.png` }, expectedVersion: 1 }));
      const own = record(await call(backend, 'PATCH', birthday, { birthdayPerson: { photoUrl: `/media/protected/${birthday}/${HEX}.png` }, expectedVersion: 1 }));
      check(`${backend}: another invitation's protected photo is refused, this invitation's is stored (D-040)`,
        foreign.status === 400 && foreign.body.error.code === 'INVALID_MEDIA' && own.status === 200 && own.body.version === 2);

      // An event ends after it starts (`schedule-rules.ts`), through the editor's real save: the selected writer refuses
      // with 422 INVALID_SCHEDULE naming the end's path and writes nothing; the corrected schedule is stored.
      const scheduled = await invitation(owner.id, `schedule-${backend}`);
      const partyStart = '2026-06-01T10:00:00+07:00';
      const beforeSchedule = await state(scheduled);
      // The event names its own id: a new event without one gets a random id, and the two writers' answers are compared.
      const party = (endAt: string) => ({ events: [{ id: 'party', title: 'Party', startAt: partyStart, endAt }], expectedVersion: 1 });
      const endsEarly = record(await call(backend, 'PATCH', scheduled, party('2026-06-01T09:00:00+07:00')));
      const afterEndsEarly = await state(scheduled);
      const endsLater = record(await call(backend, 'PATCH', scheduled, party('2026-06-01T12:00:00+07:00')));
      check(`${backend}: an event that ends before it starts is refused and writes nothing; the corrected schedule is stored`,
        endsEarly.status === 422 && endsEarly.body.error.code === 'INVALID_SCHEDULE' && same(endsEarly.body.error.details, { paths: ['events.0.endAt'] })
          && same(afterEndsEarly, beforeSchedule) && endsLater.status === 200 && endsLater.body.version === 2,
        `${endsEarly.status} ${endsEarly.body?.error?.code} ${JSON.stringify(endsEarly.body?.error?.details)}, then ${endsLater.status} v${endsLater.body?.version}`);

      // AR-89 and AR-90 (D-157): an event id and a question id are the host's own words, and both patterns allow
      // `__proto__` and `constructor`. Through the editor's real save the selected writer stores each id as the host
      // sent it, in the order sent, and the editor loads the same ids back: no id is dropped, renamed or merged.
      const ownWords = await invitation(owner.id, `own-words-${backend}`);
      const ownWordIds = ['__proto__', 'constructor'];
      const ownWordsSaved = record(await call(backend, 'PATCH', ownWords, {
        events: [
          { id: '__proto__', title: 'Party', startAt: partyStart, endAt: '2026-06-01T12:00:00+07:00' },
          { id: 'constructor', title: 'Dinner', startAt: '2026-06-01T18:00:00+07:00', endAt: '2026-06-01T20:00:00+07:00' },
        ],
        registrationForm: {
          enabled: true,
          customQuestions: [
            { id: '__proto__', label: 'Menu choice', type: 'text', required: false },
            { id: 'constructor', label: 'Song request', type: 'text', required: false },
          ],
        },
        expectedVersion: 1,
      }));
      const ownWordsLoaded = record(await call(backend, 'GET', ownWords));
      const afterOwnWords = await state(ownWords);
      const idsOf = (list: unknown) => (Array.isArray(list) ? list.map((entry) => (entry as { id?: unknown }).id) : null);
      const storedOwnWords = afterOwnWords.config as { events?: unknown; registrationForm?: { customQuestions?: unknown } };
      check(`${backend}: AR-89, AR-90 an event and a question named \`__proto__\` and \`constructor\` are stored as sent and loaded back by the editor's save`,
        ownWordsSaved.status === 200 && ownWordsSaved.body.version === 2 && coherent(afterOwnWords)
          && same(idsOf(storedOwnWords.events), ownWordIds) && same(idsOf(storedOwnWords.registrationForm?.customQuestions), ownWordIds)
          && same(idsOf(ownWordsLoaded.body?.data?.events), ownWordIds) && same(idsOf(ownWordsLoaded.body?.data?.registrationForm?.customQuestions), ownWordIds),
        `${ownWordsSaved.status} v${ownWordsSaved.body?.version} stored events ${JSON.stringify(idsOf(storedOwnWords.events))} questions ${JSON.stringify(idsOf(storedOwnWords.registrationForm?.customQuestions))}, `
          + `loaded events ${JSON.stringify(idsOf(ownWordsLoaded.body?.data?.events))} questions ${JSON.stringify(idsOf(ownWordsLoaded.body?.data?.registrationForm?.customQuestions))}`);

      // Step E.4, slice 3, part 3: the trace of an event's seats through the editor's real save. The engine's content
      // rules name no field of an event, so this is what proves the selected writer stores `capacity` and `whenFull` as
      // the schema validated them, hands them back to the editor, refuses what the schema refuses with nothing written,
      // and lifts the limit when a save sends the event without them (an event is replaced whole, not merged).
      const openParty = { id: 'party', title: 'Party', startAt: partyStart, endAt: '2026-06-01T12:00:00+07:00' };
      const seatedParty = { ...openParty, capacity: 40, whenFull: 'queue' };
      const eventsOf = (s: State) => (s.config as { events?: Array<Record<string, unknown>> }).events ?? [];
      const seatsSaved = record(await call(backend, 'PATCH', scheduled, { events: [seatedParty], expectedVersion: 2 }));
      const seatsLoaded = record(await call(backend, 'GET', scheduled));
      const afterSeats = await state(scheduled);
      const noSeats = record(await call(backend, 'PATCH', scheduled, { events: [{ ...seatedParty, capacity: 0 }], expectedVersion: 3 }));
      const noRule = record(await call(backend, 'PATCH', scheduled, { events: [{ ...seatedParty, whenFull: 'overbook' }], expectedVersion: 3 }));
      const afterRefused = await state(scheduled);
      const lifted = record(await call(backend, 'PATCH', scheduled, { events: [openParty], expectedVersion: 3 }));
      const afterLifted = await state(scheduled);
      const loadedParty = seatsLoaded.body?.data?.events?.[0];
      check(`${backend}: E.4 an event's seats and its full-event rule are stored as sent and loaded back; no seats and an unknown rule are refused with nothing written; a save without them lifts the limit`,
        seatsSaved.status === 200 && seatsSaved.body.version === 3 && coherent(afterSeats)
          && eventsOf(afterSeats)[0]?.capacity === 40 && eventsOf(afterSeats)[0]?.whenFull === 'queue'
          && loadedParty?.capacity === 40 && loadedParty?.whenFull === 'queue'
          && noSeats.status === 422 && noRule.status === 422 && same(afterRefused, afterSeats)
          && lifted.status === 200 && lifted.body.version === 4 && coherent(afterLifted)
          && eventsOf(afterLifted).length === 1 && !('capacity' in eventsOf(afterLifted)[0]) && !('whenFull' in eventsOf(afterLifted)[0]),
        `saved ${seatsSaved.status} v${seatsSaved.body?.version}, stored ${JSON.stringify(eventsOf(afterSeats)[0])}, loaded ${loadedParty?.capacity}/${loadedParty?.whenFull}, refused ${noSeats.status}/${noRule.status}, lifted ${lifted.status} ${JSON.stringify(eventsOf(afterLifted)[0])}`);

      // Step E.4, slice 5 (D-139; the owner's answer to Q-O28, which replaces D-137's point 5): a capacity edit seats the
      // waiting parties that fit. Two parties wait for the event (three seats and one). Through the editor's real save
      // the host retypes the seat number to 25: the content writer stores the schedule and writes no guest, and the pass
      // after the save seats both parties whole, with their sizes. Every later edit (the list turned off, the number
      // emptied, typed again, lowered below the seats held, the event removed) leaves them seated: no edit unseats.
      const limitedAgain = record(await call(backend, 'PATCH', scheduled, { events: [seatedParty], expectedVersion: 4 }));
      const waitingOf = (party: number, joinedAt: string) => ({ joinedAt, events: [{ id: 'party', party }] });
      const queuedParties = [waitingOf(3, '2026-12-10T08:00:00.000Z'), waitingOf(1, '2026-12-10T08:05:00.000Z')];
      const queuedIds: number[] = [];
      for (const [i, waiting] of queuedParties.entries()) {
        const [row] = await sql`insert into guests (invitation_id, name, slug, rsvp_status, rsvp_waiting)
          values (${scheduled}, ${`Waiting party ${i + 1} (fictional)`}, ${`waiting-party-${i}-${backend}-${tag}`}, 'PENDING', ${JSON.stringify(waiting)}::text::jsonb) returning id`;
        queuedIds.push(row.id);
      }
      const queuedRows = async () => (await sql`select to_jsonb(g) as stored from guests g where g.id = any(${queuedIds}::int[]) order by g.id`).map((row) => row.stored);
      const queuedBefore = await queuedRows();
      const capacityEdits: Array<[string, Array<Record<string, unknown>>]> = [
        ['the number retyped', [{ ...seatedParty, capacity: 25 }]],
        ['the waiting list turned off', [{ ...openParty, capacity: 25 }]],
        ['the number emptied', [openParty]],
        ['a number typed again, with the waiting list', [{ ...openParty, capacity: 3, whenFull: 'queue' }]],
        ['a smaller number than the seats already asked for', [{ ...openParty, capacity: 1, whenFull: 'queue' }]],
        ['the event removed from the list', [{ id: 'other', title: 'Other', startAt: partyStart, endAt: '2026-06-01T12:00:00+07:00' }]],
      ];
      const editOutcomes: string[] = [];
      let editVersion = 5;
      for (const [what, events] of capacityEdits) {
        const saved = record(await call(backend, 'PATCH', scheduled, { events, expectedVersion: editVersion }));
        const standing = (await queuedRows()).map((row) => `${row.rsvp_status} ${row.attending_count} ${row.rsvp_waiting === null ? 'seated' : 'waits'}`).join(', ');
        editOutcomes.push(`${what}: ${saved.status} v${saved.body?.version} [${standing}]`);
        if (saved.status === 200) editVersion += 1;
      }
      check(`${backend}: E.4 (D-139) a raised limit seats both waiting parties whole in the pass after the save, and no later edit unseats them: turned off, emptied, typed again, lowered and the event removed`,
        limitedAgain.status === 200 && queuedBefore.length === 2
          && same(queuedBefore.map((row) => row.rsvp_waiting), queuedParties) && queuedBefore.every((row) => row.rsvp_status === 'PENDING' && row.attending_count === null)
          && editVersion === 5 + capacityEdits.length && editOutcomes.every((line) => line.endsWith('[CONFIRMED 3 seated, CONFIRMED 1 seated]')),
        editOutcomes.join('; '));

      // Step E.4, slice 5, item 5 (D-141; closes AR-80): the same pass through the engine. Under `BACKEND_RSVP=rust` the
      // facade sends the pass to the API whichever writer stored the content. One event with two seats, both held; a
      // party of three and a single guest wait, in that order. None of these answers is recorded for the comparison of
      // the two content writers: the control below runs for the TypeScript content writer alone.
      const gala = { id: 'gala', title: 'Gala', startAt: partyStart, endAt: '2026-06-01T12:00:00+07:00' };
      const galaWith = (capacity: number) => [{ ...gala, capacity, whenFull: 'queue' }];
      const passInvitation = await invitation(owner.id, `pass-${backend}`);
      let passVersion = 1;
      const saveThroughEngine = async (events: Array<Record<string, unknown>>, apiBase?: string): Promise<Answer> => {
        env.BACKEND_RSVP = 'rust';
        try {
          const answer = await call(backend, 'PATCH', passInvitation, { events, expectedVersion: passVersion }, apiBase);
          if (answer.status === 200) passVersion = answer.body.version;
          return answer;
        } finally {
          delete env.BACKEND_RSVP;
        }
      };
      const galaLimited = await saveThroughEngine(galaWith(2));
      await sql`insert into guests (invitation_id, name, slug, rsvp_status, attending_count)
        values (${passInvitation}, 'Seated party (fictional)', ${`pass-seated-${backend}-${tag}`}, 'CONFIRMED', 2)`;
      const passIds: number[] = [];
      for (const [i, [party, joinedAt]] of ([[3, '2026-12-10T08:00:00.000Z'], [1, '2026-12-10T08:05:00.000Z']] as Array<[number, string]>).entries()) {
        const [row] = await sql`insert into guests (invitation_id, name, slug, rsvp_status, rsvp_waiting)
          values (${passInvitation}, ${`Pass party ${i + 1} (fictional)`}, ${`pass-party-${i}-${backend}-${tag}`}, 'PENDING', ${JSON.stringify({ joinedAt, events: [{ id: 'gala', party }] })}::text::jsonb) returning id`;
        passIds.push(row.id);
      }
      const passRows = async () => (await sql`select to_jsonb(g) as stored from guests g where g.id = any(${passIds}::int[]) order by g.id`).map((row) => row.stored);
      const standingOf = (rows: Array<Record<string, unknown>>) => rows.map((row) => `${row.rsvp_status} ${row.attending_count} ${row.rsvp_waiting === null ? 'seated' : 'waits'}`).join(', ');
      const seatedByList = async () => (await sql`select guest_id from analytics_events where invitation_id = ${passInvitation} and meta->>'source' = 'waiting-list' order by id`).map((row) => row.guest_id as number);
      const waitingBefore = await passRows();

      // The control, for the TypeScript content writer (a save through the engine needs the API itself): with the API
      // unreachable the save is stored and answers 200, and nobody is seated. So the TypeScript pass did not run beside
      // the engine's, and a pass that fails does not fail the save. The next save seats the same parties.
      if (backend === 'next') {
        const unreachable = await saveThroughEngine(galaWith(3), 'http://127.0.0.1:9');
        check('next: E.4 item 5 (D-141) with BACKEND_RSVP=rust and the API unreachable the save is stored, nobody is seated and no guest row changes: one seating writer per save, and a failed pass never fails the save',
          unreachable.status === 200 && same(await passRows(), waitingBefore) && (await seatedByList()).length === 0,
          `${unreachable.status} v${unreachable.body?.version} [${standingOf(await passRows())}]`);
      }

      // A raised limit (two seats to three): the party of three does not fit the one free seat and keeps its row whole;
      // the single guest behind it is seated (D-139, point 5).
      const raisedThroughEngine = await saveThroughEngine(galaWith(3));
      const afterRaise = await passRows();
      const seatedAfterRaise = await seatedByList();
      // A second pass, called as the facade calls it: it seats nobody and writes nothing.
      const { seatWaitingListThroughApi } = await import('../lib/invitation/rsvp-writer');
      const secondPass = await seatWaitingListThroughApi({ invitationId: passInvitation, flags: { perEvent: false, inviteOnlyEvents: false } });
      const afterSecondPass = await passRows();
      const seatedAfterSecondPass = await seatedByList();
      // The last limit lifted, with no reply and no override in between (AR-80): no reply seats the list once no event
      // stores a limit, so this pass is what seats the party of three, whole.
      const liftedThroughEngine = await saveThroughEngine([gala]);
      const afterLift = await passRows();
      const seatedAfterLift = await seatedByList();
      check(`${backend}: E.4 item 5 (D-141) under BACKEND_RSVP=rust the engine's pass after the save seats the party that fits a raised limit and leaves the party that does not; a second pass writes nothing; lifting the last limit seats the party left, whole (AR-80)`,
        galaLimited.status === 200 && same(waitingBefore.map((row) => row.rsvp_status), ['PENDING', 'PENDING'])
          && raisedThroughEngine.status === 200 && same(afterRaise[0], waitingBefore[0])
          && afterRaise[1].rsvp_status === 'CONFIRMED' && afterRaise[1].attending_count === 1 && afterRaise[1].rsvp_waiting === null
          && same(seatedAfterRaise, [passIds[1]])
          && same(secondPass, []) && same(afterSecondPass, afterRaise) && same(seatedAfterSecondPass, seatedAfterRaise)
          && liftedThroughEngine.status === 200
          && afterLift[0].rsvp_status === 'CONFIRMED' && afterLift[0].attending_count === 3 && afterLift[0].rsvp_waiting === null
          && same(afterLift[1], afterRaise[1]) && same(seatedAfterLift, [passIds[1], passIds[0]]),
        `limited ${galaLimited.status}; raised ${raisedThroughEngine.status} [${standingOf(afterRaise)}] seated ${JSON.stringify(seatedAfterRaise)}; second pass ${JSON.stringify(secondPass)} [${standingOf(afterSecondPass)}]; lifted ${liftedThroughEngine.status} [${standingOf(afterLift)}] seated ${JSON.stringify(seatedAfterLift)} of parties ${JSON.stringify(passIds)}`);

      // D-142 (the owner's condition on D-141, point 2): the pass takes no guest, no status and no seat count from its
      // caller, and applies the stored rule alone. A party waits again for the event, which stores no limit now, so
      // any pass the engine accepted would seat it. Each signed body that names one thing more is refused with 400 and
      // seats nobody; an unsigned call answers 401; then the body the facade sends seats the party, with the size its
      // own row asked for. Sent to the engine directly: none of it is an answer of a content writer.
      const [late] = await sql`insert into guests (invitation_id, name, slug, rsvp_status, rsvp_waiting)
        values (${passInvitation}, 'Late party (fictional)', ${`pass-late-${backend}-${tag}`}, 'PENDING', ${JSON.stringify({ joinedAt: '2026-12-10T09:00:00.000Z', events: [{ id: 'gala', party: 2 }] })}::text::jsonb) returning id`;
      const lateRow = async () => (await sql`select to_jsonb(g) as stored from guests g where g.id = ${late.id}`)[0].stored;
      const lateBefore = await lateRow();
      const { SIGNATURE_HEADER, signServiceRequest } = await import('../lib/api/signature');
      const passPath = `/v1/invitations/${passInvitation}/waiting-list/seat`;
      const sendPass = async (body: unknown, signed = true) => {
        const text = JSON.stringify(body);
        const headers: Record<string, string> = { 'content-type': 'application/json' };
        if (signed) headers[SIGNATURE_HEADER] = signServiceRequest(SECRET, Math.floor(Date.now() / 1000), 'POST', passPath, text);
        const answer = await fetch(`${API}${passPath}`, { method: 'POST', headers, body: text });
        return { status: answer.status, body: await answer.json().catch(() => null) };
      };
      const passFlags = { perEvent: false, inviteOnlyEvents: false };
      const chosenByCaller: Array<[string, unknown]> = [
        ['a guest id', { flags: passFlags, guestId: late.id }],
        ['a status', { flags: passFlags, status: 'CONFIRMED' }],
        ['a seat count', { flags: passFlags, attendingCount: 2 }],
        ['seats', { flags: passFlags, seats: 2 }],
        ['an event', { flags: passFlags, eventId: 'gala' }],
        ['a guest inside the flags', { flags: { ...passFlags, guestId: late.id } }],
        ['no flags', {}],
      ];
      const refusals: string[] = [];
      for (const [what, body] of chosenByCaller) {
        const answer = await sendPass(body);
        refusals.push(`${what}: ${answer.status}${same(await lateRow(), lateBefore) ? '' : ' ROW CHANGED'}`);
      }
      const unsignedPass = await sendPass({ flags: passFlags }, false);
      const untouched = same(await lateRow(), lateBefore);
      const acceptedPass = await sendPass({ flags: passFlags });
      const lateAfter = await lateRow();
      check(`${backend}: E.4 (D-142) the pass takes nothing of a guest from its caller: a signed body naming a guest, a status, a seat count or an event is refused with 400 and seats nobody, an unsigned call answers 401, and the two flags alone seat the waiting party from the stored schedule`,
        refusals.every((line) => line.endsWith(': 400')) && unsignedPass.status === 401 && untouched
          && acceptedPass.status === 200 && same(acceptedPass.body, { seated: [late.id] })
          && lateAfter.rsvp_status === 'CONFIRMED' && lateAfter.attending_count === 2 && lateAfter.rsvp_waiting === null,
        `${refusals.join('; ')}; unsigned ${unsignedPass.status}; the two flags ${acceptedPass.status} ${JSON.stringify(acceptedPass.body)} [${lateAfter.rsvp_status} ${lateAfter.attending_count} ${lateAfter.rsvp_waiting === null ? 'seated' : 'waits'}]`);

      // G-041 under the design lock (ADR-O16), through the editor's real save: every change to the family, its section
      // order, its font pairing or the palette is refused with 422 DESIGN_LOCKED naming the paths, before either writer
      // and before the writers' own theme rules, and writes nothing. `call` serialises the body as `sendDetailSave` does,
      // so an `undefined` key is dropped exactly as in the browser. A separate invitation keeps the version arithmetic above.
      const lockedPaths = (answer: Answer): string[] | null =>
        answer.status === 422 && answer.body?.error?.code === 'DESIGN_LOCKED' ? [...((answer.body.error.details?.paths as string[] | undefined) ?? [])].sort() : null;
      const g = await invitation(owner.id, `g041-${backend}`);
      let gv = 1;
      const themeOf = async () => ({ ...((await state(g)).config as { theme?: Record<string, unknown> }).theme });
      const saveTheme = async (theme: Record<string, unknown>, recorded = true) => {
        const answer = await call(backend, 'PATCH', g, { theme, expectedVersion: gv });
        if (recorded) record(answer);
        if (answer.status === 200) gv = answer.body.version;
        return answer;
      };
      const asCreated = await themeOf();
      const beforeLocked = await state(g);
      const chosen = await saveTheme({ ...asCreated, familyId: asCreated.familyId === 'kartu' ? 'riang' : 'kartu', sectionOrder: 'story-first', fontPairing: 'sans' });
      check(`${backend}: G-041 under the design lock a family, a section order and a font pairing are refused together, each path named, nothing written`,
        same(lockedPaths(chosen), ['theme.familyId', 'theme.fontPairing', 'theme.sectionOrder']) && same(await state(g), beforeLocked),
        `${chosen.status} ${JSON.stringify(chosen.body?.error?.details ?? null)}`);

      const outside = await saveTheme({ ...asCreated, sectionOrder: 'acak', fontPairing: 'Comic Sans' });
      check(`${backend}: G-041 an order and a pairing outside the contract are refused by the lock, before the writers' own rules, and nothing is written`,
        same(lockedPaths(outside), ['theme.fontPairing', 'theme.sectionOrder']) && same(await state(g), beforeLocked),
        `${outside.status} ${outside.body?.error?.code}`);

      const standardPalette = await saveTheme({ ...asCreated, paletteId: 'sand' });
      const premiumPalette = await saveTheme({ ...asCreated, sectionOrder: 'photos-last', paletteId: 'midnight' });
      check(`${backend}: G-041 a palette is refused by the lock whatever its tier: a Standard one alone, and a Premium one whole with the order sent beside it`,
        same(lockedPaths(standardPalette), ['theme.paletteId']) && same(lockedPaths(premiumPalette), ['theme.paletteId', 'theme.sectionOrder']) && same(await state(g), beforeLocked),
        `${standardPalette.status}/${premiumPalette.status}`);

      const coverOf = (theme: Record<string, unknown>) => (theme.cover as { headline?: string } | undefined)?.headline;
      const headline = await saveTheme({ ...asCreated, cover: { headline: 'See you on our special day (fictional)' } });
      const afterHeadline = await themeOf();
      check(`${backend}: G-041 a theme save that echoes the stored design and changes the cover's headline is stored: content inside the theme stays editable`,
        headline.status === 200 && coverOf(afterHeadline) === 'See you on our special day (fictional)' && afterHeadline.familyId === asCreated.familyId
          && afterHeadline.sectionOrder === undefined && afterHeadline.fontPairing === undefined && coherent(await state(g)),
        `${headline.status}`);

      // Choices written past the writers, in the config and its live version alike: what a template's design or an older
      // release stored. One is a valid pairing, one a retired order no contract lists any more.
      await sql`update invitations set config = jsonb_set(jsonb_set(config, '{theme,sectionOrder}', '"lama"'::jsonb), '{theme,fontPairing}', '"sans"'::jsonb) where id = ${g}`;
      await sql`update invitation_versions set config = jsonb_set(jsonb_set(config, '{theme,sectionOrder}', '"lama"'::jsonb), '{theme,fontPairing}', '"sans"'::jsonb) where invitation_id = ${g} and is_live`;
      const omitted = await saveTheme({ ...(await themeOf()), sectionOrder: undefined, fontPairing: undefined, cover: { headline: 'No selection (fictional)' } });
      const afterOmitted = await themeOf();
      check(`${backend}: G-041 a theme save that leaves the stored choices out keeps them`,
        omitted.status === 200 && afterOmitted.sectionOrder === 'lama' && afterOmitted.fontPairing === 'sans' && coverOf(afterOmitted) === 'No selection (fictional)',
        `${omitted.status} ${JSON.stringify(afterOmitted)}`);

      const echoed = await saveTheme({ ...afterOmitted, cover: { headline: 'With a previous selection (fictional)' } });
      const afterEchoed = await themeOf();
      const replaced = await saveTheme({ ...afterEchoed, sectionOrder: 'story-first' });
      check(`${backend}: G-041 an unchanged retired order does not block a content save, and replacing it is a design change the lock refuses`,
        echoed.status === 200 && afterEchoed.sectionOrder === 'lama' && coverOf(afterEchoed) === 'With a previous selection (fictional)'
          && same(lockedPaths(replaced), ['theme.sectionOrder']) && (await themeOf()).sectionOrder === 'lama',
        `${echoed.status}/${replaced.status}`);

      // The one way to another look is a switch to another catalog theme, which brings that theme's own palette (B-036).
      // 104 Midnight Gala is a Signature theme on the Premium palette `midnight`: refused on this Standard invitation,
      // stored once a Premium order is PAID, while a palette sent alone stays locked for a paid invitation too.
      const beforeSwitch = await state(g);
      const unpaidSwitch = await saveTheme({ ...(await themeOf()), templateId: 104, paletteId: 'midnight' });
      check(`${backend}: G-041 a switch to a Premium catalog theme with its own Premium palette is refused on a Standard invitation and writes nothing (B-036, B-041)`,
        unpaidSwitch.status === 403 && unpaidSwitch.body.error.code === 'THEME_NOT_ENTITLED'
          && same(unpaidSwitch.body.error.details, [{ path: 'theme.templateId', reason: 'premium-template' }, { path: 'theme.paletteId', reason: 'premium-palette' }])
          && same(await state(g), beforeSwitch),
        `${unpaidSwitch.status} ${JSON.stringify(unpaidSwitch.body?.error?.details ?? null)}`);

      const [paid] = await sql`insert into orders (user_id, invitation_id, tier, amount, currency, rail, reference, status, paid_at)
        values (${owner.id}, ${g}, 'premium', 249000, 'IDR', 'qris', ${`vne_g041_${backend}_${tag}`}, 'PAID', now() at time zone 'utc') returning id`;
      created.orders.push(paid.id);
      const paidPalette = await saveTheme({ ...(await themeOf()), paletteId: 'midnight' });
      const paidSwitch = await saveTheme({ ...(await themeOf()), templateId: 104, paletteId: 'midnight' });
      const afterPaid = await themeOf();
      check(`${backend}: G-041 a paid Premium invitation is still refused a palette sent alone, and its switch to a Premium catalog theme stores that theme with its own palette, the stored choices kept`,
        same(lockedPaths(paidPalette), ['theme.paletteId']) && paidSwitch.status === 200 && afterPaid.templateId === 104 && afterPaid.paletteId === 'midnight'
          && afterPaid.sectionOrder === 'lama' && afterPaid.fontPairing === 'sans' && coherent(await state(g)),
        `${paidPalette.status}/${paidSwitch.status} ${JSON.stringify(afterPaid)}`);

      // LK-20 (step B.6), asserted: the lock above lives in the route. Below it, the shared write path that every other
      // caller reaches is asked for a locked-path change on its own invitation; then the selected writer itself is asked
      // with a prepared whole config, as a caller that skipped the facade would ask it. Neither stores anything.
      const lk = await invitation(owner.id, `lk20-${backend}`);
      const lkBefore = await state(lk);
      const lkConfig = lkBefore.config as Record<string, unknown> & { theme?: Record<string, unknown> };
      const lkRequest = { invitationId: lk, baseVersion: 1, config: { ...lkConfig, theme: { ...lkConfig.theme, sectionOrder: 'story-first' } } as never, touchedSections: ['theme'] };
      env.BACKEND_CONTENT = backend;
      env.API_BASE_URL = API;
      let below: { kind: string };
      let direct: { kind: string };
      try {
        below = await saveInvitationContent({ userId: owner.id, ownerToken: ownerSessionToken }, { invitationId: lk, patch: { theme: { sectionOrder: 'story-first' } }, expectedVersion: 1 });
        direct = backend === 'rust'
          ? await writeContentThroughApi({ ...lkRequest, ownerToken: (await ownerSessionToken()) ?? '' }, env)
          : await writeContentNext({ ...lkRequest, userId: owner.id });
      } finally {
        delete env.BACKEND_CONTENT;
      }
      const lockedAnswer = { kind: 'design', issues: [{ path: 'theme.sectionOrder', reason: 'design-locked' }] };
      const storedBelow = !same(await state(lk), lkBefore);
      console.log(`${storedBelow ? 'OPEN' : 'CLOSED'}  ${backend}: LK-20 below the route, the shared write path answered "${below.kind}" and the writer itself "${direct.kind}" to a changed locked path (theme.sectionOrder)${storedBelow ? ' and stored it' : ' and stored nothing'}`);
      check(`${backend}: LK-20 (step B.6) below the route a changed locked path is refused by the shared write path and by the writer itself, and nothing is stored`,
        same(below, lockedAnswer) && same(direct, lockedAnswer) && !storedBelow, `${JSON.stringify(below)} / ${JSON.stringify(direct)}`);

      // A config-only restore (what G-046 will send): an earlier version's theme and events saved back. Event ids are random
      // per run, so these answers stay out of the cross-writer comparison; the check compares within the writer.
      const withEvents = await call(backend, 'PATCH', g, {
        events: [{ title: 'Akad (fictional)', startAt: '2027-03-14T09:00:00+07:00' }, { title: 'Resepsi (fictional)', startAt: '2027-03-14T11:00:00+07:00' }],
        expectedVersion: gv,
      });
      gv = withEvents.body?.version ?? gv;
      const [liveVersion] = await sql`select config from invitation_versions where invitation_id = ${g} and is_live`;
      const savedConfig = liveVersion.config as { theme: Record<string, unknown>; events: Array<{ id: string }> };
      const eventIds = savedConfig.events.map((event) => event.id);
      const answers = Object.fromEntries(eventIds.map((eventId, i) => [eventId, { status: i === 0 ? 'CONFIRMED' : 'DECLINED', attending: i === 0 ? 2 : null }]));
      const [guest] = await sql`insert into guests (invitation_id, name, slug, rsvp_status, rsvp_event_answers)
        values (${g}, 'Budi Guest (fictional)', ${`budi-guest-${backend}-${tag}`}, 'CONFIRMED', ${JSON.stringify(answers)}::text::jsonb) returning id`;
      const guestRow = async () => (await sql`select rsvp_status, rsvp_event_answers, rsvp_answers, guest_count from guests where id = ${guest.id}`)[0];
      const guestBefore = await guestRow();
      // The change to undo is content inside the theme (the lock refuses any other): the restore brings the headline back.
      const interim = await saveTheme({ ...savedConfig.theme, cover: { headline: 'Temporary title (fictional)' } }, false);
      const restored = await call(backend, 'PATCH', g, { theme: savedConfig.theme, events: savedConfig.events, expectedVersion: gv });
      gv = restored.body?.version ?? gv;
      const afterRestore = await state(g);
      const restoredConfig = afterRestore.config as typeof savedConfig;
      check(`${backend}: G-041 restoring a saved version's theme and events keeps every event id and leaves the guest's RSVP untouched`,
        withEvents.status === 200 && eventIds.length === 2 && interim.status === 200 && restored.status === 200 && same(restoredConfig.theme, savedConfig.theme)
          && same(restoredConfig.events.map((event) => event.id), eventIds) && same(await guestRow(), guestBefore) && coherent(afterRestore),
        `${withEvents.status}/${restored.status}`);
      results[backend].states.push({ config: { theme: restoredConfig.theme }, versions: afterRestore.versions, live: [] });

      // B-032 (G-060) and I-11 through the editor's real save, on their own invitation so the version arithmetic above is
      // unchanged: a memorial's occasion and countdown switch, and a corpus reference. The id `fictional-test-entry` is
      // fictional and test-only; the shipped corpus is empty, so no reference resolves on a page (the renders are pinned in
      // `tests/b032-memorial.test.ts`). The editor always sends the countdown as a boolean and clears a reference with ''.
      const m = await invitation(owner.id, `b032-${backend}`, 'tasyakuran');
      let mv = 1;
      const memorialConfig = async () => (await state(m)).config as { settings?: Record<string, unknown>; quote?: Record<string, unknown> };
      const saveMemorial = async (body: Record<string, unknown>, recorded = true) => {
        const answer = await call(backend, 'PATCH', m, { ...body, expectedVersion: mv });
        if (recorded) record(answer);
        if (answer.status === 200) mv = answer.body.version;
        return answer;
      };
      // A draft without a template is created with no settings at all, so the title and language are saved first: the
      // memorial save must keep them beside its own keys (the facade's deep merge).
      const titled = await saveMemorial({ settings: { title: 'Tahlilan Bapak Sutrisno (fictional)', language: 'id' } });
      const marked = await saveMemorial({ settings: { occasion: 'memorial', countdown: false } });
      const markedReload = record(await call(backend, 'GET', m));
      const afterMarked = await state(m);
      const markedSettings = (afterMarked.config as { settings: Record<string, unknown> }).settings;
      check(`${backend}: B-032 a memorial's occasion and an explicit countdown off are stored, kept beside the other settings and read back by the reload`,
        titled.status === 200 && marked.status === 200 && markedSettings.occasion === 'memorial' && markedSettings.countdown === false
          && markedSettings.title === 'Tahlilan Bapak Sutrisno (fictional)' && markedSettings.language === 'id'
          && markedReload.body.data.settings.occasion === 'memorial' && markedReload.body.data.settings.countdown === false
          && markedReload.body.data.settings.title === 'Tahlilan Bapak Sutrisno (fictional)' && coherent(afterMarked),
        `${titled.status}/${marked.status} ${JSON.stringify(markedReload.body?.data?.settings)}`);

      const shown = await saveMemorial({ settings: { ...markedSettings, countdown: true } });
      const shownSettings = (await memorialConfig()).settings ?? {};
      check(`${backend}: B-032 switching the countdown back on stores an explicit true and keeps the occasion`,
        shown.status === 200 && shownSettings.countdown === true && shownSettings.occasion === 'memorial', `${shown.status}`);

      const beforeBad = await state(m);
      const badOccasion = await saveMemorial({ settings: { occasion: 'pesta' } });
      const badCountdown = await saveMemorial({ settings: { countdown: 'off' } });
      const badCorpus = await saveMemorial({ quote: { enabled: true, corpusId: 'Not An Id!' } });
      check(`${backend}: B-032 / I-11 an unknown occasion, a countdown that is not a boolean and a malformed corpus id are refused before any writer, nothing written`,
        badOccasion.status === 422 && badCountdown.status === 422 && badCorpus.status === 422 && same(await state(m), beforeBad),
        `${badOccasion.status}/${badCountdown.status}/${badCorpus.status}`);

      const referenced = await saveMemorial({ quote: { enabled: true, corpusId: 'fictional-test-entry' } });
      const referencedReload = record(await call(backend, 'GET', m));
      const cleared = await saveMemorial({ quote: { enabled: true, corpusId: '' } });
      check(`${backend}: I-11 a corpus reference is stored as its id, read back by the reload and cleared by an empty id`,
        referenced.status === 200 && referencedReload.body.data.quote.corpusId === 'fictional-test-entry' && cleared.status === 200 && (await memorialConfig()).quote?.corpusId === '',
        `${referenced.status}/${cleared.status}`);

      const beforeStale = await state(m);
      const staleMemorial = record(await call(backend, 'PATCH', m, { settings: { countdown: false }, expectedVersion: mv - 1 }));
      check(`${backend}: B-032 a stale countdown save is refused with the stored version and writes nothing`,
        staleMemorial.status === 409 && staleMemorial.body.error.code === 'VERSION_CONFLICT' && staleMemorial.body.error.details.currentVersion === mv && same(await state(m), beforeStale),
        `${staleMemorial.status}`);

      // A config-only restore of a memorial (what G-046 will send). Event ids are random per run, so these answers stay out
      // of the cross-writer comparison, as G-041's do.
      const memorialEvents = await saveMemorial({
        settings: { countdown: false },
        events: [{ title: 'Memorial gathering (fictional)', startAt: '2027-04-02T19:30:00+07:00' }, { title: 'Day 40 remembrance (fictional)', startAt: '2027-05-05T19:30:00+07:00' }],
      }, false);
      const [memorialLive] = await sql`select config from invitation_versions where invitation_id = ${m} and is_live`;
      const savedMemorial = memorialLive.config as { settings: Record<string, unknown>; events: Array<{ id: string }> };
      const memorialEventIds = savedMemorial.events.map((event) => event.id);
      const memorialAnswers = Object.fromEntries(memorialEventIds.map((eventId, i) => [eventId, { status: i === 0 ? 'CONFIRMED' : 'DECLINED', attending: i === 0 ? 3 : null }]));
      const [mourner] = await sql`insert into guests (invitation_id, name, slug, rsvp_status, rsvp_event_answers)
        values (${m}, 'Sari Guest (fictional)', ${`sari-guest-${backend}-${tag}`}, 'CONFIRMED', ${JSON.stringify(memorialAnswers)}::text::jsonb) returning id`;
      const mournerRow = async () => (await sql`select rsvp_status, rsvp_event_answers, rsvp_answers, guest_count from guests where id = ${mourner.id}`)[0];
      const mournerBefore = await mournerRow();
      await saveMemorial({ settings: { countdown: true } }, false);
      const memorialRestored = await saveMemorial({ settings: savedMemorial.settings, events: savedMemorial.events }, false);
      const afterMemorialRestore = await state(m);
      const memorialRestoredConfig = afterMemorialRestore.config as typeof savedMemorial & { quote?: unknown };
      check(`${backend}: B-032 restoring a saved version brings back its countdown off and the occasion, keeps every event id and leaves the guest's RSVP untouched`,
        memorialEvents.status === 200 && memorialRestored.status === 200 && memorialRestoredConfig.settings.countdown === false && memorialRestoredConfig.settings.occasion === 'memorial'
          && same(memorialRestoredConfig.events.map((event) => event.id), memorialEventIds) && same(await mournerRow(), mournerBefore) && coherent(afterMemorialRestore),
        `${memorialEvents.status}/${memorialRestored.status}`);
      results[backend].states.push({
        config: { settings: { occasion: memorialRestoredConfig.settings.occasion, countdown: memorialRestoredConfig.settings.countdown }, quote: memorialRestoredConfig.quote },
        versions: afterMemorialRestore.versions,
        live: [],
      });

      // G-018 (I-31) through the editor's real save, on its own invitation: the guest language ID → EN → ID beside the
      // other settings with a reload after each step, an unknown language refused before any writer, and a stale save
      // refused. The editor always sends the language explicitly ('id' to go back): the merge keeps a key a save leaves out.
      const l = await invitation(owner.id, `g018-${backend}`);
      let lv = 1;
      const saveLanguage = async (body: Record<string, unknown>) => {
        const answer = record(await call(backend, 'PATCH', l, { ...body, expectedVersion: lv }));
        if (answer.status === 200) lv = answer.body.version;
        return answer;
      };
      const seeded = await saveLanguage({ settings: { title: 'Budi & Sari (fictional)', openingCopy: 'Kind regards (fictional).', countdown: false } });
      const english = await saveLanguage({ settings: { language: 'en' } });
      const englishReload = record(await call(backend, 'GET', l));
      const afterEnglish = await state(l);
      const englishSettings = (afterEnglish.config as { settings: Record<string, unknown> }).settings;
      check(`${backend}: G-018 choosing English stores settings.language = en beside the other settings and the reload reads it`,
        seeded.status === 200 && english.status === 200 && englishSettings.language === 'en' && englishSettings.title === 'Budi & Sari (fictional)'
          && englishSettings.openingCopy === 'Kind regards (fictional).' && englishSettings.countdown === false
          && englishReload.body.data.settings.language === 'en' && englishReload.body.data.settings.title === 'Budi & Sari (fictional)' && coherent(afterEnglish),
        `${seeded.status}/${english.status} ${JSON.stringify(englishReload.body?.data?.settings)}`);
      const back = await saveLanguage({ settings: { ...englishSettings, language: 'id' } });
      const backReload = record(await call(backend, 'GET', l));
      const afterBack = await state(l);
      const backSettings = (afterBack.config as { settings: Record<string, unknown> }).settings;
      check(`${backend}: G-018 going back to Indonesian stores an explicit id, keeps every other setting and the reload reads it`,
        back.status === 200 && backSettings.language === 'id' && backSettings.title === 'Budi & Sari (fictional)' && backSettings.openingCopy === 'Kind regards (fictional).'
          && backSettings.countdown === false && backReload.body.data.settings.language === 'id' && coherent(afterBack),
        `${back.status}`);
      const beforeUnknownLanguage = await state(l);
      const unknownLanguage = await saveLanguage({ settings: { language: 'fr' } });
      const booleanLanguage = await saveLanguage({ settings: { language: true } });
      check(`${backend}: G-018 an unknown language is refused before any writer and nothing is written`,
        unknownLanguage.status === 422 && booleanLanguage.status === 422 && same(await state(l), beforeUnknownLanguage), `${unknownLanguage.status}/${booleanLanguage.status}`);
      const beforeStaleLanguage = await state(l);
      const staleLanguage = record(await call(backend, 'PATCH', l, { settings: { language: 'en' }, expectedVersion: lv - 1 }));
      check(`${backend}: G-018 a stale language save is refused with the stored version and writes nothing`,
        staleLanguage.status === 409 && staleLanguage.body.error.code === 'VERSION_CONFLICT' && staleLanguage.body.error.details.currentVersion === lv
          && same(await state(l), beforeStaleLanguage),
        `${staleLanguage.status}`);
      results[backend].states.push({ config: { settings: backSettings }, versions: afterBack.versions, live: [] });

      // G-035 (I-16) through the editor's real save, on its own invitation: hiding the guest page's share actions stores
      // settings.guestShare = false beside the other settings (the merge keeps the rest) and the reload reads it; showing
      // them again stores an explicit true; a non-boolean is refused before any writer with nothing written.
      const sh = await invitation(owner.id, `g035-${backend}`);
      let shv = 1;
      const saveShare = async (body: Record<string, unknown>) => {
        const answer = record(await call(backend, 'PATCH', sh, { ...body, expectedVersion: shv }));
        if (answer.status === 200) shv = answer.body.version;
        return answer;
      };
      const shareSeeded = await saveShare({ settings: { title: 'Budi & Sari (fictional)', language: 'en' } });
      const hidden = await saveShare({ settings: { guestShare: false } });
      const hiddenReload = record(await call(backend, 'GET', sh));
      const afterHidden = await state(sh);
      const hiddenSettings = (afterHidden.config as { settings: Record<string, unknown> }).settings;
      check(`${backend}: G-035 hiding the share actions stores settings.guestShare = false beside the other settings and the reload reads it`,
        shareSeeded.status === 200 && hidden.status === 200 && hiddenSettings.guestShare === false && hiddenSettings.title === 'Budi & Sari (fictional)'
          && hiddenSettings.language === 'en' && hiddenReload.body.data.settings.guestShare === false && coherent(afterHidden),
        `${shareSeeded.status}/${hidden.status} ${JSON.stringify(hiddenReload.body?.data?.settings)}`);
      const shareShown = await saveShare({ settings: { ...hiddenSettings, guestShare: true } });
      const afterShareShown = await state(sh);
      const shareShownSettings = (afterShareShown.config as { settings: Record<string, unknown> }).settings;
      check(`${backend}: G-035 showing them again stores an explicit true and keeps every other setting`,
        shareShown.status === 200 && shareShownSettings.guestShare === true && shareShownSettings.title === 'Budi & Sari (fictional)'
          && shareShownSettings.language === 'en' && coherent(afterShareShown),
        `${shareShown.status}`);
      const beforeBadShare = await state(sh);
      const badShare = await saveShare({ settings: { guestShare: 'no' } });
      check(`${backend}: G-035 a non-boolean share setting is refused before any writer and nothing is written`,
        badShare.status === 422 && same(await state(sh), beforeBadShare), `${badShare.status}`);
      results[backend].states.push({ config: { settings: shareShownSettings }, versions: afterShareShown.versions, live: [] });

      // G-055 (I-30) through the editor's real save, on its own invitation: opting in to printable cards stores
      // settings.cardExport = true beside the other settings (the merge keeps the rest) and the reload reads it; opting
      // out stores an explicit false; a non-boolean is refused before any writer with nothing written.
      const ce = await invitation(owner.id, `g055-${backend}`);
      let cev = 1;
      const saveCards = async (body: Record<string, unknown>) => {
        const answer = record(await call(backend, 'PATCH', ce, { ...body, expectedVersion: cev }));
        if (answer.status === 200) cev = answer.body.version;
        return answer;
      };
      const cardsSeeded = await saveCards({ settings: { title: 'Budi & Sari (fictional)', guestShare: false } });
      const optedIn = await saveCards({ settings: { cardExport: true } });
      const optedInReload = record(await call(backend, 'GET', ce));
      const afterOptIn = await state(ce);
      const optInSettings = (afterOptIn.config as { settings: Record<string, unknown> }).settings;
      check(`${backend}: G-055 opting in to printable cards stores settings.cardExport = true beside the other settings and the reload reads it`,
        cardsSeeded.status === 200 && optedIn.status === 200 && optInSettings.cardExport === true && optInSettings.title === 'Budi & Sari (fictional)'
          && optInSettings.guestShare === false && optedInReload.body.data.settings.cardExport === true && coherent(afterOptIn),
        `${cardsSeeded.status}/${optedIn.status} ${JSON.stringify(optedInReload.body?.data?.settings)}`);
      const optedOut = await saveCards({ settings: { ...optInSettings, cardExport: false } });
      const afterOptOut = await state(ce);
      const optOutSettings = (afterOptOut.config as { settings: Record<string, unknown> }).settings;
      check(`${backend}: G-055 opting out stores an explicit false and keeps every other setting`,
        optedOut.status === 200 && optOutSettings.cardExport === false && optOutSettings.title === 'Budi & Sari (fictional)'
          && optOutSettings.guestShare === false && coherent(afterOptOut),
        `${optedOut.status}`);
      const beforeBadCards = await state(ce);
      const badCards = await saveCards({ settings: { cardExport: 'yes' } });
      check(`${backend}: G-055 a non-boolean card setting is refused before any writer and nothing is written`,
        badCards.status === 422 && same(await state(ce), beforeBadCards), `${badCards.status}`);
      results[backend].states.push({ config: { settings: optOutSettings }, versions: afterOptOut.versions, live: [] });

      // I-21 (D-070) through the editor's real save, on its own invitation: the post-event memory is content like any
      // section. Switched on with a message and photos, the section is stored and the reload reads it; a partial save
      // merges (photos off keeps the message); an over-long message and a non-boolean switch are refused before any writer
      // with nothing written; restoring the version from before the memory (G-046) removes the section as one new version
      // and leaves a guest photo's row as it is (photos are rows, never content).
      const pe = await invitation(owner.id, `i021-${backend}`);
      let pev = 1;
      const savePe = async (body: Record<string, unknown>) => {
        const answer = record(await call(backend, 'PATCH', pe, { ...body, expectedVersion: pev }));
        if (answer.status === 200) pev = answer.body.version;
        return answer;
      };
      const peSeeded = await savePe({ settings: { title: 'Laras & Dimas (fictional)' } });
      const beforeMemory = pev;
      const memoryOn = { enabled: true, message: 'Thank you for coming (fictional)', photos: true };
      const peOn = await savePe({ postEvent: memoryOn });
      const peReload = record(await call(backend, 'GET', pe));
      const afterPeOn = await state(pe);
      const peConfig = afterPeOn.config as { postEvent?: Record<string, unknown>; settings: Record<string, unknown> };
      check(`${backend}: I-21 the post-event memory saves as a section beside the rest and the reload reads it`,
        peSeeded.status === 200 && peOn.status === 200 && same(peConfig.postEvent, memoryOn) && peConfig.settings.title === 'Laras & Dimas (fictional)'
          && same(peReload.body?.data?.postEvent, memoryOn) && coherent(afterPeOn),
        `${peSeeded.status}/${peOn.status} ${JSON.stringify(peReload.body?.data?.postEvent)}`);
      const pePhotosOff = await savePe({ postEvent: { photos: false } });
      const afterPhotosOff = await state(pe);
      const photosOffSection = (afterPhotosOff.config as { postEvent?: unknown }).postEvent;
      check(`${backend}: I-21 a partial save merges: photos off keeps the switch and the message`,
        pePhotosOff.status === 200 && same(photosOffSection, { ...memoryOn, photos: false }) && coherent(afterPhotosOff), `${pePhotosOff.status} ${JSON.stringify(photosOffSection)}`);
      const beforeBadMemory = await state(pe);
      const longMessage = await savePe({ postEvent: { message: 'x'.repeat(1001) } });
      const badSwitch = await savePe({ postEvent: { enabled: 'yes' } });
      check(`${backend}: I-21 an over-long message and a non-boolean switch are refused before any writer and nothing is written`,
        longMessage.status === 422 && badSwitch.status === 422 && same(await state(pe), beforeBadMemory), `${longMessage.status}/${badSwitch.status}`);
      results[backend].states.push({ config: { postEvent: photosOffSection }, versions: afterPhotosOff.versions, live: [] });
      await sql`insert into media_assets (invitation_id, type, url, source, meta)
        values (${pe}, 'guest-photo', ${`/media/protected/${pe}/${'a'.repeat(24)}.jpg`}, 'guest', ${JSON.stringify({ guestId: 1, review: 'visible' })}::text::jsonb)`;
      const photoRows = async () => JSON.stringify(await sql`select id, type, url, source, meta from media_assets where invitation_id = ${pe} order by id`);
      const photosBefore = await photoRows();
      env.BACKEND_CONTENT = backend;
      let peRestore: Answer;
      try {
        const request = new Request(`http://app.test/api/invitations/${pe}/versions/${beforeMemory}/restore`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ expectedVersion: pev }) });
        const response = await restoreRoute.POST(request, { params: Promise.resolve({ id: String(pe), versionNo: String(beforeMemory) }) });
        const text = await response.text();
        peRestore = { status: response.status, body: text ? JSON.parse(text) : null };
      } finally {
        delete env.BACKEND_CONTENT;
      }
      const afterPeRestore = await state(pe);
      check(`${backend}: I-21 restoring the version from before the memory removes the section as one new version; the guest photo row stays`,
        peRestore.status === 200 && !('postEvent' in (afterPeRestore.config as object)) && afterPeRestore.versions.length === afterPhotosOff.versions.length + 1
          && coherent(afterPeRestore) && (await photoRows()) === photosBefore,
        `${peRestore.status} ${afterPeRestore.versions.length}`);

      // G-046 through the real restore route, on its own invitation: an older version restored whole through this writer.
      // The config and one new version change; nothing else of the invitation does (guests and their RSVP answers, wishes,
      // orders and payments, gift log, media, members, the invitation's other columns). Event ids are random per run, so
      // the successful answers stay out of the cross-writer comparison; the refusals and id-free states join it.
      const hv = await invitation(owner.id, `g046-${backend}`);
      let hvv = 1;
      const saveH = async (body: Record<string, unknown>) => {
        const answer = await call(backend, 'PATCH', hv, { ...body, expectedVersion: hvv });
        if (answer.status === 200) hvv = answer.body.version;
        return answer;
      };
      const restoreH = async (versionNo: number | string, expectedVersion: unknown): Promise<Answer> => {
        env.BACKEND_CONTENT = backend;
        try {
          const request = new Request(`http://app.test/api/invitations/${hv}/versions/${versionNo}/restore`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ expectedVersion }) });
          const response = await restoreRoute.POST(request, { params: Promise.resolve({ id: String(hv), versionNo: String(versionNo) }) });
          const text = await response.text();
          return { status: response.status, body: text ? JSON.parse(text) : null };
        } finally {
          delete env.BACKEND_CONTENT;
        }
      };
      const versionConfig = async (versionNo: number) => (await sql`select config from invitation_versions where invitation_id = ${hv} and version_no = ${versionNo} order by id desc limit 1`)[0].config as Record<string, any>;
      const others = async () => {
        const [{ config: _config, ...invitationRow }] = await sql`select * from invitations where id = ${hv}`;
        return {
          invitation: invitationRow,
          guests: await sql`select * from guests where invitation_id = ${hv} order by id`,
          wishes: await sql`select * from guest_messages where invitation_id = ${hv} order by id`,
          orders: await sql`select * from orders where invitation_id = ${hv} order by id`,
          payments: await sql`select p.* from payments p join orders o on o.id = p.order_id where o.invitation_id = ${hv} order by p.id`,
          gifts: await sql`select * from gift_logs where invitation_id = ${hv} order by id`,
          media: await sql`select * from media_assets where invitation_id = ${hv} order by id`,
          members: await sql`select * from invitation_members where invitation_id = ${hv} order by id`,
        };
      };
      const akadH = { title: 'Akad (fictional)', startAt: '2027-05-01T09:00:00+07:00' };
      const savedA = await saveH({ settings: { title: 'Versi lama (fictional)' }, events: [akadH] });
      const versionA = hvv;
      const configA = await versionConfig(versionA);
      const akadId = configA.events[0].id as string;
      const savedB = await saveH({ settings: { title: 'New version (fictional)' }, quote: { enabled: true, text: 'Only in the new version (fictional)' },
        events: [{ ...akadH, id: akadId }, { title: 'Resepsi (fictional)', startAt: '2027-05-01T19:00:00+07:00' }] });
      const versionB = hvv;
      const resepsiId = (await versionConfig(versionB)).events[1].id as string;
      const answersH = { [akadId]: { status: 'CONFIRMED', attending: 2 }, [resepsiId]: { status: 'DECLINED', attending: null } };
      const [guestH] = await sql`insert into guests (invitation_id, name, slug, rsvp_status, guest_count, rsvp_answers, rsvp_event_answers)
        values (${hv}, 'Sari Guest (fictional)', ${`sari-guest-${backend}-${tag}`}, 'CONFIRMED', 2, ${JSON.stringify({ menu: 'vegetarian' })}::text::jsonb, ${JSON.stringify(answersH)}::text::jsonb) returning id`;
      await sql`insert into guest_messages (invitation_id, guest_id, name, message) values (${hv}, ${guestH.id}, 'Sari Guest (fictional)', 'Best wishes to the newlyweds (fictional)')`;
      const [orderH] = await sql`insert into orders (user_id, invitation_id, tier, amount, currency, rail, reference, status, paid_at)
        values (${owner.id}, ${hv}, 'standard', 149000, 'IDR', 'qris', ${`vne_g046_${backend}_${tag}`}, 'PAID', now() at time zone 'utc') returning id`;
      created.orders.push(orderH.id);
      await sql`insert into payments (order_id, provider, transaction_id, status) values (${orderH.id}, 'qris', ${`trx_g046_${backend}_${tag}`}, 'PAID')`;
      // G-047 (D-069): a guest passcode on this invitation. Its columns belong to no content writer, so every restore below
      // must leave them as they are (they are inside `others().invitation`, and checked by name after the undo).
      const passcodeH = `scrypt$16384$8$1$${'A'.repeat(22)}$${'B'.repeat(43)}`;
      await sql`update invitations set guest_passcode_hash = ${passcodeH}, guest_passcode_set_at = now() at time zone 'utc' where id = ${hv}`;
      const othersBefore = await others();
      const beforeRefusals = await state(hv);

      const staleH = record(await restoreH(versionA, versionB - 1));
      const currentH = record(await restoreH(versionB, versionB));
      const unknownH = record(await restoreH(versionB + 50, versionB));
      const malformedH = record(await restoreH('abc', versionB));
      const noVersionH = record(await restoreH(versionA, 'v2'));
      env.FLAG_VERSION_HISTORY = 'off';
      const flagOffH = record(await restoreH(versionA, versionB));
      delete env.FLAG_VERSION_HISTORY;
      await signIn(other);
      const intruderH = record(await restoreH(versionA, versionB));
      await signIn(admin);
      const adminH = record(await restoreH(versionA, versionB));
      await signIn(null);
      const anonymousH = record(await restoreH(versionA, versionB));
      await signIn(owner);
      check(`${backend}: G-046 a stale page, the current version, an unknown or malformed one, flag off, another customer, an administrator and a signed-out request restore nothing`,
        savedA.status === 200 && savedB.status === 200 && staleH.status === 409 && staleH.body.error.code === 'VERSION_CONFLICT' && currentH.status === 409 && currentH.body.error.code === 'ALREADY_CURRENT'
          && unknownH.status === 404 && malformedH.status === 400 && noVersionH.status === 400 && flagOffH.status === 404 && intruderH.status === 404 && adminH.status === 403 && anonymousH.status === 401
          && same(await state(hv), beforeRefusals) && same(await others(), othersBefore),
        [staleH, currentH, unknownH, malformedH, noVersionH, flagOffH, intruderH, adminH, anonymousH].map((a) => a.status).join(','));

      const restoredA = await restoreH(versionA, versionB);
      const afterA = await state(hv);
      const configAfterA = afterA.config as Record<string, any>;
      check(`${backend}: G-046 restoring version A stores exactly A's config as a new live version; the newer section and event are gone, the kept event keeps its id`,
        restoredA.status === 200 && restoredA.body.version === versionB + 1 && restoredA.body.restoredFrom === versionA && same(configAfterA, configA)
          && configAfterA.quote === undefined && configAfterA.events.length === 1 && configAfterA.events[0].id === akadId && afterA.versions.length === beforeRefusals.versions.length + 1 && coherent(afterA),
        `${restoredA.status} ${JSON.stringify(restoredA.body?.error ?? restoredA.body?.version)}`);
      const othersAfter = await others();
      check(`${backend}: G-046 the restore changed the config only: guests and RSVP answers, wishes, orders and payments, gift log, media, members and the invitation's other columns are identical`,
        same(othersAfter, othersBefore) && same(othersAfter.guests[0].rsvp_event_answers, answersH), JSON.stringify(Object.keys(othersAfter)));
      const undo = await restoreH(versionB, restoredA.body?.version);
      const afterUndo = await state(hv);
      check(`${backend}: G-046 a restore is itself undone by restoring the version it replaced`,
        undo.status === 200 && same(afterUndo.config, await versionConfig(versionB)) && coherent(afterUndo) && same(await others(), othersBefore), `${undo.status}`);
      results[backend].states.push({ config: { settings: (afterUndo.config as any).settings, quote: (afterUndo.config as any).quote }, versions: afterUndo.versions, live: [] });
      const [passcodeRow] = await sql`select guest_passcode_hash, guest_passcode_set_at from invitations where id = ${hv}`;
      check(`${backend}: G-047 the guest passcode is untouched by restores through this writer (no content writer writes its columns)`,
        passcodeRow.guest_passcode_hash === passcodeH && passcodeRow.guest_passcode_set_at !== null, String(passcodeRow.guest_passcode_hash).slice(0, 12));

      // G-046 on versions written under earlier rules, added as rows under version A's number (rows written before B-035's
      // lock could repeat a number): a restore reads the latest row of a number. A restore replaces every content section,
      // so the strict schema (422) and D-040 (another invitation's protected image) judge all of them, and each refusal
      // writes nothing.
      const liveAfterUndo = undo.body?.version as number;
      const legacyRow = async (config: Record<string, unknown>) => {
        await sql`insert into invitation_versions (invitation_id, version_no, config, created_by, is_live)
          values (${hv}, ${versionA}, ${JSON.stringify(config)}::text::jsonb, 'customer', false)`;
      };
      const refusedLegacy = async (config: Record<string, unknown>) => {
        await legacyRow(config);
        const before = { state: await state(hv), others: await others() };
        const answer = record(await restoreH(versionA, liveAfterUndo));
        return { answer, unchanged: same(await state(hv), before.state) && same(await others(), before.others) };
      };
      const unrestorable = await refusedLegacy({ ...configA, gift: 'invalid (fictional)' });
      const foreignMedia = await refusedLegacy({ ...configA, gift: { ...(configA.gift ?? {}), enabled: true, qrisImageUrl: `/media/protected/${id}/${HEX}.png` } });
      check(`${backend}: G-046 an older version today's rules refuse is never restored and nothing is written: an unreadable section (422) and another invitation's protected image (D-040)`,
        unrestorable.answer.status === 422 && unrestorable.answer.body.error.code === 'UNRESTORABLE' && unrestorable.unchanged
          && foreignMedia.answer.status === 400 && foreignMedia.answer.body.error.code === 'INVALID_MEDIA' && foreignMedia.unchanged,
        [unrestorable, foreignMedia].map((r) => `${r.answer.status} ${r.answer.body?.error?.code}${r.unchanged ? '' : ' WROTE'}`).join(', '));

      // ADR-O16: a restore brings back words, dates and photos, never an older look (`keepStoredDesign`). An older row
      // that names a Premium palette and another font pairing is restored as content with today's design: both are
      // dropped, not judged, so the palette reaches no Standard invitation and B-041 has nothing left to refuse. Until
      // the lock this restore answered 403 THEME_NOT_ENTITLED. Its answer carries event ids (random per run), so only its
      // outcome joins the cross-writer comparison.
      await legacyRow({ ...configA, settings: { ...(configA.settings ?? {}), title: 'Row with another view (fictional)' }, theme: { ...(configA.theme ?? {}), paletteId: 'midnight', fontPairing: 'sans' } });
      const othersBeforeLook = await others();
      const designBeforeLook = ((await state(hv)).config as { theme?: Record<string, unknown> }).theme;
      const olderLook = await restoreH(versionA, liveAfterUndo);
      const afterLook = await state(hv);
      const lookConfig = afterLook.config as { theme?: Record<string, unknown>; settings?: { title?: string } };
      check(`${backend}: G-046 an older version with another look is restored as content only: its words return, the stored design stays, and its Premium palette and font pairing reach no row (ADR-O16)`,
        olderLook.status === 200 && olderLook.body.version === liveAfterUndo + 1 && lookConfig.settings?.title === 'Row with another view (fictional)'
          && same(lookConfig.theme, designBeforeLook) && !JSON.stringify(afterLook.config).includes('midnight') && coherent(afterLook) && same(await others(), othersBeforeLook),
        `${olderLook.status} ${JSON.stringify(olderLook.body?.error ?? lookConfig.theme ?? null)}`);
      results[backend].answers.push(JSON.stringify({ status: olderLook.status, restoredFrom: olderLook.body?.restoredFrom === versionA, next: olderLook.body?.version === liveAfterUndo + 1 }));
      const liveAfterLook = (olderLook.body?.version as number | undefined) ?? liveAfterUndo;

      // The latest row of a repeated number is that version: restoring A now stores it as one new live version, and the
      // history, in keyset pages of two, lists every number once, newest first, by that row, down to version 1.
      const latestA = { ...configA, settings: { ...(configA.settings ?? {}), title: 'Last row of version A (fictional)' } };
      await legacyRow(latestA);
      const othersBeforeLatest = await others();
      const restoredLatest = await restoreH(versionA, liveAfterLook);
      const afterLatest = await state(hv);
      check(`${backend}: G-046 a version number written more than once restores its latest row as one new live version, and the kept event keeps its id`,
        restoredLatest.status === 200 && restoredLatest.body.version === liveAfterLook + 1 && (afterLatest.config as any).settings?.title === latestA.settings.title
          && same((afterLatest.config as any).events.map((event: { id: string }) => event.id), [akadId]) && coherent(afterLatest) && same(await others(), othersBeforeLatest),
        `${restoredLatest.status} ${JSON.stringify(restoredLatest.body?.error ?? restoredLatest.body?.version)}`);
      const pages: number[][] = [];
      const listed: Array<{ versionNo: number; config: unknown }> = [];
      let cursor: number | undefined;
      for (let page = 0; page < 20; page++) {
        const history = await loadVersionHistory(hv, owner.id, { before: cursor, limit: 2 });
        if (!history) break;
        pages.push(history.versions.map((version) => version.versionNo));
        listed.push(...history.versions);
        if (!history.more) break;
        cursor = history.versions.at(-1)?.versionNo;
      }
      const numbers = (await sql`select distinct version_no from invitation_versions where invitation_id = ${hv} order by version_no desc`).map((row) => row.version_no as number);
      const listedA = listed.find((version) => version.versionNo === versionA)?.config as { settings?: { title?: string } } | undefined;
      check(`${backend}: G-046 the history pages through every version once, newest first, each number by its latest row, down to version 1; another customer sees none`,
        same(listed.map((version) => version.versionNo), numbers) && numbers.at(-1) === 1 && pages.every((page) => page.length > 0 && page.length <= 2)
          && listedA?.settings?.title === latestA.settings.title && (await loadVersionHistory(hv, other.id, { limit: 2 })) === null,
        JSON.stringify(pages));
      results[backend].answers.push(JSON.stringify(pages));

      await signIn(other);
      const intruder = record(await call(backend, 'PATCH', id, { quote: { ...quote, text: 'Not yours' }, expectedVersion: 4 }));
      const peek = record(await call(backend, 'GET', id));
      await signIn(admin);
      const administrator = record(await call(backend, 'PATCH', id, { quote: { ...quote, text: 'Admin' }, expectedVersion: 4 }));
      await signIn(null);
      const anonymous = record(await call(backend, 'PATCH', id, { quote: { ...quote, text: 'Anonim' }, expectedVersion: 4 }));
      const afterRefusals = await state(id);
      check(`${backend}: another customer gets "not found", an administrator and a signed-out request are refused, nothing is written`,
        intruder.status === 404 && peek.status === 404 && administrator.status === 403 && anonymous.status === 401 && afterRefusals.versions.length === 5 && (afterRefusals.config as any).quote.text === 'No version');
      results[backend].states.push(afterRefusals);
    }

    check('both writers give the same answers, step by step', same(results.next.answers, results.rust.answers),
      results.next.answers.map((answer, i) => (answer === results.rust.answers[i] ? '' : `#${i}: ${answer} ≠ ${results.rust.answers[i]}`)).filter(Boolean).join('; ').slice(0, 400));
    check('both writers store the same rows', same(results.next.states, results.rust.states));

    // The Rust writer's lost answers.
    await signIn(owner);
    const lost = await invitation(owner.id, 'lost');
    const once = proxy(['forward-drop']);
    const onceUrl = await listen(once.handler);
    const replayed = await call('rust', 'PATCH', lost, { quote: { enabled: true, text: 'Sekali' }, expectedVersion: 1 }, onceUrl);
    const afterOnce = await state(lost);
    check('rust: a lost answer is retried under its key and replayed, written once, never a conflict',
      replayed.status === 200 && replayed.body.version === 2 && once.seen.length === 2 && once.seen[0].key === once.seen[1].key && once.seen[1].replayed === 'true' && same(afterOnce.versions, [[1, false], [2, true]]),
      JSON.stringify(once.seen.map((s) => [s.status, s.replayed])));
    const twice = proxy(['forward-drop', 'forward-drop']);
    const twiceUrl = await listen(twice.handler);
    const unconfirmed = await call('rust', 'PATCH', lost, { quote: { enabled: true, text: 'Dua kali hilang' }, expectedVersion: 2 }, twiceUrl);
    const next = await call('rust', 'PATCH', lost, { quote: { enabled: true, text: 'From a previous version' }, expectedVersion: 2 });
    const afterTwice = await state(lost);
    check('rust: two lost answers report "unconfirmed"; the write committed once and the next save from the old version meets the conflict',
      unconfirmed.status === 503 && unconfirmed.body.error.code === 'SAVE_UNCONFIRMED' && afterTwice.versions.length === 3 && next.status === 409 && next.body.error.details.currentVersion === 3,
      `${unconfirmed.status} ${next.status}`);

    // Exactly one writer per call.
    const down = await call('rust', 'PATCH', lost, { quote: { enabled: true, text: 'API mati' }, expectedVersion: 3 }, 'http://127.0.0.1:9');
    check('rust with the API down writes nothing and never falls back to the TypeScript writer', down.status === 503 && (await state(lost)).versions.length === 3);
    const counter = proxy([]);
    const counterUrl = await listen(counter.handler);
    const viaNext = await call('next', 'PATCH', lost, { quote: { enabled: true, text: 'Through Next' }, expectedVersion: 3 }, counterUrl);
    check('next never calls the API', viaNext.status === 200 && viaNext.body.version === 4 && counter.seen.length === 0);
    const flips: Answer[] = [];
    for (const [i, backend] of (['rust', 'next', 'rust'] as const).entries()) {
      flips.push(await call(backend, 'PATCH', lost, { quote: { enabled: true, text: `Balik ${i}` }, expectedVersion: 4 + i }));
    }
    const afterFlips = await state(lost);
    check('flipping BACKEND_CONTENT back and forth keeps one version sequence and one live row',
      flips.map((f) => f.body?.version).join() === '5,6,7' && afterFlips.versions.map(([n]) => n).join() === '1,2,3,4,5,6,7' && coherent(afterFlips) && (afterFlips.config as any).quote.text === 'Balik 2');
  } finally {
    const ids = created.invitations;
    await sql`delete from guest_messages where invitation_id = any(${ids}::int[])`;
    // D-139: a party the pass seated has an analytics row, which names its guest.
    await sql`delete from analytics_events where guest_id in (select id from guests where invitation_id = any(${ids}::int[]))`;
    await sql`delete from guests where invitation_id = any(${ids}::int[])`;
    await sql`delete from payments where order_id = any(${created.orders}::int[])`;
    await sql`delete from orders where id = any(${created.orders}::int[])`;
    await sql`delete from invitation_versions where invitation_id = any(${ids}::int[])`;
    // I-21's planted guest photo is a media row; it goes before its invitation (the foreign key refuses otherwise).
    await sql`delete from media_assets where invitation_id = any(${ids}::int[])`;
    await sql`delete from invitations where id = any(${ids}::int[])`;
    await sql`delete from users where id = any(${created.users}::int[])`;
    await sql`delete from api_idempotency_keys where scope like 'content:%' and (string_to_array(scope, ':'))[3] = any(${ids.map(String)}::text[])`;
    const [left] = await sql`select (select count(*) from invitations where id = any(${ids}::int[]))::int as invitations,
      (select count(*) from users where clerk_user_id like ${`user_contentapi_%_${tag}`})::int as users,
      (select count(*) from api_idempotency_keys where scope like 'content:%' and (string_to_array(scope, ':'))[3] = any(${ids.map(String)}::text[]))::int as keys,
      (select count(*) from orders where id = any(${created.orders}::int[]))::int as orders,
      (select count(*) from guests where invitation_id = any(${ids}::int[]))::int as guests,
      (select count(*) from media_assets where invitation_id = any(${ids}::int[]))::int as media`;
    check('the fixture leaves no row behind',
      left.invitations === 0 && left.users === 0 && left.keys === 0 && left.orders === 0 && left.guests === 0 && left.media === 0, JSON.stringify(left));
    for (const server of servers) server.close();
    await sql.end();
  }
  console.log(failures ? `verify-content-api: ${failures} FAILED, ${passes} passed` : `verify-content-api: all ${passes} checks passed`);
  process.exit(failures ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

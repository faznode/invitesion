/**
 * B-037 + I-08 end to end (D-055): the wizard's server actions (`app/create/actions.ts`: the typed preview's update, the save,
 * the save after signing in) and the catalog's creation path through both content writers, against a running Rust API and
 * a scratch database, through the typed client and the service signature. Only Next.js's request primitives (a cookie jar
 * stands in for the browser's) and Clerk's session are stubbed.
 *
 *   POSTGRES_URL=… API_BASE_URL=http://127.0.0.1:8090 INTERNAL_API_SECRET=… OWNER_TOKEN_JWKS_PORT=8091 \
 *     OWNER_TOKEN_ISSUER=https://clerk.invitesion.test OWNER_TOKEN_AUTHORIZED_PARTIES=http://127.0.0.1:3100 \
 *     npx tsx scripts/verify-creation-api.ts
 *
 * It proves, through each writer: typing stores nothing on the server (the content is in the visitor's cookie only); a
 * signed-out save keeps the content and sends the visitor to sign in with the way back; after signing in, the save makes
 * exactly one DRAFT for the signed-in owner with the purchased theme row, the event type, the new-invitation defaults,
 * the typed names and date, version 1 and the draft key, and clears the cookie; a lost answer resent with the same key, a
 * double tap and two concurrent saves all find that one draft, and so do saves queued behind a signed-in save after it
 * cleared the cookie (they carry only the wizard's key: s33's browser defect); a save without a valid key is refused;
 * a Premium theme is created on its Premium row; hostile,
 * right-to-left and long names are stored as text and render escaped; the trial preview equals the owner preview of the
 * stored draft; an administrator is refused. Across writers: the same stored rows, and a key used through one writer
 * finds its draft through the other. Exactly one writer per call: with the API down under `rust` nothing is written and
 * the outcome is "unconfirmed", and `next` never calls it. Flag off: the wizard's actions refuse.
 *
 * B.11 (ADR-O22, D-091; docs/build/contracts.md §9): for each of the four excluded categories the lookup creation uses
 * answers nothing, the wizard's actions answer the theme as unknown and keep no cookie, the dashboard's link and picker
 * answer `error=category`, and `createDraftNext`, `POST /v1/invitations` and the one entry refuse the stored row with
 * `category-excluded`; in every case no `invitations` row and no `templates` row is written. Without a template, `aqiqah`
 * and `khitanan` are refused the same way. One creation per active group still creates, each active category on the
 * tasyakuran form included, and a stored invitation of each excluded category still opens and saves through both writers.
 *
 * Fixture rows are fictional, tagged per run and removed.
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
const jar = new Map<string, string>();
const cookieStore = {
  get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) as string } : undefined),
  getAll: () => [...jar].map(([name, value]) => ({ name, value })),
  set: (name: string, value: string, options?: { maxAge?: number }) => {
    if (options?.maxAge === 0 || value === '') jar.delete(name);
    else jar.set(name, value);
  },
};
const stubs: Record<string, unknown> = {
  'server-only': {},
  'next/navigation': { redirect: (url: string) => { throw new Error(`redirect ${url}`); }, notFound: () => { throw new Error('notFound'); } },
  'next/cache': { revalidatePath: () => {}, revalidateTag: () => {} },
  'next/headers': { headers: async () => new Headers(), cookies: async () => cookieStore },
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
const DOWN = 'http://127.0.0.1:9';

let failures = 0;
let passes = 0;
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

/** Renders with the clock held at `fixed`, so two renders differ only by what they are given (the countdown reads the time). */
function atFixedTime<T>(fixed: number, render: () => T): T {
  const RealDate = Date;
  class FixedDate extends RealDate {
    constructor(...args: unknown[]) {
      super(...((args.length ? args : [fixed]) as [number]));
    }
    static now() {
      return fixed;
    }
  }
  globalThis.Date = FixedDate as DateConstructor;
  try {
    return render();
  } finally {
    globalThis.Date = RealDate;
  }
}

type Backend = 'next' | 'rust';

async function main() {
  const { client: sql } = await import('../lib/db/drizzle');
  const actions = await import('../app/create/actions');
  const { createDraftInvitation, prepareDraftRequest } = await import('../lib/invitation/creation');
  const { creationOccasionId } = await import('../lib/invitation/creation-rules');
  const { getTemplateRowBySlug } = await import('../lib/invitation/template-sync');
  const { getTemplateBySlug } = await import('../lib/invitation/templates');
  const { decodeTrialState, initialDraftConfig } = await import('../lib/invitation/trial');
  const { trialPreviewProps } = await import('../lib/invitation/trial-preview');
  const { loadPublicInvitation } = await import('../lib/invitation/public');
  const { PublicInvitationRenderer } = await import('../components/invitation/public-renderer');
  const { createElement } = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const jose = await import('jose');

  const tag = randomUUID().replaceAll('-', '').slice(0, 10);
  const created = { users: [] as number[], templates: [] as number[] };

  async function user(name: string, role: 'CUSTOMER' | 'ADMIN') {
    const clerk = `user_creationapi_${name}_${tag}`;
    const [row] = await sql`insert into users (email, clerk_user_id, role) values (${`creation-api-${name}-${tag}@example.invalid`}, ${clerk}, ${role}) returning id`;
    created.users.push(row.id);
    return { id: row.id as number, clerk };
  }
  const draftsOf = async (owner: number) =>
    sql`select id, slug, template_id, event_type, status, creation_key, config from invitations where user_id = ${owner} order by id`;
  const versionsOf = async (id: number) => sql`select version_no, is_live, config from invitation_versions where invitation_id = ${id} order by version_no, id`;
  const invitationCount = async () => Number((await sql`select count(*)::int as n from invitations`)[0].n);

  // Owner tokens: RS256 keys served as the API's JWKS, from the key file the other acceptance scripts share for this API
  // instance (named by a hash of its secret): the API refetches its JWKS for an unknown `kid` at most once per 30 s.
  const keyFile = join(tmpdir(), `invitesion-rsvp-acceptance-${createHash('sha256').update(SECRET).digest('hex').slice(0, 16)}.json`);
  const stored = existsSync(keyFile) ? (JSON.parse(readFileSync(keyFile, 'utf8')) as { kid: string; privateJwk: JsonWebKey; publicJwk: JsonWebKey }) : null;
  const kid = stored?.kid ?? `creation-api-${tag}`;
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

  /** Runs a server action under a writer; a redirect is an answer, not a failure. */
  async function act<T>(backend: Backend, run: () => Promise<T>, apiBase = API): Promise<{ result?: T; redirect?: string }> {
    env.BACKEND_CONTENT = backend;
    env.API_BASE_URL = apiBase;
    try {
      return { result: await run() };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (message.startsWith('redirect ')) return { redirect: message.slice('redirect '.length) };
      throw error;
    } finally {
      delete env.BACKEND_CONTENT;
      env.API_BASE_URL = API;
    }
  }
  const editorId = (redirect?: string) => Number(/^\/dashboard\/invitations\/(\d+)\/edit$/.exec(redirect ?? '')?.[1] ?? NaN);
  const values = (slug: string, first: string, second: string) => ({ slug, first, second, date: '2027-02-14', time: '10:30', zone: 'Asia/Makassar' as const });
  /** The owner preview of a stored draft exactly as `/preview/[id]` renders it, and its row as the renderer receives it. */
  const ownerPreview = async (slug: string, at: number) => {
    const data = await loadPublicInvitation(slug, undefined, true);
    if (!data) return { html: '', invitation: null };
    const html = atFixedTime(at, () =>
      renderToStaticMarkup(
        createElement(PublicInvitationRenderer, {
          invitation: data.invitation, config: data.config, guest: null, preview: true, media: data.media, messages: data.messages,
          totalMessages: data.totalMessages, hiddenMessageCount: data.hiddenMessageCount, readOnly: data.readOnly, status: {}, imageVariants: data.imageVariants,
        }),
      ),
    );
    return { html, invitation: data.invitation };
  };

  env.FLAG_CREATION_WIZARD = 'on';
  const owner = await user('owner', 'CUSTOMER');
  const other = await user('other', 'CUSTOMER');
  const admin = await user('admin', 'ADMIN');
  const sage = getTemplateBySlug('sage-garden')!;
  const ivory = getTemplateBySlug('eternal-ivory')!;

  try {
    if (env.FLAG_OCCASION_PROFILES === 'on') {
      const { invitationTemplates } = await import('../lib/invitation/templates');
      const { OCCASIONS } = await import('../lib/occasions/registry');
      const { creationEventType, profileFormFor } = await import('../lib/occasions/profile-form');
      await signIn(owner);
      for (const occasion of OCCASIONS.filter((entry) => entry.status === 'active')) {
        const theme = invitationTemplates.find((entry) => entry.category === occasion.id)!;
        const form = profileFormFor(occasion.id)!;
        const required = form.fields.secondRequired;
        const input = { ...values(theme.slug, 'Alex Linden', form.fields.second ? 'Sam Linden' : ''), ...(form.fields.fact && { fact: 'Milestone 27' }) };
        const template = await getTemplateRowBySlug(theme.slug);
        if (!template) throw new Error(`No creatable theme for ${occasion.id}`);
        for (const backend of ['next', 'rust'] as const) {
          if (required) {
            const missing = await act(backend, () => actions.saveTrial({ ...input, second: '' }, randomUUID()));
            check(`${backend}: ${occasion.id} requires both partners`, missing.result?.ok === false && Boolean(missing.result.errors.second));
          }
          // Each writer must insert its own row, not replay the other writer's key.
          const draftKey = randomUUID();
          const saved = await act(backend, () => actions.saveTrial(input, draftKey));
          const [draft] = await sql`select id, event_type, occasion_id, config, slug from invitations where user_id = ${owner.id} and creation_key = ${draftKey}`;
          const config = initialDraftConfig(template.defaultConfig, form.eventType, { input, key: draftKey }, env, occasion.id).config;
          const versions = draft ? await versionsOf(draft.id) : [];
          check(`${backend}: ${occasion.id} uses its profile and version one matches the trial`,
            draft?.id === editorId(saved.redirect) && draft?.occasion_id === occasion.id && draft.event_type === creationEventType(occasion.id) &&
            same(draft.config, config) && versions.length === 1 && same(versions[0].config, config), saved.redirect);
          const html = draft ? (await ownerPreview(draft.slug, Date.now())).html : '';
          check(`${backend}: ${occasion.id} renders the typed fields`, html.includes(input.first) && (!input.second || html.includes(input.second)) && (!input.fact || html.includes(input.fact)));
        }
      }
      if (failures) throw new Error(`E.3: ${failures} profile checks failed`);
      console.log(`verify-creation-api: all ${passes} profile checks passed`);
      return;
    }
    const rows: Record<Backend, unknown[]> = { next: [], rust: [] };
    for (const backend of ['next', 'rust'] as const) {
      jar.clear();
      await signIn(null);
      const typed = values(sage.slug, `Sari ${backend} ${tag}`, 'Budi');
      const wizardKey = randomUUID();

      const before = await invitationCount();
      const update = await act(backend, () => actions.updateTrial(typed, wizardKey));
      const state = decodeTrialState(jar.get('inv_trial'));
      check(`${backend}: typing updates the preview and stores nothing on the server`,
        update.result?.ok === true && (await invitationCount()) === before && state?.first === typed.first && state?.key === wizardKey);

      const signedOut = await act(backend, () => actions.saveTrial(typed, wizardKey));
      check(`${backend}: a signed-out save keeps the content and asks to sign in with the way back`,
        signedOut.redirect === '/sign-in?redirect_url=%2Fcreate%2Fsave' && decodeTrialState(jar.get('inv_trial'))?.key === state?.key && (await invitationCount()) === before);

      await signIn(owner);
      const kept = jar.get('inv_trial') as string;
      const saved = await act(backend, () => actions.confirmTrialSave());
      const id = editorId(saved.redirect);
      check(`${backend}: after signing in, the save creates the draft and opens the editor`, Number.isInteger(id), saved.redirect);
      check(`${backend}: the cookie is cleared after the save`, !jar.has('inv_trial'));

      const [draft] = await sql`select id, user_id, slug, template_id, event_type, status, creation_key, occasion_id, config from invitations where id = ${id}`;
      // E.2: the row stores its occasion id, the theme's category, by the rule both writers share.
      check(`${backend}: E.2 the draft stores its theme's category as its occasion id (${sage.category})`,
        draft?.occasion_id === sage.category && creationOccasionId(sage.category) === sage.category, String(draft?.occasion_id));
      const templateRow = await getTemplateRowBySlug(sage.slug);
      const expected = initialDraftConfig(templateRow?.defaultConfig, 'wedding', { input: typed, key: state!.key }).config;
      const versions = await versionsOf(id);
      check(`${backend}: the draft is the owner's, on the purchased theme row, a DRAFT wedding with the draft key`,
        draft?.user_id === owner.id && draft.template_id === templateRow?.id && draft.event_type === 'wedding' && draft.status === 'DRAFT' && draft.creation_key === state!.key);
      check(`${backend}: the stored config is the preview's (defaults, names, date)`, same(draft?.config, expected),
        `${(draft?.config as { couple?: { bride?: { nickName?: string } } })?.couple?.bride?.nickName}`);
      check(`${backend}: version 1, live, with the same config`, versions.length === 1 && versions[0].version_no === 1 && versions[0].is_live === true && same(versions[0].config, draft?.config));
      check(`${backend}: the slug comes from the typed names`, String(draft?.slug).startsWith(`sari-${backend}-${tag}-budi`), draft?.slug);
      rows[backend].push(sorted({ template: draft?.template_id, type: draft?.event_type, occasion: draft?.occasion_id ?? null, status: draft?.status, config: draft?.config === null ? null : 'set', versions: versions.length }));

      // A lost answer: the browser still holds the cookie and saves again; a double tap; two concurrent saves.
      jar.set('inv_trial', kept);
      const again = await act(backend, () => actions.confirmTrialSave());
      jar.set('inv_trial', kept);
      const [a, b] = await Promise.all([act(backend, () => actions.confirmTrialSave()), act(backend, () => actions.confirmTrialSave())]);
      const keyed = await sql`select id from invitations where user_id = ${owner.id} and creation_key = ${state!.key}`;
      check(`${backend}: a resend, a double tap and concurrent saves find the one draft`,
        editorId(again.redirect) === id && editorId(a.redirect) === id && editorId(b.redirect) === id && keyed.length === 1);

      const at = Date.now();
      const owned = await ownerPreview(draft?.slug as string, at);
      const trialHtml = owned.invitation
        ? atFixedTime(at, () => renderToStaticMarkup(createElement(PublicInvitationRenderer, trialPreviewProps(owned.invitation, expected))))
        : '';
      check(`${backend}: the trial preview equals the owner preview of the stored draft`, trialHtml.length > 1000 && trialHtml === owned.html, `${trialHtml.length} / ${owned.html.length}`);

      // Hostile, right-to-left and long names: stored as text, rendered escaped.
      jar.clear();
      const hostile = values(sage.slug, '<script>alert(1)</script>', `"><img src=x onerror=alert(1)> ${tag}`);
      await act(backend, () => actions.updateTrial(hostile, randomUUID()));
      const hostileId = editorId((await act(backend, () => actions.confirmTrialSave())).redirect);
      const [hostileRow] = await sql`select slug, config from invitations where id = ${hostileId}`;
      const hostileHtml = (await ownerPreview(hostileRow.slug, Date.now())).html;
      check(`${backend}: hostile names are stored verbatim and render escaped`,
        (hostileRow.config as { couple: { bride: { nickName: string } } }).couple.bride.nickName === '<script>alert(1)</script>' &&
          !hostileHtml.includes('<script>alert(1)') && !/<img[^>]*onerror=/i.test(hostileHtml) && hostileHtml.includes('&lt;script&gt;'),
        hostileRow.slug);
      jar.clear();
      const rtl = values(sage.slug, 'سارة', `محمد ${'ن'.repeat(40)}`);
      await act(backend, () => actions.updateTrial(rtl, randomUUID()));
      const rtlId = editorId((await act(backend, () => actions.confirmTrialSave())).redirect);
      const [rtlRow] = await sql`select slug, config from invitations where id = ${rtlId}`;
      check(`${backend}: right-to-left and long names are stored intact; the slug falls back to the theme name`,
        (rtlRow.config as { couple: { groom: { nickName: string } } }).couple.groom.nickName === rtl.second && String(rtlRow.slug).startsWith('sage-garden'), rtlRow.slug);

      // A Premium theme is created on its Premium row (the price anchor of checkout).
      jar.clear();
      await act(backend, () => actions.updateTrial(values(ivory.slug, `Alya ${backend} ${tag}`, 'Raka'), randomUUID()));
      const premiumId = editorId((await act(backend, () => actions.confirmTrialSave())).redirect);
      const [premiumRow] = await sql`select i.config, t.is_premium from invitations i join templates t on t.id = i.template_id where i.id = ${premiumId}`;
      check(`${backend}: a Premium theme is created on its Premium row with its catalog id`,
        premiumRow?.is_premium === true && (premiumRow.config as { theme: { templateId: number } }).theme.templateId === ivory.id);

      // s33's browser defect at the action level: signed in, the wizard saves directly; taps queued behind that save
      // arrive after it cleared the cookie and carry only the wizard's key. They must find its draft, not mint new ones.
      jar.clear();
      const tapKey = randomUUID();
      const tapped = values(sage.slug, `Tap ${backend} ${tag}`, 'Tiga');
      const firstTap = await act(backend, () => actions.saveTrial(tapped, tapKey));
      const clearedByFirst = !jar.has('inv_trial');
      const queued = [await act(backend, () => actions.saveTrial(tapped, tapKey)), await act(backend, () => actions.saveTrial(tapped, tapKey))];
      const tappedRows = await sql`select id from invitations where user_id = ${owner.id} and creation_key = ${tapKey}`;
      check(`${backend}: signed in, saves queued behind the first (its cookie cleared) carry the wizard's key and find the one draft`,
        clearedByFirst && Number.isInteger(editorId(firstTap.redirect)) && queued.every((tap) => editorId(tap.redirect) === editorId(firstTap.redirect)) && tappedRows.length === 1,
        `${tappedRows.length} row(s)`);
    }
    check('both writers store the same rows', same(rows.next, rows.rust));

    // A key used through one writer finds its draft through the other (the key is on the row, not in either writer).
    jar.clear();
    await signIn(other);
    await act('next', () => actions.updateTrial(values(sage.slug, `Lintas ${tag}`, 'Writer'), randomUUID()));
    const crossKept = jar.get('inv_trial') as string;
    const viaNext = editorId((await act('next', () => actions.confirmTrialSave())).redirect);
    jar.set('inv_trial', crossKept);
    const viaRust = editorId((await act('rust', () => actions.confirmTrialSave())).redirect);
    check('a key used through the TypeScript writer finds its draft through the Rust writer', Number.isInteger(viaNext) && viaNext === viaRust);

    // Another owner holding the same cookie gets a draft of their own, never the first owner's.
    jar.set('inv_trial', crossKept);
    await signIn(owner);
    const ownersOwn = editorId((await act('rust', () => actions.confirmTrialSave())).redirect);
    check("a key is scoped to its owner: another owner's save makes their own draft", Number.isInteger(ownersOwn) && ownersOwn !== viaNext);

    // Exactly one writer: the API down under `rust` writes nothing and reports "unconfirmed"; `next` never calls it.
    jar.clear();
    await act('next', () => actions.updateTrial(values(sage.slug, `Mati ${tag}`, 'Api'), randomUUID()));
    const downKept = jar.get('inv_trial') as string;
    const countBefore = (await draftsOf(owner.id)).length;
    const down = await act('rust', () => actions.confirmTrialSave(), DOWN);
    check('rust with the API down: nothing written, "unconfirmed", the content kept',
      down.result?.ok === false && /not confirmed yet/.test(down.result.message ?? '') && (await draftsOf(owner.id)).length === countBefore && jar.get('inv_trial') === downKept);
    const viaNextDown = await act('next', () => actions.confirmTrialSave(), DOWN);
    check('next with the API down creates the draft without calling it', Number.isInteger(editorId(viaNextDown.redirect)));

    // An administrator is refused; the flag off refuses the wizard's actions.
    jar.clear();
    await signIn(admin);
    const adminSave = await act('next', () => actions.saveTrial(values(sage.slug, `Admin ${tag}`, 'X'), randomUUID()));
    check('an administrator is refused and nothing is written', adminSave.result?.ok === false && (await draftsOf(admin.id)).length === 0);
    jar.clear();
    await signIn(owner);
    const ownerDrafts = (await draftsOf(owner.id)).length;
    const keyless = await act('next', () => actions.saveTrial(values(sage.slug, `Key ${tag}`, 'Hilang'), 'not-a-key'));
    check('a save without a valid draft key is refused: no cookie, nothing written',
      keyless.result?.ok === false && !jar.has('inv_trial') && (await draftsOf(owner.id)).length === ownerDrafts);
    env.FLAG_CREATION_WIZARD = 'off';
    jar.clear();
    const off = await act('next', () => actions.updateTrial(values(sage.slug, 'Flag', 'Off'), randomUUID()));
    check('flag off: the wizard refuses and sets no cookie', off.result?.ok === false && !jar.has('inv_trial'));
    env.FLAG_CREATION_WIZARD = 'on';

    // The catalog's creation path without the wizard (flag off): an empty draft from the theme, version 1, a key.
    await signIn(owner);
    for (const backend of ['next', 'rust'] as const) {
      const row = await getTemplateRowBySlug(sage.slug);
      env.BACKEND_CONTENT = backend;
      const outcome = await createDraftInvitation({ userId: owner.id, ownerToken: async () => session.token }, { eventType: 'wedding', template: row, title: row!.name });
      delete env.BACKEND_CONTENT;
      const plain = outcome.kind === 'created' ? (await sql`select config, creation_key from invitations where id = ${outcome.invitationId}`)[0] : null;
      const expectedPlain = prepareDraftRequest({ eventType: 'wedding', template: row, title: row!.name }).config;
      check(`${backend}: the catalog path creates an empty draft from the theme with version 1 and a key`,
        outcome.kind === 'created' && same(plain?.config, expectedPlain) && typeof plain?.creation_key === 'string' && (await versionsOf(outcome.invitationId)).length === 1);
    }

    // B.11 (ADR-O22, D-091; docs/build/contracts.md §9; AR-04): a new invitation cannot start from an excluded category.
    // Every entry point answers before a template row, a cookie or a draft exists; each writer refuses the stored row with
    // `category-excluded` and writes nothing; without a template the two forms no active category resolves to are
    // refused; every active group still creates, the five active categories on the tasyakuran form included; and a stored
    // invitation of an excluded category still opens and saves. This replaces B-032's creation checks: a memorial
    // (tahlilan) can no longer be created. Its sober defaults stay pinned on the config in tests/b032-memorial.test.ts, and
    // "a celebration on the tasyakuran form is created as before" is now proven on the active categories of that form.
    const { CATALOG_GROUPS, EXCLUDED_CATEGORIES, isExcludedCategory } = await import('../lib/catalog/discovery');
    const { createDraftNext } = await import('../lib/invitation/create-next');
    const { createDraftThroughApi } = await import('../lib/invitation/create-api');
    const { loadEditorContent, saveInvitationContent } = await import('../lib/invitation/content');
    const { defaultFamilyFor } = await import('../lib/invitation/families');
    const { catalogDefaultConfig } = await import('../lib/invitation/template-defaults');
    const { templateEventTypes } = await import('../lib/invitation/template-event-types');
    const { invitationTemplates } = await import('../lib/invitation/templates');
    const { encodeTrialState } = await import('../lib/invitation/trial');
    const useTemplatePage = (await import('../app/(customer)/dashboard/templates/use/page')).default;
    const { useTemplate } = await import('../app/(customer)/dashboard/templates/actions');

    type Stored = { settings?: { occasion?: string; countdown?: boolean }; theme?: { familyId?: string; templateId?: number }; ceremonyProfile?: { nickName?: string } } | null;
    type TemplateRow = { id: number; name: string; category: string; defaultConfig: unknown };
    const EXCLUDED_REFUSAL = { kind: 'creation', issues: [{ path: 'templateCategory', reason: 'category-excluded' }] };
    const REFUSED_LINK = '/dashboard/templates?error=category';
    const themeOf = (category: string) => invitationTemplates.find((template) => template.category === category)!;
    const excludedThemes = EXCLUDED_CATEGORIES.map(themeOf);
    const templateCount = async () => Number((await sql`select count(*)::int as n from templates`)[0].n);
    const caller = { userId: owner.id, ownerToken: async () => session.token };

    // Before this run stores any row of an excluded theme: the lookup and the wizard's actions.
    await signIn(owner);
    const before = { templates: await templateCount(), invitations: await invitationCount() };
    const lookups = [];
    for (const theme of excludedThemes) lookups.push(await getTemplateRowBySlug(theme.slug));
    check('B.11: the lookup creation uses answers nothing for an excluded theme and writes no templates row',
      lookups.every((row) => row === null) && (await templateCount()) === before.templates);
    for (const backend of ['next', 'rust'] as const) {
      const answered: string[] = [];
      for (const theme of excludedThemes) {
        jar.clear();
        const typed = values(theme.slug, `Nama ${backend} ${tag}`, 'Second');
        const update = await act(backend, () => actions.updateTrial(typed, randomUUID()));
        const save = await act(backend, () => actions.saveTrial(typed, randomUUID()));
        const noCookie = !jar.has('inv_trial');
        // Content kept before the category was excluded (a cookie from an earlier visit) is no draft either.
        jar.set('inv_trial', encodeTrialState({ v: 1, key: randomUUID(), ...typed }));
        const kept = await act(backend, () => actions.confirmTrialSave());
        const unknown = (answer: typeof update) => answer.result?.ok === false && answer.result.errors.slug === 'That design was not found.';
        const noDraft = kept.result?.ok === false && /No draft is waiting/.test(kept.result.message ?? '');
        if (!(unknown(update) && unknown(save) && noCookie && noDraft)) answered.push(theme.category);
      }
      jar.clear();
      check(`${backend}: B.11 the wizard's actions answer an excluded theme as unknown: no cookie, no templates row, no draft`,
        answered.length === 0 && (await templateCount()) === before.templates && (await invitationCount()) === before.invitations, answered.join(', '));
    }

    // A stored row of each excluded theme, as the seed stores it: a row is not an offer. Rows this run inserts are removed.
    const excludedRows: { theme: (typeof excludedThemes)[number]; row: TemplateRow }[] = [];
    for (const theme of excludedThemes) {
      const [existing] = await sql`select id, name, category, default_config as "defaultConfig" from templates where name = ${theme.name} order by id limit 1`;
      if (existing) {
        excludedRows.push({ theme, row: existing as TemplateRow });
        continue;
      }
      const [inserted] = await sql`
        insert into templates (name, category, is_premium, default_config)
        values (${theme.name}, ${theme.category}, ${theme.tier !== 'free'}, ${JSON.stringify(catalogDefaultConfig(theme))}::text::jsonb)
        returning id, name, category, default_config as "defaultConfig"`;
      created.templates.push(inserted.id);
      excludedRows.push({ theme, row: inserted as TemplateRow });
    }
    const stored = { templates: await templateCount(), invitations: await invitationCount() };
    const nothingWritten = async () => (await invitationCount()) === stored.invitations && (await templateCount()) === stored.templates;

    // Each writer on its own, then the one entry under each writer: refused, and nothing written.
    await signIn(owner);
    for (const { theme, row } of excludedRows) {
      const eventType = templateEventTypes[theme.category];
      const request = prepareDraftRequest({ eventType, template: row, title: row.name });
      const viaNext = await createDraftNext({ ...request, userId: owner.id });
      const viaApi = await createDraftThroughApi({ ...request, ownerToken: session.token as string });
      const viaFacade: unknown[] = [];
      for (const backend of ['next', 'rust'] as const) {
        env.BACKEND_CONTENT = backend;
        viaFacade.push(await createDraftInvitation(caller, { eventType, template: row, title: row.name }));
        delete env.BACKEND_CONTENT;
      }
      check(`B.11: ${theme.category} is refused with category-excluded through createDraftNext, POST /v1/invitations and the one entry; no invitations row, no templates row`,
        same(viaNext, EXCLUDED_REFUSAL) && same(viaApi, EXCLUDED_REFUSAL) && viaFacade.every((outcome) => same(outcome, EXCLUDED_REFUSAL)) && (await nothingWritten()),
        JSON.stringify({ next: viaNext, api: viaApi }).slice(0, 240));
    }
    for (const form of ['aqiqah', 'khitanan']) {
      const request = prepareDraftRequest({ eventType: form, template: null, title: `b11 ${form} ${tag}` });
      const viaNext = await createDraftNext({ ...request, userId: owner.id });
      const viaApi = await createDraftThroughApi({ ...request, ownerToken: session.token as string });
      check(`B.11: without a template, ${form} is refused with category-excluded through both writers and nothing is written`,
        same(viaNext, EXCLUDED_REFUSAL) && same(viaApi, EXCLUDED_REFUSAL) && (await nothingWritten()), JSON.stringify({ next: viaNext, api: viaApi }).slice(0, 240));
    }

    // The dashboard's entry points, with the wizard flag on and off: the catalog link (`/dashboard/templates/use?slug=`)
    // and the picker's action. An excluded theme is never passed on to the wizard and never reaches a writer.
    for (const flag of ['on', 'off'] as const) {
      env.FLAG_CREATION_WIZARD = flag;
      const answered: string[] = [];
      for (const { theme, row } of excludedRows) {
        const link = await act('next', () => useTemplatePage({ searchParams: Promise.resolve({ slug: theme.slug }) }));
        const form = new FormData();
        form.set('design', row.name);
        const picker = await act('next', () => useTemplate(form));
        if (link.redirect !== REFUSED_LINK || picker.redirect !== REFUSED_LINK) answered.push(`${theme.category}: ${link.redirect} / ${picker.redirect}`);
      }
      check(`B.11: wizard flag ${flag}: the catalog link and the picker's action refuse every excluded theme with error=category and write nothing`,
        answered.length === 0 && (await nothingWritten()), answered.join('; '));

      const numeric = new FormData();
      numeric.set('templateId', String(excludedRows[0].row.id));
      const repeated = new FormData();
      repeated.append('design', excludedRows[0].row.name);
      repeated.append('design', excludedRows[1].row.name);
      const invalid = '/dashboard/templates?error=invalid';
      const byNumber = await act('next', () => useTemplate(numeric));
      const byTwoNames = await act('next', () => useTemplate(repeated));
      check(`ADR-O49: wizard flag ${flag}: the picker rejects a numeric ID or repeated design field before category lookup`,
        byNumber.redirect === invalid && byTwoNames.redirect === invalid && (await nothingWritten()));
    }

    // Every active group still creates, through the catalog link without the wizard and each writer. The rule keys on the
    // category (D-091): each active category on the tasyakuran form, the one three excluded categories share, is created
    // as a celebration always was (B-032): the creation request's config exactly, no occasion, no countdown switch, the
    // form's own family with F-02 on and none with it off.
    env.FLAG_CREATION_WIZARD = 'off';
    try {
      const groupThemes = CATALOG_GROUPS.map((group) => ({ label: group.id, theme: themeOf(group.categories[0]) }));
      const celebrationThemes = Object.entries(templateEventTypes)
        .filter(([category, form]) => form === 'tasyakuran' && !isExcludedCategory(category))
        .map(([category]) => ({ label: category, theme: themeOf(category) }));
      const celebrations: Record<Backend, unknown[]> = { next: [], rust: [] };
      for (const backend of ['next', 'rust'] as const) {
        await signIn(owner);
        env.FLAG_DEFAULT_FAMILY = 'on';
        const failed: string[] = [];
        const unstamped: string[] = [];
        for (const { label, theme } of groupThemes) {
          const link = await act(backend, () => useTemplatePage({ searchParams: Promise.resolve({ slug: theme.slug }) }));
          const id = editorId(link.redirect);
          const [draft] = Number.isInteger(id)
            ? await sql`select i.event_type, i.occasion_id, t.category from invitations i join templates t on t.id = i.template_id where i.id = ${id} and i.user_id = ${owner.id}`
            : [];
          if (draft?.event_type !== templateEventTypes[theme.category] || draft?.category !== theme.category) failed.push(`${label}: ${link.redirect}`);
          if (draft?.occasion_id !== theme.category || creationOccasionId(theme.category) !== theme.category) unstamped.push(`${label}: ${draft?.occasion_id}`);
        }
        check(`${backend}: B.11 one creation per active group still creates through the catalog link (${groupThemes.map(({ label }) => label).join(', ')})`,
          failed.length === 0, failed.join('; '));
        check(`${backend}: E.2 each of those creations stores its theme's category as its occasion id`, unstamped.length === 0, unstamped.join('; '));

        // E.2: a creation without a template has no category to store, so it stores no occasion id.
        env.BACKEND_CONTENT = backend;
        const bare = await createDraftInvitation(caller, { eventType: 'wedding', template: null, title: `e2 bare ${backend} ${tag}` });
        delete env.BACKEND_CONTENT;
        const [bareRow] = bare.kind === 'created' ? await sql`select template_id, occasion_id from invitations where id = ${bare.invitationId}` : [];
        check(`${backend}: E.2 a creation without a template stores no occasion id`,
          bare.kind === 'created' && bareRow?.template_id === null && bareRow?.occasion_id === null, JSON.stringify(bare).slice(0, 200));

        const drifted: string[] = [];
        for (const [index, { label, theme }] of celebrationThemes.entries()) {
          const row = await getTemplateRowBySlug(theme.slug);
          const createWith = async (family: 'on' | 'off') => {
            env.FLAG_DEFAULT_FAMILY = family;
            env.BACKEND_CONTENT = backend;
            const outcome = await createDraftInvitation(caller, { eventType: 'tasyakuran', template: row, title: row!.name });
            delete env.BACKEND_CONTENT;
            const written = outcome.kind === 'created' ? (await sql`select config, occasion_id from invitations where id = ${outcome.invitationId}`)[0] : null;
            const config = (written?.config ?? null) as Stored;
            const expected = prepareDraftRequest({ eventType: 'tasyakuran', template: row, title: row!.name }).config;
            env.FLAG_DEFAULT_FAMILY = 'on';
            return {
              config,
              occasionId: (written?.occasion_id ?? null) as string | null,
              asRequested: same(config, expected) && config?.settings?.occasion === undefined && config?.settings?.countdown === undefined,
            };
          };
          const on = await createWith('on');
          if (!(on.asRequested && on.config?.theme?.familyId === defaultFamilyFor('tasyakuran'))) drifted.push(`${label} (F-02 on)`);
          // E.2: the form is shared by several categories; the column says which one this invitation is for.
          if (on.occasionId !== label) drifted.push(`${label} (occasion id ${on.occasionId})`);
          // B-032's switch, once per writer: with F-02 off no family is chosen, as for every theme.
          if (index === 0) {
            const off = await createWith('off');
            if (!(off.asRequested && off.config?.theme?.familyId === undefined)) drifted.push(`${label} (F-02 off)`);
          }
          celebrations[backend].push(sorted({ label, occasion: on.config?.settings?.occasion ?? null, family: on.config?.theme?.familyId ?? null }));
        }
        check(`${backend}: B.11 (D-091) each active category on the tasyakuran form is created as a celebration always was (${celebrationThemes.map(({ label }) => label).join(', ')})`,
          drifted.length === 0, drifted.join(', '));
      }
      check('B.11: both writers create the same drafts for the active categories on the tasyakuran form',
        celebrations.next.length === celebrationThemes.length && same(celebrations.next, celebrations.rust), JSON.stringify(celebrations).slice(0, 400));
    } finally {
      delete env.FLAG_DEFAULT_FAMILY;
      env.FLAG_CREATION_WIZARD = 'on';
    }

    // A stored invitation of an excluded category, made before ADR-O22, still opens and saves through each writer on its
    // own theme and form: nothing on this path reads the creation rule.
    for (const backend of ['next', 'rust'] as const) {
      await signIn(owner);
      const failed: string[] = [];
      for (const { theme, row } of excludedRows) {
        const eventType = templateEventTypes[theme.category];
        const config = prepareDraftRequest({ eventType, template: row, title: row.name }).config as Stored;
        const [made] = await sql`
          insert into invitations (user_id, template_id, slug, event_type, status, config)
          values (${owner.id}, ${row.id}, ${`b11-stored-${theme.category}-${backend}-${tag}`}, ${eventType}, 'DRAFT', ${JSON.stringify(config)}::text::jsonb)
          returning id`;
        await sql`insert into invitation_versions (invitation_id, version_no, config, created_by, is_live) values (${made.id}, 1, ${JSON.stringify(config)}::text::jsonb, 'customer', true)`;
        const opened = await loadEditorContent(made.id, owner.id);
        const nickName = `Hartono Family ${backend} ${tag}`;
        const saved = await saveInvitationContent(caller, { invitationId: made.id, patch: { ceremonyProfile: { nickName } }, expectedVersion: 1 }, { ...env, BACKEND_CONTENT: backend });
        const [after] = await sql`select template_id, event_type, config from invitations where id = ${made.id}`;
        const kept = after.config as Stored;
        const intact = after.template_id === row.id && after.event_type === eventType && kept?.theme?.templateId === theme.id && kept?.settings?.occasion === config?.settings?.occasion;
        if (!(opened?.version === 1 && saved.kind === 'saved' && saved.version === 2 && kept?.ceremonyProfile?.nickName === nickName && intact)) failed.push(`${theme.category}: ${saved.kind}`);
      }
      check(`${backend}: B.11 a stored invitation of each excluded category still opens and saves on its own theme (${excludedThemes.map((theme) => theme.category).join(', ')})`,
        failed.length === 0, failed.join('; '));
    }
  } finally {
    await sql`delete from invitation_versions where invitation_id in (select id from invitations where user_id = any(${created.users}))`;
    await sql`delete from invitations where user_id = any(${created.users})`;
    if (created.templates.length) await sql`delete from templates where id = any(${created.templates})`;
    await sql`delete from users where id = any(${created.users})`;
    for (const server of servers) server.close();
    await sql.end({ timeout: 5 });
  }

  console.log(failures ? `verify-creation-api: ${failures} of ${passes + failures} checks FAILED` : `verify-creation-api: all ${passes} checks passed`);
  process.exit(failures ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

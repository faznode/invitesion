#!/usr/bin/env node
/**
 * account-flow.mjs — walk a competitor's signed-in host workspace with a test account the owner prepared, and record
 *   sign-in → landing → every navigation destination → the controls, forms and requests of each screen.
 *
 * Intended to be read-only after sign-in. The only form it fills is the service's own login form, through the normal
 * UI. Afterwards it follows links (GET) and presses nothing: no draft is written, no guest added, nothing sent. It
 * never opens a sign-out, delete, cancel, export, payment or enrolment address, never follows a sample, showcase or
 * preview page, and it stops at a challenge, a verification step or a refused sign-in: the stop is the recorded
 * result. No stealth: the browser identifies itself as it is, and a challenge is never answered.
 *
 * A GET IS NOT ALWAYS A READ (incident, 2026-12-05, flow A-IDI-01). Following a sidebar link labelled "join affiliate"
 * answered 302 and the account then showed an affiliate dashboard with a referral code: the address most likely
 * enrolled the account. NEVER_OPEN now refuses join, affiliate, reseller, referral, enrol and their Indonesian
 * wordings. The list is a guard, not a proof: read a new platform's menu before walking it, and treat any link whose
 * label promises to join, start, activate or claim something as an action.
 *
 * Consequence, by design: an account that has no draft yet stays on its first-run screen, and a workspace built from
 * buttons is not walked at all. Everything behind them is "not reached by this tool", not "refused by the vendor".
 *
 * Kept: menu and control labels (48 characters at most; account-specific ones withheld), sanitized paths, form field
 * NAMES, request method, path, parameter NAMES and status, top-level key NAMES of first-party JSON. Never kept: the
 * account name, the password, values, bodies, cookies, tokens, identifiers, titles of record-specific pages.
 *
 * REA is the inspection instrument: `rea inspect-web-page` on every screen, and `rea inspect-web-network-capture` on a
 * HAR 1.2 file this tool writes from the session's own request events. That file is sanitized by construction (no
 * header, cookie, body or value is ever written), and it stays outside the repository.
 *
 *   source /vercel/share/work/tools/env.sh
 *   ACCOUNT_PASSWORD=… "$REA_NODE" tools/research/account-flow.mjs --plan tools/research/account-plan.json \
 *     --accounts "$INVITESION_PRIVATE_DIR/accounts.json" --out "$INVITESION_PRIVATE_DIR/accounts" [--only id,id]
 *
 * The accounts file lives outside the repository: { "<flow id>": { "user": "…", "scrub": ["name", "part"] } }.
 * The password comes from the environment and is written nowhere.
 */
import { execFile, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { NEVER_FOLLOW, paramNames, sanitizePath } from './flow-trace.mjs';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : 'true']] : acc), []));
const { REA_NODE, REA_BIN, CHROME_PATH, ACCOUNT_PASSWORD } = process.env;
const PORT = Number(args.port ?? 9223);
const CDP = `http://127.0.0.1:${PORT}`;
const CONCURRENCY = Number(args.concurrency ?? 3);
const BUDGET_MS = Number(args.budget ?? 110) * 1000;
const SPACING_MS = 1600;
const SETTLE_MS = Number(args.settle ?? 2600);

/** Addresses and labels the walk never opens: they end a session, change or remove a record, start a payment, or enrol the account in something. */
export const NEVER_OPEN = /(log-?out|sign-?out|signout|keluar|delete|hapus|remove|destroy|cancel|batal|unsubscribe|deactivate|close-account|impersonate|export|download|unduh|\.pdf|\.csv|\.xlsx|\.zip|\/pay|payment|bayar|checkout|purchase|invoice|subscribe|gabung|join|afiliator|affiliat|reseller|referral|referal|enrol|daftar|register|aktivasi|aktifkan|activate|claim|klaim|redeem|tukar|withdraw|tarik|mulai|start)/i;
const USER_FIELD = 'input[type=email], input[name*=mail i], input[id*=mail i], input[autocomplete=username], input[name*=user i], input[id*=user i], input[name=login], input[name=identifier], input[type=text]';
const SIGNALS = {
  upgrade: /(upgrade|premium|go pro|paket|berlangganan|aktivasi|aktifkan|activate|unlock|buka kunci|beli|bayar|pricing|harga|plan\b|trial|masa aktif|expired|kedaluwarsa|kadaluarsa)/i,
  empty: /(belum ada|belum memiliki|belum punya|no .{0,30} yet|you don.t have|nothing here|kosong|create your first|buat .{0,24} pertama|get started|mulai sekarang)/i,
  verify: /(verify your|verifikasi|check your email|cek email|konfirmasi email|kode otp|one-time|two-factor|2fa|kode verifikasi|confirm your email)/i,
  loginError: /(invalid|incorrect|salah|tidak cocok|tidak sesuai|wrong|doesn.t match|do not match|gagal|tidak ditemukan|couldn.t find|tidak terdaftar|not registered|these credentials)/i,
  challenge: /(just a moment|checking your browser|verify you are human|are you a robot|attention required|access denied|unusual traffic|captcha)/i,
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const keyNames = (text) => {
  try {
    const v = JSON.parse(text);
    const o = Array.isArray(v) ? v[0] : v;
    if (o && typeof o === 'object') return (Array.isArray(v) ? ['[]'] : []).concat(Object.keys(o).filter((k) => /^[A-Za-z_][\w.-]{0,30}$/.test(k)).slice(0, 14));
  } catch { /* not JSON */ }
  if (/^[\w.[\]%-]+=/.test(text)) return [...new URLSearchParams(text).keys()].filter((k) => /^[A-Za-z_][\w.[\]-]{0,30}$/.test(k)).slice(0, 14);
  return [];
};
// A label that is itself an address, or carries a query string or a code, can identify the account (a referral link did).
const scrubber = (terms) => (s) => (terms.some((t) => t && s.toLowerCase().includes(t.toLowerCase())) || /@|\d{6,}|https?:|www\.|[?&][\w-]+=|\b[A-Z0-9]{6,}\b/.test(s) ? '(withheld: account-specific)' : s);

const FACTS = `(() => {
  const clean = (s) => (s || '').replace(/\\s+/g, ' ').trim();
  const txt = (el) => clean(el.innerText || el.textContent || el.getAttribute('aria-label') || el.getAttribute('title')).slice(0, 48);
  const vis = (el) => { const r = el.getBoundingClientRect(); const st = getComputedStyle(el); return r.width > 4 && r.height > 4 && st.visibility !== 'hidden' && st.display !== 'none'; };
  const area = (el) => el.closest('aside,[class*=sidebar i],[class*=sidenav i],[id*=sidebar i]') ? 'sidebar' : el.closest('[role=tablist],[class*=tabs i]') ? 'tabs' : el.closest('[role=menu],[class*=dropdown i]') ? 'menu' : el.closest('[role=dialog],[class*=modal i]') ? 'dialog' : el.closest('nav,[role=navigation]') ? 'nav' : el.closest('header,[role=banner]') ? 'header' : el.closest('footer,[role=contentinfo]') ? 'footer' : 'main';
  const links = [...document.querySelectorAll('a[href]')].filter(vis).map((el) => ({ t: txt(el), h: el.href, a: area(el) })).filter((c) => c.t && c.h && !c.h.startsWith('javascript')).slice(0, 300);
  const buttons = [...document.querySelectorAll('button,[role=button],[role=tab],[role=menuitem],input[type=submit]')].filter(vis).map((el) => ({ t: txt(el) || clean(el.value).slice(0, 48), a: area(el), r: el.getAttribute('role') || el.tagName.toLowerCase(), d: el.disabled || el.getAttribute('aria-disabled') === 'true' })).filter((c) => c.t).slice(0, 120);
  const forms = [...document.forms].slice(0, 8).map((f) => ({ method: (f.getAttribute('method') || 'get').toLowerCase(), action: f.getAttribute('action') || '', fields: [...f.elements].filter((e) => e.name || e.type === 'password' || e.type === 'email').slice(0, 30).map((e) => (e.name || e.id || '?').slice(0, 30) + ':' + (e.type || e.tagName.toLowerCase()) + (e.required ? '*' : '')) }));
  const loose = [...document.querySelectorAll('input,select,textarea')].filter((e) => !e.form && vis(e)).slice(0, 30).map((e) => (e.name || e.id || e.getAttribute('aria-label') || e.placeholder || '?').slice(0, 30) + ':' + (e.type || e.tagName.toLowerCase()));
  const heads = [...document.querySelectorAll('h1,h2,h3')].filter(vis).map((h) => h.tagName.toLowerCase() + ': ' + txt(h)).filter((s) => s.length > 4).slice(0, 14);
  const body = clean(document.body ? document.body.innerText : '').slice(0, 6000);
  const captcha = !!document.querySelector('iframe[src*="challenges.cloudflare.com"],iframe[src*="recaptcha"],iframe[src*="hcaptcha"],.cf-turnstile,.g-recaptcha,.h-captcha,#challenge-form,#cf-challenge-running,[name="cf-turnstile-response"],[name="g-recaptcha-response"],[name="h-captcha-response"]');
  return { title: document.title.slice(0, 80), lang: document.documentElement.lang || '', links, buttons, forms, loose, heads, body, captcha, password: !!document.querySelector('input[type=password]'), nodes: document.getElementsByTagName('*').length };
})()`;
const NO_FACTS = { title: '', lang: '', links: [], buttons: [], forms: [], loose: [], heads: [], body: '', captcha: false, password: false, nodes: 0 };

async function facts(page) {
  for (let i = 0; i < 4; i += 1) {
    try { return await page.evaluate(FACTS); } catch { await sleep(900); }
  }
  return NO_FACTS;
}

function rea(argv, timeout = 60000) {
  if (!REA_NODE || !REA_BIN) return Promise.resolve({ ran: false, note: 'REA_NODE/REA_BIN not set' });
  return new Promise((resolve) => {
    execFile(REA_NODE, [REA_BIN, ...argv, '--json'], { maxBuffer: 128 * 1024 * 1024, timeout }, (err, stdout, stderr) => {
      const out = stdout ?? '';
      const ev = /"evidence_id"\s*:\s*"([^"]{6,})"/.exec(out) ?? /"(ev_[0-9a-f]{16})/.exec(out);
      resolve({ ran: true, exit: err ? (typeof err.code === 'number' ? err.code : 1) : 0, evidence: ev ? `${ev[1].slice(0, 19)}…` : null, bytes: out.length, out, stderr: err ? String(stderr ?? '').trim().slice(0, 240) : undefined });
    });
  });
}

async function robotsNote(origin) {
  try {
    const res = await fetch(`${origin}/robots.txt`, { redirect: 'follow', signal: AbortSignal.timeout(8000) });
    return `robots.txt ${res.status} (read and recorded; a signed-in account holder's bounded walk is not a crawl)`;
  } catch (e) { return `robots.txt unreachable (${e.name})`; }
}

/** HAR 1.2 from the session's own request events. Nothing sensitive is ever written: no header, cookie, body or value. */
function buildHar(events) {
  const entries = [];
  for (const r of events) {
    let u; try { u = new URL(r.url); } catch { continue; }
    if (!/^https?:$/.test(u.protocol)) continue;
    entries.push({
      startedDateTime: new Date(r.started).toISOString(), time: 0,
      request: { method: r.method, url: u.origin + sanitizePath(u.pathname), httpVersion: 'HTTP/2', cookies: [], headers: [], queryString: paramNames(u.search).map((name) => ({ name, value: '' })), headersSize: -1, bodySize: -1 },
      response: { status: r.status, statusText: '', httpVersion: 'HTTP/2', cookies: [], headers: r.mime ? [{ name: 'content-type', value: r.mime }] : [], content: { size: 0, mimeType: r.mime || 'application/octet-stream' }, redirectURL: '', headersSize: -1, bodySize: -1 },
      cache: {}, timings: { send: 0, wait: 0, receive: 0 },
    });
  }
  return { log: { version: '1.2', creator: { name: 'account-flow.mjs (sanitized by construction)', version: '1' }, entries } };
}

async function snapshot(page, ctx, rec, p, item, reqs, scrub, docStatus) {
  const f = await facts(page);
  const here = new URL(page.url());
  const site = here.hostname.split('.').slice(-2).join('.');
  const first = (u) => u.hostname === here.hostname || u.hostname === site || u.hostname.endsWith(`.${site}`);
  const path = sanitizePath(here.pathname);
  const recordPage = /:(slug|id|n|seg)/.test(path) && !p.firstParty;
  const calls = []; const third = new Set();
  for (const r of reqs.splice(0)) {
    let u; try { u = new URL(r.url); } catch { continue; }
    if (!/^https?:$/.test(u.protocol)) continue;
    rec.har.push(r);
    if (!first(u)) { third.add(u.hostname.split('.').slice(-2).join('.')); continue; }
    if (!['document', 'xhr', 'fetch', 'eventsource', 'websocket'].includes(r.type)) continue;
    const c = { method: r.method, path: sanitizePath(u.pathname), params: paramNames(u.search), type: r.type, status: r.status, mime: r.mime || null };
    if (r.bodyFields.length) c.bodyFields = r.bodyFields;
    if (r.answerKeys.length) c.answerKeys = r.answerKeys;
    calls.push(c);
  }
  const requests = [...new Map(calls.map((c) => [`${c.method} ${c.path} ${c.status}`, c])).values()].slice(0, 30);
  const mapLink = (l) => {
    try {
      const u = new URL(l.h);
      if (!/^https?:$/.test(u.protocol)) return null;
      return { label: scrub(l.t), to: first(u) ? sanitizePath(u.pathname) : `(external) ${u.hostname.split('.').slice(-2).join('.')}`, area: l.a };
    } catch { return null; }
  };
  const links = [...new Map(f.links.map(mapLink).filter(Boolean).map((l) => [`${l.label}|${l.to}`, l])).values()];
  const buttons = [...new Map(f.buttons.map((b) => [`${b.t}|${b.a}`, { label: scrub(b.t), area: b.a, role: b.r, ...(b.d ? { disabled: true } : {}) }])).values()];
  const labels = [...links.map((l) => l.label), ...buttons.map((b) => b.label), ...f.heads.map(scrub)];
  const formAction = (a) => { try { return sanitizePath(new URL(a, here).pathname); } catch { return '(unreadable)'; } };
  const step = {
    n: rec.steps.length + 1, action: item.label, from: item.area, depth: item.depth,
    screen: { path, title: recordPage ? '(withheld: record-specific page)' : scrub(f.title), headings: f.heads.map(scrub).slice(0, 12), lang: f.lang },
    controls: { links: links.slice(0, 70), buttons: buttons.slice(0, 40) },
    forms: f.forms.map((x) => ({ method: x.method, action: x.action ? formAction(x.action) : '(same page)', fields: x.fields })), looseFields: f.loose,
    requests, thirdParties: [...third].sort().slice(0, 25),
    signals: { upgrade: [...new Set(labels.filter((t) => SIGNALS.upgrade.test(t)))].slice(0, 8), emptyState: SIGNALS.empty.test(f.body), verification: SIGNALS.verify.test(f.body.slice(0, 1500)), challenge: f.captcha || SIGNALS.challenge.test(f.title) },
    result: { document: docStatus ?? requests.find((c) => c.type === 'document')?.status ?? null, signInWall: f.password, domNodes: f.nodes },
  };
  try {
    const s = await ctx.newCDPSession(page);
    const { targetInfo } = await s.send('Target.getTargetInfo');
    await s.detach().catch(() => {});
    const r = await rea(['inspect-web-page', CDP, targetInfo.targetId, '--observation-ms', '500']);
    step.rea = { command: 'inspect-web-page', ran: r.ran, exit: r.exit, evidence: r.evidence, bytes: r.bytes };
  } catch (e) { step.rea = { command: 'inspect-web-page', ran: false, note: String(e.message).split('\n')[0].slice(0, 80) }; }
  rec.steps.push(step);
  for (const l of links) if (['sidebar', 'nav', 'header', 'tabs', 'menu'].includes(l.area) && !rec.navigation.some((n) => n.label === l.label && n.to === l.to)) rec.navigation.push({ ...l, seenOn: path });
  for (const b of buttons) if (['sidebar', 'nav', 'header', 'tabs', 'menu'].includes(b.area) && !rec.navigation.some((n) => n.label === b.label && n.to === '(control, no address)')) rec.navigation.push({ label: b.label, to: '(control, no address)', area: b.area, seenOn: path });
  return { f, here, first };
}

/** Fill the service's own login form through its normal UI. Returns null when signed in, or the stopping point in words. */
async function signIn(page, p, account, rec) {
  const res = await page.goto(p.login, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => null);
  await sleep(3500);
  let f = await facts(page);
  const status = res ? res.status() : null;
  Object.assign(rec.login, {
    document: status, path: sanitizePath(new URL(page.url()).pathname), formFields: f.forms.flatMap((x) => x.fields).slice(0, 24), looseFields: f.loose.slice(0, 12), challengeWidget: f.captcha,
    otherWays: [...new Set([...f.buttons, ...f.links].map((c) => c.t).filter((t) => /(google|facebook|apple|microsoft|whatsapp|otp|magic|sso|kode|code)/i.test(t)))].slice(0, 6),
  });
  const user = page.locator(USER_FIELD).filter({ visible: true }).first();
  if (!(await user.count())) {
    const challenged = (status && status >= 400) || f.captcha || SIGNALS.challenge.test(`${f.title} ${f.body.slice(0, 800)}`);
    return challenged ? `challenge at the login page (document ${status}); no form offered` : `no e-mail field on the login page (document ${status})`;
  }
  await user.fill(account.user, { timeout: 8000 });
  let pass = page.locator('input[type=password]').filter({ visible: true }).first();
  if (!(await pass.count())) {
    rec.login.twoStep = true;
    await user.press('Enter');
    await sleep(4000);
    pass = page.locator('input[type=password]').filter({ visible: true }).first();
    if (!(await pass.count())) {
      f = await facts(page);
      if (f.captcha || SIGNALS.challenge.test(`${f.title} ${f.body.slice(0, 800)}`)) return 'challenge after the e-mail step';
      return SIGNALS.verify.test(f.body) ? 'a code or an e-mail link is asked after the e-mail step; no password field' : 'no password field after the e-mail step';
    }
  }
  await pass.fill(ACCOUNT_PASSWORD, { timeout: 8000 });
  const loginPath = new URL(page.url()).pathname;
  const gone = async () => new URL(page.url()).pathname !== loginPath && (await page.locator('input[type=password]').filter({ visible: true }).count()) === 0;
  await pass.press('Enter').catch(() => {});
  let ok = false;
  for (let i = 0; i < 20 && !ok; i += 1) { await sleep(600); ok = await gone().catch(() => false); }
  if (!ok) {
    const btn = page.locator('button[type=submit], input[type=submit]').filter({ visible: true }).first();
    if (await btn.count().catch(() => 0)) {
      rec.login.submit = 'button';
      await btn.click({ timeout: 5000 }).catch(() => {});
      for (let i = 0; i < 16 && !ok; i += 1) { await sleep(600); ok = await gone().catch(() => false); }
    }
  }
  await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
  await sleep(3000);
  f = await facts(page);
  const text = `${f.title} ${f.body}`;
  const signOut = [...f.links, ...f.buttons].some((c) => /(log ?out|sign ?out|keluar)/i.test(c.t));
  rec.login.after = { path: sanitizePath(new URL(page.url()).pathname), passwordFieldStillShown: f.password, challengeWidget: f.captcha, errorWording: SIGNALS.loginError.test(text), verificationWording: SIGNALS.verify.test(text), signOutControl: signOut };
  if (ok || (!f.password && (signOut || (!f.captcha && !SIGNALS.verify.test(text))))) { rec.login.outcome = 'signed in'; return null; }
  let why = 'the login form is still shown after submit; no message read';
  if (SIGNALS.verify.test(text) && !f.password) why = 'a verification step after submit';
  else if (f.captcha && SIGNALS.loginError.test(text)) why = 'the login form answered with an error while a challenge widget is on the form; which of the two refused is not readable';
  else if (f.captcha || SIGNALS.challenge.test(text.slice(0, 1500))) why = 'a challenge on the login form after submit';
  else if (SIGNALS.loginError.test(text)) why = 'the login form refused the sign-in (an error message is shown)';
  rec.login.outcome = why;
  return why;
}

async function walk(browser, p, account) {
  const ctx = browser.contexts()[0];
  const startUrl = new URL(p.login ?? p.start);
  const rec = { id: p.id, platform: p.platform, region: p.region, actor: p.login ? 'host, signed in with a test account the owner prepared' : 'visitor on the own fixture', origin: startUrl.origin, tracedAt: new Date().toISOString(), login: null, navigation: [], steps: [], stoppedBy: null, har: [] };
  const scrub = p.firstParty ? (s) => s : scrubber(account?.scrub ?? []);
  const page = await ctx.newPage();
  await page.setViewportSize({ width: 1280, height: 800 }).catch(() => {});
  const reqs = [];
  page.on('response', async (res) => {
    try {
      const rq = res.request();
      const entry = { method: rq.method(), url: rq.url(), type: rq.resourceType(), status: res.status(), mime: (res.headers()['content-type'] || '').split(';')[0], started: Date.now(), bodyFields: [], answerKeys: [] };
      const posted = rq.postData();
      if (posted) entry.bodyFields = keyNames(posted);
      reqs.push(entry);
      if (['xhr', 'fetch'].includes(entry.type) && entry.mime === 'application/json') { const t = await res.text(); if (t.length < 400000) entry.answerKeys = keyNames(t); }
    } catch { /* a response whose body is gone */ }
  });
  const t0 = Date.now();
  try {
    let landing = 'open the home page';
    if (p.login) {
      rec.robots = await robotsNote(startUrl.origin);
      rec.login = {};
      const stop = await signIn(page, p, account, rec);
      if (stop) {
        await snapshot(page, ctx, rec, p, { label: 'open the login page, fill the form and submit it', area: 'login', depth: 0 }, reqs, scrub, rec.login.document);
        rec.stoppedBy = stop;
        return rec;
      }
      landing = 'land after sign-in';
      // A redirect chain after sign-in can still be running: wait until the address stops changing and a document is drawn.
      for (let i = 0, lastUrl = ''; i < 10; i += 1) {
        const drawn = (await facts(page)).nodes > 40;
        if (drawn && page.url() === lastUrl) break;
        lastUrl = page.url();
        await sleep(1500);
      }
    } else {
      await page.goto(p.start, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await sleep(SETTLE_MS);
    }
    const seen = new Set(); const queued = new Set();
    const queue = [{ url: page.url(), label: landing, area: 'landing', depth: 0, current: true }, ...(p.seed ?? []).map((s) => ({ url: new URL(s, startUrl).href, label: `open ${s}`, area: 'seed', depth: 1 }))];
    const order = { sidebar: 0, nav: 1, header: 2, tabs: 3, menu: 4, main: 5, dialog: 6 };
    let last = Date.now();
    while (queue.length && rec.steps.length < (p.maxPages ?? 12)) {
      if (Date.now() - t0 > BUDGET_MS) { rec.stoppedBy = `time budget after ${rec.steps.length} screens`; break; }
      const item = queue.shift();
      const key = sanitizePath(new URL(item.url).pathname);
      if (seen.has(key)) continue;
      seen.add(key);
      let status = null;
      if (!item.current) {
        const wait = last + SPACING_MS - Date.now();
        if (wait > 0) await sleep(wait);
        const res = await page.goto(item.url, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => null);
        last = Date.now();
        status = res ? res.status() : null;
        await sleep(SETTLE_MS);
      }
      const snap = await snapshot(page, ctx, rec, p, item, reqs, scrub, status);
      seen.add(sanitizePath(snap.here.pathname));
      if (p.login && snap.f.password && item.depth > 0) { rec.stoppedBy = 'a sign-in wall inside the workspace: the session was not kept'; break; }
      if (item.depth >= (p.maxDepth ?? 2)) continue;
      const next = snap.f.links.filter((l) => {
        let u; try { u = new URL(l.h); } catch { return false; }
        if (!/^https?:$/.test(u.protocol) || u.hostname !== snap.here.hostname || l.a === 'footer') return false;
        const k = sanitizePath(u.pathname);
        if (seen.has(k) || queued.has(k)) return false;
        if (NEVER_OPEN.test(`${u.pathname} ${l.t}`) || NEVER_FOLLOW.test(`${u.pathname} ${l.t}`)) return false;
        queued.add(k);
        return true;
      }).sort((a, b) => (order[a.a] ?? 7) - (order[b.a] ?? 7));
      for (const l of next) queue.push({ url: l.h, label: `open "${scrub(l.t)}"`, area: l.a, depth: item.depth + 1 });
    }
    rec.stoppedBy = rec.stoppedBy ?? (queue.length ? `page limit after ${rec.steps.length} screens (${queue.length} addresses left unopened)` : `every followable address walked (${rec.steps.length} screens); nothing is pressed`);
  } catch (e) {
    rec.stoppedBy = `error: ${String(e.message).split('\n')[0].slice(0, 140)}`;
  } finally {
    await page.close().catch(() => {});
  }
  return rec;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (!args.plan || !args.out || !REA_BIN || !CHROME_PATH) { console.error('usage: source env.sh; ACCOUNT_PASSWORD=… "$REA_NODE" account-flow.mjs --plan <plan.json> --out <dir outside the repository> [--accounts <file outside the repository>] [--only id,id] [--concurrency n] [--budget seconds]'); process.exit(2); }
  const only = args.only ? new Set(args.only.split(',')) : null;
  const plan = JSON.parse(readFileSync(args.plan, 'utf8')).flows.filter((f) => !only || only.has(f.id));
  const accounts = args.accounts ? JSON.parse(readFileSync(args.accounts, 'utf8')) : {};
  const missing = plan.filter((f) => f.login && !accounts[f.id]?.user).map((f) => f.id);
  if (missing.length || (plan.some((f) => f.login) && !ACCOUNT_PASSWORD)) { console.error(`no account for: ${missing.join(', ') || '-'}; ACCOUNT_PASSWORD ${ACCOUNT_PASSWORD ? 'set' : 'missing'}`); process.exit(2); }
  mkdirSync(args.out, { recursive: true });

  const chrome = spawn(CHROME_PATH, ['--headless=new', `--remote-debugging-port=${PORT}`, '--remote-debugging-address=127.0.0.1', `--user-data-dir=/tmp/rea-account-profile-${PORT}-${process.pid}`, '--password-store=basic', '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--disable-dev-shm-usage', '--window-size=1280,800', 'about:blank'], { stdio: 'ignore' });
  let version = null;
  for (let i = 0; i < 40 && !version; i += 1) { await sleep(500); version = await fetch(`${CDP}/json/version`).then((r) => r.json()).catch(() => null); }
  if (!version) { console.error('the browser did not start'); chrome.kill(); process.exit(1); }
  const { chromium } = await import(pathToFileURL(join(dirname(REA_BIN), '..', '..', 'playwright-core', 'index.mjs')).href);
  const browser = await chromium.connectOverCDP(CDP);
  const reaVersion = (await rea(['--version'])).out.trim().split('\n')[0];

  const all = [];
  const todo = [...plan];
  const worker = async () => {
    for (let p = todo.shift(); p; p = todo.shift()) {
      const t0 = Date.now();
      const rec = await walk(browser, p, accounts[p.id]).catch((e) => ({ id: p.id, platform: p.platform, region: p.region, steps: [], navigation: [], har: [], stoppedBy: `error: ${String(e.message).split('\n')[0].slice(0, 140)}` }));
      const harPath = join(args.out, `${p.id}.har`);
      const har = buildHar(rec.har);
      writeFileSync(harPath, JSON.stringify(har));
      delete rec.har;
      if (har.log.entries.length) {
        const r = await rea(['inspect-web-network-capture', harPath, 'har'], 120000);
        writeFileSync(join(args.out, `${p.id}.rea-capture.json`), r.out ?? '');
        let counts = {};
        try { const nr = JSON.parse(r.out).normalized_result ?? {}; counts = Object.fromEntries(Object.entries(nr).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.length])); } catch { /* kept as empty */ }
        rec.reaCapture = { command: 'inspect-web-network-capture', harEntries: har.log.entries.length, exit: r.exit, evidence: r.evidence, arrayCounts: counts, ...(r.stderr ? { stderr: r.stderr } : {}) };
      } else rec.reaCapture = { command: 'inspect-web-network-capture', harEntries: 0, ran: false, note: 'no request recorded' };
      all.push(rec);
      writeFileSync(join(args.out, `${p.id}.json`), JSON.stringify(rec, null, 1));
      console.log(`${p.id} ${p.platform}: ${rec.login ? `sign-in: ${rec.login.outcome ?? rec.stoppedBy}; ` : ''}${rec.steps.length} screen(s), ${rec.navigation.length} navigation entries, stopped by: ${rec.stoppedBy} (${Math.round((Date.now() - t0) / 1000)} s)`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, plan.length) }, worker));
  all.sort((a, b) => plan.findIndex((f) => f.id === a.id) - plan.findIndex((f) => f.id === b.id));
  writeFileSync(join(args.out, '_summary.json'), JSON.stringify({ tool: 'account-flow.mjs', reaVersion, node: process.version, browser: version.Browser, tracedAt: new Date().toISOString(), flows: all }, null, 1));
  await browser.close().catch(() => {});
  chrome.kill();
  process.exit(0);
}

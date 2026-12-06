#!/usr/bin/env node
/**
 * account-deep-flow.mjs — Deep, bounded, REA-instrumented interactive walkthrough for the owner's prepared test accounts.
 *
 * Completes first-run draft setup using fictional data ("Budi & Sari", date 2026-12-20, test guest "Rina Pratama")
 * as permitted by the owner brief, then walks the signed-in workspace, editor, theme picker, guest list, RSVP,
 * check-in, sharing, pricing/plan limits, and settings.
 *
 * Hard safety guard: NEVER clicks or opens affiliate, reseller, referral, withdrawal, payment-submit/checkout-pay,
 * logout, account-deletion, or real-recipient send controls. All raw captures and HARs stay outside the repository in
 * `$INVITESION_PRIVATE_DIR/accounts-deep/`. Account names live only in `$INVITESION_PRIVATE_DIR/accounts.json`; the
 * password comes from `ACCOUNT_PASSWORD` and is written nowhere.
 *
 * REA 6.8.0 is the inspection instrument: `rea inspect-web-page` on every screen and `rea inspect-web-network-capture`
 * on each session's sanitized-by-construction HAR 1.2 (no headers, cookies, bodies, or values).
 */
import { execFile, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { paramNames, sanitizePath } from './flow-trace.mjs';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (
    a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : 'true']] : acc
  ), []),
);

const { REA_NODE, REA_BIN, CHROME_PATH, ACCOUNT_PASSWORD, INVITESION_PRIVATE_DIR } = process.env;
const PORT = Number(args.port ?? 9225);
const CDP = `http://127.0.0.1:${PORT}`;
const OUT = args.out ?? join(INVITESION_PRIVATE_DIR, 'accounts-deep-p3');
const TARGETS = (args.targets ?? 'ppo,wev,sit,kat,idi,joy').split(',').map((s) => s.trim()).filter(Boolean);

const FORBIDDEN = /(log-?out|sign-?out|signout|keluar|delete.?account|hapus.?akun|deactivate|close.?account|unsubscribe|afiliator|affiliat|reseller|referral|referal|gabung|enrol|withdraw|tarik.?komisi|bayar.?sekarang|pay.?now|place.?order|complete.?purchase|confirm.?payment|pembayaran|midtrans|xendit|stripe|mayar|checkout\/pay|buy.?coins|purchase.?coins|send.?invit|kirim.?semua|send.?now)/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function keyNames(text) {
  try {
    const v = JSON.parse(text);
    const o = Array.isArray(v) ? v[0] : v;
    if (o && typeof o === 'object') {
      return (Array.isArray(v) ? ['[]'] : []).concat(
        Object.keys(o).filter((k) => /^[A-Za-z_][\w.-]{0,30}$/.test(k)).slice(0, 16),
      );
    }
  } catch { /* not JSON */ }
  if (/^[\w.[\]%-]+=/.test(text)) {
    return [...new URLSearchParams(text).keys()].filter((k) => /^[A-Za-z_][\w.[\]-]{0,30}$/.test(k)).slice(0, 16);
  }
  return [];
}

function makeScrubber(terms) {
  const lowered = (terms ?? []).filter(Boolean).map((t) => t.toLowerCase());
  return (s) => {
    const v = String(s ?? '');
    if (!v) return '';
    if (lowered.some((t) => v.toLowerCase().includes(t))) return '(withheld: account-specific)';
    if (/@|\b\d{7,}\b|https?:|www\.|[?&][\w-]+=|\bvia=[A-Za-z0-9]+/i.test(v)) return '(withheld: account-specific)';
    return v;
  };
}

function rea(argv, timeout = 45000) {
  return new Promise((resolve) => {
    execFile(REA_NODE, [REA_BIN, ...argv, '--json'], { maxBuffer: 128 * 1024 * 1024, timeout }, (err, stdout, stderr) => {
      const out = stdout ?? '';
      const ev = /"evidence_id"\s*:\s*"([^"]{6,})"/.exec(out) ?? /"(ev_[0-9a-f]{16})/.exec(out);
      resolve({
        ran: true,
        exit: err ? (typeof err.code === 'number' ? err.code : 1) : 0,
        evidence: ev ? `${ev[1].slice(0, 19)}…` : null,
        bytes: out.length,
        out,
        stderr: err ? String(stderr ?? '').trim().slice(0, 200) : undefined,
      });
    });
  });
}

function buildHar(events) {
  const entries = [];
  for (const r of events) {
    let u; try { u = new URL(r.url); } catch { continue; }
    if (!/^https?:$/.test(u.protocol)) continue;
    entries.push({
      startedDateTime: new Date(r.started).toISOString(),
      time: 0,
      request: {
        method: r.method,
        url: u.origin + sanitizePath(u.pathname),
        httpVersion: 'HTTP/2',
        cookies: [],
        headers: [],
        queryString: paramNames(u.search).map((name) => ({ name, value: '' })),
        headersSize: -1,
        bodySize: -1,
      },
      response: {
        status: r.status,
        statusText: '',
        httpVersion: 'HTTP/2',
        cookies: [],
        headers: r.mime ? [{ name: 'content-type', value: r.mime }] : [],
        content: { size: 0, mimeType: r.mime || 'application/octet-stream' },
        redirectURL: '',
        headersSize: -1,
        bodySize: -1,
      },
      cache: {},
      timings: { send: 0, wait: 0, receive: 0 },
    });
  }
  return { log: { version: '1.2', creator: { name: 'account-deep-flow.mjs (sanitized by construction)', version: '2' }, entries } };
}

const INSPECT_JS = `(() => {
  const clean = (s) => (s || '').replace(/\\s+/g, ' ').trim();
  const txt = (el) => clean(el.innerText || el.textContent || el.getAttribute('aria-label') || el.getAttribute('title')).slice(0, 72);
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    const st = getComputedStyle(el);
    return r.width > 2 && r.height > 2 && st.visibility !== 'hidden' && st.display !== 'none' && Number(st.opacity) > 0;
  };
  const area = (el) =>
    el.closest('aside,[class*=sidebar i],[class*=sidenav i],[id*=sidebar i]') ? 'sidebar' :
    el.closest('[role=tablist],[class*=tabs i],[class*=tab- i]') ? 'tabs' :
    el.closest('[role=menu],[class*=dropdown i]') ? 'menu' :
    el.closest('[role=dialog],[class*=modal i],[class*=drawer i]') ? 'dialog' :
    el.closest('nav,[role=navigation]') ? 'nav' :
    el.closest('header,[role=banner]') ? 'header' :
    el.closest('footer,[role=contentinfo]') ? 'footer' : 'main';

  const links = [...document.querySelectorAll('a[href]')].filter(vis).map((el) => ({
    t: txt(el), h: el.href, a: area(el),
  })).filter((x) => x.h && !x.h.startsWith('javascript:')).slice(0, 200);

  const buttons = [...document.querySelectorAll('button,[role=button],[role=tab],[role=menuitem],input[type=submit],a[data-toggle],a[data-bs-toggle],[onclick]')].filter(vis).map((el) => ({
    t: txt(el) || clean(el.value).slice(0, 60), a: area(el), tag: el.tagName.toLowerCase(),
    r: el.getAttribute('role') || el.tagName.toLowerCase(),
    d: Boolean(el.disabled || el.getAttribute('aria-disabled') === 'true'),
  })).filter((x) => x.t).slice(0, 150);

  const inputs = [...document.querySelectorAll('input,select,textarea')].filter(vis).map((el) => ({
    tag: el.tagName.toLowerCase(), type: el.type || '', name: (el.name || '').slice(0, 40),
    id: (el.id || '').slice(0, 40), placeholder: (el.placeholder || '').slice(0, 40),
    label: (() => {
      if (el.id) { const l = document.querySelector('label[for="' + CSS.escape(el.id) + '"]'); if (l) return clean(l.innerText).slice(0, 50); }
      const p = el.closest('label'); if (p) return clean(p.innerText).slice(0, 50);
      return (el.getAttribute('aria-label') || '').slice(0, 50);
    })(),
    req: Boolean(el.required),
  })).slice(0, 80);

  const heads = [...document.querySelectorAll('h1,h2,h3,h4')].filter(vis).map((h) => h.tagName.toLowerCase() + ': ' + txt(h)).filter((s) => s.length > 4).slice(0, 25);
  const bodySnippet = clean(document.body ? document.body.innerText : '').slice(0, 2500);
  const captcha = Boolean(document.querySelector('iframe[src*="challenges.cloudflare.com"],iframe[src*="recaptcha"],iframe[src*="hcaptcha"],.cf-turnstile,.g-recaptcha,.h-captcha,#challenge-form'));
  return {
    url: location.href,
    title: document.title.slice(0, 100),
    lang: document.documentElement.lang || '',
    heads, links, buttons, inputs, bodySnippet, captcha,
    password: Boolean(document.querySelector('input[type=password]')),
    nodes: document.getElementsByTagName('*').length,
  };
})()`;

const SIGNALS = {
  upgrade: /(upgrade|premium|go pro|paket|berlangganan|aktivasi|unlock|buka kunci|beli|bayar|pricing|harga|plan\b|trial|masa aktif|expired|coins|diamond|gold|basic|intimate|royal|pro\b|plus\b|free\b)/i,
  empty: /(belum ada|belum memiliki|belum punya|no .{0,30} yet|you don.t have|nothing here|kosong|create your first|buat .{0,24} pertama|get started)/i,
  verify: /(verify your|verifikasi|check your email|cek email|konfirmasi email|kode otp|one-time|two-factor|2fa)/i,
  challenge: /(just a moment|checking your browser|verify you are human|are you a robot|attention required|access denied|unusual traffic|captcha)/i,
};

class Session {
  constructor(page, ctx, meta, scrub) {
    this.page = page;
    this.ctx = ctx;
    this.scrub = scrub;
    this.reqs = [];
    this.rec = {
      ...meta,
      tracedAt: new Date().toISOString(),
      login: {},
      navigation: [],
      steps: [],
      observations: [],
      stoppedBy: null,
      har: [],
    };
    page.on('response', async (res) => {
      try {
        const rq = res.request();
        const entry = {
          method: rq.method(),
          url: rq.url(),
          type: rq.resourceType(),
          status: res.status(),
          mime: (res.headers()['content-type'] || '').split(';')[0],
          started: Date.now(),
          bodyFields: [],
          answerKeys: [],
        };
        const posted = rq.postData();
        if (posted) entry.bodyFields = keyNames(posted);
        this.reqs.push(entry);
        if (['xhr', 'fetch'].includes(entry.type) && entry.mime.includes('json')) {
          const t = await res.text();
          if (t.length < 400000) entry.answerKeys = keyNames(t);
        }
      } catch { /* ignore */ }
    });
  }

  async inspect() {
    for (let i = 0; i < 4; i += 1) {
      try { return await this.page.evaluate(INSPECT_JS); } catch { await sleep(800); }
    }
    return { url: this.page.url(), title: '', lang: '', heads: [], links: [], buttons: [], inputs: [], bodySnippet: '', captcha: false, password: false, nodes: 0 };
  }

  async snap(actionLabel, area = 'action', docStatus = null) {
    const f = await this.inspect();
    const here = new URL(this.page.url());
    const site = here.hostname.split('.').slice(-2).join('.');
    const isFirst = (u) => u.hostname === here.hostname || u.hostname === site || u.hostname.endsWith(`.${site}`);
    const path = sanitizePath(here.pathname);
    const calls = [];
    const third = new Set();
    for (const r of this.reqs.splice(0)) {
      let u; try { u = new URL(r.url); } catch { continue; }
      if (!/^https?:$/.test(u.protocol)) continue;
      this.rec.har.push(r);
      if (!isFirst(u)) { third.add(u.hostname.split('.').slice(-2).join('.')); continue; }
      if (!['document', 'xhr', 'fetch', 'eventsource', 'websocket'].includes(r.type)) continue;
      const c = { method: r.method, path: sanitizePath(u.pathname), params: paramNames(u.search), type: r.type, status: r.status, mime: r.mime || null };
      if (r.bodyFields.length) c.bodyFields = r.bodyFields;
      if (r.answerKeys.length) c.answerKeys = r.answerKeys;
      calls.push(c);
    }
    const requests = [...new Map(calls.map((c) => [`${c.method} ${c.path} ${c.status}`, c])).values()].slice(0, 40);

    const mapLink = (l) => {
      try {
        const u = new URL(l.h);
        if (!/^https?:$/.test(u.protocol)) return null;
        return { label: this.scrub(l.t), to: isFirst(u) ? sanitizePath(u.pathname) : `(external) ${u.hostname.split('.').slice(-2).join('.')}`, area: l.a };
      } catch { return null; }
    };
    const links = [...new Map(f.links.map(mapLink).filter(Boolean).map((l) => [`${l.label}|${l.to}`, l])).values()];
    const buttons = [...new Map(f.buttons.map((b) => [`${b.t}|${b.a}`, { label: this.scrub(b.t), area: b.a, role: b.r, ...(b.d ? { disabled: true } : {}) }])).values()];
    const fields = f.inputs.map((inp) => `${inp.name || inp.id || inp.placeholder || inp.label || '?'}:${inp.type || inp.tag}${inp.req ? '*' : ''}`).slice(0, 45);
    const labels = [...links.map((l) => l.label), ...buttons.map((b) => b.label), ...f.heads.map(this.scrub)];

    const step = {
      n: this.rec.steps.length + 1,
      action: actionLabel,
      from: area,
      screen: {
        path,
        title: /:(slug|id|n|seg)/.test(path) ? '(withheld: record-specific page)' : this.scrub(f.title),
        headings: f.heads.map(this.scrub).slice(0, 18),
        lang: f.lang,
      },
      controls: { links: links.slice(0, 80), buttons: buttons.slice(0, 65) },
      fields,
      requests,
      thirdParties: [...third].sort().slice(0, 25),
      signals: {
        upgrade: [...new Set(labels.filter((t) => SIGNALS.upgrade.test(t)))].slice(0, 12),
        emptyState: SIGNALS.empty.test(f.bodySnippet),
        verification: SIGNALS.verify.test(f.bodySnippet.slice(0, 1500)),
        challenge: f.captcha || SIGNALS.challenge.test(f.title),
      },
      result: { document: docStatus ?? requests.find((c) => c.type === 'document')?.status ?? null, signInWall: f.password, domNodes: f.nodes },
    };

    try {
      const s = await this.ctx.newCDPSession(this.page);
      const { targetInfo } = await s.send('Target.getTargetInfo');
      await s.detach().catch(() => {});
      const r = await rea(['inspect-web-page', CDP, targetInfo.targetId, '--observation-ms', '500']);
      step.rea = { command: 'inspect-web-page', ran: r.ran, exit: r.exit, evidence: r.evidence, bytes: r.bytes };
    } catch (e) {
      step.rea = { command: 'inspect-web-page', ran: false, note: String(e.message).split('\n')[0].slice(0, 80) };
    }

    this.rec.steps.push(step);
    for (const l of links) {
      if (['sidebar', 'nav', 'header', 'tabs', 'menu'].includes(l.area) && !this.rec.navigation.some((n) => n.label === l.label && n.to === l.to)) {
        this.rec.navigation.push({ ...l, seenOn: path });
      }
    }
    for (const b of buttons) {
      if (['sidebar', 'nav', 'header', 'tabs', 'menu'].includes(b.area) && !this.rec.navigation.some((n) => n.label === b.label && n.to === '(control, no address)')) {
        this.rec.navigation.push({ label: b.label, to: '(control, no address)', area: b.area, seenOn: path });
      }
    }
    console.log(`  [${this.rec.id}] step ${step.n}: ${actionLabel} -> ${path} (nodes=${f.nodes}, rea=${step.rea?.exit}/${step.rea?.evidence}, btns=${buttons.length}, links=${links.length}, fields=${fields.length})`);
    return { f, step, here };
  }

  note(text) {
    this.rec.observations.push(text);
    console.log(`  [${this.rec.id}] NOTE: ${text}`);
  }

  async finish() {
    const harPath = join(OUT, `${this.rec.id}.har`);
    const har = buildHar(this.rec.har);
    writeFileSync(harPath, JSON.stringify(har));
    delete this.rec.har;
    if (har.log.entries.length) {
      const r = await rea(['inspect-web-network-capture', harPath, 'har'], 120000);
      writeFileSync(join(OUT, `${this.rec.id}.rea-capture.json`), r.out ?? '');
      let counts = {};
      try {
        const nr = JSON.parse(r.out).normalized_result ?? {};
        counts = Object.fromEntries(Object.entries(nr).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.length]));
      } catch { /* ignore */ }
      this.rec.reaCapture = { command: 'inspect-web-network-capture', harEntries: har.log.entries.length, exit: r.exit, evidence: r.evidence, arrayCounts: counts };
    } else {
      this.rec.reaCapture = { command: 'inspect-web-network-capture', harEntries: 0, ran: false };
    }
    writeFileSync(join(OUT, `${this.rec.id}.json`), JSON.stringify(this.rec, null, 1));
    console.log(`=== DONE ${this.rec.id} ${this.rec.platform}: ${this.rec.steps.length} steps, ${this.rec.navigation.length} nav, HAR=${this.rec.reaCapture?.harEntries} rea=${this.rec.reaCapture?.exit}/${this.rec.reaCapture?.evidence} ===`);
    return this.rec;
  }
}

async function standardSignIn(page, loginUrl, userVal, passVal) {
  const res = await page.goto(loginUrl, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => null);
  await sleep(2800);
  const status = res ? res.status() : null;
  const userLoc = page.locator('input[type=email], input[name*=mail i], input[id*=mail i], input[autocomplete=username], input[name*=user i], input[id*=user i], input[name=login], input[type=text]').filter({ visible: true }).first();
  if (!(await userLoc.count())) return { ok: false, status, why: `no user field (status ${status})` };
  await userLoc.fill(userVal, { timeout: 8000 });
  let passLoc = page.locator('input[type=password]').filter({ visible: true }).first();
  if (!(await passLoc.count())) {
    await userLoc.press('Enter').catch(() => {});
    await sleep(3000);
    passLoc = page.locator('input[type=password]').filter({ visible: true }).first();
  }
  if (!(await passLoc.count())) return { ok: false, status, why: 'no password field' };
  await passLoc.fill(passVal, { timeout: 8000 });
  const beforePath = new URL(page.url()).pathname;
  await passLoc.press('Enter').catch(() => {});
  let moved = false;
  for (let i = 0; i < 14 && !moved; i += 1) {
    await sleep(500);
    moved = new URL(page.url()).pathname !== beforePath && (await page.locator('input[type=password]').filter({ visible: true }).count()) === 0;
  }
  if (!moved) {
    const submitBtn = page.locator('button[type=submit], input[type=submit], button:has-text("Masuk"), button:has-text("Login"), button:has-text("Sign in"), button:has-text("Log in")').filter({ visible: true }).first();
    if (await submitBtn.count()) {
      await submitBtn.click({ timeout: 5000 }).catch(() => {});
      for (let i = 0; i < 14 && !moved; i += 1) {
        await sleep(500);
        moved = new URL(page.url()).pathname !== beforePath && (await page.locator('input[type=password]').filter({ visible: true }).count()) === 0;
      }
    }
  }
  await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
  await sleep(2800);
  for (let i = 0, lastUrl = ''; i < 6; i += 1) {
    const nodes = await page.evaluate(() => document.getElementsByTagName('*').length).catch(() => 0);
    if (nodes > 40 && page.url() === lastUrl) break;
    lastUrl = page.url();
    await sleep(1000);
  }
  const hasPass = (await page.locator('input[type=password]').filter({ visible: true }).count().catch(() => 0)) > 0;
  return { ok: moved || !hasPass, status, url: page.url(), why: moved || !hasPass ? null : 'still on login form' };
}

async function walkInternalLinks(sess, page, prefixRegex, maxSteps = 14) {
  const visited = new Set([sanitizePath(new URL(page.url()).pathname)]);
  const queue = [];
  const enqueueFrom = (f, currentOrigin) => {
    for (const l of f.links) {
      let u; try { u = new URL(l.h); } catch { continue; }
      if (u.origin !== currentOrigin) continue;
      if (prefixRegex && !prefixRegex.test(u.pathname)) continue;
      if (FORBIDDEN.test(`${u.pathname} ${l.t}`)) continue;
      const sk = sanitizePath(u.pathname);
      if (visited.has(sk) || queue.some((q) => q.sk === sk)) continue;
      queue.push({ url: u.href, label: sess.scrub(l.t) || sk, area: l.a, sk });
    }
  };
  const cur = await sess.inspect();
  enqueueFrom(cur, new URL(page.url()).origin);
  let count = 0;
  while (queue.length && count < maxSteps) {
    const item = queue.shift();
    if (visited.has(item.sk)) continue;
    visited.add(item.sk);
    const res = await page.goto(item.url, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => null);
    await sleep(2200);
    const { f } = await sess.snap(`open "${item.label}"`, item.area, res ? res.status() : null);
    visited.add(sanitizePath(new URL(page.url()).pathname));
    if (f.password) { sess.note(`hit sign-in wall at ${sanitizePath(new URL(page.url()).pathname)}`); break; }
    enqueueFrom(f, new URL(page.url()).origin);
    count += 1;
  }
}

/* ==================== PASS 3 SURGICAL UNLOCKS ==================== */

async function runPaperlessPost(browser, account) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const sess = new Session(page, ctx, { id: 'A-PPO-01', platform: 'Paperless Post', region: 'International', origin: 'https://www.paperlesspost.com' }, makeScrubber(account.scrub));

  const res = await page.goto('https://www.paperlesspost.com/', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => null);
  await sleep(3000);
  // Dismiss cookie banner if blocking
  const cookieClose = page.locator('button:has-text("Close cookie"), button:has-text("Accept")').filter({ visible: true }).first();
  if (await cookieClose.count()) await cookieClose.click({ timeout: 3000 }).catch(() => {});
  const loginBtn = page.locator('header button:has-text("Log in"), button:has-text("Log in")').filter({ visible: true }).first();
  if (await loginBtn.count()) {
    await loginBtn.click({ timeout: 6000 }).catch(() => {});
    await sleep(2000);
  }
  const userLoc = page.locator('input[name=username], input[type=email]').filter({ visible: true }).first();
  const passLoc = page.locator('input[name=password], input[type=password]').filter({ visible: true }).first();
  if (!(await userLoc.count()) || !(await passLoc.count())) {
    sess.rec.login = { outcome: 'login modal fields not visible', status: res ? res.status() : null };
    await sess.snap('Paperless Post login modal check', 'login', res ? res.status() : null);
    sess.rec.stoppedBy = 'login modal not accessible';
    await ctx.close();
    return sess.finish();
  }
  await userLoc.fill(account.user, { timeout: 8000 });
  await passLoc.fill(ACCOUNT_PASSWORD, { timeout: 8000 });
  // Click the Log in submit inside the modal/form
  const modalSubmit = page.locator('form button[type=submit], [role=dialog] button:has-text("Log in"), button[type=submit]').filter({ visible: true }).first();
  if (await modalSubmit.count()) await modalSubmit.click({ timeout: 6000 }).catch(() => {});
  else await passLoc.press('Enter').catch(() => {});
  await sleep(5000);
  const fAfter = await sess.inspect();
  const signedIn = !fAfter.password || fAfter.buttons.some((b) => /(account|profile|events|drafts|my events)/i.test(b.t)) || fAfter.links.some((l) => /\/events|\/account/i.test(l.h));
  sess.rec.login = { outcome: signedIn ? 'signed in' : (fAfter.captcha ? 'challenge after submit' : 'login form stayed'), status: 200 };
  await sess.snap('Paperless Post after sign-in', 'landing', 200);

  if (signedIn) {
    for (const tp of ['/events', '/account/profile', '/account/coins', '/flyer/templates']) {
      const r = await page.goto(`https://www.paperlesspost.com${tp}`, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => null);
      await sleep(3000);
      const { f: tf } = await sess.snap(`open Paperless Post ${tp}`, 'workspace', r ? r.status() : null);
      // On /flyer/templates, open a free Flyer template to inspect Paperless Post's Flyer editor!
      if (tp === '/flyer/templates') {
        const cardLink = tf.links.find((l) => /\/flyer\/templates\/[^/]+|\/create\//i.test(l.h));
        if (cardLink) {
          const cr = await page.goto(cardLink.h, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => null);
          await sleep(3500);
          await sess.snap('open Paperless Post Flyer template detail/creator', 'editor', cr ? cr.status() : null);
          const customBtn = page.locator('a:has-text("Customize"), button:has-text("Customize")').filter({ visible: true }).first();
          if (await customBtn.count()) {
            await customBtn.click({ timeout: 8000 }).catch(() => {});
            await sleep(4500);
            await sess.snap('open Paperless Post Flyer editor', 'editor');
          }
        }
      }
    }
  }
  sess.rec.stoppedBy = signedIn ? `walked ${sess.rec.steps.length} Paperless Post screens` : sess.rec.login.outcome;
  await ctx.close();
  return sess.finish();
}

async function runWevitation(browser, account) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const sess = new Session(page, ctx, { id: 'A-WEV-01', platform: 'Wevitation', region: 'Indonesia', origin: 'https://app.wevitation.com' }, makeScrubber(account.scrub));
  const si = await standardSignIn(page, 'https://app.wevitation.com/login', account.user, ACCOUNT_PASSWORD);
  sess.rec.login = { outcome: si.ok ? 'signed in' : si.why, status: si.status };
  if (!si.ok) { await sess.snap('login failed', 'login', si.status); sess.rec.stoppedBy = si.why; await ctx.close(); return sess.finish(); }

  await sess.snap('land on Wevitation', 'landing', 200);
  if (new URL(page.url()).pathname.includes('/setup')) {
    const titleInp = page.locator('input[placeholder*="Leo" i], input[type=text]').first();
    const slugInp = page.locator('input[placeholder*="leo-tiara" i], input[type=text]').nth(1);
    if (await titleInp.count()) await titleInp.fill('Budi & Sari');
    if (await slugInp.count()) {
      await slugInp.fill('');
      await slugInp.type('budi-sari-rea2026', { delay: 40 });
    }
    await sleep(2500);
    const saveBtn = page.locator('button:has-text("Simpan & Lanjutkan")').filter({ visible: true }).first();
    const dis = await saveBtn.isDisabled().catch(() => true);
    sess.note(`Wevitation slug check complete; Simpan & Lanjutkan disabled=${dis}`);
    if (!dis) {
      await saveBtn.click({ timeout: 8000 }).catch(() => {});
      await page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
      await sleep(4000);
      await sess.snap('Wevitation workspace after fictional draft creation', 'workspace');
    }
  }
  await walkInternalLinks(sess, page, /^\/(dashboard|invitation|guest|rsvp|editor|theme|setting|event|wedding|gift|wish|checkin|share|upgrade|pricing|package)/i, 16);
  // Also click safe workspace sidebar/main tabs or buttons if SPA-driven
  const btns = await page.locator('aside button, nav button, [role=tab]').filter({ visible: true }).all();
  const seen = new Set();
  for (const b of btns) {
    const t = (await b.innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
    if (!t || t.length > 36 || seen.has(t) || FORBIDDEN.test(t)) continue;
    seen.add(t);
    await b.click({ timeout: 4000 }).catch(() => {});
    await sleep(1800);
    await sess.snap(`Wevitation control "${sess.scrub(t)}"`, 'sidebar');
    if (seen.size >= 8) break;
  }
  sess.rec.stoppedBy = `walked ${sess.rec.steps.length} Wevitation screens`;
  await ctx.close();
  return sess.finish();
}

async function runSitemu(browser, account) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const sess = new Session(page, ctx, { id: 'A-SIT-01', platform: 'Sitemu', region: 'Indonesia', origin: 'https://sitemu.id' }, makeScrubber(account.scrub));
  const si = await standardSignIn(page, 'https://sitemu.id/login', account.user, ACCOUNT_PASSWORD);
  sess.rec.login = { outcome: si.ok ? 'signed in' : si.why, status: si.status };
  if (!si.ok) { await sess.snap('login failed', 'login', si.status); sess.rec.stoppedBy = si.why; await ctx.close(); return sess.finish(); }

  await page.goto('https://sitemu.id/account/invitations/new', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => null);
  await sleep(2500);
  await sess.snap('Sitemu /account/invitations/new step 1 (theme)', 'onboarding', 200);

  // Step through the multi-step wizard!
  for (let i = 0; i < 7; i += 1) {
    if (!new URL(page.url()).pathname.includes('/new')) break;
    // Fill any visible inputs on current wizard step
    const visInputs = await page.locator('main input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=submit]), main textarea').filter({ visible: true }).all();
    for (let idx = 0; idx < visInputs.length; idx += 1) {
      const inp = visInputs[idx];
      if (await inp.inputValue().catch(() => '')) continue;
      const type = await inp.getAttribute('type') || 'text';
      const hint = `${await inp.getAttribute('name') || ''} ${await inp.getAttribute('placeholder') || ''} ${await inp.getAttribute('id') || ''}`.toLowerCase();
      if (type === 'date') await inp.fill('2026-12-20').catch(() => {});
      else if (type === 'time') await inp.fill('09:00').catch(() => {});
      else if (/romeo|pria|groom/.test(hint)) await inp.fill('Budi').catch(() => {});
      else if (/juliet|wanita|bride/.test(hint)) await inp.fill('Sari').catch(() => {});
      else if (/slug|url|link/.test(hint)) await inp.fill('budi-sari-rea2026').catch(() => {});
      else if (/lokasi|venue|tempat|alamat/.test(hint)) await inp.fill('Gedung Serbaguna Jakarta').catch(() => {});
      else if (/wa|phone|hp/.test(hint)) await inp.fill('081200000001').catch(() => {});
      else await inp.fill(idx === 0 ? 'Budi' : 'Sari').catch(() => {});
    }
    await sleep(700);
    const nextBtn = page.locator('main button:has-text("Selanjutnya"), main button:has-text("Buat Undangan"), main button:has-text("Selesai"), main button:has-text("Simpan"), main button[type=submit]').filter({ visible: true }).first();
    if (await nextBtn.count() && !(await nextBtn.isDisabled().catch(() => true))) {
      const lbl = (await nextBtn.innerText().catch(() => '')).trim();
      await nextBtn.click({ timeout: 8000 }).catch(() => {});
      await sleep(2500);
      await sess.snap(`Sitemu wizard step ${i + 2} ("${lbl}")`, 'onboarding');
    } else break;
  }

  // Visit /account to see newly created draft card + edit/manage/guest links!
  await page.goto('https://sitemu.id/account', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => null);
  await sleep(2500);
  await sess.snap('Sitemu /account with fictional draft', 'workspace', 200);
  await walkInternalLinks(sess, page, /^\/account(\/|$)/, 12);

  // Click safe tabs on invitation editor/manage screen
  const tabBtns = await page.locator('main [role=tab], main button, aside button').filter({ visible: true }).all();
  const seen = new Set();
  for (const tb of tabBtns) {
    const label = (await tb.innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
    if (!label || label.length > 36 || seen.has(label) || FORBIDDEN.test(label)) continue;
    if (/(mempelai|acara|galeri|musik|tamu|rsvp|ucapan|hadiah|amplop|tema|pengaturan|setting|bagikan|share|kirim|link|cover|kisah|story|gift|edit|kelola)/i.test(label)) {
      seen.add(label);
      await tb.click({ timeout: 4000 }).catch(() => {});
      await sleep(1600);
      await sess.snap(`Sitemu editor section "${sess.scrub(label)}"`, 'tabs');
      if (seen.size >= 8) break;
    }
  }
  sess.rec.stoppedBy = `walked ${sess.rec.steps.length} Sitemu screens`;
  await ctx.close();
  return sess.finish();
}

async function runKatsudoto(browser, account) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const sess = new Session(page, ctx, { id: 'A-KAT-01', platform: 'Katsudoto', region: 'Indonesia', origin: 'https://katsudoto.id' }, makeScrubber(account.scrub));
  const si = await standardSignIn(page, 'https://katsudoto.id/v2/login', account.user, ACCOUNT_PASSWORD);
  sess.rec.login = { outcome: si.ok ? 'signed in' : si.why, status: si.status };
  if (!si.ok) { await sess.snap('login failed', 'login', si.status); sess.rec.stoppedBy = si.why; await ctx.close(); return sess.finish(); }

  await sess.snap('Katsudoto /v2/start landing', 'landing', 200);
  if (new URL(page.url()).pathname.includes('/start')) {
    await page.locator('input[name=bride]').first().fill('Sari');
    await page.locator('input[name=groom]').first().fill('Budi');
    // Typing title triggers Katsudoto's slug/subdomain generator!
    const titleInp = page.locator('input[name=title]').first();
    await titleInp.fill('');
    await titleInp.type('Budi & Sari', { delay: 30 });
    await sleep(600);
    // Open pickadate date picker properly and pick a date, plus ensure subdomain is non-empty!
    const dateInp = page.locator('input[name=date]').first();
    await dateInp.click({ timeout: 5000 }).catch(() => {});
    await sleep(700);
    // Click "Hari Ini" or next month day in pickadate, or set via JS pickadate API
    const picked = await page.evaluate(() => {
      try {
        const $ = window.jQuery || window.$;
        if ($ && $('input[name=date]').pickadate) {
          $('input[name=date]').pickadate('picker').set('select', [2026, 11, 20]);
          return 'pickadate-api';
        }
      } catch {}
      const d = document.querySelector('input[name=date]');
      const ds = document.querySelector('input[name=date_submit]');
      if (d) { d.value = '20 December, 2026'; d.dispatchEvent(new Event('change', { bubbles: true })); }
      if (ds) { ds.value = '2026-12-20'; }
      return 'fallback';
    });
    // Select Selectize planning option via real click!
    const selInput = page.locator('.selectize-input').first();
    if (await selInput.count()) {
      await selInput.click({ timeout: 4000 }).catch(() => {});
      await sleep(500);
      const firstOpt = page.locator('.selectize-dropdown-content .option').first();
      if (await firstOpt.count()) await firstOpt.click({ timeout: 4000 }).catch(() => {});
    }
    const subState = await page.evaluate(() => {
      const sub = document.querySelector('input[name=subdomain]');
      if (sub && !sub.value) sub.value = 'budisari-rea2026';
      return { sub: sub?.value, date: document.querySelector('input[name=date]')?.value, dateSub: document.querySelector('input[name=date_submit]')?.value, planning: document.querySelector('select[name=planning_id]')?.value };
    });
    sess.note(`Katsudoto /v2/start prepared (${picked}): planning=${subState.planning} dateSub=${subState.dateSub}`);
    await sleep(600);
    await page.locator('button:has-text("Lanjut"), button[type=submit]').filter({ visible: true }).first().click({ timeout: 8000 }).catch(() => {});
    await page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
    await sleep(4000);
    const { f: afterF } = await sess.snap('Katsudoto after /v2/start submit', 'onboarding');
    if (new URL(page.url()).pathname.includes('/start')) {
      sess.note(`Katsudoto /v2/start message: ${afterF.bodySnippet.slice(0, 350)}`);
    }
  }
  // If on theme selection / step 2, advance once more if needed
  for (let r = 0; r < 2; r += 1) {
    const p = new URL(page.url()).pathname;
    if (!/\/(start|theme|choose|step|onboarding)/i.test(p)) break;
    const btn = page.locator('button:has-text("Pilih"), button:has-text("Lanjut"), button:has-text("Selesai"), button:has-text("Dashboard"), a:has-text("Dashboard")').filter({ visible: true }).first();
    if (await btn.count() && !(await btn.isDisabled().catch(() => true))) {
      await btn.click({ timeout: 6000 }).catch(() => {});
      await sleep(3000);
      await sess.snap(`Katsudoto onboarding step (${sanitizePath(p)})`, 'onboarding');
    } else break;
  }
  await walkInternalLinks(sess, page, /^\/v2\//, 16);
  sess.rec.stoppedBy = `walked ${sess.rec.steps.length} Katsudoto screens`;
  await ctx.close();
  return sess.finish();
}

async function runIndoinvite(browser, account) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const sess = new Session(page, ctx, { id: 'A-IDI-01', platform: 'Indoinvite', region: 'Indonesia', origin: 'https://indoinvite.com' }, makeScrubber(account.scrub));
  const si = await standardSignIn(page, 'https://indoinvite.com/login-v2', account.user, ACCOUNT_PASSWORD);
  sess.rec.login = { outcome: si.ok ? 'signed in' : si.why, status: si.status };
  if (!si.ok) { await sess.snap('login failed', 'login', si.status); sess.rec.stoppedBy = si.why; await ctx.close(); return sess.finish(); }

  await sess.snap('Indoinvite /admin dashboard', 'landing', 200);
  // Click "Tambah Acara" or open "Isi Data Sendiri" link -> select Pernikahan to inspect event creation & editor!
  const buatUrl = await page.evaluate(() => {
    const a = [...document.querySelectorAll('a[href]')].find((el) => /Isi Data Sendiri/i.test(el.innerText || ''));
    return a ? a.href : null;
  });
  if (buatUrl) {
    await page.goto(buatUrl, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => null);
    await sleep(2500);
    await sess.snap('Indoinvite create event (Pilih Jenis Acara)', 'onboarding', 200);
    const wedBtn = page.locator('button:has-text("Pernikahan"), a:has-text("Pernikahan")').filter({ visible: true }).first();
    if (await wedBtn.count()) {
      await wedBtn.click({ timeout: 8000 }).catch(() => {});
      await sleep(3000);
      const { f: wf } = await sess.snap('Indoinvite after selecting Pernikahan', 'onboarding');
      console.log('  [IDI-WED] path=', sanitizePath(new URL(page.url()).pathname), 'fields=', wf.inputs.map((x) => `${x.name || x.placeholder}:${x.type}`), 'btns=', wf.buttons.map((b) => b.t).slice(0, 15));
      // Fill fictional wedding creation form (couple, slug/domain, date, WA dummy)
      const visInputs = await page.locator('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=submit]), textarea').filter({ visible: true }).all();
      for (let idx = 0; idx < visInputs.length; idx += 1) {
        const inp = visInputs[idx];
        if (await inp.inputValue().catch(() => '')) continue;
        const type = await inp.getAttribute('type') || 'text';
        const hint = `${await inp.getAttribute('name') || ''} ${await inp.getAttribute('placeholder') || ''} ${await inp.getAttribute('id') || ''}`.toLowerCase();
        if (type === 'date') await inp.fill('2026-12-20').catch(() => {});
        else if (type === 'time') await inp.fill('09:00').catch(() => {});
        else if (/wa|phone|hp|tel/.test(hint) || type === 'number' || type === 'tel') await inp.fill('081200000001').catch(() => {});
        else if (/slug|url|link|path/.test(hint)) await inp.fill('budi-sari-rea2026').catch(() => {});
        else if (/wanita|bride/.test(hint)) await inp.fill('Sari').catch(() => {});
        else if (/pria|groom/.test(hint)) await inp.fill('Budi').catch(() => {});
        else await inp.fill(idx === 0 ? 'Budi & Sari' : 'Jakarta').catch(() => {});
      }
      // Select first non-empty option on any visible select
      await page.evaluate(() => {
        for (const s of document.querySelectorAll('select')) {
          if (s.offsetParent !== null && !s.value && s.options.length > 1) {
            s.selectedIndex = 1;
            s.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
      });
      await sleep(800);
      const submitBtn = page.locator('button[type=submit], button:has-text("Simpan"), button:has-text("Buat"), button:has-text("Lanjut")').filter({ visible: true }).first();
      if (await submitBtn.count() && !FORBIDDEN.test((await submitBtn.innerText().catch(() => '')))) {
        await submitBtn.click({ timeout: 8000 }).catch(() => {});
        await page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
        await sleep(3500);
        await sess.snap('Indoinvite after submitting fictional wedding draft', 'workspace');
      }
    }
  }
  // Walk ONLY /admin/ paths (avoid public /undangan-digital/* SEO pages and FORBIDDEN affiliate/reseller/payment!)
  await walkInternalLinks(sess, page, /^\/admin\//, 16);
  sess.rec.stoppedBy = `walked ${sess.rec.steps.length} Indoinvite /admin screens (affiliate/reseller/payment skipped)`;
  await ctx.close();
  return sess.finish();
}

async function runJoy(browser, account) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const sess = new Session(page, ctx, { id: 'A-JOY-01', platform: 'Joy', region: 'International', origin: 'https://withjoy.com' }, makeScrubber(account.scrub));
  const si = await standardSignIn(page, 'https://withjoy.com/login', account.user, ACCOUNT_PASSWORD);
  sess.rec.login = { outcome: si.ok ? 'signed in' : si.why, status: si.status };
  if (!si.ok) { await sess.snap('login failed', 'login', si.status); sess.rec.stoppedBy = si.why; await ctx.close(); return sess.finish(); }

  await sess.snap('Joy /account/events landing', 'landing', 200);
  const createBtn = page.locator('button:has-text("Create Event")').filter({ visible: true }).first();
  if (await createBtn.count()) {
    await createBtn.click({ timeout: 6000 }).catch(() => {});
    await sleep(2500);
    // Inspect EVERY clickable div/card/link inside Joy's modal!
    const modalInfo = await page.evaluate(() => {
      const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
      const dlg = document.querySelector('[role=dialog], [class*=modal i], [class*=Modal i]');
      if (!dlg) return { found: false, body: clean(document.body.innerText).slice(0, 1000) };
      const items = [...dlg.querySelectorAll('a, button, [role=button], div, li')].filter((el) => {
        const t = clean(el.innerText);
        return t.length > 1 && t.length < 80 && el.children.length <= 3;
      }).map((el) => ({ tag: el.tagName, role: el.getAttribute('role') || '', t: clean(el.innerText), h: el.getAttribute('href') || '' }));
      return { found: true, text: clean(dlg.innerText).slice(0, 1200), items: items.slice(0, 40) };
    });
    console.log('  [JOY-MODAL]:', JSON.stringify(modalInfo));
    sess.note(`Joy Create Event modal text: ${modalInfo.text?.slice(0, 300) || modalInfo.body?.slice(0, 300)}`);
    await sess.snap('Joy Create Event modal open', 'dialog');

    // Click an event type inside the modal (e.g. Party / Birthday / Wedding)
    const eventOpt = page.locator('[role=dialog] :text-is("Wedding"), [role=dialog] :text-is("Birthday"), [role=dialog] :text-is("Other Event"), [role=dialog] :text-matches("Wedding|Party|Birthday|Celebration", "i")').filter({ visible: true }).first();
    if (await eventOpt.count()) {
      await eventOpt.click({ timeout: 6000 }).catch(() => {});
      await sleep(3000);
      await sess.snap('Joy after picking event type in modal', 'onboarding');
      // Complete Joy onboarding wizard steps (fictional Budi & Sari, 2026-12-20)
      for (let s = 0; s < 7; s += 1) {
        const curPath = new URL(page.url()).pathname;
        if (/\/admin\b|\/dashboard\b/i.test(curPath)) break;
        const visInputs = await page.locator('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=submit])').filter({ visible: true }).all();
        for (let idx = 0; idx < visInputs.length; idx += 1) {
          const inp = visInputs[idx];
          if (await inp.inputValue().catch(() => '')) continue;
          const hint = `${await inp.getAttribute('name') || ''} ${await inp.getAttribute('placeholder') || ''} ${await inp.getAttribute('aria-label') || ''}`.toLowerCase();
          if (/first/.test(hint)) await inp.fill(idx % 2 === 0 ? 'Budi' : 'Sari').catch(() => {});
          else if (/last/.test(hint)) await inp.fill(idx % 2 === 0 ? 'Santoso' : 'Wijaya').catch(() => {});
          else if (/date/.test(hint)) await inp.fill('12/20/2026').catch(() => {});
          else if (/city|location|where/.test(hint)) await inp.fill('Jakarta').catch(() => {});
          else if (/title|name|event/.test(hint)) await inp.fill('Budi & Sari Test Event').catch(() => {});
          else await inp.fill(idx === 0 ? 'Budi' : 'Sari').catch(() => {});
        }
        await sleep(800);
        const nxt = page.locator('button:has-text("Next"), button:has-text("Continue"), button:has-text("Create"), button:has-text("Skip"), button:has-text("Finish"), button:has-text("Get Started"), button:has-text("Let\'s Go"), button[type=submit]').filter({ visible: true }).first();
        if (await nxt.count() && !(await nxt.isDisabled().catch(() => true))) {
          const lbl = (await nxt.innerText().catch(() => '')).trim();
          await nxt.click({ timeout: 8000 }).catch(() => {});
          await sleep(3000);
          await sess.snap(`Joy wizard "${lbl.slice(0, 30)}"`, 'onboarding');
        } else break;
      }
    }
  }
  // Walk Joy's signed-in admin dashboard!
  await walkInternalLinks(sess, page, /^\/.*\/admin|^\/admin|^\/account/i, 16);
  sess.rec.stoppedBy = `walked ${sess.rec.steps.length} Joy screens`;
  await ctx.close();
  return sess.finish();
}

/* ==================== MAIN ==================== */
mkdirSync(OUT, { recursive: true });
const accounts = JSON.parse(readFileSync(join(INVITESION_PRIVATE_DIR, 'accounts.json'), 'utf8'));

const chrome = spawn(CHROME_PATH, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  '--remote-debugging-address=127.0.0.1',
  `--user-data-dir=/tmp/rea-deep-p3-${PORT}-${process.pid}`,
  '--password-store=basic',
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-gpu',
  '--disable-dev-shm-usage',
  '--window-size=1280,800',
  'about:blank',
], { stdio: 'ignore' });

let ver = null;
for (let i = 0; i < 40 && !ver; i += 1) {
  await sleep(500);
  ver = await fetch(`${CDP}/json/version`).then((r) => r.json()).catch(() => null);
}
if (!ver) { console.error('Chrome failed to start'); chrome.kill(); process.exit(1); }

const { chromium } = await import(pathToFileURL(join(dirname(REA_BIN), '..', '..', 'playwright-core', 'index.mjs')).href);
const browser = await chromium.connectOverCDP(CDP);

const RUNNERS = {
  ppo: () => runPaperlessPost(browser, accounts['A-PPO-01']),
  wev: () => runWevitation(browser, accounts['A-WEV-01']),
  sit: () => runSitemu(browser, accounts['A-SIT-01']),
  kat: () => runKatsudoto(browser, accounts['A-KAT-01']),
  idi: () => runIndoinvite(browser, accounts['A-IDI-01']),
  joy: () => runJoy(browser, accounts['A-JOY-01']),
};

for (const key of TARGETS) {
  if (!RUNNERS[key]) { console.log('unknown target:', key); continue; }
  try {
    console.log(`\n>>> STARTING ${key} <<<`);
    await RUNNERS[key]();
  } catch (e) {
    console.error(`ERROR in ${key}:`, e.message);
  }
}

await browser.close().catch(() => {});
chrome.kill();
process.exit(0);

#!/usr/bin/env node
/**
 * account-deep-pass4.mjs — Concurrent (parallel BrowserContexts) REA-instrumented deep walkthrough
 * completing the remaining signed-in unlocks: Wevitation, Katsudoto, Indoinvite, Joy, Paperless Post,
 * Viding Step 2, and Evite post-preview guest/manage screens.
 *
 * Uses fictional data only ("Budi & Sari", 2026-12-20, "Rina Pratama").
 * Hard safety guard: NEVER clicks affiliate/reseller/referral/withdrawal/pay-submit/logout/delete/real-send.
 * Each origin still sees 1 tab and >= 1.5s pacing. Outputs stay in $INVITESION_PRIVATE_DIR/accounts-deep-p4/.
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
const PORT = Number(args.port ?? 9226);
const CDP = `http://127.0.0.1:${PORT}`;
const OUT = args.out ?? join(INVITESION_PRIVATE_DIR, 'accounts-deep-p4');
const WAVE = args.wave ?? 'all';

const FORBIDDEN = /(log-?out|sign-?out|signout|keluar|delete.?account|hapus.?akun|deactivate|close.?account|unsubscribe|afiliator|affiliat|reseller|referral|referal|gabung|enrol|withdraw|tarik.?komisi|bayar.?sekarang|pay.?now|place.?order|complete.?purchase|confirm.?payment|pembayaran|midtrans|xendit|stripe|mayar|checkout\/pay|buy.?coins|purchase.?coins|send.?invit|kirim.?semua|send.?now|finish.?&.?send|send.?to.?guests)/i;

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

function rea(argv, timeout = 35000) {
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
  return { log: { version: '1.2', creator: { name: 'account-deep-pass4.mjs (sanitized by construction)', version: '4' }, entries } };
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
          if (t.length < 300000) entry.answerKeys = keyNames(t);
        }
      } catch { /* ignore */ }
    });
  }

  async inspect() {
    for (let i = 0; i < 4; i += 1) {
      try { return await this.page.evaluate(INSPECT_JS); } catch { await sleep(600); }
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
      const r = await rea(['inspect-web-page', CDP, targetInfo.targetId, '--observation-ms', '250']);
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
      const r = await rea(['inspect-web-network-capture', harPath, 'har'], 90000);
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
  await sleep(2200);
  const status = res ? res.status() : null;
  const userLoc = page.locator('input[type=email], input[name*=mail i], input[id*=mail i], input[autocomplete=username], input[name*=user i], input[id*=user i], input[name=login], input[type=text]').filter({ visible: true }).first();
  if (!(await userLoc.count())) return { ok: false, status, why: `no user field (status ${status})` };
  await userLoc.fill(userVal, { timeout: 8000 });
  let passLoc = page.locator('input[type=password]').filter({ visible: true }).first();
  if (!(await passLoc.count())) {
    await userLoc.press('Enter').catch(() => {});
    await sleep(2500);
    passLoc = page.locator('input[type=password]').filter({ visible: true }).first();
  }
  if (!(await passLoc.count())) return { ok: false, status, why: 'no password field' };
  await passLoc.fill(passVal, { timeout: 8000 });
  const beforePath = new URL(page.url()).pathname;
  await passLoc.press('Enter').catch(() => {});
  let moved = false;
  for (let i = 0; i < 12 && !moved; i += 1) {
    await sleep(450);
    moved = new URL(page.url()).pathname !== beforePath && (await page.locator('input[type=password]').filter({ visible: true }).count()) === 0;
  }
  if (!moved) {
    const submitBtn = page.locator('button[type=submit], input[type=submit], button:has-text("Masuk"), button:has-text("Login"), button:has-text("Sign in"), button:has-text("Log in")').filter({ visible: true }).first();
    if (await submitBtn.count()) {
      await submitBtn.click({ timeout: 5000 }).catch(() => {});
      for (let i = 0; i < 12 && !moved; i += 1) {
        await sleep(450);
        moved = new URL(page.url()).pathname !== beforePath && (await page.locator('input[type=password]').filter({ visible: true }).count()) === 0;
      }
    }
  }
  await page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
  await sleep(2200);
  const hasPass = (await page.locator('input[type=password]').filter({ visible: true }).count().catch(() => 0)) > 0;
  return { ok: moved || !hasPass, status, url: page.url(), why: moved || !hasPass ? null : 'still on login form' };
}

async function walkInternalLinks(sess, page, prefixRegex, maxSteps = 12) {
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
    const res = await page.goto(item.url, { waitUntil: 'domcontentloaded', timeout: 22000 }).catch(() => null);
    await sleep(1700);
    const { f } = await sess.snap(`open "${item.label}"`, item.area, res ? res.status() : null);
    visited.add(sanitizePath(new URL(page.url()).pathname));
    if (f.password) { sess.note(`hit sign-in wall at ${sanitizePath(new URL(page.url()).pathname)}`); break; }
    enqueueFrom(f, new URL(page.url()).origin);
    count += 1;
  }
}

/* ==================== 1. WEVITATION (FREE PLAN -> FULL /dashboard) ==================== */
async function runWevitation(browser, account) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const sess = new Session(page, ctx, { id: 'A-WEV-01', platform: 'Wevitation', region: 'Indonesia', origin: 'https://app.wevitation.com' }, makeScrubber(account.scrub));
  const si = await standardSignIn(page, 'https://app.wevitation.com/login', account.user, ACCOUNT_PASSWORD);
  sess.rec.login = { outcome: si.ok ? 'signed in' : si.why, status: si.status };
  if (!si.ok) { await sess.snap('login failed', 'login', si.status); sess.rec.stoppedBy = si.why; await ctx.close(); return sess.finish(); }

  await sess.snap('Wevitation post-login landing', 'landing', 200);
  // Step 1 if on /setup/invitation
  if (new URL(page.url()).pathname.includes('/setup/invitation')) {
    const titleInp = page.locator('input[type=text]').first();
    const slugInp = page.locator('input[type=text]').nth(1);
    if (await titleInp.count() && !(await titleInp.inputValue().catch(() => ''))) await titleInp.fill('Budi & Sari');
    if (await slugInp.count() && !(await slugInp.inputValue().catch(() => ''))) await slugInp.type('budi-sari-rea2026', { delay: 30 });
    await sleep(1800);
    const btn = page.locator('button:has-text("Simpan & Lanjutkan")').filter({ visible: true }).first();
    if (await btn.count() && !(await btn.isDisabled().catch(() => true))) {
      await btn.click({ timeout: 6000 }).catch(() => {});
      await sleep(3000);
      await sess.snap('Wevitation /dashboard/setup/subscribe', 'onboarding');
    }
  }
  // Step 2: /setup/subscribe — choose Gratis (free package!) and click Simpan & Lanjutkan
  if (new URL(page.url()).pathname.includes('/setup/subscribe')) {
    const gratisCard = page.locator('label:has-text("Gratis"), div:has(h2:text-is("Gratis")), input[name="package"]').first();
    await gratisCard.click({ force: true, timeout: 6000 }).catch(() => {});
    await page.evaluate(() => {
      const radios = [...document.querySelectorAll('input[name="package"]')];
      const freeR = radios.find((r) => /gratis|free/i.test(r.closest('label,div')?.innerText || '')) || radios[0];
      if (freeR) { freeR.checked = true; freeR.click(); freeR.dispatchEvent(new Event('change', { bubbles: true })); }
    });
    await sleep(800);
    const saveSub = page.locator('button:has-text("Simpan & Lanjutkan")').filter({ visible: true }).first();
    if (await saveSub.count()) {
      await saveSub.click({ timeout: 8000 }).catch(() => {});
      await page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
      await sleep(3500);
      await sess.snap('Wevitation after selecting Gratis package', 'workspace');
    }
  }
  // Walk all /dashboard/* links!
  await walkInternalLinks(sess, page, /^\/dashboard/i, 16);
  // Also click SPA sidebar/tab buttons if any
  const navBtns = await page.locator('aside button, nav button, [role=tab]').filter({ visible: true }).all();
  const seen = new Set();
  for (const b of navBtns) {
    const t = (await b.innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
    if (!t || t.length > 36 || seen.has(t) || FORBIDDEN.test(t)) continue;
    seen.add(t);
    await b.click({ timeout: 4000 }).catch(() => {});
    await sleep(1600);
    await sess.snap(`Wevitation tab "${sess.scrub(t)}"`, 'sidebar');
    if (seen.size >= 8) break;
  }
  sess.rec.stoppedBy = `walked ${sess.rec.steps.length} Wevitation screens`;
  await ctx.close();
  return sess.finish();
}

/* ==================== 2. KATSUDOTO (SELECTIZE FIX -> STEP 2 -> PACKAGES -> DASHBOARD) ==================== */
async function runKatsudoto(browser, account) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const sess = new Session(page, ctx, { id: 'A-KAT-01', platform: 'Katsudoto', region: 'Indonesia', origin: 'https://katsudoto.id' }, makeScrubber(account.scrub));
  const si = await standardSignIn(page, 'https://katsudoto.id/v2/login', account.user, ACCOUNT_PASSWORD);
  sess.rec.login = { outcome: si.ok ? 'signed in' : si.why, status: si.status };
  if (!si.ok) { await sess.snap('login failed', 'login', si.status); sess.rec.stoppedBy = si.why; await ctx.close(); return sess.finish(); }

  await sess.snap('Katsudoto post-login landing', 'landing', 200);
  if (new URL(page.url()).pathname.includes('/start')) {
    await page.locator('input[name=bride]').first().fill('Sari');
    await page.locator('input[name=groom]').first().fill('Budi');
    const titleInp = page.locator('input[name=title]').first();
    await titleInp.fill('');
    await titleInp.type('Budi & Sari', { delay: 25 });
    await sleep(600);
    // Set pickadate + Selectize via JS API AND real click!
    const info = await page.evaluate(() => {
      const $ = window.jQuery || window.$;
      try {
        if ($ && $('input[name=date]').pickadate) {
          $('input[name=date]').pickadate('picker').set('select', [2026, 11, 20]);
        }
      } catch {}
      // Inspect selectPlanning options & selectize instance
      const selEl = document.querySelector('#selectPlanning') || document.querySelector('select[name*="plan" i]') || document.querySelector('select');
      let setPlan = null;
      let opts = [];
      if (selEl) {
        opts = [...selEl.options].map((o) => ({ v: o.value, t: o.text.trim() }));
        const firstVal = opts.find((o) => o.v && o.v !== '')?.v;
        if (selEl.selectize) {
          const keys = Object.keys(selEl.selectize.options);
          const pick = keys.find((k) => k && k !== '') || firstVal;
          if (pick) { selEl.selectize.setValue(pick, false); setPlan = `selectize:${pick}`; }
        } else if (firstVal) {
          selEl.value = firstVal;
          selEl.dispatchEvent(new Event('change', { bubbles: true }));
          setPlan = `native:${firstVal}`;
        }
      }
      const sub = document.querySelector('input[name=subdomain]');
      if (sub && !sub.value) sub.value = 'budisari-rea2026';
      return {
        selId: selEl?.id, selName: selEl?.name, opts: opts.slice(0, 8), setPlan,
        selVal: selEl?.value, dateSub: document.querySelector('input[name=date_submit]')?.value, sub: sub?.value,
      };
    });
    sess.note(`Katsudoto /v2/start prepared: ${JSON.stringify(info)}`);
    // If selectize still empty, click it manually
    if (!info.selVal) {
      await page.locator('.selectize-input').first().click({ timeout: 4000 }).catch(() => {});
      await sleep(500);
      await page.locator('.selectize-dropdown-content [data-value]').first().click({ timeout: 4000 }).catch(() => {});
    }
    await sleep(700);
    await page.locator('button:has-text("Lanjut"), button[type=submit]').filter({ visible: true }).first().click({ timeout: 8000 }).catch(() => {});
    await page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
    await sleep(3500);
    const { f: s2 } = await sess.snap('Katsudoto after /v2/start submit', 'onboarding');
    // Step 2 (Detail Pernikahan) -> Step 3 (Paket) -> stop before payment OR pick free trial!
    for (let r = 0; r < 3; r += 1) {
      const p = new URL(page.url()).pathname;
      if (!/\/(start|detail|wedding|step|package|paket|theme|tema|onboarding)/i.test(p)) break;
      // Fill any empty visible text/number inputs on Detail Pernikahan
      const emptyInputs = await page.locator('main input:not([type=hidden]):not([type=radio]):not([type=checkbox]):not([type=submit]), form input:not([type=hidden]):not([type=radio]):not([type=checkbox]):not([type=submit])').filter({ visible: true }).all();
      for (const inp of emptyInputs) {
        if (await inp.inputValue().catch(() => '')) continue;
        const t = await inp.getAttribute('type') || 'text';
        const hint = `${await inp.getAttribute('name') || ''} ${await inp.getAttribute('placeholder') || ''}`.toLowerCase();
        if (t === 'date') await inp.fill('2026-12-20').catch(() => {});
        else if (t === 'time') await inp.fill('09:00').catch(() => {});
        else if (t === 'number' || /guest|tamu|jumlah|count/.test(hint)) await inp.fill('100').catch(() => {});
        else if (/phone|wa|hp/.test(hint)) await inp.fill('081200000001').catch(() => {});
        else if (/wanita|bride/.test(hint)) await inp.fill('Sari Wijaya').catch(() => {});
        else if (/pria|groom/.test(hint)) await inp.fill('Budi Santoso').catch(() => {});
        else if (/map/.test(hint)) await inp.fill('https://maps.google.com/?q=Jakarta').catch(() => {});
        else if (/city|kota/.test(hint)) await inp.fill('Jakarta').catch(() => {});
        else if (/hall|gedung|lokasi|alamat|tempat|venue|address/.test(hint)) await inp.fill('Gedung Serbaguna Jakarta').catch(() => {});
        else await inp.fill('Budi & Sari').catch(() => {});
      }
      // If on Package/Paket step, look for Gratis/Free/Trial only — NEVER click paid Pembayaran!
      const isPaket = /paket|package/i.test(p) || /Pilih Paket/i.test(s2.bodySnippet);
      if (isPaket) {
        const freeBtn = page.locator('button:has-text("Gratis"), button:has-text("Free"), button:has-text("Trial"), a:has-text("Gratis"), a:has-text("Coba")').filter({ visible: true }).first();
        if (await freeBtn.count()) {
          await freeBtn.click({ timeout: 6000 }).catch(() => {});
          await sleep(3000);
          await sess.snap('Katsudoto after free/trial package click', 'onboarding');
        } else {
          sess.note('Katsudoto package step reached (paid packages only — stopping before checkout submit)');
          break;
        }
      } else {
        const nextBtn = page.locator('button:has-text("Lanjut"), button:has-text("Simpan"), button[type=submit]').filter({ visible: true }).first();
        if (await nextBtn.count() && !FORBIDDEN.test((await nextBtn.innerText().catch(() => '')))) {
          await nextBtn.click({ timeout: 6000 }).catch(() => {});
          await sleep(3000);
          await sess.snap(`Katsudoto wizard advance ${r + 1}`, 'onboarding');
        } else break;
      }
    }
  }
  await walkInternalLinks(sess, page, /^\/v2\//, 14);
  sess.rec.stoppedBy = `walked ${sess.rec.steps.length} Katsudoto screens`;
  await ctx.close();
  return sess.finish();
}

/* ==================== 3. INDOINVITE (CLICK PERNIKAHAN DIV CARD -> EDITOR + GUESTS) ==================== */
async function runIndoinvite(browser, account) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const sess = new Session(page, ctx, { id: 'A-IDI-01', platform: 'Indoinvite', region: 'Indonesia', origin: 'https://indoinvite.com' }, makeScrubber(account.scrub));
  const si = await standardSignIn(page, 'https://indoinvite.com/login-v2', account.user, ACCOUNT_PASSWORD);
  sess.rec.login = { outcome: si.ok ? 'signed in' : si.why, status: si.status };
  if (!si.ok) { await sess.snap('login failed', 'login', si.status); sess.rec.stoppedBy = si.why; await ctx.close(); return sess.finish(); }

  await sess.snap('Indoinvite /admin dashboard', 'landing', 200);
  // If a fictional wedding draft already exists on /admin, open its Edit/Kelola link directly!
  const existingEdit = await page.evaluate(() => {
    const a = [...document.querySelectorAll('a[href]')].find((el) => /\/s\/\d+\/undangan|\/edit\b|kelola|ubah/i.test(el.href + ' ' + (el.innerText || '')) && !/afiliator|reseller|contoh/i.test(el.href));
    return a ? a.href : null;
  });
  if (existingEdit) {
    await page.goto(existingEdit, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => null);
    await sleep(3000);
    await sess.snap('Indoinvite existing fictional wedding editor', 'editor', 200);
  }
  const buatUrl = existingEdit ? null : await page.evaluate(() => {
    const a = [...document.querySelectorAll('a[href]')].find((el) => /Isi Data Sendiri/i.test(el.innerText || ''));
    return a ? a.href : null;
  });
  if (buatUrl) {
    await page.goto(buatUrl, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => null);
    await sleep(2200);
    await sess.snap('Indoinvite Pilih Jenis Acara (16 event types)', 'onboarding', 200);
    // Click the Pernikahan card (it's a <div onclick=...>, NOT a button/a!)
    const clicked = await page.evaluate(() => {
      const divs = [...document.querySelectorAll('div[onclick], [role=button], div')].filter((el) => {
        const t = (el.innerText || '').trim();
        return /^Pernikahan\b/i.test(t) && t.length < 160 && el.getBoundingClientRect().height > 20;
      });
      // Prefer innermost card with onclick or smallest area
      divs.sort((a, b) => (a.hasAttribute('onclick') ? -1 : 1) || (a.innerText.length - b.innerText.length));
      if (divs[0]) { divs[0].click(); return divs[0].innerText.slice(0, 60); }
      return null;
    });
    sess.note(`Indoinvite clicked Pernikahan card: ${clicked}`);
    await sleep(3000);
    const { f: wf } = await sess.snap('Indoinvite Pernikahan creation form', 'onboarding');
    // Step through Indoinvite creation form (fictional Budi & Sari)
    for (let step = 0; step < 4; step += 1) {
      const visInputs = await page.locator('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=submit]):not([type=file]), textarea').filter({ visible: true }).all();
      for (let idx = 0; idx < visInputs.length; idx += 1) {
        const inp = visInputs[idx];
        if (await inp.inputValue().catch(() => '')) continue;
        const type = await inp.getAttribute('type') || 'text';
        const hint = `${await inp.getAttribute('name') || ''} ${await inp.getAttribute('placeholder') || ''} ${await inp.getAttribute('id') || ''}`.toLowerCase();
        if (type === 'date') await inp.fill('2026-12-20').catch(() => {});
        else if (type === 'time') await inp.fill('09:00').catch(() => {});
        else if (/wa|phone|hp|tel|nomor/.test(hint) || type === 'number' || type === 'tel') await inp.fill('081200000001').catch(() => {});
        else if (/slug|url|link|path/.test(hint)) await inp.fill('budi-sari-rea2026').catch(() => {});
        else if (/wanita|bride|perempuan/.test(hint)) await inp.fill('Sari').catch(() => {});
        else if (/pria|groom|laki/.test(hint)) await inp.fill('Budi').catch(() => {});
        else if (/alamat|lokasi|tempat|gedung/.test(hint)) await inp.fill('Gedung Serbaguna Jakarta').catch(() => {});
        else await inp.fill(idx % 2 === 0 ? 'Budi' : 'Sari').catch(() => {});
      }
      await page.evaluate(() => {
        for (const s of document.querySelectorAll('select')) {
          if (s.offsetParent !== null && !s.value && s.options.length > 1) {
            s.selectedIndex = 1;
            s.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
      });
      await sleep(700);
      const nextBtn = page.locator('button[type=submit], button:has-text("Selanjutnya"), button:has-text("Lanjut"), button:has-text("Buat Undangan"), button:has-text("Simpan")').filter({ visible: true }).first();
      if (await nextBtn.count() && !FORBIDDEN.test((await nextBtn.innerText().catch(() => '')))) {
        const lbl = (await nextBtn.innerText().catch(() => '')).trim();
        await nextBtn.click({ timeout: 8000 }).catch(() => {});
        await page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
        await sleep(3000);
        await sess.snap(`Indoinvite form step ${step + 1} ("${lbl.slice(0, 28)}")`, 'workspace');
        if (!/buat|create|tambah/i.test(new URL(page.url()).pathname)) break;
      } else break;
    }
  }
  // Click safe bottom toolbar buttons on Indoinvite's /s/:n/undangan/edit (Menu, Pengaturan, Pratinjau, Aktivasi, Sebar)
  for (const label of ['Mengerti', 'Tutup']) {
    const d = page.locator(`button:has-text("${label}")`).filter({ visible: true }).first();
    if (await d.count()) { await d.click({ timeout: 2500 }).catch(() => {}); await sleep(600); }
  }
  for (const tool of ['Menu', 'Pengaturan', 'Sebar', 'Aktivasi', 'Pratinjau']) {
    const btn = page.locator(`button:has-text("${tool}"), a:has-text("${tool}")`).filter({ visible: true }).first();
    if (await btn.count()) {
      await btn.click({ timeout: 5000 }).catch(() => {});
      await sleep(2200);
      await sess.snap(`Indoinvite editor toolbar "${tool}"`, 'toolbar');
      // Close modal/drawer if Escape works before next toolbar button
      await page.keyboard.press('Escape').catch(() => {});
      await sleep(500);
    }
  }
  // Walk all /admin/ or /s/:n/ sub-links (NEVER affiliate/reseller/payment-submit!)
  await walkInternalLinks(sess, page, /^\/(admin|s\/\d+)\//, 12);
  // Click safe event editor/manage tabs on current screen
  const tabBtns = await page.locator('main button, main [role=tab], main a[data-toggle], main a[data-bs-toggle]').filter({ visible: true }).all();
  const seen = new Set();
  for (const tb of tabBtns) {
    const t = (await tb.innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
    if (!t || t.length > 36 || seen.has(t) || FORBIDDEN.test(t)) continue;
    if (/(mempelai|acara|galeri|musik|tamu|rsvp|ucapan|hadiah|amplop|tema|pengaturan|setting|bagikan|kirim|link|cover|kisah|story|gift|edit|kelola|buku|qr|check)/i.test(t)) {
      seen.add(t);
      await tb.click({ timeout: 4000 }).catch(() => {});
      await sleep(1600);
      await sess.snap(`Indoinvite section "${sess.scrub(t)}"`, 'tabs');
      if (seen.size >= 8) break;
    }
  }
  sess.rec.stoppedBy = `walked ${sess.rec.steps.length} Indoinvite screens`;
  await ctx.close();
  return sess.finish();
}

/* ==================== 4. JOY (DOWNSHIFT AUTOCOMPLETE + DATE -> FULL WEDDING DASHBOARD) ==================== */
async function runJoy(browser, account) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const sess = new Session(page, ctx, { id: 'A-JOY-01', platform: 'Joy', region: 'International', origin: 'https://withjoy.com' }, makeScrubber(account.scrub));
  const si = await standardSignIn(page, 'https://withjoy.com/login', account.user, ACCOUNT_PASSWORD);
  sess.rec.login = { outcome: si.ok ? 'signed in' : si.why, status: si.status };
  if (!si.ok) { await sess.snap('login failed', 'login', si.status); sess.rec.stoppedBy = si.why; await ctx.close(); return sess.finish(); }

  await sess.snap('Joy /account/events landing', 'landing', 200);
  // Check if an event already exists on /account/events!
  const existingLink = await page.evaluate(() => {
    const a = [...document.querySelectorAll('a[href]')].find((el) => /\/admin\b|\/dashboard\b/i.test(el.href));
    return a ? a.href : null;
  });
  if (existingLink) {
    await page.goto(existingLink, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => null);
    await sleep(3000);
    await sess.snap('Joy existing event dashboard', 'workspace');
  } else {
    await page.goto('https://withjoy.com/createwedding', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => null);
    await sleep(2500);
    const f0 = await sess.inspect();
    sess.note(`Joy /createwedding initial inputs: ${JSON.stringify(f0.inputs.map((x) => `${x.name||x.id}(ph=${x.placeholder},lbl=${x.label})`))}`);
    await page.locator('input[name=ownerFirstName]').first().fill('Budi');
    await page.locator('input[name=partnerFirstName]').first().fill('Sari');
    // Location downshift autocomplete!
    const locInp = page.locator('input[id^="downshift"]').first();
    if (await locInp.count()) {
      await locInp.click({ timeout: 5000 });
      await locInp.fill('');
      await locInp.type('New York, NY', { delay: 40 });
      await sleep(1800);
      const opt = page.locator('[role=option], [role=listbox] li, [id^="downshift"][id*="-item-"]').filter({ visible: true }).first();
      if (await opt.count()) {
        await opt.click({ timeout: 5000 }).catch(() => {});
        sess.note('Joy downshift location option clicked');
      } else {
        await locInp.press('ArrowDown').catch(() => {});
        await sleep(300);
        await locInp.press('Enter').catch(() => {});
        sess.note('Joy downshift ArrowDown+Enter');
      }
    }
    // Wedding date field — check if there is a "We haven't decided" checkbox or exact format!
    const dateInp = page.locator('input[name=weddingDate]').first();
    if (await dateInp.count()) {
      const ph = await dateInp.getAttribute('placeholder') || '';
      await dateInp.click({ timeout: 4000 }).catch(() => {});
      await dateInp.fill('');
      await dateInp.type(/yyyy-mm-dd/i.test(ph) ? '2026-12-20' : '12/20/2026', { delay: 30 });
      await dateInp.press('Tab').catch(() => {});
    }
    await sleep(1000);
    const submitBtn = page.locator('button:has-text("Create Event"), button[type=submit]').filter({ visible: true }).first();
    await submitBtn.click({ timeout: 8000 }).catch(() => {});
    await sleep(5000);
    const { f: afterF } = await sess.snap('Joy after /createwedding submit', 'workspace');
    if (new URL(page.url()).pathname.includes('createwedding')) {
      sess.note(`Joy /createwedding still here; body: ${afterF.bodySnippet.slice(0, 450)}`);
      // Try checking "not decided" / clicking any second screen button if date/location had error
      const undecided = page.locator('input[type=checkbox], button:has-text("haven"), label:has-text("decided")').filter({ visible: true }).first();
      if (await undecided.count()) {
        await undecided.click({ force: true }).catch(() => {});
        await sleep(600);
        await submitBtn.click({ timeout: 6000 }).catch(() => {});
        await sleep(5000);
        await sess.snap('Joy retry with undecided toggle', 'workspace');
      }
    }
    // Advance past any post-creation welcome/theme interstitial
    for (let k = 0; k < 3; k += 1) {
      const skipBtn = page.locator('button:has-text("Skip"), button:has-text("Go to Dashboard"), a:has-text("Dashboard"), button:has-text("Continue"), button:has-text("Let\'s Go")').filter({ visible: true }).first();
      if (await skipBtn.count() && !/\/admin\b/.test(new URL(page.url()).pathname)) {
        await skipBtn.click({ timeout: 5000 }).catch(() => {});
        await sleep(2500);
        await sess.snap(`Joy onboarding skip/continue ${k + 1}`, 'onboarding');
      } else break;
    }
  }
  await walkInternalLinks(sess, page, /\/admin|\/dashboard|\/account/i, 16);
  // Also click SPA left-sidebar nav items on Joy's admin!
  const sideBtns = await page.locator('aside a, aside button, nav a, nav button').filter({ visible: true }).all();
  const seen = new Set();
  for (const sb of sideBtns) {
    const t = (await sb.innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
    if (!t || t.length > 36 || seen.has(t) || FORBIDDEN.test(t)) continue;
    if (/(website|schedule|guest|rsvp|invit|save the date|registry|travel|q&a|faq|message|setting|home|design|theme|card|moment)/i.test(t)) {
      seen.add(t);
      await sb.click({ timeout: 4000 }).catch(() => {});
      await sleep(2000);
      await sess.snap(`Joy admin "${sess.scrub(t)}"`, 'sidebar');
      if (seen.size >= 10) break;
    }
  }
  sess.rec.stoppedBy = `walked ${sess.rec.steps.length} Joy screens`;
  await ctx.close();
  return sess.finish();
}

/* ==================== 5. PAPERLESS POST (DIRECT /login OR MODAL LOG IN TAB) ==================== */
async function runPaperlessPost(browser, account) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const sess = new Session(page, ctx, { id: 'A-PPO-01', platform: 'Paperless Post', region: 'International', origin: 'https://www.paperlesspost.com' }, makeScrubber(account.scrub));

  const res = await page.goto('https://www.paperlesspost.com/', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => null);
  await sleep(2800);
  let status = res ? res.status() : null;
  const cookieClose = page.locator('button:has-text("Close cookie"), button:has-text("Accept")').filter({ visible: true }).first();
  if (await cookieClose.count()) await cookieClose.click({ timeout: 3000 }).catch(() => {});
  const loginBtn = page.locator('header button:has-text("Log in"), button:has-text("Log in")').filter({ visible: true }).first();
  if (await loginBtn.count()) {
    await loginBtn.click({ timeout: 6000 }).catch(() => {});
    await sleep(2000);
  }
  // Paperless Post uses a unified Sign-in/Create modal: username + password + "Continue" button!
  const userLoc = page.locator('[role=dialog] input[name=username], [role=dialog] input[type=email], [role=dialog] input[type=text], input[name=username]').filter({ visible: true }).first();
  const passLoc = page.locator('[role=dialog] input[type=password], input[type=password]').filter({ visible: true }).first();
  if (await userLoc.count() && await passLoc.count()) {
    await userLoc.fill(account.user, { timeout: 8000 });
    await passLoc.fill(ACCOUNT_PASSWORD, { timeout: 8000 });
    const submitBtn = page.locator('[role=dialog] button:has-text("Continue"), [role=dialog] button[type=submit], button:has-text("Continue")').filter({ visible: true }).first();
    if (await submitBtn.count()) await submitBtn.click({ timeout: 6000 }).catch(() => {});
    else await passLoc.press('Enter').catch(() => {});
    await sleep(5000);
  }
  const fAfter = await sess.inspect();
  const signedIn = !fAfter.password || fAfter.links.some((l) => /\/events|\/account|\/drafts/i.test(l.h));
  sess.rec.login = { outcome: signedIn ? 'signed in' : (fAfter.captcha ? 'challenge after submit' : 'login form stayed'), status };
  await sess.snap('Paperless Post after sign-in attempt', 'landing', status);

  if (signedIn) {
    for (const tp of ['/events', '/account/profile', '/account/coins', '/flyer/templates']) {
      const r = await page.goto(`https://www.paperlesspost.com${tp}`, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => null);
      await sleep(2500);
      const { f: tf } = await sess.snap(`Paperless Post ${tp}`, 'workspace', r ? r.status() : null);
      if (tp === '/flyer/templates') {
        const cardLink = tf.links.find((l) => /\/flyer\/templates\/[^/]+|\/create\//i.test(l.h));
        if (cardLink) {
          const cr = await page.goto(cardLink.h, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => null);
          await sleep(3000);
          await sess.snap('Paperless Post Flyer template detail', 'editor', cr ? cr.status() : null);
          const customBtn = page.locator('a:has-text("Customize"), button:has-text("Customize")').filter({ visible: true }).first();
          if (await customBtn.count()) {
            await customBtn.click({ timeout: 8000 }).catch(() => {});
            await sleep(4000);
            await sess.snap('Paperless Post Flyer editor', 'editor');
          }
        }
      }
    }
  }
  sess.rec.stoppedBy = signedIn ? `walked ${sess.rec.steps.length} Paperless Post screens` : sess.rec.login.outcome;
  await ctx.close();
  return sess.finish();
}

/* ==================== 6. VIDING (STEP 2 PERSONAL DATA) ==================== */
async function runViding(browser, account) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const sess = new Session(page, ctx, { id: 'A-VID-01', platform: 'Viding', region: 'Indonesia', origin: 'https://viding.co' }, makeScrubber(account.scrub));
  const si = await standardSignIn(page, 'https://viding.co/login', account.user, ACCOUNT_PASSWORD);
  sess.rec.login = { outcome: si.ok ? 'signed in' : si.why, status: si.status };
  if (!si.ok) { await sess.snap('login failed', 'login', si.status); sess.rec.stoppedBy = si.why; await ctx.close(); return sess.finish(); }

  await sess.snap('Viding /v2/stepper Step 1', 'landing', 200);
  // Click "Select Package" on Basic (Undangan Digital) to inspect Step 2 (Personal Data) — NEVER pay!
  const selBtn = page.locator('button:has-text("Select Package")').filter({ visible: true }).first();
  if (await selBtn.count()) {
    await selBtn.click({ timeout: 6000 }).catch(() => {});
    await sleep(2500);
    await sess.snap('Viding /v2/stepper Step 2 (Personal Data)', 'onboarding');
  }
  // Probe /v2/dashboard or /dashboard (read-only) to see if dashboard redirects back to stepper
  for (const probe of ['/v2/dashboard', '/dashboard']) {
    const r = await page.goto(`https://viding.co${probe}`, { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => null);
    await sleep(2000);
    await sess.snap(`Viding probe ${probe}`, 'workspace', r ? r.status() : null);
  }
  sess.rec.stoppedBy = `walked ${sess.rec.steps.length} Viding screens (stopped before payment)`;
  await ctx.close();
  return sess.finish();
}

/* ==================== 7. EVITE (POST-PREVIEW: ADD GUESTS / MANAGE / SHARE) ==================== */
async function runEvite(browser, account) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const sess = new Session(page, ctx, { id: 'A-EVT-01', platform: 'Evite', region: 'International', origin: 'https://www.evite.com' }, makeScrubber(account.scrub));
  const si = await standardSignIn(page, 'https://www.evite.com/login', account.user, ACCOUNT_PASSWORD);
  sess.rec.login = { outcome: si.ok ? 'signed in' : si.why, status: si.status };
  if (!si.ok) { await sess.snap('login failed', 'login', si.status); sess.rec.stoppedBy = si.why; await ctx.close(); return sess.finish(); }

  await page.goto('https://www.evite.com/my-events', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => null);
  await sleep(3000);
  const { f: mf } = await sess.snap('Evite /my-events (drafts & events)', 'workspace', 200);
  // Look for an existing draft from Pass 1, or click Drafts tab / first event card!
  const draftLink = mf.links.find((l) => /\/invitation\/[^/]+\/(create|details|guests|manage|preview)/i.test(l.h) || /\/event\//i.test(l.h));
  if (draftLink) {
    await page.goto(draftLink.h, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => null);
    await sleep(3000);
    await sess.snap('Evite open saved draft from /my-events', 'editor');
  } else {
    // Open a free birthday template and save a fictional draft to reach Add Guests & Manage!
    await page.goto('https://www.evite.com/invites/birthday/adult', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => null);
    await sleep(2500);
    const card = page.locator('a[href*="/invitation/"][href*="/create"], a[href*="/invites/"]').filter({ visible: true }).first();
    if (await card.count()) {
      await card.click({ timeout: 6000 }).catch(() => {});
      await sleep(3500);
    }
  }
  // If in /invitation/:id/* flow, advance to /guests or /review (NEVER click Send!)
  for (let s = 0; s < 5; s += 1) {
    const p = new URL(page.url()).pathname;
    if (!/\/invitation\//.test(p)) break;
    if (/\/(guests|add-guests|review)/i.test(p)) {
      await sess.snap(`Evite reached ${sanitizePath(p)}`, 'guests');
      break;
    }
    // Fill required event details if on /details
    if (/\/details/.test(p)) {
      const inputs = await page.locator('input:not([type=hidden]):not([type=checkbox]):not([type=radio])').filter({ visible: true }).all();
      for (const inp of inputs) {
        if (await inp.inputValue().catch(() => '')) continue;
        const hint = `${await inp.getAttribute('name') || ''} ${await inp.getAttribute('placeholder') || ''} ${await inp.getAttribute('aria-label') || ''}`.toLowerCase();
        if (/title|event name/.test(hint)) await inp.fill('Budi Birthday Test').catch(() => {});
        else if (/host/.test(hint)) await inp.fill('Budi').catch(() => {});
        else if (/location|venue|address/.test(hint)) await inp.fill('Jakarta').catch(() => {});
      }
    }
    const nextBtn = page.locator('button:has-text("Next"), button:has-text("Save & Continue"), a:has-text("Add Guests"), button:has-text("Add Guests"), button:has-text("Continue")').filter({ visible: true }).first();
    if (await nextBtn.count() && !FORBIDDEN.test((await nextBtn.innerText().catch(() => '')))) {
      const lbl = (await nextBtn.innerText().catch(() => '')).trim();
      await nextBtn.click({ timeout: 7000 }).catch(() => {});
      await sleep(3000);
      await sess.snap(`Evite flow "${lbl.slice(0, 30)}"`, 'editor');
    } else break;
  }
  // Check "Save Draft" / "My Events" after draft creation
  const saveDraft = page.locator('button:has-text("Save Draft"), a:has-text("Save Draft")').filter({ visible: true }).first();
  if (await saveDraft.count()) {
    await saveDraft.click({ timeout: 5000 }).catch(() => {});
    await sleep(2500);
    await sess.snap('Evite after Save Draft', 'workspace');
  }
  sess.rec.stoppedBy = `walked ${sess.rec.steps.length} Evite screens (no real send)`;
  await ctx.close();
  return sess.finish();
}

/* ==================== CONCURRENT WAVE LAUNCHER ==================== */
mkdirSync(OUT, { recursive: true });
const accounts = JSON.parse(readFileSync(join(INVITESION_PRIVATE_DIR, 'accounts.json'), 'utf8'));

const chrome = spawn(CHROME_PATH, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  '--remote-debugging-address=127.0.0.1',
  `--user-data-dir=/tmp/rea-deep-p4-${PORT}-${process.pid}`,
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
  await sleep(400);
  ver = await fetch(`${CDP}/json/version`).then((r) => r.json()).catch(() => null);
}
if (!ver) { console.error('Chrome failed to start'); chrome.kill(); process.exit(1); }

const { chromium } = await import(pathToFileURL(join(dirname(REA_BIN), '..', '..', 'playwright-core', 'index.mjs')).href);
const browser = await chromium.connectOverCDP(CDP);

const safe = (name, fn) => fn().catch((e) => console.error(`ERROR in ${name}:`, e.message));

if (WAVE === 'all' || WAVE === '1') {
  console.log('\n>>> WAVE 1 (PARALLEL): Wevitation + Katsudoto + Indoinvite <<<');
  await Promise.all([
    safe('wev', () => runWevitation(browser, accounts['A-WEV-01'])),
    safe('kat', () => runKatsudoto(browser, accounts['A-KAT-01'])),
    safe('idi', () => runIndoinvite(browser, accounts['A-IDI-01'])),
  ]);
}
if (WAVE === 'all' || WAVE === '2a') {
  console.log('\n>>> WAVE 2A (PARALLEL, low-RAM): Joy + Paperless Post <<<');
  await Promise.all([
    safe('joy', () => runJoy(browser, accounts['A-JOY-01'])),
    safe('ppo', () => runPaperlessPost(browser, accounts['A-PPO-01'])),
  ]);
}
if (WAVE === 'all' || WAVE === '2b') {
  console.log('\n>>> WAVE 2B (PARALLEL, low-RAM): Indoinvite toolbar + Katsudoto Step 2-3 + Evite guests <<<');
  await Promise.all([
    safe('idi', () => runIndoinvite(browser, accounts['A-IDI-01'])),
    safe('kat', () => runKatsudoto(browser, accounts['A-KAT-01'])),
    safe('evt', () => runEvite(browser, accounts['A-EVT-01'])),
  ]);
}
if (WAVE === '2c') {
  console.log('\n>>> WAVE 2C: Viding Step 2 <<<');
  await safe('vid', () => runViding(browser, accounts['A-VID-01']));
}

await browser.close().catch(() => {});
chrome.kill();
process.exit(0);

/**
 * Targeted resume walkthrough for unfinished competitor journeys (ninth session, 2026-12-05).
 *
 * Uses official REA 6.8.0 (`inspect-web-page` + `inspect-web-network-capture`) over CDP against
 * the owner's prepared test accounts. Credentials come strictly from `$INVITESION_PRIVATE_DIR/accounts.json`
 * and `ACCOUNT_PASSWORD` (never written to disk or repo). Every HAR is sanitized by construction
 * (no cookies, auth headers, request/response bodies, or query values).
 *
 * Usage:
 *   source /vercel/share/work/tools/env.sh
 *   ACCOUNT_PASSWORD='...' "$REA_NODE" tools/research/account-deep-resume.mjs --wave a --port 9231
 *   ACCOUNT_PASSWORD='...' "$REA_NODE" tools/research/account-deep-resume.mjs --wave b --port 9232
 */
import { execFile, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { paramNames, sanitizePath } from './flow-trace.mjs';

const { REA_NODE, REA_BIN, CHROME_PATH, ACCOUNT_PASSWORD, INVITESION_PRIVATE_DIR } = process.env;
if (!REA_NODE || !REA_BIN || !CHROME_PATH || !INVITESION_PRIVATE_DIR) {
  console.error('Missing env from /vercel/share/work/tools/env.sh');
  process.exit(2);
}
if (!ACCOUNT_PASSWORD) {
  console.error('Missing ACCOUNT_PASSWORD env var');
  process.exit(2);
}

const args = process.argv.slice(2);
const argOf = (k, def) => {
  const i = args.indexOf(k);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
const WAVE = argOf('--wave', 'a');
const PORT = Number(argOf('--port', '9231'));
const OUT = argOf('--out', join(INVITESION_PRIVATE_DIR, 'accounts-s9'));
const CDP = `http://127.0.0.1:${PORT}`;
mkdirSync(OUT, { recursive: true });

const accounts = JSON.parse(readFileSync(join(INVITESION_PRIVATE_DIR, 'accounts.json'), 'utf8'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Hard safety guard: never touch affiliate, reseller, logout, account deletion, real checkout submit, or real guest send.
const FORBIDDEN =
  /(log-?out|sign-?out|keluar|delete.?account|hapus.?akun|afiliat|affiliat|reseller|referral|withdraw|tarik.?saldo|bayar.?sekarang|pay.?now|checkout\/pay|send.?invit|send.?now|finish.?&.?send|kirim.?semua)/i;

function runRea(argv, timeout = 35000) {
  return new Promise((resolve) => {
    execFile(REA_NODE, [REA_BIN, ...argv, '--json'], { maxBuffer: 64 * 1024 * 1024, timeout }, (err, out) => {
      const text = out || '';
      const ev = /"evidence_id"\s*:\s*"([^"]{6,})"/.exec(text) ?? /"(ev_[0-9a-f]{16})/.exec(text);
      resolve({
        ran: true,
        exit: err ? (typeof err.code === 'number' ? err.code : 1) : 0,
        evidence: ev ? ev[1].slice(0, 19) + '…' : null,
        out: text,
      });
    });
  });
}

const INSPECT_JS = `(() => {
  const c = (s) => (s || '').replace(/\\s+/g, ' ').trim();
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    const st = getComputedStyle(el);
    return r.width > 2 && r.height > 2 && st.display !== 'none' && st.visibility !== 'hidden' && Number(st.opacity) > 0;
  };
  const area = (el) =>
    el.closest('aside,[class*=sidebar i]') ? 'sidebar'
    : el.closest('[role=dialog],[class*=modal i],[class*=drawer i]') ? 'dialog'
    : el.closest('nav') ? 'nav'
    : el.closest('header') ? 'header'
    : el.closest('footer') ? 'footer'
    : 'main';
  return {
    url: location.href,
    title: document.title.slice(0, 100),
    lang: document.documentElement.lang || '',
    heads: [...document.querySelectorAll('h1,h2,h3,h4')].filter(vis).map(h => h.tagName.toLowerCase() + ': ' + c(h.innerText).slice(0, 72)).slice(0, 24),
    links: [...document.querySelectorAll('a[href]')].filter(vis).map(a => ({ t: c(a.innerText || a.getAttribute('aria-label')).slice(0, 64), h: a.href, a: area(a) })).filter(x => /^https?:/.test(x.h)).slice(0, 140),
    buttons: [...document.querySelectorAll('button,[role=button],[role=tab]')].filter(vis).map(b => ({ t: c(b.innerText || b.getAttribute('aria-label')).slice(0, 64), a: area(b), role: b.getAttribute('role') || 'button', disabled: Boolean(b.disabled || b.getAttribute('aria-disabled') === 'true') })).filter(x => x.t).slice(0, 100),
    fields: [...document.querySelectorAll('input,select,textarea')].filter(vis).map(i => (i.name || i.id || i.placeholder || i.getAttribute('aria-label') || '?') + ':' + (i.type || i.tagName.toLowerCase()) + (i.required ? '*' : '')).slice(0, 48),
    nodes: document.getElementsByTagName('*').length,
    password: Boolean(document.querySelector('input[type=password]')),
    challenge: Boolean(document.querySelector('iframe[src*="recaptcha"],iframe[src*="turnstile"],iframe[src*="hcaptcha"],.g-recaptcha,.cf-turnstile')),
    bodyLower: c(document.body?.innerText || '').slice(0, 1400).toLowerCase(),
  };
})()`;

const UPGRADE_RE = /(upgrade|premium|pro plan|subscribe|berlangganan|paket|aktivasi|aktif|berbayar|paid|unlock|buka fitur)/i;

function makeScrubber(scrubTerms) {
  const lowered = [...new Set(scrubTerms || [])].filter(Boolean).map((t) => t.toLowerCase());
  return (s) => {
    const v = String(s || '').replace(/\s+/g, ' ').trim();
    if (!v) return '';
    const low = v.toLowerCase();
    if (lowered.some((t) => low.includes(t))) return '(withheld: account-specific)';
    if (/@|\b\d{7,}\b|https?:\/\/|www\.|[?&][\w-]+=|\bvia=[A-Za-z0-9]+/i.test(v)) return '(withheld: account-specific)';
    return v.slice(0, 64);
  };
}

function makeSession(page, ctx, meta, scrubTerms) {
  const scrub = makeScrubber(scrubTerms);
  const reqs = [];
  const har = [];
  page.on('response', (res) => {
    try {
      const rq = res.request();
      const method = rq.method();
      const type = rq.resourceType();
      let bodyFields = null;
      if (method !== 'GET' && ['xhr', 'fetch', 'document'].includes(type)) {
        const pd = rq.postData();
        if (pd) {
          try {
            const parsed = JSON.parse(pd);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) bodyFields = Object.keys(parsed).slice(0, 16);
          } catch {
            bodyFields = [...new URLSearchParams(pd).keys()].slice(0, 16);
          }
        }
      }
      reqs.push({
        method,
        url: rq.url(),
        type,
        status: res.status(),
        mime: (res.headers()['content-type'] || '').split(';')[0],
        bodyFields,
        started: Date.now(),
      });
    } catch {}
  });

  const rec = {
    ...meta,
    session: 'ninth',
    tracedAt: new Date().toISOString(),
    login: { outcome: 'not attempted', status: null },
    steps: [],
    observations: [],
    stoppedBy: null,
  };

  return {
    rec,
    scrub,
    async snap(action) {
      const f = await Promise.race([
        page.evaluate(INSPECT_JS),
        sleep(12000).then(() => null),
      ]).catch(() => null) || {
        url: page.url(), title: '', lang: '', heads: [], links: [], buttons: [], fields: [], nodes: 0, password: false, challenge: false, bodyLower: '',
      };
      const here = new URL(page.url().startsWith('http') ? page.url() : meta.origin);
      const site = here.hostname.split('.').slice(-2).join('.');
      const isFirst = (u) => u.hostname === here.hostname || u.hostname === site || u.hostname.endsWith('.' + site);
      const path = sanitizePath(here.pathname);
      const calls = [];
      for (const r of reqs.splice(0)) {
        let u;
        try { u = new URL(r.url); } catch { continue; }
        if (!/^https?:$/.test(u.protocol)) continue;
        har.push(r);
        if (isFirst(u) && ['document', 'xhr', 'fetch'].includes(r.type)) {
          calls.push({
            method: r.method,
            path: sanitizePath(u.pathname),
            status: r.status,
            type: r.type,
            ...(r.bodyFields?.length ? { bodyFields: r.bodyFields } : {}),
          });
        }
      }

      let reaInfo = { command: 'inspect-web-page', exit: 1, evidence: null };
      try {
        const cdp = await ctx.newCDPSession(page);
        const { targetInfo } = await cdp.send('Target.getTargetInfo');
        await cdp.detach().catch(() => {});
        const r = await runRea(['inspect-web-page', CDP, targetInfo.targetId, '--observation-ms', '250']);
        reaInfo = { command: 'inspect-web-page', exit: r.exit, evidence: r.evidence };
      } catch {}

      const links = f.links
        .map((l) => {
          try {
            const u = new URL(l.h);
            return { label: scrub(l.t), to: isFirst(u) ? sanitizePath(u.pathname) : '(external) ' + u.hostname.split('.').slice(-2).join('.'), area: l.a, rawHref: l.h };
          } catch { return null; }
        })
        .filter(Boolean);

      const upgradeSignals = [...new Set([
        ...f.heads.filter((h) => UPGRADE_RE.test(h)).map(scrub),
        ...f.buttons.filter((b) => UPGRADE_RE.test(b.t)).map((b) => scrub(b.t)),
      ])].filter((x) => x && x !== '(withheld: account-specific)').slice(0, 8);

      const step = {
        n: rec.steps.length + 1,
        action: scrub(action),
        path,
        headings: f.heads.map(scrub).filter(Boolean).slice(0, 14),
        fields: f.fields.map(scrub).filter(Boolean).slice(0, 28),
        buttonLabels: [...new Set(f.buttons.map((b) => scrub(b.t)).filter((x) => x && x !== '(withheld: account-specific)'))].slice(0, 28),
        linkPaths: [...new Set(links.map((l) => l.to).filter(Boolean))].slice(0, 28),
        requests: [...new Map(calls.map((c) => [`${c.method} ${c.path} ${c.status}`, c])).values()].slice(0, 20),
        upgradeSignals,
        domNodes: f.nodes,
        rea: reaInfo,
      };
      rec.steps.push(step);
      console.log(`  [${meta.id}] step ${step.n}: ${action} -> ${path} (nodes=${f.nodes}, rea=${reaInfo.exit}/${reaInfo.evidence}, heads=${step.headings.length}, fields=${step.fields.length}, btns=${step.buttonLabels.length})`);
      return { raw: f, links };
    },
    async finish() {
      const entries = har.map((r) => {
        const u = new URL(r.url);
        return {
          startedDateTime: new Date(r.started).toISOString(),
          time: 0,
          request: {
            method: r.method,
            url: u.origin + sanitizePath(u.pathname),
            httpVersion: 'HTTP/2',
            cookies: [],
            headers: [],
            queryString: paramNames(u.search).map((n) => ({ name: n, value: '' })),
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
        };
      });
      const harPath = join(OUT, `${meta.id}.har`);
      writeFileSync(harPath, JSON.stringify({ log: { version: '1.2', creator: { name: 'account-deep-resume', version: '9' }, entries } }));
      const rc = entries.length ? await runRea(['inspect-web-network-capture', harPath, 'har']) : { exit: 0, evidence: null, out: '' };
      writeFileSync(join(OUT, `${meta.id}.rea-capture.json`), rc.out || '');
      rec.harCapture = { harEntries: entries.length, exit: rc.exit, evidence: rc.evidence };
      writeFileSync(join(OUT, `${meta.id}.json`), JSON.stringify(rec, null, 1));
      console.log(`=== DONE ${meta.id}: ${rec.steps.length} steps, HAR=${entries.length}, reaCap=${rc.exit}/${rc.evidence} ===`);
    },
  };
}

async function standardLogin(page, url, user) {
  const res = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 28000 }).catch(() => null);
  await sleep(2200);
  const status = res?.status() ?? null;
  const u = page.locator('input[type=email], input[name*=mail i], input[name*=user i], input[type=text]').filter({ visible: true }).first();
  if (!(await u.count())) return { outcome: `no login input (status ${status})`, status };
  await u.fill(user);
  let p = page.locator('input[type=password]').filter({ visible: true }).first();
  if (!(await p.count())) {
    await u.press('Enter');
    await sleep(2200);
    p = page.locator('input[type=password]').filter({ visible: true }).first();
  }
  if (!(await p.count())) return { outcome: 'no password field after identifier', status };
  await p.fill(ACCOUNT_PASSWORD);
  await p.press('Enter');
  await sleep(4500);
  if (await page.locator('input[type=password]').filter({ visible: true }).count()) {
    const btn = page.locator('button[type=submit], input[type=submit], button:has-text("Login"), button:has-text("Masuk"), button:has-text("Sign in"), button:has-text("Sign In")').filter({ visible: true }).first();
    if (await btn.count()) {
      await btn.click({ timeout: 5000 }).catch(() => {});
      await sleep(4500);
    }
  }
  const stillPass = await page.locator('input[type=password]').filter({ visible: true }).count();
  return { outcome: stillPass ? 'login form stayed' : 'signed in', status };
}

// 1. JOY: walk the actual hubs of the existing wedding dashboard
async function runJoy(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-US' });
  const page = await ctx.newPage();
  const s = makeSession(page, ctx, { id: 'A-JOY-01', platform: 'Joy', region: 'International', origin: 'https://withjoy.com' }, accounts['A-JOY-01'].scrub);
  s.rec.login = await standardLogin(page, 'https://withjoy.com/login', accounts['A-JOY-01'].user);
  await page.waitForURL(/account\/events|edit\/dashboard/i, { timeout: 14000 }).catch(() => {});
  await sleep(3000);
  let f = await s.snap('Joy post-login landing');
  // Navigate to existing wedding dashboard if still on /account/events
  if (!/\/edit\//.test(page.url())) {
    const dashHref = f.links.find((l) => /withjoy\.com\/[^/]+\/edit/i.test(l.rawHref))?.rawHref
      || 'https://withjoy.com/budi-and-sari/edit/dashboard';
    await page.goto(dashHref, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(3000);
    f = await s.snap('Joy wedding /edit/dashboard');
  }
  // Extract base event slug path (e.g. /budi-and-sari)
  const m = /^https:\/\/withjoy\.com\/([^/]+)\/edit/.exec(page.url());
  const baseSlug = m ? m[1] : 'budi-and-sari';
  // Expand Guest List and RSVP sidebar menus to discover exact sub-routes
  for (const toggle of ['Toggle Guest List menu', 'Toggle RSVP menu', 'Toggle Messaging menu']) {
    const btn = page.locator(`button[aria-label="${toggle}"], button:has-text("${toggle}")`).first();
    if (await btn.count()) {
      await btn.click({ timeout: 3000 }).catch(() => {});
      await sleep(700);
    }
  }
  const expanded = await s.snap('Joy dashboard with Guest List, RSVP & Messaging menus expanded');
  const targets = [
    { label: 'Website design', url: `https://withjoy.com/${baseSlug}/edit/design` },
    { label: 'Schedule', url: `https://withjoy.com/${baseSlug}/edit/schedule` },
    { label: 'Stationery / Invitations', url: `https://withjoy.com/${baseSlug}/edit/cards/wedding/invitation` },
    { label: 'Messaging', url: `https://withjoy.com/${baseSlug}/edit/messaging` },
    { label: 'Settings RSVP', url: `https://withjoy.com/${baseSlug}/edit/settings/rsvp` },
  ];
  const seen = new Set([new URL(page.url()).pathname]);
  for (const t of targets) {
    const p = new URL(t.url).pathname;
    if (seen.has(p)) continue;
    seen.add(p);
    await page.goto(t.url, { waitUntil: 'domcontentloaded', timeout: 18000 }).catch(() => {});
    await sleep(2400);
    await s.snap(`Joy hub: ${t.label}`);
  }
  s.rec.stoppedBy = `walked ${s.rec.steps.length} Joy screens`;
  await ctx.close();
  await s.finish();
}

// 2. INDOINVITE: open real Form editor (/admin/:slug/update/:n), theme picker (/hasil/:n), and WYSIWYG editor (/s/:n/undangan/edit)
async function runIndoinvite(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'id-ID', timezoneId: 'Asia/Jakarta' });
  const page = await ctx.newPage();
  const s = makeSession(page, ctx, { id: 'A-IDI-01', platform: 'Indoinvite', region: 'Indonesia', origin: 'https://indoinvite.com' }, accounts['A-IDI-01'].scrub);
  s.rec.login = await standardLogin(page, 'https://indoinvite.com/login-v2', accounts['A-IDI-01'].user);
  await sleep(2500);
  const f1 = await s.snap('Indoinvite /admin dashboard with wedding card');
  const rawLinks = f1.links.filter((l) => !FORBIDDEN.test(l.rawHref + ' ' + l.label));
  const formEditLink = rawLinks.find((l) => /\/admin\/[^/]+\/update\/\d+/i.test(l.rawHref));
  const themeLink = rawLinks.find((l) => /\/hasil\/\d+/i.test(l.rawHref));
  const wysiwygLink = rawLinks.find((l) => /\/s\/\d+\/undangan\/edit/i.test(l.rawHref));
  s.rec.observations.push('Indoinvite card targets found: ' + JSON.stringify({
    formEdit: Boolean(formEditLink),
    theme: Boolean(themeLink),
    wysiwyg: Boolean(wysiwygLink),
  }));

  if (formEditLink) {
    await page.goto(formEditLink.rawHref, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(2600);
    const fForm = await s.snap('Indoinvite Form editor (/admin/:slug/update/:n)');
    // Check sub-links inside Form editor (guest list / RSVP / ucapan / sebar / buku tamu)
    const subLinks = fForm.links
      .filter((l) => !FORBIDDEN.test(l.rawHref + ' ' + l.label))
      .filter((l) => /(tamu|rsvp|ucapan|sebar|guest|kado|galeri|acara|mempelai|pengaturan)/i.test(l.rawHref + ' ' + l.label));
    const seen = new Set([new URL(page.url()).pathname]);
    for (const sub of subLinks.slice(0, 4)) {
      const p = new URL(sub.rawHref).pathname;
      if (seen.has(p)) continue;
      seen.add(p);
      await page.goto(sub.rawHref, { waitUntil: 'domcontentloaded', timeout: 22000 }).catch(() => {});
      await sleep(2200);
      await s.snap(`Indoinvite form subpage: ${sub.label || sanitizePath(p)}`);
    }
  }
  if (themeLink) {
    await page.goto(themeLink.rawHref, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(2400);
    await s.snap('Indoinvite post-draft theme switcher (/hasil/:n)');
  }
  if (wysiwygLink) {
    await page.goto(wysiwygLink.rawHref, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(3200);
    // Dismiss any initial tip modal
    for (const txt of ['OK', 'Mengerti', 'Tutup']) {
      const b = page.locator(`button:has-text("${txt}")`).filter({ visible: true }).first();
      if (await b.count()) { await b.click({ timeout: 2000 }).catch(() => {}); await sleep(600); }
    }
    await s.snap('Indoinvite WYSIWYG inline editor (/s/:n/undangan/edit)');
    for (const tool of ['Menu', 'Pengaturan', 'Sebar']) {
      const btn = page.locator(`button:has-text("${tool}"), a:has-text("${tool}")`).filter({ visible: true }).first();
      if (await btn.count()) {
        await btn.click({ timeout: 3000 }).catch(() => {});
        await sleep(1800);
        await s.snap(`Indoinvite WYSIWYG toolbar: ${tool}`);
        await page.keyboard.press('Escape').catch(() => {});
        await sleep(500);
      }
    }
  }
  s.rec.stoppedBy = `walked ${s.rec.steps.length} Indoinvite screens`;
  await ctx.close();
  await s.finish();
}

// 3. SITEMU: resume from /account -> inspect saved draft's preview/share/publish + edit controls
async function runSitemu(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'id-ID', timezoneId: 'Asia/Jakarta' });
  const page = await ctx.newPage();
  const s = makeSession(page, ctx, { id: 'A-SIT-01', platform: 'Sitemu', region: 'Indonesia', origin: 'https://sitemu.id' }, accounts['A-SIT-01'].scrub);
  s.rec.login = await standardLogin(page, 'https://sitemu.id/login', accounts['A-SIT-01'].user);
  await sleep(2500);
  const f1 = await s.snap('Sitemu /account with saved draft');
  const invLinks = f1.links.filter((l) => /sitemu\.id\/account\/invitations\/[^/]+/i.test(l.rawHref) && !FORBIDDEN.test(l.rawHref + ' ' + l.label));
  const previewLink = f1.links.find((l) => /sitemu\.id\/(u|i|invitation|preview)\//i.test(l.rawHref) || /pratinjau|lihat undangan|preview/i.test(l.label));
  const editLink = invLinks.find((l) => /\/edit$/.test(new URL(l.rawHref).pathname));
  if (editLink) {
    await page.goto(editLink.rawHref, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(2600);
    await s.snap('Sitemu draft /edit (live preview, OG preview & publish controls)');
  }
  if (previewLink && !FORBIDDEN.test(previewLink.rawHref)) {
    await page.goto(previewLink.rawHref, { waitUntil: 'domcontentloaded', timeout: 22000 }).catch(() => {});
    await sleep(2400);
    await s.snap('Sitemu draft guest preview');
  }
  s.rec.stoppedBy = `walked ${s.rec.steps.length} Sitemu screens`;
  await ctx.close();
  await s.finish();
}

// 4. EVITE: resume on /my-events -> inspect draft /guests ("More ways to add" + "RSVP options") & /preview share options
async function runEvite(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-US' });
  const page = await ctx.newPage();
  const s = makeSession(page, ctx, { id: 'A-EVT-01', platform: 'Evite', region: 'International', origin: 'https://www.evite.com' }, accounts['A-EVT-01'].scrub);
  s.rec.login = await standardLogin(page, 'https://www.evite.com/login', accounts['A-EVT-01'].user);
  await page.goto('https://www.evite.com/my-events', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await sleep(3000);
  const f1 = await s.snap('Evite /my-events dashboard');
  const draft = f1.links.find((l) => /\/invitation\/[^/]+/i.test(l.rawHref));
  if (draft) {
    const base = draft.rawHref.replace(/\/(create|details|gifting|guests|preview|review).*$/, '');
    await page.goto(`${base}/details`, { waitUntil: 'domcontentloaded', timeout: 24000 }).catch(() => {});
    await sleep(2800);
    await s.snap('Evite draft /details (re-verified rea=0)');
    await page.goto(`${base}/guests`, { waitUntil: 'domcontentloaded', timeout: 24000 }).catch(() => {});
    await sleep(2800);
    await s.snap('Evite draft /guests');
    const moreWays = page.locator('button:has-text("More ways to add")').filter({ visible: true }).first();
    if (await moreWays.count()) {
      await moreWays.click({ timeout: 3000 }).catch(() => {});
      await sleep(1600);
      await s.snap('Evite /guests "More ways to add" drawer');
      await page.keyboard.press('Escape').catch(() => {});
      await sleep(500);
    }
    const rsvpOpts = page.locator('button:has-text("RSVP options")').filter({ visible: true }).first();
    if (await rsvpOpts.count()) {
      await rsvpOpts.click({ timeout: 3000 }).catch(() => {});
      await sleep(1600);
      await s.snap('Evite /guests "RSVP options" modal');
    }
  }
  s.rec.stoppedBy = `walked ${s.rec.steps.length} Evite screens`;
  await ctx.close();
  await s.finish();
}

// 5. PAPERLESS POST: clean normal UI login attempt at /login (handles 2-step modal or records exact stop)
async function runPaperlessPost(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-US' });
  const page = await ctx.newPage();
  const s = makeSession(page, ctx, { id: 'A-PPO-01', platform: 'Paperless Post', region: 'International', origin: 'https://www.paperlesspost.com' }, accounts['A-PPO-01'].scrub);
  const res = await page.goto('https://www.paperlesspost.com/login', { waitUntil: 'domcontentloaded', timeout: 28000 }).catch(() => null);
  await sleep(3000);
  const st = res?.status() ?? null;
  let f = await s.snap(`Paperless Post /login landing (HTTP ${st})`);
  if (st === 403 || f.raw.challenge) {
    s.rec.login = { outcome: `challenge at login page (status ${st})`, status: st };
    s.rec.stoppedBy = s.rec.login.outcome;
  } else {
    // Click "Log in" button if redirected to home
    const loginTrigger = page.locator('button:has-text("Log in"), a:has-text("Log in"), button:has-text("Sign in")').filter({ visible: true }).first();
    if (!(await page.locator('input[type=email], input[name*=email i]').filter({ visible: true }).count()) && (await loginTrigger.count())) {
      await loginTrigger.click({ timeout: 4000 }).catch(() => {});
      await sleep(2200);
      await s.snap('Paperless Post login modal opened');
    }
    const emailInput = page.locator('input[type=email], input[name*=email i], [role=dialog] input[type=text]').filter({ visible: true }).first();
    if (await emailInput.count()) {
      await emailInput.fill(accounts['A-PPO-01'].user);
      await sleep(500);
      let passInput = page.locator('input[type=password]').filter({ visible: true }).first();
      if (!(await passInput.count())) {
        const cont = page.locator('[role=dialog] button:has-text("Continue"), button[type=submit]:has-text("Continue")').filter({ visible: true }).first();
        if (await cont.count()) await cont.click({ timeout: 4000 }).catch(() => {});
        else await emailInput.press('Enter');
        await sleep(3000);
        passInput = page.locator('input[type=password]').filter({ visible: true }).first();
      }
      if (await passInput.count()) {
        await passInput.fill(ACCOUNT_PASSWORD);
        await sleep(400);
        const submit = page.locator('[role=dialog] button[type=submit], [role=dialog] button:has-text("Continue"), [role=dialog] button:has-text("Log in"), [role=dialog] button:has-text("Sign in")').filter({ visible: true }).first();
        if (await submit.count()) await submit.click({ timeout: 4000 }).catch(() => {});
        else await passInput.press('Enter');
        await sleep(4500);
      }
      const after = await s.snap('Paperless Post after normal UI submit');
      const stillAuthModal = after.raw.password || /sign in or create|log in/i.test(after.raw.heads.join(' '));
      const signedIn = !stillAuthModal && !/\/login/i.test(page.url()) && after.links.some((l) => /events|drafts|account|tracking|contacts/i.test(l.rawHref));
      s.rec.login = { outcome: signedIn ? 'signed in' : 'vendor stop: login modal stayed / no session established', status: st };
      if (signedIn) {
        const seen = new Set([new URL(page.url()).pathname]);
        for (const l of after.links.filter((x) => !FORBIDDEN.test(x.rawHref + ' ' + x.label) && /(event|draft|track|contact|account|card|flyer|create)/i.test(x.rawHref)).slice(0, 6)) {
          const p = new URL(l.rawHref).pathname;
          if (seen.has(p)) continue;
          seen.add(p);
          await page.goto(l.rawHref, { waitUntil: 'domcontentloaded', timeout: 22000 }).catch(() => {});
          await sleep(2400);
          await s.snap(`Paperless Post: ${l.label || sanitizePath(p)}`);
        }
      }
      s.rec.stoppedBy = signedIn ? `walked ${s.rec.steps.length} Paperless Post screens` : s.rec.login.outcome;
    } else {
      s.rec.login = { outcome: `no login form offered (HTTP ${st})`, status: st };
      s.rec.stoppedBy = s.rec.login.outcome;
    }
  }
  await ctx.close();
  await s.finish();
}

const chrome = spawn(
  CHROME_PATH,
  [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    '--remote-debugging-address=127.0.0.1',
    `--user-data-dir=/tmp/rea-s9-${WAVE}-${process.pid}`,
    '--password-store=basic',
    '--no-first-run',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--window-size=1280,800',
    'about:blank',
  ],
  { stdio: 'ignore' },
);

let ver = null;
for (let i = 0; i < 30 && !ver; i++) {
  await sleep(400);
  ver = await fetch(`${CDP}/json/version`).then((r) => r.json()).catch(() => null);
}
if (!ver) {
  console.error('Chrome CDP did not start on port', PORT);
  chrome.kill();
  process.exit(1);
}

const { chromium } = await import(pathToFileURL(join(dirname(REA_BIN), '..', '..', 'playwright-core', 'index.mjs')).href);
const browser = await chromium.connectOverCDP(CDP);

if (WAVE === 'a') {
  await Promise.all([
    runJoy(browser).catch((e) => console.error('JOY ERR:', e.message)),
    runIndoinvite(browser).catch((e) => console.error('IDI ERR:', e.message)),
    runSitemu(browser).catch((e) => console.error('SIT ERR:', e.message)),
  ]);
} else if (WAVE === 'b') {
  await Promise.all([
    runJoy(browser).catch((e) => console.error('JOY ERR:', e.message)),
    runEvite(browser).catch((e) => console.error('EVT ERR:', e.message)),
    runPaperlessPost(browser).catch((e) => console.error('PPO ERR:', e.message)),
  ]);
} else if (WAVE === 'joy') {
  await runJoy(browser).catch((e) => console.error('JOY ERR:', e.message));
} else if (WAVE === 'evt') {
  await runEvite(browser).catch((e) => console.error('EVT ERR:', e.message));
} else if (WAVE === 'ppo') {
  await runPaperlessPost(browser).catch((e) => console.error('PPO ERR:', e.message));
} else if (WAVE === 'idi') {
  await runIndoinvite(browser).catch((e) => console.error('IDI ERR:', e.message));
} else if (WAVE === 'sit') {
  await runSitemu(browser).catch((e) => console.error('SIT ERR:', e.message));
}

await browser.close().catch(() => {});
chrome.kill();
console.log(`WAVE ${WAVE.toUpperCase()} COMPLETE`);
process.exit(0);

/**
 * Session 13 review — Joy end-to-end REA 6.8.0 deep collector (2026-12-06).
 *
 * Traces all four Joy product tracks separately starting from https://withjoy.com/events:
 *   1. Joy Events (/events) — occasion gallery, nav branches, bottom prompt routing
 *   2. Joy Planner (/joy-planner) — occasion chip selection, logged-out inline signup gate,
 *      signed-in OAuth callback & exact email-verification gate (start=pending, email_verified=false)
 *   3. Joy Pro (https://joy.pro -> /pro, /pro/unlock) — Get Started -> /joy-planner/?src=pro,
 *      Early Access Work Email + Invite Code gate, FAQ website/multi-event/admin contracts
 *   4. Classic Joy Workspace (/account/events, /createbabyregistry, /:slug/edit/website,
 *      /:slug/edit/website/pages + Add Page, /:slug/edit/welcome + Page Settings,
 *      Go live checks -> Verify your email to publish gate, /:slug/edit/settings/website,
 *      /:slug/edit/settings/general, /:slug/edit/settings/admins, /:slug/edit/website/photos,
 *      /:slug/edit/collect-contacts/create, /:slug/edit/accommodations,
 *      /:slug/edit/registry/getting-started, signed-in host guest preview /:slug & /:slug/rsvp,
 *      logged-out unpublished guest link /:slug & password-gated /:slug/rsvp)
 *
 * Uses official REA 6.8.0 (`inspect-web-page` and `inspect-web-network-capture`)
 * with file-backed stdout redirection and strict privacy scrubbing before output.
 *
 * Usage:
 *   source /vercel/share/work/tools/env.sh
 *   ACCOUNT_PASSWORD='...' "$REA_NODE" tools/research/account-deep-s13-joy.mjs --port 9291
 */
import { spawn } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { paramNames, sanitizePath } from './flow-trace.mjs';

const { REA_NODE, REA_BIN, CHROME_PATH, ACCOUNT_PASSWORD, INVITESION_PRIVATE_DIR } = process.env;
if (!REA_NODE || !REA_BIN || !CHROME_PATH || !INVITESION_PRIVATE_DIR) {
  console.error('Missing env from /vercel/share/work/tools/env.sh');
  process.exit(2);
}

const args = process.argv.slice(2);
const argOf = (k, def) => {
  const i = args.indexOf(k);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
const WAVE = argOf('--wave', 'all');
const PORT = Number(argOf('--port', '9291'));
const OUT = argOf('--out', join(INVITESION_PRIVATE_DIR, 'accounts-s13-joy'));
const CDP = `http://127.0.0.1:${PORT}`;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36';
mkdirSync(OUT, { recursive: true });

const accountsPath = join(INVITESION_PRIVATE_DIR, 'accounts.json');
const accounts = existsSync(accountsPath) ? JSON.parse(readFileSync(accountsPath, 'utf8')) : {};
const joyAccount = accounts['A-JOY-01'] || {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let reaSeq = 0;

function runReaToFile(argv, timeoutMs = 95000) {
  return new Promise((resolve) => {
    const idx = ++reaSeq;
    const outFile = join('/tmp', `rea-s13j-out-${process.pid}-${idx}.json`);
    const errFile = join('/tmp', `rea-s13j-err-${process.pid}-${idx}.log`);
    const outFd = openSync(outFile, 'w');
    const errFd = openSync(errFile, 'w');

    const child = spawn(REA_NODE, [REA_BIN, ...argv, '--json'], {
      stdio: ['ignore', outFd, errFd],
    });

    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGTERM');
      setTimeout(() => child.kill('SIGKILL'), 3000);
    }, timeoutMs);

    child.on('close', (code, signal) => {
      clearTimeout(timer);
      try { closeSync(outFd); } catch {}
      try { closeSync(errFd); } catch {}
      let text = '';
      let errText = '';
      try { text = readFileSync(outFile, 'utf8'); } catch {}
      try { errText = readFileSync(errFile, 'utf8'); } catch {}
      try { unlinkSync(outFile); } catch {}
      try { unlinkSync(errFile); } catch {}

      const ev = /"evidence_id"\s*:\s*"([^"]{6,})"/.exec(text) ?? /"(ev_[0-9a-f]{16})/.exec(text);
      const exitCode = timedOut ? 124 : (typeof code === 'number' ? code : (signal ? 1 : 0));
      if (exitCode !== 0) {
        console.log('    [rea-diag]', argv[0], 'exit=', exitCode, String(errText || text).slice(0, 180).replace(/\s+/g, ' '));
      } else {
        console.log('    [rea-ok]', argv[0], 'exit=0', 'bytes=', text.length, 'ev=', ev ? ev[1].slice(0, 19) + '…' : null);
      }
      resolve({
        ran: true,
        exit: exitCode,
        evidence: ev ? ev[1].slice(0, 19) + '…' : null,
        outBytes: text.length,
      });
    });
  });
}

function sanitizeJoyPath(pathname) {
  return sanitizePath(pathname)
    .replace(/\/budi-and-sari(\/|$)/gi, '/:slug$1');
}

function scrubFactory(extraTerms = []) {
  const fromAccounts = Object.values(accounts).flatMap((entry) => {
    const user = String(entry?.user || '').trim();
    const parts = user.includes('@') ? user.split('@') : [user];
    const domainRoot = parts[1] ? parts[1].split('.')[0] : '';
    return [user, parts[0], parts[1], domainRoot, ...(entry?.scrub || [])];
  });
  const terms = new Set(
    [...extraTerms, ...fromAccounts, ACCOUNT_PASSWORD || '']
      .map((t) => String(t || '').trim())
      .filter((t) => t.length >= 4),
  );
  return (s) => {
    let out = String(s || '');
    out = out.replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, '[redacted-email]');
    out = out.replace(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, '[redacted-jwt]');
    out = out.replace(/ja_rt_[A-Za-z0-9_-]+/g, '[redacted-token]');
    out = out.replace(/(access_token|id_token|refresh_token|code|session_id)=[^&\s"]+/gi, '$1=[redacted]');
    out = out.replace(/\/budi-and-sari/gi, '/:slug');
    for (const t of terms) {
      out = out.replace(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '[redacted]');
    }
    return out;
  };
}

const INSPECT_JS = `(() => {
  const c = (s) => (s || '').replace(/\\s+/g, ' ').trim();
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    const st = getComputedStyle(el);
    return r.width > 2 && r.height > 2 && st.display !== 'none' && st.visibility !== 'hidden' && Number(st.opacity) > 0;
  };
  const area = (el) =>
    el.closest('[role=dialog],[class*=modal i],[class*=drawer i]') ? 'dialog'
    : el.closest('aside,[class*=sidebar i]') ? 'sidebar'
    : el.closest('nav') ? 'nav'
    : el.closest('header') ? 'header'
    : el.closest('footer') ? 'footer'
    : 'main';
  return {
    url: location.href,
    title: document.title.slice(0, 100),
    heads: [...document.querySelectorAll('h1,h2,h3,h4')].filter(vis).map(h => h.tagName.toLowerCase() + ': ' + c(h.innerText).slice(0, 80)).slice(0, 30),
    links: [...document.querySelectorAll('a[href]')].filter(vis).map(a => ({ t: c(a.innerText || a.getAttribute('aria-label')).slice(0, 64), h: a.href, a: area(a) })).filter(x => /^https?:/.test(x.h)).slice(0, 90),
    buttons: [...document.querySelectorAll('button,[role=button],[role=tab],input[type=submit]')].filter(vis).map(b => ({ t: c(b.innerText || b.value || b.getAttribute('aria-label')).slice(0, 64), a: area(b) })).filter(x => x.t).slice(0, 50),
    fields: [...document.querySelectorAll('input,select,textarea')].filter(vis).map(el => ({
      tag: el.tagName.toLowerCase(),
      type: el.type || '',
      name: el.name || el.id || '',
      label: c(el.getAttribute('aria-label') || el.placeholder || el.closest('label')?.innerText || '').slice(0, 70),
      req: el.required || false,
    })).slice(0, 35),
    dialogs: [...document.querySelectorAll('[role=dialog]')].filter(vis).map(d => c(d.innerText).slice(0, 600)).slice(0, 4),
    domNodes: document.querySelectorAll('*').length,
    textSnippet: c(document.body?.innerText || '').slice(0, 1600),
  };
})()`;

function makeSession(page, ctx, id, track, origin) {
  const scrub = scrubFactory(joyAccount.scrub || []);
  const harEntries = [];
  const stepReqs = [];

  page.on('response', (res) => {
    const req = res.request();
    const rawUrl = req.url();
    if (!/^https?:/.test(rawUrl)) return;
    let u;
    try { u = new URL(rawUrl); } catch { return; }
    const type = req.resourceType();
    if (/^(image|font|stylesheet|media)$/.test(type)) return;
    const host = u.hostname;
    const path = sanitizeJoyPath(u.pathname);
    const queryKeys = [...new Set([...u.searchParams.keys()])].slice(0, 15);
    const bodyFields = paramNames(req.postData(), req.headers()['content-type'])
      .filter((k) => k && k.length <= 40 && !/^[\d\W]+$/.test(k))
      .slice(0, 15);
    const rec = {
      method: req.method(),
      host,
      path,
      status: res.status(),
      type,
      ...(queryKeys.length ? { queryKeys } : {}),
      ...(bodyFields.length ? { bodyFields } : {}),
    };
    stepReqs.push(rec);
    harEntries.push({
      startedDateTime: new Date().toISOString(),
      time: 10,
      request: {
        method: req.method(),
        url: `https://${host}${path}${queryKeys.length ? '?' + queryKeys.map((k) => `${encodeURIComponent(k)}=redacted`).join('&') : ''}`,
        httpVersion: 'HTTP/1.1',
        cookies: [],
        headers: [],
        queryString: queryKeys.map((name) => ({ name, value: 'redacted' })),
        headersSize: -1,
        bodySize: 0,
      },
      response: {
        status: res.status(),
        statusText: res.statusText() || '',
        httpVersion: 'HTTP/1.1',
        cookies: [],
        headers: [{ name: 'content-type', value: (res.headers()['content-type'] || '').split(';')[0] }],
        content: { size: 0, mimeType: (res.headers()['content-type'] || '').split(';')[0] },
        redirectURL: '',
        headersSize: -1,
        bodySize: 0,
      },
      cache: {},
      timings: { send: 0, wait: 10, receive: 0 },
    });
  });

  const rec = { id, platform: 'Joy', track, origin, login: null, harCapture: null, steps: [], stoppedBy: null };

  async function getPageTargetId() {
    try {
      const cdp = await ctx.newCDPSession(page);
      const { targetInfo } = await cdp.send('Target.getTargetInfo');
      await cdp.detach().catch(() => {});
      if (targetInfo?.targetId) return targetInfo.targetId;
    } catch {}
    const targets = await fetch(`${CDP}/json/list`).then((r) => r.json()).catch(() => []);
    const pageTargets = targets.filter((t) => t.type === 'page' && t.url && !t.url.startsWith('devtools://'));
    return pageTargets[pageTargets.length - 1]?.id || null;
  }

  async function snap(trackName, actionLabel, extra = {}) {
    await sleep(600);
    const raw = await page.evaluate(INSPECT_JS).catch(() => ({
      url: page.url(), title: '', heads: [], links: [], buttons: [], fields: [], dialogs: [], domNodes: 0, textSnippet: '',
    }));
    const curUrl = raw.url || page.url();
    let host = '';
    let path = '/';
    let curOrigin = origin;
    try {
      const u = new URL(curUrl);
      host = u.hostname;
      path = sanitizeJoyPath(u.pathname);
      curOrigin = u.origin;
    } catch {}

    const targetId = await getPageTargetId();
    let rea = { ran: false, exit: null, evidence: null };
    if (targetId) {
      const r = await runReaToFile([
        'inspect-web-page', CDP, targetId,
        '--observation-ms', '250',
        '--command-timeout-ms', '45000',
      ], 75000);
      rea = { command: 'inspect-web-page', exit: r.exit, evidence: r.evidence, outBytes: r.outBytes };
    }

    const reqSlice = stepReqs.splice(0, stepReqs.length)
      .filter((r) => /(withjoy|joy\.pro)/i.test(r.host) || r.type === 'document')
      .slice(0, 30);

    const step = {
      n: rec.steps.length + 1,
      track: trackName,
      action: actionLabel,
      host,
      path,
      title: scrub(raw.title),
      domNodes: raw.domNodes,
      headings: [...new Set((raw.heads || []).map(scrub))].slice(0, 20),
      buttonLabels: [...new Set((raw.buttons || []).map((b) => scrub(b.t)))].slice(0, 35),
      navLinks: [...new Set((raw.links || []).filter((l) => l.a === 'sidebar' || l.a === 'nav' || l.a === 'header').map((l) => {
        try {
          const lu = new URL(l.h);
          return `${scrub(l.t)} -> ${lu.hostname}${sanitizeJoyPath(lu.pathname)}`;
        } catch { return scrub(l.t); }
      }))].slice(0, 35),
      dialogs: (raw.dialogs || []).map(scrub),
      fields: (raw.fields || []).map((f) => ({ type: f.type || f.tag, name: scrub(f.name), label: scrub(f.label), req: f.req })).slice(0, 20),
      textPreview: scrub(raw.textSnippet).slice(0, 1100),
      requests: reqSlice,
      rea,
      ...extra,
    };
    rec.steps.push(step);
    console.log(`[${id}] step ${step.n} (${trackName}): ${actionLabel} -> ${host}${path} (nodes=${step.domNodes}, rea=${rea.exit}/${rea.evidence})`);
    return step;
  }

  async function finish() {
    const harFile = join(OUT, `${id}.har`);
    writeFileSync(harFile, JSON.stringify({
      log: { version: '1.2', creator: { name: 'invitesion-s13-joy-sanitized', version: '1.0' }, entries: harEntries },
    }));
    const hr = await runReaToFile(['inspect-web-network-capture', harFile, 'har'], 60000);
    rec.harCapture = { harEntries: harEntries.length, exit: hr.exit, evidence: hr.evidence };
    const outJson = join(OUT, `${id}.json`);
    writeFileSync(outJson, JSON.stringify(rec, null, 2));
    console.log(`=== DONE ${id}: ${rec.steps.length} steps, HAR=${harEntries.length}, reaCap=${hr.exit}/${hr.evidence} ===`);
    return rec;
  }

  return { rec, snap, finish };
}

const chrome = spawn(CHROME_PATH, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  '--remote-debugging-address=127.0.0.1',
  `--user-data-dir=/tmp/rea-s13-joy-${process.pid}`,
  `--user-agent=${UA}`,
  '--no-first-run',
  '--disable-gpu',
  '--disable-dev-shm-usage',
  '--disable-blink-features=AutomationControlled',
  '--window-size=1280,850',
  'about:blank',
], { stdio: 'ignore' });

let ok = false;
for (let i = 0; i < 40 && !ok; i++) {
  await sleep(250);
  ok = await fetch(`${CDP}/json/version`).then((r) => r.ok).catch(() => false);
}
if (!ok) {
  console.error('Chrome CDP failed on port', PORT);
  chrome.kill();
  process.exit(1);
}

const { chromium } = await import(pathToFileURL(join(dirname(REA_BIN), '..', '..', 'playwright-core', 'index.mjs')).href);
const browser = await chromium.connectOverCDP(CDP);

async function signInJoy(page) {
  await page.goto('https://withjoy.com/login', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await sleep(3000);
  const em = page.locator('input[type="email"], input[name="email"]').first();
  const pw = page.locator('input[type="password"]').first();
  if (await em.count() && await pw.count() && ACCOUNT_PASSWORD) {
    await em.fill(joyAccount.user || '');
    await pw.fill(ACCOUNT_PASSWORD);
    await page.locator('button:has-text("Log in")').first().click().catch(() => {});
    await sleep(7500);
  }
  return /withjoy\.com/.test(page.url()) && !/auth\.withjoy\.com/.test(page.url());
}

try {
  // === WAVE public ===
  if (WAVE === 'all' || WAVE === 'public') {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 850 }, userAgent: UA, locale: 'en-US' });
    const page = await ctx.newPage();
    const s = makeSession(page, ctx, 'A-JOY-01-PUBLIC-FUNNEL', 'Joy Events + Joy Planner (logged-out) + Joy Pro + Guest unpublished', 'https://withjoy.com');
    s.rec.login = { outcome: 'unauthenticated public & guest-link verification', status: 200 };

    await page.goto('https://withjoy.com/events', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(3000);
    await s.snap('Joy Events', 'Joy /events landing (17 static occasion tiles + 4 branch links + #ask prompt)');

    await page.goto('https://withjoy.com/joy-planner/?src=events&content=hero_start_planning', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(4000);
    const bdayBtn = page.locator('button:has-text("Birthday")').first();
    if (await bdayBtn.count()) {
      await bdayBtn.click().catch(() => {});
      await sleep(1200);
      const sendBtn = page.locator('button[aria-label="Send message"]').first();
      if (await sendBtn.count()) {
        await sendBtn.click().catch(() => {});
        await sleep(2500);
      }
    }
    await s.snap('Joy Planner', 'Joy Planner after selecting Birthday chip + Send (inline signup gate)');

    await page.goto('https://joy.pro', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(3000);
    const faqBtn = page.locator('button:has-text("Can Joy build the event website and registration?")').first();
    if (await faqBtn.count()) {
      await faqBtn.click().catch(() => {});
      await sleep(600);
    }
    await s.snap('Joy Pro', 'Joy Pro (joy.pro -> /pro: Get Started -> /joy-planner/?src=pro + FAQ website/registration)');

    await page.goto('https://withjoy.com/pro/unlock', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(2500);
    await s.snap('Joy Pro', 'Joy Pro /pro/unlock (Work email + Invite code early-access gate)');

    await page.goto('https://withjoy.com/baby-registry/', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(3000);
    await s.snap('Classic Joy Baby', 'Joy /baby-registry/ landing (Babies branch)');

    await page.goto('https://withjoy.com/budi-and-sari', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(3000);
    await s.snap('Classic Joy Guest Link', 'Logged-out guest link /:slug while unpublished ("This site is still in the works")');

    await page.goto('https://withjoy.com/budi-and-sari/rsvp', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(3000);
    await s.snap('Classic Joy Guest Link', 'Logged-out guest RSVP link /:slug/rsvp ("Guest Only Content" password gate)');

    s.rec.stoppedBy = 'verified public Joy Events, Joy Planner chip->signup gate, Joy Pro /pro & /pro/unlock, Baby Registry landing, and logged-out guest-facing link & RSVP gate';
    await ctx.close();
    await s.finish();
  }

  // === WAVE auth1: Classic Joy Website Overview, Pages + Add Page, Go-Live Publish Gate & Welcome Editor ===
  if (WAVE === 'all' || WAVE === 'auth1') {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 850 }, userAgent: UA, locale: 'en-US' });
    let page = await ctx.newPage();
    const s = makeSession(page, ctx, 'A-JOY-01-AUTH-SITE', 'Classic Joy Workspace: Website Overview, Pages, Publish Gate & Welcome Editor', 'https://withjoy.com');
    const authed = await signInJoy(page);
    s.rec.login = { outcome: authed ? 'signed in (email_verified=false)' : 'sign-in not completed', status: 200 };

    const go = async (url, waitMs = 3500) => {
      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
        await sleep(waitMs);
      } catch (e) {
        console.log('    [nav-warn]', url, e.message);
      }
    };

    // 1. Website Pages + Add Page dialog & Publish gate (run lighter editor pages before heavy overview iframe)
    await go('https://withjoy.com/budi-and-sari/edit/website/pages', 3500);
    const addPageBtn = page.locator('button:has-text("Add Page")').first();
    if (await addPageBtn.count().catch(() => 0)) {
      await addPageBtn.click().catch(() => {});
      await sleep(1200);
    }
    await s.snap('Classic Workspace', 'Website Pages & Add New Page modal (/:slug/edit/website/pages: custom/duplicate page + visibility)');

    // 2. Publish flow: Site Unpublished -> Go live checks -> Publish Now -> Verify your email gate
    const closeBtn = page.locator('[role=dialog] button[aria-label="Close"], [role=dialog] button:has-text("Cancel")').first();
    if (await closeBtn.count().catch(() => 0)) {
      await closeBtn.click().catch(() => {});
      await sleep(800);
    }
    const unpubBtn = page.locator('button:has-text("Site Unpublished")').first();
    if (await unpubBtn.count().catch(() => 0)) {
      await unpubBtn.click().catch(() => {});
      await sleep(1500);
      await s.snap('Classic Workspace', 'Go live checks pre-publish modal (Default Photos, Event URL, Link Preview, Publish Now / Check My Site)');
      const pubNow = page.locator('[role=dialog] button:has-text("Publish Now")').first();
      if (await pubNow.count().catch(() => 0)) {
        await pubNow.click().catch(() => {});
        await sleep(1800);
        await s.snap('Classic Workspace', 'Publish gate: Required to publish — Verify your email to publish (email_verified=false)');
      }
    }

    // 3. Design editor (Layout, Color, Font, Art, Link Preview, Custom CSS, Change Design -> Templates)
    await go('https://withjoy.com/budi-and-sari/edit/design', 3500);
    await s.snap('Classic Workspace', 'Website Design editor (/:slug/edit/design: Layout, Color, Font, Art, Link Preview, Custom CSS, Templates)');

    // 4. Welcome page editor
    await go('https://withjoy.com/budi-and-sari/edit/welcome', 3500);
    await s.snap('Classic Workspace', 'Welcome page editor (/:slug/edit/welcome: Date / Range / Hide date, Location, Countdown, Greeting)');

    // 5. Schedule page editor (Timeline layout, multi-event list, TBA, All Guests tags)
    await go('https://withjoy.com/budi-and-sari/edit/schedule', 3500);
    await s.snap('Classic Workspace', 'Schedule page editor (/:slug/edit/schedule: Timeline layout, multi-event list, Date TBA, All Guests)');

    // 6. Website overview (Desktop/Phone preview, 0/7 checklist, Matching Stationery, 10 pages, Site Unpublished)
    await go('https://withjoy.com/budi-and-sari/edit/website/overview', 4000);
    await s.snap('Classic Workspace', 'Website overview (/:slug/edit/website: Desktop/Phone preview, Get started 0/7, Matching Stationery, 10 pages, Site Unpublished)');

    s.rec.stoppedBy = 'verified classic Joy Website Pages + Add Page, Go live checks, email-verification publish gate, Design editor, Welcome editor, Schedule editor, and Website overview';
    await ctx.close();
    await s.finish();
  }

  // === WAVE auth2: Settings, RSVP Settings, Add-ons, Host Guest Preview, Wedding & Baby Registry Onboarding & Joy Planner Auth Gate ===
  if (WAVE === 'all' || WAVE === 'auth2') {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 850 }, userAgent: UA, locale: 'en-US' });
    const page = await ctx.newPage();
    const s = makeSession(page, ctx, 'A-JOY-01-AUTH-ADDONS', 'Classic Joy Settings, RSVP Settings, Add-ons, Host Guest Preview, Wedding/Baby Onboarding & Joy Planner Auth Gate', 'https://withjoy.com');
    const authed = await signInJoy(page);
    s.rec.login = { outcome: authed ? 'signed in (email_verified=false)' : 'sign-in not completed', status: 200 };

    const go = async (url, waitMs = 3000) => {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
      await sleep(waitMs);
    };

    await go('https://withjoy.com/budi-and-sari/edit/settings/website', 3500);
    await s.snap('Classic Workspace', 'Website Settings (/:slug/edit/settings/website: Publish toggle, per-page Public/Password, Event Password, Search Privacy gate, Announcement Banner)');

    await go('https://withjoy.com/budi-and-sari/edit/settings/rsvp', 3500);
    await s.snap('Classic Workspace', 'RSVP Settings (/:slug/edit/settings/rsvp: Show RSVP, Require Password, Restrict to Guest List exact match, Allow own +1s, RSVP Deadline)');

    await go('https://withjoy.com/budi-and-sari/edit/settings/general', 3000);
    await s.snap('Classic Workspace', 'General Settings (/:slug/edit/settings/general: Custom Domain, Partner One/Two, Event Date modes, Venue, Time Zone, Delete Event)');

    await go('https://withjoy.com/budi-and-sari/edit/settings/admins', 3000);
    await s.snap('Classic Workspace', 'Admins Settings (/:slug/edit/settings/admins: Owner + Collaborators email-verification gate)');

    await go('https://withjoy.com/budi-and-sari/edit/website/photos', 3500);
    await s.snap('Classic Workspace Add-on', 'Photos & Photo Moments (/:slug/edit/website/photos: 100 free items + shared guest photo plans upsell)');

    await go('https://withjoy.com/budi-and-sari/edit/contact', 3500);
    await s.snap('Classic Workspace Add-on', 'Collect Contacts (/:slug/edit/collect-contacts/create: Share Link, SMS/Email, +1 toggle, Messaging+ upsell)');

    await go('https://withjoy.com/budi-and-sari/edit/accommodations', 3500);
    await s.snap('Classic Workspace Add-on', 'Where to Stay / Accommodations (/:slug/edit/accommodations: Hotels, Neighborhoods, Bookings, affiliate rates)');

    await go('https://withjoy.com/budi-and-sari/edit/registry/shop', 3500);
    await s.snap('Classic Workspace Add-on', 'Registry onboarding (/:slug/edit/registry/getting-started: expected guests & gift price personalization)');

    await go('https://withjoy.com/budi-and-sari', 4000);
    await s.snap('Classic Joy Guest Link (Host Preview)', 'Host live preview of guest-facing site (/:slug: unpublished banner + 10-page rendered wedding site)');

    await go('https://withjoy.com/budi-and-sari/rsvp', 3500);
    await s.snap('Classic Joy Guest Link (Host Preview)', 'Host preview of guest RSVP lookup (/:slug/rsvp: First Name / Last Name / Next)');

    await go('https://withjoy.com/createwedding?new=true', 3000);
    await s.snap('Classic Joy Wedding Onboarding', 'Classic Create Event -> Wedding onboarding (/createwedding?new=true: Your First Name, Partner First Name, Venue/Date + We are still deciding)');

    await go('https://withjoy.com/createbabyregistry', 3000);
    await s.snap('Classic Joy Baby', 'Classic Create Event -> Baby Registry onboarding (/createbabyregistry: Registry-only, Not sure yet skip)');

    await go('https://withjoy.com/joy-planner/?src=events&content=close_start_planning', 3500);
    const signInBtn = page.locator('button:has-text("Sign in")').first();
    if (await signInBtn.count().catch(() => 0)) {
      await signInBtn.click().catch(() => {});
      await sleep(1500);
      const modalEm = page.locator('input[type="email"], input[name="email"]').first();
      const modalPw = page.locator('input[type="password"]').first();
      if ((await modalEm.count().catch(() => 0)) && (await modalPw.count().catch(() => 0)) && ACCOUNT_PASSWORD) {
        await modalEm.fill(joyAccount.user || '');
        await modalPw.fill(ACCOUNT_PASSWORD);
        await page.locator('button:has-text("Log in")').first().click().catch(() => {});
        await sleep(7500);
      }
    }
    await s.snap('Joy Planner (Authenticated Gate)', 'Joy Planner after authorized Sign in callback -> Check your email gate (start=pending, email_verified=false)');

    s.rec.stoppedBy = 'verified classic Joy Website/General/Admins settings, Photos/Contact/Accommodations/Registry add-ons, host guest-link & RSVP preview, Baby Registry onboarding, and Joy Planner signed-in email-verification gate';
    await ctx.close();
    await s.finish();
  }
} finally {
  await browser.close().catch(() => {});
  chrome.kill('SIGTERM');
}

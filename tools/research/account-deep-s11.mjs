/**
 * Eleventh-session targeted REA 6.8.0 follow-up collector (2026-12-05).
 *
 * Closes the two remaining Priority-2 `inspect-web-page` gaps from session 10:
 *   - Evite (`A-EVT-01`) `/my-events` (previously exit 141 / SIGPIPE under `execFile` pipe)
 *   - Joy (`A-JOY-01`) `/:slug/edit/guests` (previously CDP `Debugger.enable` 25s timeout)
 *
 * Uses file-backed stdout redirection for `rea` (eliminating SIGPIPE exit 141) and a 60s
 * `--command-timeout-ms` after hydration settles with full sandbox RAM available.
 * Credentials and scrub terms come strictly from `$INVITESION_PRIVATE_DIR/accounts.json`
 * and `ACCOUNT_PASSWORD` (never written to tracked files).
 *
 * Usage:
 *   source /vercel/share/work/tools/env.sh
 *   ACCOUNT_PASSWORD='...' "$REA_NODE" tools/research/account-deep-s11.mjs --wave evt --port 9251
 *   ACCOUNT_PASSWORD='...' "$REA_NODE" tools/research/account-deep-s11.mjs --wave joy --port 9252
 */
import { spawn } from 'node:child_process';
import { closeSync, mkdirSync, openSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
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
const WAVE = argOf('--wave', 'evt');
const PORT = Number(argOf('--port', '9251'));
const OUT = argOf('--out', join(INVITESION_PRIVATE_DIR, 'accounts-s11'));
const CDP = `http://127.0.0.1:${PORT}`;
mkdirSync(OUT, { recursive: true });

const accounts = JSON.parse(readFileSync(join(INVITESION_PRIVATE_DIR, 'accounts.json'), 'utf8'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let reaSeq = 0;

/**
 * Run official REA 6.8.0 CLI with stdout/stderr redirected to temp files so large JSON
 * outputs never trigger pipe backpressure or SIGPIPE (exit 141).
 */
function runReaToFile(argv, timeoutMs = 95000) {
  return new Promise((resolve) => {
    const idx = ++reaSeq;
    const outFile = join('/tmp', `rea-s11-out-${process.pid}-${idx}.json`);
    const errFile = join('/tmp', `rea-s11-err-${process.pid}-${idx}.log`);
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
        console.log(
          '    [rea-diag]',
          argv[0],
          'exit=',
          exitCode,
          'signal=',
          signal || 'none',
          'bytes=',
          text.length,
          String(errText || text).slice(0, 220).replace(/\s+/g, ' '),
        );
      } else {
        console.log('    [rea-ok]', argv[0], 'exit=0', 'bytes=', text.length, 'ev=', ev ? ev[1].slice(0, 19) + '…' : null);
      }
      resolve({
        ran: true,
        exit: exitCode,
        evidence: ev ? ev[1].slice(0, 19) + '…' : null,
        outBytes: text.length,
        out: text,
      });
    });
  });
}

function sanitizeEventPath(pathname) {
  const base = sanitizePath(pathname);
  return base
    .replace(/\/(create|manage|go)\/[A-Za-z0-9_-]{10,}(\/|$)/g, '/$1/:id$2')
    .replace(/\/invitations\/[a-z0-9]{12,}(\/|$)/gi, '/invitations/:id$1')
    .replace(/\/invitation\/[0-9a-f-]{16,}(\/|$)/gi, '/invitation/:id$1')
    .replace(/\/budi-and-sari(\/|$)/gi, '/:slug$1');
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
    heads: [...document.querySelectorAll('h1,h2,h3,h4,h5')].filter(vis).map(h => h.tagName.toLowerCase() + ': ' + c(h.innerText).slice(0, 72)).slice(0, 28),
    links: [...document.querySelectorAll('a[href]')].filter(vis).map(a => ({ t: c(a.innerText || a.getAttribute('aria-label')).slice(0, 64), h: a.href, a: area(a) })).filter(x => /^https?:/.test(x.h)).slice(0, 140),
    buttons: [...document.querySelectorAll('button,[role=button],[role=tab],[role=switch]')].filter(vis).map(b => ({ t: c(b.innerText || b.getAttribute('aria-label')).slice(0, 64), a: area(b), role: b.getAttribute('role') || 'button', disabled: Boolean(b.disabled || b.getAttribute('aria-disabled') === 'true') })).filter(x => x.t).slice(0, 120),
    fields: [...document.querySelectorAll('input,select,textarea')].filter(vis).map(i => (i.name || i.id || i.placeholder || i.getAttribute('aria-label') || '?') + ':' + (i.type || i.tagName.toLowerCase()) + (i.required ? '*' : '')).slice(0, 48),
    nodes: document.getElementsByTagName('*').length,
    password: Boolean(document.querySelector('input[type=password]')),
    challenge: Boolean(document.querySelector('iframe[src*="recaptcha"],iframe[src*="turnstile"],iframe[src*="hcaptcha"],.g-recaptcha,.cf-turnstile')),
  };
})()`;

const UPGRADE_RE = /(upgrade|premium|pro plan|plus|coins|subscribe|berlangganan|paket|aktivasi|aktif|berbayar|paid|unlock|buka fitur|rp\s?[\d.,]+|masa aktif)/i;

const GLOBAL_SCRUB_TERMS = [
  ...new Set(
    Object.values(accounts).flatMap((entry) => {
      const user = String(entry?.user || '').trim();
      const parts = user.includes('@') ? user.split('@') : [user];
      const domainRoot = parts[1] ? parts[1].split('.')[0] : '';
      return [user, parts[0], parts[1], domainRoot, ...(entry?.scrub || [])].filter((t) => t && t.length >= 4);
    }),
  ),
];

function makeScrubber(scrubTerms) {
  const lowered = [...new Set([...(scrubTerms || []), ...GLOBAL_SCRUB_TERMS])]
    .filter(Boolean)
    .map((t) => String(t).toLowerCase());
  return (s) => {
    const v = String(s || '').replace(/\s+/g, ' ').trim();
    if (!v) return '';
    const low = v.toLowerCase();
    if (lowered.some((t) => low.includes(t))) return '(withheld: account-specific)';
    if (/@|\b\d{7,}\b|https?:\/\/|www\.|pp\.events\/|[?&][\w-]+=|\bvia=[A-Za-z0-9]+/i.test(v)) {
      return '(withheld: account-specific)';
    }
    return v.slice(0, 72);
  };
}

function makeSession(page, ctx, meta, scrubTerms) {
  const scrub = makeScrubber(scrubTerms);
  const reqs = [];
  const har = [];
  const attach = (p) => {
    p.on('response', (res) => {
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
              if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                bodyFields = Object.keys(parsed).slice(0, 16);
              }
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
  };
  attach(page);

  const rec = {
    ...meta,
    session: 'eleventh',
    tracedAt: new Date().toISOString(),
    login: { outcome: 'not attempted', status: null },
    steps: [],
    observations: [],
    stoppedBy: null,
  };

  return {
    rec,
    attach,
    async snap(action, targetPage = page, { commandTimeoutMs = 60000, observationMs = 250 } = {}) {
      const f =
        (await Promise.race([
          targetPage.evaluate(INSPECT_JS),
          sleep(15000).then(() => null),
        ]).catch(() => null)) || {
          url: targetPage.url(),
          title: '',
          lang: '',
          heads: [],
          links: [],
          buttons: [],
          fields: [],
          nodes: 0,
          password: false,
          challenge: false,
        };
      const here = new URL(targetPage.url().startsWith('http') ? targetPage.url() : meta.origin);
      const site = here.hostname.split('.').slice(-2).join('.');
      const isFirst = (u) => u.hostname === here.hostname || u.hostname === site || u.hostname.endsWith('.' + site);
      const path = sanitizeEventPath(here.pathname);
      const calls = [];
      for (const r of reqs.splice(0)) {
        let u;
        try { u = new URL(r.url); } catch { continue; }
        if (!/^https?:$/.test(u.protocol)) continue;
        har.push(r);
        if (isFirst(u) && ['document', 'xhr', 'fetch'].includes(r.type)) {
          calls.push({
            method: r.method,
            path: sanitizeEventPath(u.pathname),
            status: r.status,
            type: r.type,
            ...(r.bodyFields?.length ? { bodyFields: r.bodyFields } : {}),
          });
        }
      }

      let reaInfo = { command: 'inspect-web-page', exit: 1, evidence: null };
      try {
        const cdp = await ctx.newCDPSession(targetPage);
        const { targetInfo } = await cdp.send('Target.getTargetInfo');
        await cdp.detach().catch(() => {});
        const r = await runReaToFile(
          [
            'inspect-web-page',
            CDP,
            targetInfo.targetId,
            '--observation-ms',
            String(observationMs),
            '--command-timeout-ms',
            String(commandTimeoutMs),
          ],
          commandTimeoutMs + 35000,
        );
        reaInfo = { command: 'inspect-web-page', exit: r.exit, evidence: r.evidence };
      } catch (e) {
        console.log('    [cdp-err]', e.message);
      }

      const links = f.links
        .map((l) => {
          try {
            const u = new URL(l.h);
            return {
              label: scrub(l.t),
              to: isFirst(u) ? sanitizeEventPath(u.pathname) : '(external) ' + u.hostname.split('.').slice(-2).join('.'),
              area: l.a,
            };
          } catch {
            return null;
          }
        })
        .filter(Boolean);

      const upgradeSignals = [
        ...new Set([
          ...f.heads.filter((h) => UPGRADE_RE.test(h)).map(scrub),
          ...f.buttons.filter((b) => UPGRADE_RE.test(b.t)).map((b) => scrub(b.t)),
        ]),
      ]
        .filter((x) => x && x !== '(withheld: account-specific)')
        .slice(0, 12);

      const step = {
        n: rec.steps.length + 1,
        action: scrub(action),
        path,
        headings: f.heads.map(scrub).filter(Boolean).slice(0, 16),
        fields: f.fields.map(scrub).filter(Boolean).slice(0, 28),
        buttonLabels: [
          ...new Set(f.buttons.map((b) => scrub(b.t)).filter((x) => x && x !== '(withheld: account-specific)')),
        ].slice(0, 32),
        linkPaths: [...new Set(links.map((l) => l.to).filter(Boolean))].slice(0, 28),
        requests: [...new Map(calls.map((c) => [`${c.method} ${c.path} ${c.status}`, c])).values()].slice(0, 22),
        upgradeSignals,
        domNodes: f.nodes,
        rea: reaInfo,
      };
      rec.steps.push(step);
      console.log(
        `  [${meta.id}] step ${step.n}: ${action} -> ${path} (nodes=${f.nodes}, rea=${reaInfo.exit}/${reaInfo.evidence}, heads=${step.headings.length}, btns=${step.buttonLabels.length})`,
      );
      return step;
    },
    async finish() {
      const entries = har.map((r) => {
        const u = new URL(r.url);
        return {
          startedDateTime: new Date(r.started).toISOString(),
          time: 0,
          request: {
            method: r.method,
            url: u.origin + sanitizeEventPath(u.pathname),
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
      writeFileSync(
        harPath,
        JSON.stringify({ log: { version: '1.2', creator: { name: 'account-deep-s11', version: '11' }, entries } }),
      );
      const rc = entries.length
        ? await runReaToFile(['inspect-web-network-capture', harPath, 'har'], 60000)
        : { exit: 0, evidence: null, out: '' };
      writeFileSync(join(OUT, `${meta.id}.rea-capture.json`), rc.out || '');
      rec.harCapture = { harEntries: entries.length, exit: rc.exit, evidence: rc.evidence };
      writeFileSync(join(OUT, `${meta.id}.json`), JSON.stringify(rec, null, 1));
      console.log(`=== DONE ${meta.id}: ${rec.steps.length} steps, HAR=${entries.length}, reaCap=${rc.exit}/${rc.evidence} ===`);
    },
  };
}

async function standardLogin(page, url, user) {
  const res = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 28000 }).catch(() => null);
  await sleep(3000);
  const status = res?.status() ?? null;
  const u = page
    .locator('input[type=email], input[name*=mail i], input[name*=user i], input[type=text]')
    .filter({ visible: true })
    .first();
  if (!(await u.count())) return { outcome: `no login input (status ${status})`, status };
  await u.click({ timeout: 3000 }).catch(() => {});
  await u.fill(user);
  let p = page.locator('input[type=password]').filter({ visible: true }).first();
  if (!(await p.count())) {
    await u.press('Enter');
    await sleep(2200);
    p = page.locator('input[type=password]').filter({ visible: true }).first();
  }
  if (!(await p.count())) return { outcome: 'no password field after identifier', status };
  await p.click({ timeout: 3000 }).catch(() => {});
  await p.fill(ACCOUNT_PASSWORD);
  const btn = page
    .locator('button[type=submit], input[type=submit], button:text-is("Sign in"), button:text-is("Sign In"), button:text-is("Log in")')
    .filter({ visible: true })
    .first();
  if (await btn.count()) {
    await btn.click({ timeout: 5000 }).catch(() => {});
  } else {
    await p.press('Enter');
  }
  await sleep(6000);
  const stillPass = await page.locator('input[type=password]').filter({ visible: true }).count();
  return { outcome: stillPass ? 'login form stayed' : 'signed in', status };
}

async function runEvite(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-US' });
  const page = await ctx.newPage();
  const s = makeSession(
    page,
    ctx,
    { id: 'A-EVT-01', platform: 'Evite', region: 'International', origin: 'https://www.evite.com' },
    accounts['A-EVT-01'].scrub,
  );
  // Open homepage first, then sign in
  await page.goto('https://www.evite.com/', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await sleep(2500);
  s.rec.login = await standardLogin(page, 'https://www.evite.com/login', accounts['A-EVT-01'].user);
  await page.goto('https://www.evite.com/my-events', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
  await sleep(5500);
  const optBtn = page.locator('button[aria-label="Event options"], button:has-text("Event options")').filter({ visible: true }).first();
  if (await optBtn.count()) {
    await optBtn.click({ timeout: 3000 }).catch(() => {});
    await sleep(1200);
  }
  await s.snap('Evite /my-events dashboard with draft lifecycle options', page, { commandTimeoutMs: 60000, observationMs: 250 });
  s.rec.stoppedBy = `rechecked Evite /my-events (REA 6.8.0 file-backed stdout)`;
  await ctx.close();
  await s.finish();
}

async function runJoy(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-US' });
  const page = await ctx.newPage();
  const s = makeSession(
    page,
    ctx,
    { id: 'A-JOY-01', platform: 'Joy', region: 'International', origin: 'https://withjoy.com' },
    accounts['A-JOY-01'].scrub,
  );
  await page.goto('https://withjoy.com/', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await sleep(2500);
  s.rec.login = await standardLogin(page, 'https://withjoy.com/login', accounts['A-JOY-01'].user);
  await page.waitForURL(/account\/events|edit\/dashboard/i, { timeout: 16000 }).catch(() => {});
  await sleep(3000);
  const m = /^https:\/\/withjoy\.com\/([^/]+)\/edit/.exec(page.url());
  const baseSlug = m ? m[1] : 'budi-and-sari';

  // Open /edit/guests on a clean page and wait for SPA hydration/GraphQL to settle before CDP inspection
  const guestPage = await ctx.newPage();
  s.attach(guestPage);
  await page.close().catch(() => {});
  await guestPage.goto(`https://withjoy.com/${baseSlug}/edit/guests`, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
  await guestPage.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  await sleep(5000);
  await s.snap('Joy /edit/guests (household party grouping, Merge Duplicates, Tags, Contact Collector)', guestPage, {
    commandTimeoutMs: 65000,
    observationMs: 250,
  });
  s.rec.stoppedBy = `rechecked Joy /edit/guests (REA 6.8.0 65s command timeout + isolated tab)`;
  await ctx.close();
  await s.finish();
}

const chrome = spawn(
  CHROME_PATH,
  [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    '--remote-debugging-address=127.0.0.1',
    `--user-data-dir=/tmp/rea-s11-${WAVE}-${process.pid}`,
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

if (WAVE === 'evt') {
  await runEvite(browser).catch((e) => console.error('EVT ERR:', e.message));
} else if (WAVE === 'joy') {
  await runJoy(browser).catch((e) => console.error('JOY ERR:', e.message));
}

await browser.close().catch(() => {});
chrome.kill();
process.exit(0);

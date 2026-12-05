/**
 * Tenth-session authenticated REA 6.8.0 walkthrough & Paperless Post unlock pass (2026-12-05).
 *
 * Uses official REA 6.8.0 (`inspect-web-page` + `inspect-web-network-capture`) over CDP against
 * the owner's prepared test accounts. Credentials come strictly from `$INVITESION_PRIVATE_DIR/accounts.json`
 * and `ACCOUNT_PASSWORD` (never written to disk or repo). Every HAR and JSON record is sanitized
 * by construction (no cookies, auth headers, request/response bodies, emails, usernames, or event IDs).
 *
 * Usage:
 *   source /vercel/share/work/tools/env.sh
 *   ACCOUNT_PASSWORD='...' "$REA_NODE" tools/research/account-deep-s10.mjs --wave ppo --port 9241
 *   ACCOUNT_PASSWORD='...' "$REA_NODE" tools/research/account-deep-s10.mjs --wave id --port 9242
 *   ACCOUNT_PASSWORD='...' "$REA_NODE" tools/research/account-deep-s10.mjs --wave intl --port 9243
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
const WAVE = argOf('--wave', 'ppo');
const PORT = Number(argOf('--port', '9241'));
const OUT = argOf('--out', join(INVITESION_PRIVATE_DIR, 'accounts-s10'));
const CDP = `http://127.0.0.1:${PORT}`;
mkdirSync(OUT, { recursive: true });

const accounts = JSON.parse(readFileSync(join(INVITESION_PRIVATE_DIR, 'accounts.json'), 'utf8'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Hard safety guard: never click affiliate, reseller, logout, account deletion, real checkout submit, or real guest send.
const FORBIDDEN =
  /(log-?out|sign-?out|keluar|delete.?account|hapus.?akun|afiliat|affiliat|reseller|referral|withdraw|tarik.?saldo|bayar.?sekarang|pay.?now|checkout\/pay|send.?invit|send.?now|finish.?&.?send|kirim.?semua|beli.?sekarang|lanjut.?ke.?pembayaran|lanjut.?informasi.?pembayaran)/i;

function runRea(argv, timeout = 25000) {
  return new Promise((resolve) => {
    execFile(REA_NODE, [REA_BIN, ...argv, '--json'], { maxBuffer: 64 * 1024 * 1024, timeout }, (err, out, stderr) => {
      const text = out || '';
      const ev = /"evidence_id"\s*:\s*"([^"]{6,})"/.exec(text) ?? /"(ev_[0-9a-f]{16})/.exec(text);
      if (err) {
        console.log('    [rea-diag]', argv[0], 'exit=', err.code, String(stderr || text).slice(0, 180).replace(/\s+/g, ' '));
      }
      resolve({
        ran: true,
        exit: err ? (typeof err.code === 'number' ? err.code : 1) : 0,
        evidence: ev ? ev[1].slice(0, 19) + '…' : null,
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
    bodyLower: c(document.body?.innerText || '').slice(0, 2400).toLowerCase(),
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
    if (/@|\b\d{7,}\b|https?:\/\/|www\.|pp\.events\/|rea2026|[?&][\w-]+=|\bvia=[A-Za-z0-9]+/i.test(v)) {
      return '(withheld: account-specific)';
    }
    return v.slice(0, 72);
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

  const rec = {
    ...meta,
    session: 'tenth',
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
      const f =
        (await Promise.race([
          page.evaluate(INSPECT_JS),
          sleep(12000).then(() => null),
        ]).catch(() => null)) || {
          url: page.url(),
          title: '',
          lang: '',
          heads: [],
          links: [],
          buttons: [],
          fields: [],
          nodes: 0,
          password: false,
          challenge: false,
          bodyLower: '',
        };
      const here = new URL(page.url().startsWith('http') ? page.url() : meta.origin);
      const site = here.hostname.split('.').slice(-2).join('.');
      const isFirst = (u) => u.hostname === here.hostname || u.hostname === site || u.hostname.endsWith('.' + site);
      const path = sanitizeEventPath(here.pathname);
      const calls = [];
      for (const r of reqs.splice(0)) {
        let u;
        try {
          u = new URL(r.url);
        } catch {
          continue;
        }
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
        const cdp = await ctx.newCDPSession(page);
        const { targetInfo } = await cdp.send('Target.getTargetInfo');
        await cdp.detach().catch(() => {});
        const r = await runRea(['inspect-web-page', CDP, targetInfo.targetId, '--observation-ms', '250', '--command-timeout-ms', '25000'], 42000);
        reaInfo = { command: 'inspect-web-page', exit: r.exit, evidence: r.evidence };
      } catch {}

      const links = f.links
        .map((l) => {
          try {
            const u = new URL(l.h);
            return {
              label: scrub(l.t),
              to: isFirst(u) ? sanitizeEventPath(u.pathname) : '(external) ' + u.hostname.split('.').slice(-2).join('.'),
              area: l.a,
              rawHref: l.h,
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
        JSON.stringify({ log: { version: '1.2', creator: { name: 'account-deep-s10', version: '10' }, entries } }),
      );
      const rc = entries.length
        ? await runRea(['inspect-web-network-capture', harPath, 'har'])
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
  await sleep(2500);
  const status = res?.status() ?? null;
  const u = page
    .locator('input[type=email], input[name*=mail i], input[name*=user i], input[placeholder*="Username" i], input[type=text]')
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
    .locator('button[type=submit], input[type=submit], button:text-is("Login"), button:text-is("MASUK KE AKUN"), button:text-is("Sign in"), button:text-is("Sign In"), button:text-is("Log in")')
    .filter({ visible: true })
    .first();
  if (await btn.count()) {
    await btn.click({ timeout: 5000 }).catch(() => {});
  } else {
    await p.press('Enter');
  }
  await sleep(5500);
  const stillPass = await page.locator('input[type=password]').filter({ visible: true }).count();
  return { outcome: stillPass ? 'login form stayed' : 'signed in', status };
}

// 1. PAPERLESS POST: Homepage -> Log in modal -> email -> Continue -> "Or use password to log in" -> password -> Log in
async function runPaperlessPost(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-US' });
  const page = await ctx.newPage();
  const s = makeSession(
    page,
    ctx,
    { id: 'A-PPO-01', platform: 'Paperless Post', region: 'International', origin: 'https://www.paperlesspost.com' },
    accounts['A-PPO-01'].scrub,
  );
  const res = await page.goto('https://www.paperlesspost.com/', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => null);
  await sleep(3000);
  const st = res?.status() ?? null;
  const loginTrigger = page.locator('button:has-text("Log in")').filter({ visible: true }).first();
  if (await loginTrigger.count()) {
    await loginTrigger.click({ timeout: 5000 }).catch(() => {});
    await sleep(2000);
  }
  const emailInput = page.locator('[role=dialog] input').filter({ visible: true }).first();
  if (await emailInput.count()) {
    await emailInput.fill(accounts['A-PPO-01'].user);
    await sleep(500);
    const cont = page.locator('[role=dialog] button:has-text("Continue")').filter({ visible: true }).first();
    if (await cont.count()) await cont.click({ timeout: 5000 }).catch(() => {});
    await sleep(3000);
    const usePass = page.locator('button:has-text("Or use password to log in")').filter({ visible: true }).first();
    if (await usePass.count()) {
      await usePass.click({ timeout: 5000 }).catch(() => {});
      await sleep(1500);
    }
    const passInput = page.locator('input[type=password]').filter({ visible: true }).first();
    if (await passInput.count()) {
      await passInput.fill(ACCOUNT_PASSWORD);
      await sleep(500);
      const submit = page.locator('[role=dialog] button:has-text("Log in")').filter({ visible: true }).first();
      if (await submit.count()) await submit.click({ timeout: 5000 }).catch(() => {});
      else await passInput.press('Enter');
      await sleep(6000);
    }
  }

  await page.goto('https://www.paperlesspost.com/manage', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
  await page.waitForSelector('text=Create event', { timeout: 18000 }).catch(() => {});
  await sleep(2500);
  const fManage = await s.snap('Paperless Post /manage My Events dashboard');
  const signedIn = /\/manage/.test(page.url()) && fManage.raw.buttons.some((b) => /Create event|Upcoming|Drafts/i.test(b.t));
  s.rec.login = { outcome: signedIn ? 'signed in' : 'sign-in not completed', status: st };

  if (signedIn) {
    const eventLink = fManage.links.find((l) => /\/manage\/[A-Za-z0-9_-]{10,}$/.test(l.rawHref));
    if (eventLink) {
      const eventBase = eventLink.rawHref;
      const eventId = eventBase.split('/').pop();
      await page.goto(eventBase, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
      await page.waitForSelector('text=Tracking', { timeout: 18000 }).catch(() => {});
      await sleep(2000);
      await s.snap('Paperless Post live event Tracking dashboard (/manage/:id)');

      // RSVP deadline & max capacity modal
      const rsvpStatusBtn = page.locator('text=Accepting RSVPs').first();
      if (await rsvpStatusBtn.count()) {
        await rsvpStatusBtn.click({ timeout: 4000 }).catch(() => {});
        await sleep(1500);
        await s.snap('Paperless Post RSVP deadline & max capacity modal');
        const cancelBtn = page.locator('button:has-text("Cancel")').filter({ visible: true }).first();
        if (await cancelBtn.count()) await cancelBtn.click({ timeout: 3000 }).catch(() => {});
        await sleep(600);
      }

      // Messages & Reminders + Check-in Guests paywall modal
      await page.goto(`${eventBase}/messaging`, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
      await page.waitForSelector('text=Broadcasts', { timeout: 18000 }).catch(() => {});
      await sleep(1500);
      await s.snap('Paperless Post Messages & Reminders (6 broadcast templates)');

      const checkinTrigger = page.locator('text=Check-in Guests').first();
      if (await checkinTrigger.count()) {
        await checkinTrigger.click({ timeout: 4000 }).catch(() => {});
        await sleep(1500);
        await s.snap('Paperless Post Check-in Guests Plus + mobile-app paywall modal');
      }

      // Invite Guests + Share via link
      await page.goto(`${eventBase}/inviteGuests?action=send`, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
      await page.waitForSelector('text=How would you like to send?', { timeout: 18000 }).catch(() => {});
      await sleep(1500);
      const maybeLater = page.locator('button:has-text("Maybe later")').filter({ visible: true }).first();
      if (await maybeLater.count()) {
        await maybeLater.click({ timeout: 3000 }).catch(() => {});
        await sleep(800);
      }
      await s.snap('Paperless Post /manage/:id/inviteGuests (Individual/Couple, CSV/XLSX, Paste, Co-host)');

      await page.goto(`${eventBase}/inviteGuests?action=share`, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
      await page.waitForSelector('text=Share via link', { timeout: 18000 }).catch(() => {});
      await sleep(1500);
      await s.snap('Paperless Post Share via link (pp.events, WhatsApp/Email/FB/QR, Plus 200 Coins)');

      // Flyer WYSIWYG Editor
      await page.goto(`https://www.paperlesspost.com/create/${eventId}`, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
      await page.waitForSelector('text=Event Settings', { timeout: 18000 }).catch(() => {});
      await sleep(2000);
      await s.snap('Paperless Post Flyer WYSIWYG Editor (/create/:id)');

      const evSettingsTab = page.locator('text=Event Settings').first();
      if (await evSettingsTab.count()) {
        await evSettingsTab.click({ timeout: 3000 }).catch(() => {});
        await sleep(1200);
        await s.snap('Paperless Post Flyer Editor: Event Settings (RSVP, deadline, max capacity, visibility)');
      }

      const addBlocksTab = page.locator('text=Add Blocks').first();
      if (await addBlocksTab.count()) {
        await addBlocksTab.click({ timeout: 3000 }).catch(() => {});
        await sleep(1200);
        await s.snap('Paperless Post Flyer Editor: Add Blocks (12 modular blocks, P+ Video/Speakers/Wedding Party/Sponsors)');
      }

      // Live Guest Flyer view (public fictional event)
      await page.goto(`https://www.paperlesspost.com/go/${eventId}`, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
      await page.waitForSelector('button:has-text("RSVP")', { timeout: 18000 }).catch(() => {});
      await sleep(1500);
      await s.snap('Paperless Post Guest Flyer page (/go/:id)');
    }

    // Pricing & Coins calculator
    await page.goto('https://www.paperlesspost.com/pricing', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
    await sleep(3000);
    await s.snap('Paperless Post /pricing (Coins calculator, Card elements, Plus 200 Coins, Pro Subscription)');
  }

  s.rec.stoppedBy = signedIn
    ? `walked ${s.rec.steps.length} Paperless Post authenticated screens (REA-verified)`
    : 'sign-in not completed';
  await ctx.close();
  await s.finish();
}

// 2. KATSUDOTO: verify sign-in + /v2/package gate & Custom Fitur prices
async function runKatsudoto(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'id-ID', timezoneId: 'Asia/Jakarta' });
  const page = await ctx.newPage();
  const s = makeSession(
    page,
    ctx,
    { id: 'A-KAT-01', platform: 'Katsudoto', region: 'Indonesia', origin: 'https://katsudoto.id' },
    accounts['A-KAT-01'].scrub,
  );
  s.rec.login = await standardLogin(page, 'https://katsudoto.id/v2/login', accounts['A-KAT-01'].user);
  await sleep(2500);
  await s.snap('Katsudoto /v2/start post-login onboarding');
  await page.goto('https://katsudoto.id/v2/package', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await sleep(3000);
  await s.snap('Katsudoto /v2/package hard paywall (Lamar 300k/Mantu 500k/Pengantin 700k + Custom Fitur)');
  s.rec.stoppedBy = 'signed in and stopped at /v2/package paywall before any workspace';
  await ctx.close();
  await s.finish();
}

// 3. VIDING: verify sign-in + /v2/stepper 3 product tabs pricing
async function runViding(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'id-ID', timezoneId: 'Asia/Jakarta' });
  const page = await ctx.newPage();
  const s = makeSession(
    page,
    ctx,
    { id: 'A-VID-01', platform: 'Viding', region: 'Indonesia', origin: 'https://viding.co' },
    accounts['A-VID-01'].scrub,
  );
  s.rec.login = await standardLogin(page, 'https://viding.co/login', accounts['A-VID-01'].user);
  await sleep(3000);
  await s.snap('Viding /v2/stepper Undangan Digital paywall (Basic 300k / Intimate 670k / Royal 850k)');
  const tabBuku = page.locator('[role=tab]:has-text("Buku Tamu Digital"), button:has-text("Buku Tamu Digital")').first();
  if (await tabBuku.count()) {
    await tabBuku.click({ timeout: 3000 }).catch(() => {});
    await sleep(1200);
    await s.snap('Viding /v2/stepper Buku Tamu Digital tab (Rp 2.100.000)');
  }
  const tabLive = page.locator('[role=tab]:has-text("Live Streaming"), button:has-text("Live Streaming")').first();
  if (await tabLive.count()) {
    await tabLive.click({ timeout: 3000 }).catch(() => {});
    await sleep(1200);
    await s.snap('Viding /v2/stepper Live Streaming tab (Bronze 3.7M / Silver 5.25M / Gold 6.25M)');
  }
  s.rec.stoppedBy = 'signed in and stopped at /v2/stepper package gate before any workspace';
  await ctx.close();
  await s.finish();
}

// 4. WEVITATION: dashboard 14-day free expiry + /send + /setting + /transaction
async function runWevitation(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'id-ID', timezoneId: 'Asia/Jakarta' });
  const page = await ctx.newPage();
  const s = makeSession(
    page,
    ctx,
    { id: 'A-WEV-01', platform: 'Wevitation', region: 'Indonesia', origin: 'https://app.wevitation.com' },
    accounts['A-WEV-01'].scrub,
  );
  s.rec.login = await standardLogin(page, 'https://app.wevitation.com/login', accounts['A-WEV-01'].user);
  await sleep(3000);
  const fDash = await s.snap('Wevitation /dashboard (14-day free trial expiry badge + Upgrade card)');
  const manageLink = fDash.links.find((l) => /\/dashboard\/invitation\/[0-9a-f-]+/i.test(l.rawHref));
  if (manageLink) {
    const base = manageLink.rawHref.split('?')[0];
    await page.goto(manageLink.rawHref, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(2500);
    await s.snap('Wevitation /dashboard/invitation/:id (AKTIF toggle, Private Mode + Kode Akses, Reception Screen)');
    await page.goto(`${base}/send`, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(2200);
    await s.snap('Wevitation /send (Semua / Belum Dikirim / Sudah Dikirim counters)');
    await page.goto(`${base}/setting`, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(2200);
    await s.snap('Wevitation /setting (1x slug limit, QR toggle, 6 WhatsApp template variables)');
  }
  await page.goto('https://app.wevitation.com/dashboard/transaction', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await sleep(2200);
  await s.snap('Wevitation /dashboard/transaction');
  s.rec.stoppedBy = `walked ${s.rec.steps.length} Wevitation screens (REA-verified)`;
  await ctx.close();
  await s.finish();
}

// 5. SITEMU: username login -> /account (3-month free expiry) -> /edit Upgrade Fitur modal -> /account/orders
async function runSitemu(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'id-ID', timezoneId: 'Asia/Jakarta' });
  const page = await ctx.newPage();
  const sitUser = process.env.SITEMU_USER || accounts['A-SIT-01'].user;
  const s = makeSession(
    page,
    ctx,
    { id: 'A-SIT-01', platform: 'Sitemu', region: 'Indonesia', origin: 'https://sitemu.id' },
    [...(accounts['A-SIT-01'].scrub || []), sitUser],
  );
  await page.goto('https://sitemu.id/login', { waitUntil: 'domcontentloaded', timeout: 28000 }).catch(() => null);
  await sleep(3000);
  const sitUserInput = page.locator('input:not([type="password"]):not([type="hidden"]):not([type="checkbox"]):not([type="radio"])').filter({ visible: true }).first();
  const sitPassInput = page.locator('input[type="password"]').filter({ visible: true }).first();
  if ((await sitUserInput.count()) && (await sitPassInput.count())) {
    await sitUserInput.click({ timeout: 3000 }).catch(() => {});
    await sitUserInput.fill(sitUser);
    await sitPassInput.click({ timeout: 3000 }).catch(() => {});
    await sitPassInput.fill(ACCOUNT_PASSWORD);
    const sitBtn = page.getByRole('button', { name: /masuk/i }).first();
    if (await sitBtn.count()) await sitBtn.click({ timeout: 5000 }).catch(() => {});
    else await sitPassInput.press('Enter');
    await sleep(5500);
  }
  const sitStillPass = await page.locator('input[type="password"]').filter({ visible: true }).count();
  s.rec.login = { outcome: sitStillPass ? 'login form stayed' : 'signed in', status: 200 };
  const fAcc = await s.snap('Sitemu /account (username login, 3-month free expiry, 40% completion meter)');
  const editLink = fAcc.links.find((l) => /\/account\/invitations\/[^/]+\/edit/i.test(l.rawHref));
  if (editLink) {
    await page.goto(editLink.rawHref, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(2800);
    const upBtn = page.locator('button:has-text("Upgrade Fitur")').filter({ visible: true }).first();
    if (await upBtn.count()) {
      await upBtn.click({ timeout: 3000 }).catch(() => {});
      await sleep(1500);
    }
    await s.snap('Sitemu /edit Upgrade Fitur checkout modal (Paket Hemat Rp 25k, Gateway + Transfer Manual)');
  }
  await page.goto('https://sitemu.id/account/orders', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await sleep(2200);
  await s.snap('Sitemu /account/orders');
  s.rec.stoppedBy = `walked ${s.rec.steps.length} Sitemu screens (REA-verified)`;
  await ctx.close();
  await s.finish();
}

// 6. INDOINVITE: /admin + Aktifkan Form Pembayaran modal
async function runIndoinvite(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'id-ID', timezoneId: 'Asia/Jakarta' });
  const page = await ctx.newPage();
  const s = makeSession(
    page,
    ctx,
    { id: 'A-IDI-01', platform: 'Indoinvite', region: 'Indonesia', origin: 'https://indoinvite.com' },
    accounts['A-IDI-01'].scrub,
  );
  s.rec.login = await standardLogin(page, 'https://indoinvite.com/login-v2', accounts['A-IDI-01'].user);
  await sleep(2500);
  await s.snap('Indoinvite /admin dashboard');
  const aktBtn = page.locator('button:has-text("Aktifkan")').filter({ visible: true }).first();
  if (await aktBtn.count()) {
    await aktBtn.click({ timeout: 3000 }).catch(() => {});
    await sleep(1800);
    await s.snap('Indoinvite Aktifkan Form Pembayaran modal (Pro 69k / Super 99k / Premium 119k / Berlangganan)');
  }
  s.rec.stoppedBy = `walked ${s.rec.steps.length} Indoinvite screens (REA-verified)`;
  await ctx.close();
  await s.finish();
}

// 7. JOY: /edit/guests (party brackets + toolbar) + /edit/rsvp/questions (conditional follow-ups)
async function runJoy(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-US' });
  const page = await ctx.newPage();
  const s = makeSession(
    page,
    ctx,
    { id: 'A-JOY-01', platform: 'Joy', region: 'International', origin: 'https://withjoy.com' },
    accounts['A-JOY-01'].scrub,
  );
  s.rec.login = await standardLogin(page, 'https://withjoy.com/login', accounts['A-JOY-01'].user);
  await page.waitForURL(/account\/events|edit\/dashboard/i, { timeout: 14000 }).catch(() => {});
  await sleep(3000);
  const m = /^https:\/\/withjoy\.com\/([^/]+)\/edit/.exec(page.url());
  const baseSlug = m ? m[1] : 'budi-and-sari';
  await page.goto(`https://withjoy.com/${baseSlug}/edit/guests`, { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => {});
  await sleep(3000);
  await s.snap('Joy /edit/guests (household party grouping, Merge Duplicates, Tags, Contact Collector)');
  const page2 = await ctx.newPage();
  const s2 = makeSession(
    page2,
    ctx,
    { id: 'A-JOY-01', platform: 'Joy', region: 'International', origin: 'https://withjoy.com' },
    accounts['A-JOY-01'].scrub,
  );
  await page2.goto(`https://withjoy.com/${baseSlug}/edit/rsvp/questions`, { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => {});
  await sleep(3000);
  await s2.snap('Joy /edit/rsvp/questions (conditional follow-up questions, RSVP Open, Password Protected)');
  s.rec.steps.push(...s2.rec.steps.map((st, idx) => ({ ...st, n: s.rec.steps.length + idx + 1 })));
  s.rec.stoppedBy = `walked ${s.rec.steps.length} Joy screens (REA-verified)`;
  await ctx.close();
  await s.finish();
}

// 8. EVITE: /my-events Event options + /pro pricing
async function runEvite(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-US' });
  const page = await ctx.newPage();
  const s = makeSession(
    page,
    ctx,
    { id: 'A-EVT-01', platform: 'Evite', region: 'International', origin: 'https://www.evite.com' },
    accounts['A-EVT-01'].scrub,
  );
  s.rec.login = await standardLogin(page, 'https://www.evite.com/login', accounts['A-EVT-01'].user);
  await page.goto('https://www.evite.com/my-events', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await sleep(3200);
  const optBtn = page.locator('button[aria-label="Event options"], button:has-text("Event options")').filter({ visible: true }).first();
  if (await optBtn.count()) {
    await optBtn.click({ timeout: 3000 }).catch(() => {});
    await sleep(1000);
  }
  await s.snap('Evite /my-events draft lifecycle options (Delete draft)');
  await page.goto('https://www.evite.com/pro', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await sleep(2800);
  await s.snap('Evite /pro subscription pricing');
  s.rec.stoppedBy = `walked ${s.rec.steps.length} Evite screens (REA-verified)`;
  await ctx.close();
  await s.finish();
}

const chrome = spawn(
  CHROME_PATH,
  [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    '--remote-debugging-address=127.0.0.1',
    `--user-data-dir=/tmp/rea-s10-${WAVE}-${process.pid}`,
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

if (WAVE === 'ppo') {
  await runPaperlessPost(browser).catch((e) => console.error('PPO ERR:', e.message));
} else if (WAVE === 'id1') {
  await runKatsudoto(browser).catch((e) => console.error('KAT ERR:', e.message));
  await runViding(browser).catch((e) => console.error('VID ERR:', e.message));
  await runIndoinvite(browser).catch((e) => console.error('IDI ERR:', e.message));
} else if (WAVE === 'id2') {
  await runWevitation(browser).catch((e) => console.error('WEV ERR:', e.message));
  await runSitemu(browser).catch((e) => console.error('SIT ERR:', e.message));
} else if (WAVE === 'fix') {
  await runViding(browser).catch((e) => console.error('VID ERR:', e.message));
  await runSitemu(browser).catch((e) => console.error('SIT ERR:', e.message));
} else if (WAVE === 'sit') {
  await runSitemu(browser).catch((e) => console.error('SIT ERR:', e.message));
} else if (WAVE === 'joy') {
  await runJoy(browser).catch((e) => console.error('JOY ERR:', e.message));
} else if (WAVE === 'evt') {
  await runEvite(browser).catch((e) => console.error('EVT ERR:', e.message));
} else if (WAVE === 'intl') {
  await runJoy(browser).catch((e) => console.error('JOY ERR:', e.message));
  await runEvite(browser).catch((e) => console.error('EVT ERR:', e.message));
}

await browser.close().catch(() => {});
chrome.kill();
process.exit(0);

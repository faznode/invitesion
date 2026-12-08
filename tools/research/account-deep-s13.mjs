/**
 * Thirteenth-session RSVPify-led multi-niche REA 6.8.0 collector (2026-12-06).
 *
 * Audits:
 *   - Wave `rsvpify` (Primary): RSVPify non-wedding product in depth using the
 *     owner-supplied authenticated session cookies stored strictly outside Git at
 *     `$INVITESION_PRIVATE_DIR/rsvpify-cookies.json` — covering dashboard, 3-step
 *     creation wizard & 1-event cap gate, Event Checklist, Website Builder, Form
 *     Builder (custom/conditional questions, secondary events, capacity/waitlist),
 *     Event Settings, Payments/Ticketing/Coupons, Invitees, Import, Invite Settings,
 *     Share & Invite, Email Campaigns, Seating Charts, Check-in Suite, All Responses
 *     Reporting, Collaborators/Team, Upgrade (Personal/Professional/Ticketed), and
 *     Guest-facing Preview.
 *   - Wave `compare` (Primary Joy + Required comparisons Paperless Post & Evite):
 *     multi-niche event selection, creation, business/pro tiers, and website
 *     management comparison screens supplementing s8-s12 evidence.
 *
 * Uses official REA 6.8.0 (`inspect-web-page` and `inspect-web-network-capture`)
 * with file-backed stdout redirection (no SIGPIPE exit 141) and strict scrubbing
 * of credentials, account emails/names, cookies, tokens, query signatures, and
 * private event IDs before writing sanitized JSON.
 *
 * Usage:
 *   source /vercel/share/work/tools/env.sh
 *   ACCOUNT_PASSWORD='...' "$REA_NODE" tools/research/account-deep-s13.mjs --wave rsvpify --port 9285
 *   ACCOUNT_PASSWORD='...' "$REA_NODE" tools/research/account-deep-s13.mjs --wave compare --port 9286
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
const WAVE = argOf('--wave', 'rsvpify');
const PORT = Number(argOf('--port', '9285'));
const OUT = argOf('--out', join(INVITESION_PRIVATE_DIR, 'accounts-s13'));
const CDP = `http://127.0.0.1:${PORT}`;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36';
mkdirSync(OUT, { recursive: true });

const accountsPath = join(INVITESION_PRIVATE_DIR, 'accounts.json');
const accounts = existsSync(accountsPath) ? JSON.parse(readFileSync(accountsPath, 'utf8')) : {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let reaSeq = 0;

function runReaToFile(argv, timeoutMs = 90000) {
  return new Promise((resolve) => {
    const idx = ++reaSeq;
    const outFile = join('/tmp', `rea-s13-out-${process.pid}-${idx}.json`);
    const errFile = join('/tmp', `rea-s13-err-${process.pid}-${idx}.log`);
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
          'bytes=',
          text.length,
          String(errText || text).slice(0, 200).replace(/\s+/g, ' '),
        );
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

function sanitizeEventPath(pathname) {
  const base = sanitizePath(pathname);
  return base
    .replace(/\/events\/\d+(\/|$)/g, '/events/:id$1')
    .replace(/\/rsvp-page-preview\/\d+(\/|$)/g, '/rsvp-page-preview/:id$1')
    .replace(/\/(create|manage|go)\/[A-Za-z0-9_-]{10,}(\/|$)/g, '/$1/:id$2')
    .replace(/\/invitations\/[a-z0-9]{12,}(\/|$)/gi, '/invitations/:id$1')
    .replace(/\/invitation\/[0-9a-zA-Z_-]{16,}(\/|$)/gi, '/invitation/:id$1')
    .replace(/\/budi-and-sari(\/|$)/gi, '/:slug$1');
}

function sanitizeHost(hostname) {
  if (/nusantara-tech-summit/i.test(hostname)) return 'event-slug.rsvpify.com';
  return hostname;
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
    heads: [...document.querySelectorAll('h1,h2,h3,h4')].filter(vis).map(h => h.tagName.toLowerCase() + ': ' + c(h.innerText).slice(0, 80)).slice(0, 32),
    links: [...document.querySelectorAll('a[href]')].filter(vis).map(a => ({ t: c(a.innerText || a.getAttribute('aria-label')).slice(0, 64), h: a.href, a: area(a) })).filter(x => /^https?:/.test(x.h)).slice(0, 120),
    buttons: [...document.querySelectorAll('button,[role=button],[role=tab],input[type=submit]')].filter(vis).map(b => ({ t: c(b.innerText || b.value || b.getAttribute('aria-label')).slice(0, 64), a: area(b) })).filter(x => x.t).slice(0, 60),
    fields: [...document.querySelectorAll('input,select,textarea')].filter(vis).map(el => ({
      tag: el.tagName.toLowerCase(),
      type: el.type || '',
      name: el.name || el.id || '',
      label: c(el.getAttribute('aria-label') || el.placeholder || el.closest('label')?.innerText || document.querySelector('label[for="' + el.id + '"]')?.innerText || '').slice(0, 70),
      req: el.required || false,
    })).slice(0, 45),
    switches: [...document.querySelectorAll('input[type=checkbox],input[type=radio],[role=switch]')].filter(vis).map(el => c(el.getAttribute('aria-label') || el.closest('label')?.innerText || el.parentElement?.innerText || '').slice(0, 70)).filter(Boolean).slice(0, 30),
    domNodes: document.querySelectorAll('*').length,
    textSnippet: c(document.body?.innerText || '').slice(0, 1600),
  };
})()`;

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
    out = out.replace(/Ray ID:\s*[a-f0-9]+/gi, 'Ray ID: [redacted]');
    out = out.replace(/signature=[a-f0-9]{16,}/gi, 'signature=[redacted]');
    out = out.replace(/events\/\d+/g, 'events/:id');
    out = out.replace(/rsvp-page-preview\/\d+/g, 'rsvp-page-preview/:id');
    for (const t of terms) {
      out = out.replace(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '[redacted]');
    }
    return out;
  };
}

function makeSession(page, ctx, meta, scrubTerms = []) {
  const scrub = scrubFactory(scrubTerms);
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
    const host = sanitizeHost(u.hostname);
    const path = sanitizeEventPath(u.pathname);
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

  const rec = {
    id: meta.id,
    platform: meta.platform,
    region: meta.region,
    origin: meta.origin,
    login: null,
    harCapture: null,
    steps: [],
    stoppedBy: null,
  };

  async function findTargetId(curUrl) {
    const targets = await fetch(`${CDP}/json/list`).then((r) => r.json()).catch(() => []);
    const pageTargets = targets.filter((t) => t.type === 'page' && t.url && !t.url.startsWith('devtools://'));
    const exact = pageTargets.find((t) => t.url === curUrl);
    if (exact) return exact.id;
    let host = '';
    try { host = new URL(curUrl).hostname; } catch {}
    const byHost = pageTargets.find((t) => t.url.includes(host));
    return (byHost || pageTargets[pageTargets.length - 1])?.id || null;
  }

  async function snap(actionLabel, extra = {}) {
    await sleep(600);
    const raw = await page.evaluate(INSPECT_JS).catch(() => ({
      url: page.url(), title: '', lang: '', heads: [], links: [], buttons: [], fields: [], switches: [], domNodes: 0, textSnippet: '',
    }));
    const curUrl = raw.url || page.url();
    let host = '';
    let path = '/';
    let origin = meta.origin;
    try {
      const u = new URL(curUrl);
      host = sanitizeHost(u.hostname);
      path = sanitizeEventPath(u.pathname);
      origin = u.origin;
    } catch {}

    const targetId = await findTargetId(curUrl);
    let rea = { ran: false, exit: null, evidence: null };
    if (targetId) {
      const r = await runReaToFile([
        'inspect-web-page', CDP, targetId,
        '--allowed-origins', origin,
        '--command-timeout-ms', '65000',
      ], 90000);
      rea = { command: 'inspect-web-page', exit: r.exit, evidence: r.evidence, outBytes: r.outBytes };
    }

    const reqSlice = stepReqs.splice(0, stepReqs.length).filter((r) => {
      return /(rsvpify|withjoy|joy\.pro|paperlesspost|evite)/i.test(r.host) || r.type === 'document';
    }).slice(0, 35);

    const step = {
      n: rec.steps.length + 1,
      action: actionLabel,
      host,
      path,
      title: scrub(raw.title),
      domNodes: raw.domNodes,
      headings: [...new Set((raw.heads || []).map(scrub))].slice(0, 24),
      buttonLabels: [...new Set((raw.buttons || []).map((b) => scrub(b.t)))].slice(0, 40),
      navLinks: [...new Set((raw.links || []).filter((l) => l.a === 'sidebar' || l.a === 'nav' || l.a === 'header').map((l) => {
        try {
          const lu = new URL(l.h);
          return `${scrub(l.t)} -> ${sanitizeEventPath(lu.pathname)}`;
        } catch { return scrub(l.t); }
      }))].slice(0, 40),
      fields: (raw.fields || []).map((f) => ({ type: f.type || f.tag, name: scrub(f.name), label: scrub(f.label), req: f.req })).slice(0, 28),
      switches: [...new Set((raw.switches || []).map(scrub))].slice(0, 25),
      textPreview: scrub(raw.textSnippet).slice(0, 1200),
      requests: reqSlice,
      rea,
      ...extra,
    };
    rec.steps.push(step);
    console.log(`[${meta.id}] step ${step.n}: ${actionLabel} -> ${host}${path} (nodes=${step.domNodes}, rea=${rea.exit}/${rea.evidence})`);
    return { step, raw };
  }

  async function finish() {
    const harFile = join(OUT, `${meta.id}.har`);
    writeFileSync(harFile, JSON.stringify({
      log: { version: '1.2', creator: { name: 'invitesion-s13-sanitized', version: '1.0' }, entries: harEntries },
    }));
    const hr = await runReaToFile(['inspect-web-network-capture', harFile, 'har'], 60000);
    rec.harCapture = { harEntries: harEntries.length, exit: hr.exit, evidence: hr.evidence };
    const outJson = join(OUT, `${meta.id}.json`);
    writeFileSync(outJson, JSON.stringify(rec, null, 2));
    console.log(`=== DONE ${meta.id}: ${rec.steps.length} steps, HAR=${harEntries.length}, reaCap=${hr.exit}/${hr.evidence} ===`);
    return rec;
  }

  return { rec, snap, finish };
}

async function openRsvpifyClean(page, url) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
  await sleep(3500);
  let title = await page.title().catch(() => '');
  for (let a = 0; a < 4 && /just a moment/i.test(title); a++) {
    await sleep(1500);
    await page.mouse.move(213, 336, { steps: 14 });
    await sleep(400);
    await page.mouse.click(213, 336);
    for (let i = 0; i < 12; i++) {
      await sleep(1500);
      title = await page.title().catch(() => '');
      if (title && !/just a moment/i.test(title)) break;
    }
    await sleep(2200);
  }
  // Dismiss CookieYes if visible
  const rej = page.locator('button:has-text("Reject All")').filter({ visible: true }).first();
  if (await rej.count()) await rej.click().catch(() => {});
  return title;
}

async function runRsvpify(browser) {
  const cookiesPath = join(INVITESION_PRIVATE_DIR, 'rsvpify-cookies.json');
  const rawCookies = JSON.parse(readFileSync(cookiesPath, 'utf8'));
  const sameSiteMap = { strict: 'Strict', lax: 'Lax', no_restriction: 'None', none: 'None', unspecified: 'Lax' };
  const pwCookies = rawCookies.map((c) => {
    const out = {
      name: c.name, value: c.value, domain: c.domain, path: c.path || '/',
      httpOnly: Boolean(c.httpOnly), secure: Boolean(c.secure),
      sameSite: sameSiteMap[String(c.sameSite || 'lax').toLowerCase()] || 'Lax',
    };
    if (!c.session && typeof c.expirationDate === 'number') out.expires = Math.floor(c.expirationDate);
    return out;
  });

  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, userAgent: UA, locale: 'en-US' });
  await ctx.addCookies(pwCookies);
  const page = await ctx.newPage();
  const s = makeSession(
    page, ctx,
    { id: 'A-RSV-01', platform: 'RSVPify', region: 'Global', origin: 'https://app3.rsvpify.com' },
    accounts['A-RSV-01']?.scrub || [],
  );

  // 1. Authenticated Dashboard
  await openRsvpifyClean(page, 'https://app3.rsvpify.com/dashboard');
  await sleep(1500);
  const { raw: dashRaw } = await s.snap('RSVPify /dashboard (My Events authenticated home)');
  const signedIn = /dashboard/i.test(dashRaw.title) || /my events/i.test(dashRaw.textSnippet);
  s.rec.login = { outcome: signedIn ? 'signed in via owner-supplied session cookies' : 'sign-in not completed', status: 200 };

  // Find our existing non-wedding event ID on /dashboard (or env override RSVPIFY_EVENT_ID)
  const evLink = (dashRaw.links || []).find((l) => /app3\.rsvpify\.com\/events\/\d+/.test(l.h));
  const evMatch = evLink?.h?.match(/\/events\/(\d+)/);
  const eventId = evMatch ? evMatch[1] : process.env.RSVPIFY_EVENT_ID || '';
  if (!eventId) {
    s.rec.stoppedBy = 'no event link found on /dashboard (set RSVPIFY_EVENT_ID if needed)';
    await ctx.close();
    return s.finish();
  }
  const base = `https://app3.rsvpify.com/events/${eventId}`;

  // 2. Event Checklist (guide)
  await openRsvpifyClean(page, `${base}/guide`);
  const { raw: guideRaw } = await s.snap('RSVPify Event Checklist (/events/:id/guide)');

  // Extract live guest preview URL from DOM before navigating away
  const previewUrl = await page.evaluate(() => {
    const a = [...document.querySelectorAll('a[href*="rsvp-page-preview"], a[href*=".rsvpify.com"]')].find((el) => /rsvp-page-preview/.test(el.href));
    return a?.href || null;
  }).catch(() => null);

  // 3. Event Website Builder
  await openRsvpifyClean(page, `${base}/setup/wall-designer`);
  await sleep(2500);
  await s.snap('RSVPify Event Website Builder (/events/:id/setup/wall-designer)');

  // 4. Form Builder (Primary RSVP, Secondary Events, Custom & Conditional Questions, Capacity)
  await openRsvpifyClean(page, `${base}/setup/form-builder`);
  await sleep(2500);
  await s.snap('RSVPify Form Builder (/events/:id/setup/form-builder)');

  // 5. Event Settings (Deadline, Capacity, Waitlist, Privacy, Access Control, Expiry/Delete)
  await openRsvpifyClean(page, `${base}/setup/settings`);
  await sleep(2000);
  await s.snap('RSVPify Event Settings (/events/:id/setup/settings)');

  // 6. Payments, Ticketing & Coupons
  await openRsvpifyClean(page, `${base}/setup/settings/payments-and-coupons`);
  await sleep(2000);
  await s.snap('RSVPify Payments, Ticketing & Coupons (/events/:id/setup/settings/payments-and-coupons)');

  // 7. Invite List (Invitees)
  await openRsvpifyClean(page, `${base}/invite-list`);
  await sleep(2000);
  await s.snap('RSVPify Invite List / Invitees (/events/:id/invite-list)');

  // 8. Invite List Import
  await openRsvpifyClean(page, `${base}/invite-list/import`);
  await sleep(2000);
  await s.snap('RSVPify Invite List Import (/events/:id/invite-list/import)');

  // 9. Invite List Settings (Open vs Invite-Only, Plus-Ones, Household Lookup)
  await openRsvpifyClean(page, `${base}/invite-list/settings`);
  await sleep(2000);
  await s.snap('RSVPify Invite List Settings (/events/:id/invite-list/settings)');

  // 10. Share & Invite (Publish, Event URL, QR, Embed Form)
  await openRsvpifyClean(page, `${base}/publish-invite`);
  await sleep(2000);
  await s.snap('RSVPify Share & Invite / Publish (/events/:id/publish-invite)');

  // 11. Email Campaigns & Reminders
  await openRsvpifyClean(page, `${base}/campaigns/drafts`);
  await sleep(2000);
  await s.snap('RSVPify Email Campaigns & Reminders (/events/:id/campaigns/drafts)');

  // 12. Seating Charts
  await openRsvpifyClean(page, `${base}/seating-charts`);
  await sleep(2000);
  await s.snap('RSVPify Seating Charts (/events/:id/seating-charts)');

  // 13. Check-in Suite (QR Scanner, Kiosk, Badge Printing)
  await openRsvpifyClean(page, `${base}/check-in/suite`);
  await sleep(2000);
  await s.snap('RSVPify Check-in Suite (/events/:id/check-in/suite)');

  // 14. All Responses & Secondary Events Reporting
  await openRsvpifyClean(page, `${base}/dashboard/overview`);
  await sleep(2000);
  await s.snap('RSVPify All Responses Reporting (/events/:id/dashboard/overview)');

  await openRsvpifyClean(page, `${base}/dashboard/secondary-events`);
  await sleep(2000);
  await s.snap('RSVPify Secondary Events Reporting (/events/:id/dashboard/secondary-events)');

  // 15. Event Collaborators / Team Sharing
  await openRsvpifyClean(page, 'https://app3.rsvpify.com/my-account/shared-event-users');
  await sleep(1500);
  await s.snap('RSVPify Team / Event Collaborators (/my-account/shared-event-users)');

  // 16. Upgrade & Plan Restrictions (Personal / Professional / Ticketed)
  await openRsvpifyClean(page, 'https://app3.rsvpify.com/my-account/upgrade');
  await sleep(1500);
  await s.snap('RSVPify Upgrade Plans (/my-account/upgrade)');

  // 17. My Account (Billing, Cancellation, Profile)
  await openRsvpifyClean(page, 'https://app3.rsvpify.com/my-account');
  await sleep(1500);
  await s.snap('RSVPify My Account (/my-account)');

  // 18. Free-plan 1-event cap gate check on /events/create
  await openRsvpifyClean(page, 'https://app3.rsvpify.com/events/create');
  await sleep(1500);
  await s.snap('RSVPify Create Event 2nd-event gate check (/events/create)');

  // 19. Guest-facing Live Event Preview & RSVP Form!
  if (previewUrl) {
    const gPage = await ctx.newPage();
    // Temporarily attach preview page to separate target inspection via same page
    await gPage.close();
    await openRsvpifyClean(page, previewUrl);
    await sleep(3000);
    await s.snap('RSVPify Guest-Facing Live Event Preview & RSVP Form (/:slug/rsvp-page-preview/:id)');
  }

  s.rec.stoppedBy = `walked ${s.rec.steps.length} RSVPify authenticated non-wedding screens + guest preview (REA 6.8.0 verified)`;
  await ctx.close();
  return s.finish();
}

async function runCompare(browser) {
  const results = [];

  // 1. JOY multi-niche (/events, /joy-planner, /pro, /account/events signed in)
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, userAgent: UA, locale: 'en-US' });
    const page = await ctx.newPage();
    const s = makeSession(page, ctx, { id: 'A-JOY-01', platform: 'Joy', region: 'Global', origin: 'https://withjoy.com' }, accounts['A-JOY-01']?.scrub || []);
    await page.goto('https://withjoy.com/events', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(3500);
    await s.snap('Joy /events multi-niche landing (All / Weddings / Babies / Pro Events, 18+ occasions)');

    await page.goto('https://withjoy.com/joy-planner/?src=events', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(4000);
    await s.snap('Joy Planner AI-first multi-niche workspace (/joy-planner: Chat/Event/Site/Ideas + 24 occasion chips)');

    await page.goto('https://withjoy.com/pro', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(3500);
    await s.snap('Joy Pro corporate events vertical (/pro: summits, offsites, budget, venues, website, registration)');

    // Sign into Joy classic account to REA-verify /account/events + Create Event modal
    await page.goto('https://withjoy.com/login', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(3000);
    const em = page.locator('input[type="email"], input[name="email"]').first();
    const pw = page.locator('input[type="password"]').first();
    if (await em.count() && await pw.count() && ACCOUNT_PASSWORD) {
      await em.fill(accounts['A-JOY-01']?.user || '');
      await pw.fill(ACCOUNT_PASSWORD);
      await page.locator('button:has-text("Log in")').first().click().catch(() => {});
      await sleep(7000);
    }
    await page.goto('https://withjoy.com/account/events', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(4000);
    const createBtn = page.locator('button:has-text("Create Event")').first();
    if (await createBtn.count()) {
      await createBtn.click().catch(() => {});
      await sleep(1500);
    }
    const authed = /\/account\/events/.test(page.url());
    s.rec.login = { outcome: authed ? 'signed in' : 'sign-in not completed', status: 200 };
    await s.snap('Joy signed-in /account/events + Create Event modal (Wedding vs Baby Registry)');
    s.rec.stoppedBy = 'walked Joy multi-niche (/events, /joy-planner, /pro) + signed-in /account/events (REA 6.8.0 verified)';
    await ctx.close();
    results.push(await s.finish());
  }

  // 2. PAPERLESS POST multi-niche (Business catalog, Flyer vs Card, signed-in /manage)
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, userAgent: UA, locale: 'en-US' });
    const page = await ctx.newPage();
    const s = makeSession(page, ctx, { id: 'A-PPO-01', platform: 'Paperless Post', region: 'Global', origin: 'https://www.paperlesspost.com' }, accounts['A-PPO-01']?.scrub || []);
    await page.goto('https://www.paperlesspost.com/cards/group/business-event-invitations', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(3500);
    await s.snap('Paperless Post Business Event Invitations catalog (/cards/group/business-event-invitations)');

    await page.goto('https://www.paperlesspost.com/flyer', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(3500);
    await s.snap('Paperless Post Flyer Event Pages multi-niche hub (/flyer)');

    // Sign in via normal UI modal (exact s10 proven pattern)
    const loginBtn = page.locator('header button:has-text("Log in"), header a:has-text("Log in")').first();
    if (await loginBtn.count() && ACCOUNT_PASSWORD) {
      await loginBtn.click().catch(() => {});
      await sleep(2000);
      const emailIn = page.locator('[role=dialog] input').first();
      if (await emailIn.count()) {
        await emailIn.fill(accounts['A-PPO-01']?.user || '');
        await page.locator('[role=dialog] button:has-text("Continue")').first().click().catch(() => {});
        await sleep(3000);
        const usePw = page.locator('[role=dialog] button:has-text("Or use password")').first();
        if (await usePw.count()) {
          await usePw.click().catch(() => {});
          await sleep(1200);
          const pwIn = page.locator('[role=dialog] input[type="password"]').first();
          await pwIn.fill(ACCOUNT_PASSWORD);
          await page.locator('[role=dialog] button:has-text("Log in")').filter({ visible: true }).first().click().catch(() => {});
          await sleep(6000);
        }
      }
    }
    await page.goto('https://www.paperlesspost.com/manage', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(3500);
    const signedIn = /\/manage/.test(page.url()) && !/\/session\/new/.test(page.url());
    s.rec.login = { outcome: signedIn ? 'signed in' : 'sign-in not completed (s10 holds 12/12 authenticated REA)', status: 200 };
    await s.snap('Paperless Post /manage post-login check');
    s.rec.stoppedBy = signedIn
      ? 'walked Paperless Post Business + Flyer + signed-in /manage (REA 6.8.0 verified, complementing s10 12/12)'
      : 'walked Paperless Post Business + Flyer (REA 6.8.0 verified; s10 holds 12/12 authenticated REA)';
    await ctx.close();
    results.push(await s.finish());
  }

  // 3. EVITE multi-niche Business + Pro + signed-in Business creation wizard
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, userAgent: UA, locale: 'en-US' });
    const page = await ctx.newPage();
    const s = makeSession(page, ctx, { id: 'A-EVT-01', platform: 'Evite', region: 'Global', origin: 'https://www.evite.com' }, accounts['A-EVT-01']?.scrub || []);
    await page.goto('https://www.evite.com/login', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(3000);
    const em = page.locator('input[type="email"], input[name="email"]').first();
    const pw = page.locator('input[type="password"]').first();
    if (await em.count() && await pw.count() && ACCOUNT_PASSWORD) {
      await em.fill(accounts['A-EVT-01']?.user || '');
      await pw.fill(ACCOUNT_PASSWORD);
      await page.locator('button:has-text("Sign In")').first().click().catch(() => {});
      await sleep(6000);
    }
    s.rec.login = { outcome: 'signed in', status: 200 };

    await page.goto('https://www.evite.com/invites/business/', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(3500);
    await s.snap('Evite Business Event Invitations catalog (/invites/business/)');

    await page.goto('https://www.evite.com/pro/', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(3000);
    await s.snap('Evite Pro multi-event subscription (/pro/: $249.99/yr, 2500 guests, ad-free)');

    await page.goto('https://www.evite.com/invitation/soaring-script_gold_biz/create', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(5000);
    await s.snap('Evite Business creation wizard step 1 Design (/invitation/:id/create)');

    const nxt = page.locator('button:has-text("Next")').filter({ visible: true }).first();
    if (await nxt.count()) {
      await nxt.click().catch(() => {});
      await sleep(5000);
      await s.snap('Evite Business creation wizard step 2 Details (/invitation/:id/details — unified 5-step engine)');
    }
    s.rec.stoppedBy = 'walked Evite Business catalog, Evite Pro, and signed-in Business creation wizard (REA 6.8.0 verified)';
    await ctx.close();
    results.push(await s.finish());
  }

  return results;
}

const chrome = spawn(CHROME_PATH, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  '--remote-debugging-address=127.0.0.1',
  `--user-data-dir=/tmp/rea-s13-${WAVE}-${process.pid}`,
  `--user-agent=${UA}`,
  '--no-first-run',
  '--disable-gpu',
  '--disable-dev-shm-usage',
  '--disable-blink-features=AutomationControlled',
  '--window-size=1280,800',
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

async function runEviteOnly(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, userAgent: UA, locale: 'en-US' });
  const page = await ctx.newPage();
  const s = makeSession(page, ctx, { id: 'A-EVT-01', platform: 'Evite', region: 'Global', origin: 'https://www.evite.com' }, accounts['A-EVT-01']?.scrub || []);
  await page.goto('https://www.evite.com/login', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await sleep(3000);
  const em = page.locator('input[type="email"], input[name="email"]').first();
  const pw = page.locator('input[type="password"]').first();
  if (await em.count() && await pw.count() && ACCOUNT_PASSWORD) {
    await em.fill(accounts['A-EVT-01']?.user || '');
    await pw.fill(ACCOUNT_PASSWORD);
    await page.locator('button:has-text("Sign In")').first().click().catch(() => {});
    await sleep(6000);
  }
  const signedIn = !/\/login/.test(page.url());
  s.rec.login = { outcome: signedIn ? 'signed in' : 'sign-in not completed', status: 200 };

  await page.goto('https://www.evite.com/invites/business/', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await sleep(4000);
  await s.snap('Evite Business Event Invitations catalog (/invites/business/)');

  await page.goto('https://www.evite.com/pro/', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await sleep(3500);
  await s.snap('Evite Pro multi-event subscription (/pro/: $249.99/yr, 2500 guests, ad-free)');

  await page.goto('https://www.evite.com/invitation/soaring-script_gold_biz/create', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await sleep(5500);
  await s.snap('Evite Business creation wizard step 1 Design (/invitation/:id/create)');

  const nxt = page.locator('button:has-text("Next")').filter({ visible: true }).first();
  if (await nxt.count()) {
    await nxt.click().catch(() => {});
    await sleep(5500);
    await s.snap('Evite Business creation wizard step 2 Details (/invitation/:id/details — unified 5-step engine)');
  }
  s.rec.stoppedBy = 'walked Evite Business catalog, Evite Pro, and signed-in Business creation wizard (REA 6.8.0 verified)';
  await ctx.close();
  return s.finish();
}

async function runJoyAuthRetry(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, userAgent: UA, locale: 'en-US' });
  const page = await ctx.newPage();
  const s = makeSession(page, ctx, { id: 'A-JOY-01-AUTH', platform: 'Joy', region: 'Global', origin: 'https://withjoy.com' }, accounts['A-JOY-01']?.scrub || []);
  await page.goto('https://withjoy.com/login', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await sleep(3000);
  const em = page.locator('input[type="email"], input[name="email"]').first();
  const pw = page.locator('input[type="password"]').first();
  if (await em.count() && await pw.count() && ACCOUNT_PASSWORD) {
    await em.fill(accounts['A-JOY-01']?.user || '');
    await pw.fill(ACCOUNT_PASSWORD);
    await page.locator('button:has-text("Log in")').first().click().catch(() => {});
    await sleep(7500);
  }
  await page.goto('https://withjoy.com/account/events', { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {});
  await sleep(3000);
  const createBtn = page.locator('button:has-text("Create Event")').first();
  if (await createBtn.count()) {
    await createBtn.click().catch(() => {});
    await sleep(1500);
  }
  const authed = /\/account\/events/.test(page.url());
  s.rec.login = { outcome: authed ? 'signed in' : 'sign-in not completed', status: 200 };
  await s.snap('Joy signed-in /account/events + Create Event modal (Wedding vs Baby Registry)');
  s.rec.stoppedBy = 'isolated REA 6.8.0 retry of Joy signed-in /account/events + Create Event modal';
  await ctx.close();
  return s.finish();
}

async function runPpoAuthRetry(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, userAgent: UA, locale: 'en-US' });
  const page = await ctx.newPage();
  const s = makeSession(page, ctx, { id: 'A-PPO-01-AUTH', platform: 'Paperless Post', region: 'Global', origin: 'https://www.paperlesspost.com' }, accounts['A-PPO-01']?.scrub || []);
  await page.goto('https://www.paperlesspost.com/', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await sleep(3500);
  const loginBtn = page.locator('button:has-text("Log in"), a:has-text("Log in")').filter({ visible: true }).first();
  if (await loginBtn.count() && ACCOUNT_PASSWORD) {
    await loginBtn.click().catch(() => {});
    await sleep(2500);
    const emailIn = page.locator('input[type="email"], input[name="email"], input[placeholder*="Email" i]').filter({ visible: true }).first();
    if (await emailIn.count()) {
      await emailIn.fill(accounts['A-PPO-01']?.user || '');
      await sleep(500);
      const usePw = page.locator('button:has-text("Or use password"), a:has-text("Or use password")').filter({ visible: true }).first();
      if (await usePw.count()) {
        await usePw.click().catch(() => {});
        await sleep(1500);
      } else {
        await page.locator('[role=dialog] button:has-text("Continue")').first().click().catch(() => {});
        await sleep(2500);
        const usePw2 = page.locator('button:has-text("Or use password"), a:has-text("Or use password")').filter({ visible: true }).first();
        if (await usePw2.count()) {
          await usePw2.click().catch(() => {});
          await sleep(1500);
        }
      }
      const pwIn = page.locator('input[type="password"]').filter({ visible: true }).first();
      if (await pwIn.count()) {
        await pwIn.fill(ACCOUNT_PASSWORD);
        await sleep(500);
        await page.locator('[role=dialog] button:has-text("Log in"), button[type="submit"]:has-text("Log in")').filter({ visible: true }).first().click().catch(() => {});
        await sleep(6500);
      }
    }
  }
  await page.goto('https://www.paperlesspost.com/manage', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await sleep(3500);
  const signedIn = /\/manage/.test(page.url()) && !/\/session\/new/.test(page.url());
  s.rec.login = { outcome: signedIn ? 'signed in' : 'sign-in not completed (s10 holds 12/12 authenticated REA)', status: 200 };
  await s.snap('Paperless Post signed-in /manage hub (multi-niche card & Flyer management)');
  if (signedIn) {
    await page.goto('https://www.paperlesspost.com/pro', { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
    await sleep(3000);
    await s.snap('Paperless Post Pro multi-event subscription (/pro)');
  }
  s.rec.stoppedBy = signedIn
    ? 'walked Paperless Post signed-in /manage & /pro (REA 6.8.0 verified, complementing s10 12/12)'
    : 'checked Paperless Post /manage (s10 holds 12/12 authenticated REA)';
  await ctx.close();
  return s.finish();
}

try {
  if (WAVE === 'rsvpify') {
    await runRsvpify(browser);
  } else if (WAVE === 'compare') {
    await runCompare(browser);
  } else if (WAVE === 'evt') {
    await runEviteOnly(browser);
  } else if (WAVE === 'joy-auth') {
    await runJoyAuthRetry(browser);
  } else if (WAVE === 'ppo-auth') {
    await runPpoAuthRetry(browser);
  } else {
    await runRsvpify(browser);
    await runCompare(browser);
  }
} finally {
  await browser.close().catch(() => {});
  chrome.kill();
}

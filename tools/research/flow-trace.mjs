#!/usr/bin/env node
/**
 * flow-trace.mjs — follow a product workflow past the homepage and record, per step,
 *   actor → screen and action → browser request → result → visible state change → next screen.
 *
 * Passive by construction: it opens public pages in a dedicated loopback browser, follows the call-to-action a visitor
 * would press, and listens to the requests the page itself makes. It never signs in, never submits a form on a third
 * party, never replays or alters a request, and stops at the first sign-in wall (the wall is the recorded result).
 *
 * What is kept: method, sanitized first-party path, query parameter NAMES, status, resource type, top-level key NAMES
 * of first-party JSON answers and of request bodies, form field names, and counts. What is never kept: values, bodies,
 * cookies, tokens, identifiers, and any path segment that could name a customer or an event.
 *
 * REA is the inspection instrument (`rea inspect-web-page` on the driven tab); the evidence id is recorded per step.
 * No dependency: Node >= 24.22 (global fetch and WebSocket), a CDP browser on loopback, and the REA CLI.
 *
 *   REA_NODE=… REA_BIN=… CDP_HTTP=http://127.0.0.1:9222 \
 *     node tools/research/flow-trace.mjs --plan tools/research/flow-plan.json --out /abs/dir/outside/the/repo
 *
 * Rules it enforces (docs/build/competitor-workflows.md §2): robots.txt first, with an unreachable or 5xx/429 robots
 * file treated as "disallow" (RFC 9309 §2.3.1); at least 1.5 s between navigations on one origin; one tab at a time;
 * showcase, sample, preview and result pages are never followed because they can be a real customer's event.
 */
import { execFile } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1] ?? '']] : acc), []));
const CDP = process.env.CDP_HTTP ?? 'http://127.0.0.1:9222';
const { REA_NODE, REA_BIN } = process.env;
const SPACING_MS = 1600;
const SETTLE_MS = Number(args.settle ?? 2600);
const NAV_TIMEOUT_MS = 15000;

export const NEVER_FOLLOW = /(contoh|sample|example|showcase|hasil|preview|pratinjau|demo|portfolio|portofolio|galeri|gallery|testimon|blog|artikel)/i;
export const WALL = /(log-?in|sign-?in|sign-?up|signup|register|masuk|daftar|auth|account\/create|accounts?\b)/i;
const GENERIC_SEGMENT = /^[a-z]{1,16}$/;

/** First segment verbatim when it is a plain word; anything that can identify a record becomes a placeholder. */
export function sanitizePath(pathname) {
  const parts = pathname.split('/').filter(Boolean).slice(0, 6);
  const out = parts.map((seg, i) => {
    let s = seg;
    try { s = decodeURIComponent(seg); } catch { /* keep raw */ }
    if (/^\d+$/.test(s)) return ':n';
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(s) || /^[0-9a-f]{12,}$/i.test(s) || s.length > 28) return ':id';
    if (i === 0) return /^[A-Za-z][A-Za-z0-9._-]{0,27}$/.test(s) ? s : ':seg';
    if (GENERIC_SEGMENT.test(s) || /^(v\d+|api|graphql|[a-z]{1,12}\.(json|js|xml|txt))$/i.test(s)) return s;
    return ':slug';
  });
  return '/' + out.join('/');
}

export function paramNames(search) {
  return [...new Set([...new URLSearchParams(search).keys()])].filter((k) => /^[A-Za-z_][\w.-]{0,24}$/.test(k)).sort().slice(0, 8);
}

const keyNames = (text) => {
  try {
    const v = JSON.parse(text);
    const o = Array.isArray(v) ? v[0] : v;
    if (o && typeof o === 'object') return (Array.isArray(v) ? ['[]'] : []).concat(Object.keys(o).filter((k) => /^[A-Za-z_][\w.-]{0,30}$/.test(k)).slice(0, 14));
  } catch { /* not JSON */ }
  if (/^[\w.[\]%-]+=/.test(text)) return [...new URLSearchParams(text).keys()].filter((k) => /^[A-Za-z_][\w.[\]-]{0,30}$/.test(k)).slice(0, 14);
  return [];
};

/** RFC 9309: longest matching Allow/Disallow of the `*` group; unreachable or 5xx/429 means "do not fetch". */
export function robotsAllows(text, pathname) {
  let inStar = false; let seenAgent = false; const rules = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const [k, v] = [m[1].toLowerCase(), m[2].trim()];
    if (k === 'user-agent') { if (!seenAgent) inStar = false; seenAgent = true; if (v === '*') inStar = true; continue; }
    seenAgent = false;
    if (inStar && (k === 'allow' || k === 'disallow') && v) rules.push({ allow: k === 'allow', v });
  }
  let best = null;
  for (const r of rules) {
    const rx = new RegExp('^' + r.v.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
    if (rx.test(pathname) && (!best || r.v.length > best.v.length || (r.v.length === best.v.length && r.allow))) best = r;
  }
  return best ? best.allow : true;
}

const robotsCache = new Map();
async function robots(origin, pathname) {
  if (/^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(origin)) return { allowed: true, note: 'first-party fixture' };
  if (!robotsCache.has(origin)) {
    let entry;
    try {
      const res = await fetch(origin + '/robots.txt', { redirect: 'follow', signal: AbortSignal.timeout(10000), headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0 Safari/537.36' } });
      if (res.status >= 500 || res.status === 429) entry = { text: null, note: `robots.txt ${res.status}: treated as disallow` };
      else if (res.status >= 400) entry = { text: '', note: `robots.txt ${res.status}: no rules` };
      else entry = { text: await res.text(), note: 'robots.txt 200' };
    } catch (e) { entry = { text: null, note: `robots.txt unreachable (${e.name}): treated as disallow` }; }
    robotsCache.set(origin, entry);
  }
  const { text, note } = robotsCache.get(origin);
  if (text === null) return { allowed: false, note };
  return { allowed: robotsAllows(text, pathname), note };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const lastVisit = new Map();
async function spaced(origin) {
  const wait = (lastVisit.get(origin) ?? 0) + SPACING_MS - Date.now();
  if (wait > 0) await sleep(wait);
  lastVisit.set(origin, Date.now());
}

function cdpSession(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0; const pending = new Map(); const listeners = [];
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { const { resolve, reject } = pending.get(msg.id); pending.delete(msg.id); msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result); }
    else if (msg.method) for (const l of listeners) l(msg);
  });
  return {
    ready: new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', () => rej(new Error('cdp socket')), { once: true }); }),
    send: (method, params = {}) => new Promise((resolve, reject) => { const n = ++id; pending.set(n, { resolve, reject }); ws.send(JSON.stringify({ id: n, method, params })); setTimeout(() => pending.delete(n) && reject(new Error(`${method} timed out`)), 20000); }),
    on: (fn) => listeners.push(fn),
    close: () => ws.close(),
  };
}

function reaInspect(targetId) {
  if (!REA_NODE || !REA_BIN) return Promise.resolve({ ran: false, note: 'REA_NODE/REA_BIN not set' });
  return new Promise((resolve) => {
    execFile(REA_NODE, [REA_BIN, 'inspect-web-page', CDP, targetId, '--observation-ms', '500', '--json'], { maxBuffer: 64 * 1024 * 1024, timeout: 60000 }, (err, stdout) => {
      const evidence = /"(ev_[0-9a-f]{16})[0-9a-f]*"/.exec(stdout ?? '');
      resolve({ ran: true, exit: err ? (err.code ?? 1) : 0, evidence: evidence ? evidence[1] + '…' : null, bytes: (stdout ?? '').length });
    });
  });
}

const PAGE_FACTS = `(() => {
  const txt = (el) => (el.innerText || el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 60);
  const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4; };
  const forms = [...document.forms].slice(0, 6).map((f) => ({
    method: (f.getAttribute('method') || 'get').toLowerCase(),
    action: f.getAttribute('action') || '',
    fields: [...f.elements].filter((e) => e.name || e.type === 'password' || e.type === 'email').slice(0, 24).map((e) => (e.name || e.id || '?').slice(0, 30) + ':' + (e.type || e.tagName.toLowerCase())),
  }));
  const loose = [...document.querySelectorAll('input,select,textarea')].filter((e) => !e.form && vis(e)).slice(0, 24).map((e) => (e.name || e.id || e.getAttribute('aria-label') || e.placeholder || '?').slice(0, 30) + ':' + (e.type || e.tagName.toLowerCase()));
  const ctas = [...document.querySelectorAll('a[href],button,[role=button]')].filter(vis).map((el) => ({ t: txt(el), h: el.tagName === 'A' ? el.href : '' })).filter((c) => c.t && c.t.length < 40).slice(0, 400);
  return { title: document.title.slice(0, 80), h1: txt(document.querySelector('h1') || document.body).slice(0, 80), lang: document.documentElement.lang || '', forms, loose, ctas, password: !!document.querySelector('input[type=password]'), nodes: document.getElementsByTagName('*').length };
})()`;

async function traceFlow(flow) {
  const start = new URL(flow.start);
  const record = { id: flow.id, platform: flow.platform, actor: flow.actor, flow: flow.flow, origin: start.origin, tracedAt: new Date().toISOString(), steps: [], stoppedBy: null };
  const gate = await robots(start.origin, start.pathname);
  record.robots = gate.note;
  if (!gate.allowed) { record.stoppedBy = 'robots'; return record; }

  const tab = await (await fetch(`${CDP}/json/new?about:blank`, { method: 'PUT' })).json();
  const cdp = cdpSession(tab.webSocketDebuggerUrl);
  await cdp.ready;
  const reqs = new Map(); let loaded = false;
  cdp.on((m) => {
    const p = m.params;
    if (m.method === 'Network.requestWillBeSent') reqs.set(p.requestId, { method: p.request.method, url: p.request.url, type: p.type, body: p.request.postData ? keyNames(p.request.postData) : [], status: null });
    else if (m.method === 'Network.responseReceived' && reqs.has(p.requestId)) Object.assign(reqs.get(p.requestId), { status: p.response.status, mime: (p.response.mimeType || '').split(';')[0] });
    else if (m.method === 'Network.loadingFinished' && reqs.has(p.requestId)) reqs.get(p.requestId).done = true;
    else if (m.method === 'Page.loadEventFired') loaded = true;
  });
  await cdp.send('Network.enable'); await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });

  const settle = async () => { const t0 = Date.now(); while (!loaded && Date.now() - t0 < NAV_TIMEOUT_MS) await sleep(150); await sleep(SETTLE_MS); };
  const snapshot = async (action) => {
    const here = new URL((await cdp.send('Runtime.evaluate', { expression: 'location.href', returnByValue: true })).result.value);
    const facts = (await cdp.send('Runtime.evaluate', { expression: PAGE_FACTS, returnByValue: true })).result.value;
    const firstParty = (u) => u.hostname === here.hostname || u.hostname.endsWith('.' + here.hostname.split('.').slice(-2).join('.'));
    const calls = []; const third = new Set(); const byType = {};
    for (const [rid, r] of reqs) {
      let u; try { u = new URL(r.url); } catch { continue; }
      if (!/^https?:$/.test(u.protocol)) continue;
      byType[r.type] = (byType[r.type] ?? 0) + 1;
      if (!firstParty(u)) { third.add(u.hostname.split('.').slice(-2).join('.')); if (!['XHR', 'Fetch'].includes(r.type)) continue; }
      if (!['Document', 'XHR', 'Fetch', 'EventSource', 'WebSocket'].includes(r.type)) continue;
      const call = { method: r.method, host: firstParty(u) ? '(first-party)' : u.hostname, path: sanitizePath(u.pathname), params: paramNames(u.search), type: r.type, status: r.status, mime: r.mime ?? null };
      if (r.body.length) call.bodyFields = r.body;
      if (firstParty(u) && r.done && r.mime === 'application/json' && ['XHR', 'Fetch'].includes(r.type)) {
        try { const b = await cdp.send('Network.getResponseBody', { requestId: rid }); if (!b.base64Encoded && b.body.length < 400000) call.answerKeys = keyNames(b.body); } catch { /* evicted */ }
      }
      calls.push(call);
    }
    const dedup = [...new Map(calls.map((c) => [`${c.method} ${c.host}${c.path} ${c.status}`, c])).values()].slice(0, 40);
    const wall = facts.password || WALL.test(here.pathname);
    const screenPath = sanitizePath(here.pathname);
    // A page whose address names a record can carry a person's or an event's name in its title: keep neither.
    const recordPage = /:(slug|id|n|seg)/.test(screenPath) && !flow.firstParty;
    const step = {
      n: record.steps.length + 1, actor: flow.actor, action, screen: { path: screenPath, title: recordPage ? '(withheld: record-specific page)' : facts.title, heading: recordPage ? '(withheld)' : facts.h1, lang: facts.lang },
      requests: dedup, requestCounts: byType, thirdParties: [...third].sort().slice(0, 25),
      forms: facts.forms.map((f) => ({ method: f.method, action: f.action ? sanitizePath(new URL(f.action, here).pathname) : '(same page)', fields: f.fields })), looseFields: facts.loose,
      result: { document: dedup.find((c) => c.type === 'Document')?.status ?? null, signInWall: wall, domNodes: facts.nodes },
      rea: await reaInspect(tab.id),
    };
    record.steps.push(step);
    reqs.clear();
    return { here, facts, wall };
  };

  try {
    await spaced(start.origin); loaded = false;
    await cdp.send('Page.navigate', { url: flow.start }); await settle();
    let { here, facts, wall } = await snapshot('open ' + sanitizePath(start.pathname));
    for (const hop of flow.hops ?? []) {
      if (wall) { record.stoppedBy = 'sign-in wall'; break; }
      const rx = new RegExp(hop.match, 'i');
      const pick = facts.ctas.find((c) => {
        if (!rx.test(c.t) && !(c.h && rx.test(new URL(c.h).pathname))) return false;
        if (!c.h) return false;
        const u = new URL(c.h);
        return /^https?:$/.test(u.protocol) && u.hostname.split('.').slice(-2).join('.') === here.hostname.split('.').slice(-2).join('.') && u.pathname !== here.pathname && !NEVER_FOLLOW.test(u.pathname + ' ' + c.t);
      });
      if (!pick) { record.steps.push({ n: record.steps.length + 1, actor: flow.actor, action: `look for "${hop.label}"`, result: { found: false } }); record.stoppedBy = record.stoppedBy ?? `no "${hop.label}" control`; break; }
      const target = new URL(pick.h);
      const g = await robots(target.origin, target.pathname);
      if (!g.allowed) { record.steps.push({ n: record.steps.length + 1, actor: flow.actor, action: `press "${pick.t}"`, result: { blockedByRobots: sanitizePath(target.pathname) } }); record.stoppedBy = 'robots'; break; }
      await spaced(target.origin); loaded = false;
      await cdp.send('Page.navigate', { url: target.href, referrer: here.href }); await settle();
      ({ here, facts, wall } = await snapshot(`press "${pick.t}" (${hop.label})`));
    }
    if (wall && !record.stoppedBy) record.stoppedBy = 'sign-in wall';
    record.stoppedBy = record.stoppedBy ?? 'end of plan';
  } catch (e) {
    record.stoppedBy = `error: ${String(e.message).slice(0, 120)}`;
  } finally {
    cdp.close();
    await fetch(`${CDP}/json/close/${tab.id}`).catch(() => {});
  }
  return record;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (!args.plan || !args.out) { console.error('usage: flow-trace.mjs --plan <plan.json> --out <dir outside the repository> [--only id,id] [--settle ms]'); process.exit(2); }
  const only = args.only ? new Set(args.only.split(',')) : null;
  const plan = JSON.parse(readFileSync(args.plan, 'utf8')).flows.filter((f) => !only || only.has(f.id));
  mkdirSync(args.out, { recursive: true });
  const all = [];
  for (const flow of plan) {
    const t0 = Date.now();
    const rec = await traceFlow(flow);
    all.push(rec);
    writeFileSync(join(args.out, `${flow.id}.json`), JSON.stringify(rec, null, 1));
    console.log(`${flow.id} ${flow.platform} ${flow.flow}: ${rec.steps.length} step(s), stopped by ${rec.stoppedBy} (${Math.round((Date.now() - t0) / 1000)} s)`);
  }
  writeFileSync(join(args.out, '_summary.json'), JSON.stringify({ tool: 'flow-trace.mjs', tracedAt: new Date().toISOString(), flows: all }, null, 1));
}

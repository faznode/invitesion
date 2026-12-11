#!/usr/bin/env node
/**
 * fixture-flow.mjs — drive Invitesion's OWN preview through a workflow that crosses roles, and record per step
 *   actor → action → the requests the browser made → their answers → what changed on screen → the next screen or role.
 *
 * First-party only, by construction: every address must be loopback, and the preview must run in fixture mode
 * (fictional data, an in-memory database that is rebuilt on every dev start). This is the one place where a write may
 * be traced. Competitor sites are read by flow-trace.mjs, which never presses a form control.
 *
 * What is kept: the actor, the action in words, the sanitized path of each screen, and for each request its method,
 * sanitized path, status and kind (document, rsc, server-action, api). Values typed into a form are fictional and stay
 * in the plan; no cookie, token or body is kept. Numbers read from the screen (a count before and after) are kept,
 * because they are the state change the trace exists to show.
 *
 * No new dependency: the browser driver is the playwright-core that ships inside the pinned REA package, and REA
 * inspects the last screen of each flow (`rea inspect-web-page`), as flow-trace.mjs does for every step.
 *
 *   source /vercel/share/work/tools/env.sh
 *   "$REA_NODE" tools/research/fixture-flow.mjs --plan tools/research/fixture-flows.json --out "$INVITESION_PRIVATE_DIR/fixture-flows"
 *   "$REA_NODE" tools/research/fixture-flow.mjs --explore /dashboard --as host        # what a screen offers, to write a plan
 *   "$REA_NODE" tools/research/fixture-flow.mjs --plan … --out … --evidence docs/build/evidence/fixture-flows.json
 *
 * The address is `--base`, else the plan's `base`, else http://localhost:3000. Use `localhost`, not `127.0.0.1`: see
 * `resolveBase` below.
 *
 * Plan: { base?, flows: [{ id, title, stages, steps: [step…] }] }. A step is one of
 *   { actor, do: "goto", path }                          actor: visitor | guest | host | admin (a cookie per actor)
 *   { do: "click", target }                              target: { role, name } | { text } | { label } | { css }, optional nth
 *   { do: "fill", target, value } · { do: "select", target, value } · { do: "check", target } · { do: "press", key }
 *   { do: "read", as, target, pattern? }                 keeps the first capture of `pattern` (default: the first number);
 *                                                        of a form field it reads the value, and with `attr` that attribute
 *                                                        (a link's `href`). `{as}` in a later path is replaced by it
 *   { do: "expect", text } · { do: "expectPath", pattern } · { do: "wait", ms }
 * Every step may carry `note`, and `optional: true` when its absence is itself the finding.
 */
import { execFile } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => {
  if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]);
  return acc;
}, []));
const { REA_NODE, REA_BIN, CHROME_PATH } = process.env;
const LOOPBACK = /^http:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/;
const ROLE_COOKIE = 'ivs-fixture-role';
const ROLE_OF = { host: 'customer', admin: 'admin', visitor: null, guest: null };
const SETTLE_MS = Number(args.settle ?? 900);
const STEP_TIMEOUT_MS = Number(args.timeout ?? 15000);
const DEBUG_PORT = Number(args['debug-port'] ?? 9333);

/**
 * The address the flows run against: `--base`, else the plan's own `base`, else the preview's. The host name is
 * `localhost` on purpose (AR-84, fifty-fourth session). A Next 16 dev server refuses its dev resources (`/_next/hmr`)
 * to a page opened by IP address unless `allowedDevOrigins` names it; such a page never hydrates, so a plain form post
 * still works while a press on a client control changes nothing. That is how FX-02 stopped at its fourth step on
 * `127.0.0.1` and runs whole on `localhost`.
 */
export const DEFAULT_BASE = 'http://localhost:3000';
export function resolveBase(fromArgs, fromPlan) {
  const chosen = typeof fromArgs === 'string' ? fromArgs : typeof fromPlan === 'string' ? fromPlan : DEFAULT_BASE;
  return chosen.replace(/\/$/, '');
}
/** True for a loopback address a Next dev server serves its dev resources to without `allowedDevOrigins`. */
export function hydratesInDev(base) {
  return new URL(base).hostname === 'localhost';
}

/** Numbers become `:n`; the fixture's slugs are fictional and stay readable; anything long or opaque becomes `:id`. */
export function sanitizePath(pathname) {
  return '/' + pathname.split('/').filter(Boolean).slice(0, 8).map((seg) => {
    let s = seg;
    try { s = decodeURIComponent(seg); } catch { /* keep raw */ }
    if (/^\d+$/.test(s)) return ':n';
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(s) || /^[0-9a-f]{16,}$/i.test(s) || s.length > 40) return ':id';
    return s;
  }).join('/');
}

/** Field names of a request body; never a value. Server-action internals (`$ACTION_…`, numeric prefixes) are dropped. */
export function bodyFieldNames(postData, contentType = '') {
  if (!postData) return [];
  const names = new Set();
  if (contentType.includes('multipart/form-data')) {
    for (const m of postData.matchAll(/name="([^"]+)"/g)) names.add(m[1]);
  } else if (contentType.includes('application/json') || /^[[{]/.test(postData.trim())) {
    try {
      const value = JSON.parse(postData);
      const first = Array.isArray(value) ? value[0] : value;
      if (first && typeof first === 'object' && !Array.isArray(first)) for (const key of Object.keys(first)) names.add(key);
    } catch { /* not JSON */ }
  } else if (/^[\w.[\]%$-]+=/.test(postData)) {
    for (const key of new URLSearchParams(postData).keys()) names.add(key);
  }
  return [...names].map((n) => n.replace(/^\d+_/, '')).filter((n) => n && !n.startsWith('$ACTION') && /^[\w.[\]-]{1,40}$/.test(n)).slice(0, 20);
}

function classify(request) {
  const headers = request.headers();
  const url = new URL(request.url());
  if (headers['next-action']) return 'server-action';
  if (request.resourceType() === 'document') return 'document';
  if (headers.rsc || url.searchParams.has('_rsc')) return 'rsc';
  if (url.pathname.startsWith('/api/')) return 'api';
  if (['fetch', 'xhr'].includes(request.resourceType())) return 'fetch';
  return null;
}

function locate(page, target) {
  let locator;
  if (target.role) locator = page.getByRole(target.role, target.name === undefined ? {} : { name: new RegExp(target.name, 'i') });
  else if (target.label) locator = page.getByLabel(new RegExp(target.label, 'i'));
  else if (target.placeholder) locator = page.getByPlaceholder(new RegExp(target.placeholder, 'i'));
  else if (target.text) locator = page.getByText(new RegExp(target.text, 'i'));
  else if (target.css) locator = page.locator(target.css);
  else throw new Error('a target needs role, label, placeholder, text or css');
  return target.nth === undefined ? locator.first() : locator.nth(target.nth);
}

const describe = (target) => (target.role ? `${target.role} "${target.name ?? ''}"` : target.label ? `field "${target.label}"` : target.placeholder ? `field "${target.placeholder}"` : target.text ? `"${target.text}"` : target.css);

function reaInspect(endpoint, pageUrl) {
  if (!REA_NODE || !REA_BIN) return Promise.resolve({ ran: false, note: 'REA_NODE/REA_BIN not set' });
  const run = (argv) => new Promise((resolve) => execFile(REA_NODE, [REA_BIN, ...argv, '--json'], { maxBuffer: 64 * 1024 * 1024, timeout: 60000 }, (err, stdout) => resolve({ exit: err ? (err.code ?? 1) : 0, stdout: stdout ?? '' })));
  return (async () => {
    const targets = await (await fetch(`${endpoint}/json/list`)).json().catch(() => []);
    const tab = targets.find((t) => t.type === 'page' && t.url === pageUrl) ?? targets.find((t) => t.type === 'page');
    if (!tab) return { ran: false, note: 'no page target' };
    const inspected = await run(['inspect-web-page', endpoint, tab.id, '--observation-ms', '500']);
    const evidence = /"(ev_[0-9a-f]{16})[0-9a-f]*"/.exec(inspected.stdout);
    return { ran: true, exit: inspected.exit, evidence: evidence ? `${evidence[1]}…` : null };
  })();
}

const FACTS = `(() => {
  const txt = (el) => (el.innerText || el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 70);
  const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 3 && r.height > 3; };
  const label = (el) => (el.labels && el.labels[0] ? txt(el.labels[0]) : el.getAttribute('aria-label') || el.placeholder || el.name || el.id || '?').slice(0, 50);
  return {
    title: document.title.slice(0, 90),
    headings: [...document.querySelectorAll('h1,h2,h3')].filter(vis).map((h) => h.tagName.toLowerCase() + ': ' + txt(h)).slice(0, 30),
    links: [...document.querySelectorAll('a[href]')].filter(vis).map((a) => txt(a) + ' → ' + new URL(a.href).pathname).filter((l) => !l.startsWith(' →')).slice(0, 80),
    buttons: [...document.querySelectorAll('button,[role=button],input[type=submit]')].filter(vis).map((b) => (txt(b) || b.getAttribute('aria-label') || b.value || '?') + (b.disabled ? ' (disabled)' : '')).slice(0, 60),
    fields: [...document.querySelectorAll('input,select,textarea')].filter((e) => e.type !== 'hidden' && vis(e)).map((e) => label(e) + ' : ' + (e.type || e.tagName.toLowerCase()) + (e.name ? ' [' + e.name + ']' : '')).slice(0, 60),
    forms: document.forms.length,
  };
})()`;

async function main() {
  if (!args.explore && (typeof args.plan !== 'string' || typeof args.out !== 'string')) { console.error('usage: fixture-flow.mjs --plan <plan.json> --out <dir outside the repository> [--base <address>] [--only id,id] [--evidence <file>] | --explore <path> [--as host|admin|visitor]'); process.exit(2); }
  const plan = args.explore ? null : JSON.parse(readFileSync(args.plan, 'utf8'));
  const base = resolveBase(args.base, plan?.base);
  if (!LOOPBACK.test(base)) { console.error(`fixture-flow: ${base} is not loopback; this tool traces the local preview only`); process.exit(2); }
  if (!hydratesInDev(base)) console.error(`fixture-flow: warning: ${base} is not localhost. A Next dev server blocks its dev resources for it, the page does not hydrate, and a press on a client control changes nothing (AR-84).`);
  if (!REA_BIN) { console.error('fixture-flow: REA_BIN is not set (source /vercel/share/work/tools/env.sh)'); process.exit(2); }
  const { chromium } = await import(pathToFileURL(join(dirname(REA_BIN), '..', '..', 'playwright-core', 'index.mjs')).href);
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--disable-dev-shm-usage', '--disable-gpu', `--remote-debugging-port=${DEBUG_PORT}`] });
  const endpoint = `http://127.0.0.1:${DEBUG_PORT}`;
  const contexts = new Map();
  const pageFor = async (actor) => {
    if (!(actor in ROLE_OF)) throw new Error(`unknown actor "${actor}"`);
    if (!contexts.has(actor)) {
      const locale = String(args.locale ?? 'en-US');
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale, timezoneId: 'Asia/Jakarta' });
      if (ROLE_OF[actor]) await context.addCookies([{ name: ROLE_COOKIE, value: ROLE_OF[actor], url: base }]);
      const page = await context.newPage();
      page.setDefaultTimeout(STEP_TIMEOUT_MS);
      const seen = [];
      page.on('requestfinished', async (request) => {
        const kind = classify(request);
        const url = new URL(request.url());
        if (!kind || url.origin !== new URL(base).origin) return;
        const response = await request.response().catch(() => null);
        const entry = { method: request.method(), path: sanitizePath(url.pathname), status: response?.status() ?? null, kind };
        if (request.method() !== 'GET') {
          const fields = bodyFieldNames(request.postData(), request.headers()['content-type'] ?? '');
          if (fields.length) entry.bodyFields = fields;
        }
        seen.push(entry);
      });
      contexts.set(actor, { context, page, seen });
    }
    return contexts.get(actor);
  };

  if (args.explore) {
    const { page, seen } = await pageFor(String(args.as ?? 'visitor'));
    const response = await page.goto(base + args.explore, { waitUntil: 'load' });
    await page.waitForTimeout(SETTLE_MS);
    console.log(JSON.stringify({ path: sanitizePath(new URL(page.url()).pathname), status: response?.status() ?? null, ...(await page.evaluate(FACTS)), requests: seen.filter((r) => r.kind !== 'rsc') }, null, 1));
    await browser.close();
    return;
  }

  const only = args.only ? new Set(String(args.only).split(',')) : null;
  mkdirSync(args.out, { recursive: true });
  const records = [];

  for (const flow of plan.flows.filter((f) => !only || only.has(f.id))) {
    const record = { id: flow.id, title: flow.title, stages: flow.stages, tracedAt: new Date().toISOString(), steps: [], observed: {}, stoppedBy: null };
    let actor = 'visitor';
    for (const [index, step] of flow.steps.entries()) {
      actor = step.actor ?? actor;
      const { page, seen } = await pageFor(actor);
      seen.length = 0;
      const entry = { n: index + 1, actor, action: '', ok: true };
      if (step.note) entry.note = step.note;
      try {
        if (step.do === 'goto') {
          entry.action = `open ${sanitizePath(step.path.split('?')[0])}`;
          const response = await page.goto(base + step.path.replace(/\{(\w+)\}/g, (_, name) => record.observed[name] ?? ''), { waitUntil: 'load' });
          entry.document = response?.status() ?? null;
        } else if (step.do === 'click') {
          entry.action = `press ${describe(step.target)}`;
          await locate(page, step.target).click();
        } else if (step.do === 'fill') {
          entry.action = `type into ${describe(step.target)}`;
          await locate(page, step.target).fill(step.value);
        } else if (step.do === 'select') {
          entry.action = `choose "${step.value}" in ${describe(step.target)}`;
          await locate(page, step.target).selectOption(step.value);
        } else if (step.do === 'check') {
          entry.action = `tick ${describe(step.target)}`;
          await locate(page, step.target).check();
        } else if (step.do === 'press') {
          entry.action = `press the ${step.key} key`;
          await page.keyboard.press(step.key);
        } else if (step.do === 'read') {
          entry.action = `read ${step.as} from ${describe(step.target)}`;
          // A form field shows its value and has no inner text: a link the host copies sits in a read-only field.
          // `attr` reads an attribute instead: the address a link leads to is its href, not its label.
          const shown = await locate(page, step.target).evaluate(
            (el, attr) => (attr ? el.getAttribute(attr) : typeof el.value === 'string' && el.value ? el.value : el.innerText),
            step.attr ?? null,
          );
          const text = String(shown ?? '').replace(/\s+/g, ' ').trim();
          const match = new RegExp(step.pattern ?? '(\\d+)').exec(text);
          record.observed[step.as] = match ? match[1] ?? match[0] : null;
          entry.read = { [step.as]: record.observed[step.as] };
          if (!match) throw new Error(`"${step.as}" not found on screen`);
        } else if (step.do === 'expect') {
          entry.action = `expect "${step.text}" on screen`;
          await page.getByText(new RegExp(step.text, 'i')).first().waitFor({ state: 'visible' });
        } else if (step.do === 'expectPath') {
          entry.action = `expect the address to match ${step.pattern}`;
          await page.waitForURL((url) => new RegExp(step.pattern).test(url.pathname));
        } else if (step.do === 'wait') {
          entry.action = `wait ${step.ms} ms`;
          await page.waitForTimeout(step.ms);
        } else {
          throw new Error(`unknown step "${step.do}"`);
        }
        if (['goto', 'click', 'press', 'select', 'check'].includes(step.do)) {
          await page.waitForLoadState('load').catch(() => {});
          await page.waitForTimeout(SETTLE_MS);
        }
      } catch (error) {
        entry.ok = false;
        entry.problem = String(error.message).split('\n')[0].slice(0, 160);
      }
      entry.screen = { path: sanitizePath(new URL(page.url()).pathname), title: (await page.title().catch(() => '')).slice(0, 90) };
      const requests = seen.filter((r) => r.kind !== 'rsc');
      const rsc = seen.length - requests.length;
      if (requests.length) entry.requests = [...new Map(requests.map((r) => [`${r.method} ${r.path} ${r.status} ${r.kind}`, r])).values()].slice(0, 12);
      if (rsc) entry.rscRefreshes = rsc;
      record.steps.push(entry);
      if (!entry.ok && !step.optional) { record.stoppedBy = `step ${entry.n}: ${entry.problem}`; break; }
    }
    record.stoppedBy = record.stoppedBy ?? 'end of plan';
    const last = contexts.get(actor)?.page;
    record.rea = last ? await reaInspect(endpoint, last.url()).catch((error) => ({ ran: false, note: String(error.message).slice(0, 120) })) : { ran: false };
    records.push(record);
    writeFileSync(join(args.out, `${flow.id}.json`), JSON.stringify(record, null, 1));
    console.log(`${flow.id} ${flow.title}: ${record.steps.filter((s) => s.ok).length}/${record.steps.length} steps, stopped by ${record.stoppedBy}; observed ${JSON.stringify(record.observed)}`);
  }
  await browser.close();

  const summary = { tool: 'fixture-flow.mjs', target: 'own preview, fixture mode, fictional data', tracedAt: new Date().toISOString(), flows: records };
  writeFileSync(join(args.out, '_summary.json'), JSON.stringify(summary, null, 1));
  if (typeof args.evidence === 'string') writeFileSync(args.evidence, `${JSON.stringify(summary, null, 1)}\n`);
  if (records.some((r) => r.stoppedBy !== 'end of plan')) process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => { console.error(error); process.exit(1); });
}

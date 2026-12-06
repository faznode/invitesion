#!/usr/bin/env node
/**
 * flow-evidence.mjs — reduce the tracer's per-flow files to the summary that may enter the repository.
 *
 * flow-trace.mjs writes one file per flow OUTSIDE the repository. This tool keeps, per flow, what
 * docs/build/evidence/ holds: no competitor copy (page titles, headings, labels of pressed controls), no third-party
 * paths or bodies, no empty fields. A flow already present in the evidence file is left exactly as it is unless
 * --replace is given, so a later export never rewrites an earlier record.
 *
 *   node tools/research/flow-evidence.mjs --from /abs/tracer/out --plan tools/research/flow-plan.json \
 *     --out docs/build/evidence/flow-traces-2026-12-05.json            # add the flows that are missing
 *   … --check     # exit 1 when a kept flow differs from what this tool writes from the tracer's file
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const NOT_KEPT = '(not kept: competitor copy)';
const OWN_PLATFORM = /own fixture/i;

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => {
    if (!a.startsWith('--')) return acc;
    const next = all[i + 1];
    return [...acc, [a.slice(2), next === undefined || next.startsWith('--') ? true : next]];
  }, []),
);

const filled = (v) => v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0);

// A third party is recorded as a contact only: who was called, how, and whether it answered.
function request(r) {
  if (r.host !== '(first-party)') return { method: r.method, host: r.host, type: r.type, status: r.status ?? null };
  const out = { method: r.method, host: r.host };
  for (const key of ['path', 'params', 'type', 'status', 'mime', 'bodyFields', 'answerKeys']) if (filled(r[key])) out[key] = r[key];
  return out;
}

// A pressed control's label is the competitor's wording, and on a catalog it names a design. Only the role is kept.
// The first eleven records were exported by hand before this rule was uniform: some keep a navigation label and some
// say "a catalog card". Both forms reduce to the same sentence here, so --check compares what the rule would keep.
const PRESSED = /^press (?:".*"|a catalog card|a control) \(([^)]+)\)$/s;
function action(text, own) {
  if (own) return text;
  const pressed = PRESSED.exec(text);
  return pressed ? `press a control (${pressed[1]})` : text;
}
const sameRule = (flow) => ({ ...flow, steps: flow.steps.map((s) => ({ ...s, action: action(s.action, OWN_PLATFORM.test(flow.platform ?? '')) })) });

function step(s, own) {
  const out = { n: s.n, actor: s.actor, action: action(s.action, own) };
  if (s.screen) out.screen = own ? s.screen : { ...s.screen, title: NOT_KEPT, heading: NOT_KEPT };
  for (const key of ['requestCounts', 'thirdParties', 'forms', 'looseFields']) if (key in s) out[key] = s[key];
  if (s.requests) out.requests = s.requests.map(request);
  if ('result' in s) out.result = s.result;
  if (s.rea) out.rea = { exit: s.rea.exit, evidence: s.rea.evidence };
  const order = ['n', 'actor', 'action', 'screen', 'requests', 'requestCounts', 'thirdParties', 'forms', 'looseFields', 'result', 'rea'];
  return Object.fromEntries(order.filter((key) => key in out).map((key) => [key, out[key]]));
}

export function summarize(flow) {
  const own = OWN_PLATFORM.test(flow.platform ?? '');
  return {
    id: flow.id,
    platform: flow.platform,
    actor: flow.actor,
    flow: flow.flow,
    tracedAt: flow.tracedAt,
    robots: flow.robots,
    stoppedBy: flow.stoppedBy,
    steps: (flow.steps ?? []).map((s) => step(s, own)),
  };
}

const canonical = (value) =>
  JSON.stringify(value, (_key, v) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v,
  );

if (import.meta.url === `file://${process.argv[1]}`) {
  if (!args.from || !args.plan || !args.out) {
    console.error('usage: flow-evidence.mjs --from <tracer out dir> --plan <plan.json> --out <evidence.json> [--check] [--replace]');
    process.exit(2);
  }
  const plan = JSON.parse(readFileSync(args.plan, 'utf8'));
  const evidence = JSON.parse(readFileSync(args.out, 'utf8'));
  const kept = new Map(evidence.flows.map((flow) => [flow.id, flow]));
  const flows = [];
  const report = { kept: 0, added: [], replaced: [], differs: [], missing: [] };

  for (const planned of plan.flows) {
    const file = join(args.from, `${planned.id}.json`);
    const fresh = existsSync(file) ? summarize(JSON.parse(readFileSync(file, 'utf8'))) : null;
    const old = kept.get(planned.id);
    if (!fresh && !old) {
      report.missing.push(planned.id);
      continue;
    }
    if (old && fresh && canonical(sameRule(old)) !== canonical(fresh)) report.differs.push(planned.id);
    if (old && !(args.replace && fresh)) {
      flows.push(old);
      report.kept += 1;
    } else {
      flows.push(fresh);
      (old ? report.replaced : report.added).push(planned.id);
    }
  }

  console.log(
    `flow-evidence: ${flows.length} of ${plan.flows.length} planned flows; kept ${report.kept}, added ${report.added.length}` +
      `${report.added.length ? ` (${report.added.join(' ')})` : ''}, replaced ${report.replaced.length}, ` +
      `kept-but-different ${report.differs.length}${report.differs.length ? ` (${report.differs.join(' ')})` : ''}, ` +
      `no tracer file ${report.missing.length}${report.missing.length ? ` (${report.missing.join(' ')})` : ''}`,
  );
  if (args.check) process.exit(report.differs.length ? 1 : 0);
  writeFileSync(args.out, `${JSON.stringify({ ...evidence, flows }, null, 1)}\n`);
}

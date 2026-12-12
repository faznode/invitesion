#!/usr/bin/env node
// LK-41: check the current checkout even after the owner retires the historical research job.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const probes = new Map([
  ['invitation-research/_private', 'invitation-research/_private/probe.txt'],
  ['.env', '.env'], ['.env*.local', '.env.development.local'], ['*.pem', 'probe.pem'],
  ['/.clerk/', '.clerk/probe'], ['/storage/', 'storage/uploads/probe'],
  ['/invitation-research/_handoff/briefs/', 'invitation-research/_handoff/briefs/probe'],
  ['/invitation-research/_handoff/logs/', 'invitation-research/_handoff/logs/probe'],
]);

export function checkHandoff(rules, tracked, ignored) {
  const lines = new Set(rules.split(/\r?\n/));
  for (const [rule, path] of probes) {
    if (!lines.has(rule) || !ignored.has(path)) throw new Error(`Missing or ineffective repository rule: ${rule}`);
  }
  const privatePaths = tracked.filter((name) =>
    /(^|\/)(?:_private(?:\/|$)|\.env(?!\.example$)(?:\.[^/]+)?$|[^/]+\.env$|[^/]*\.pem$)/i.test(name) ||
    /^(?:\.clerk|storage|invitation-research\/_handoff\/(?:briefs|logs))(?:\/|$)/.test(name));
  if (privatePaths.length) throw new Error(`${privatePaths.length} private path(s) in the checkout or index. Review locally; do not transfer.`);
}

function main() {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  process.chdir(git('rev-parse', '--show-toplevel').trim());
  const rules = readFileSync('.gitignore', 'utf8');
  if (rules !== git('show', 'HEAD:.gitignore') || rules !== git('show', ':.gitignore')) {
    throw new Error('The working, staged and committed ignore files must agree. Review the change before transfer.');
  }
  // A workspace snapshot can also include untracked, non-ignored files before a manual stage.
  const tracked = new Set([
    ...git('ls-files', '-z', '--cached', '--others', '--exclude-standard').split('\0'),
    ...git('ls-tree', '-r', '-z', '--name-only', 'HEAD').split('\0'),
  ]);
  const ignored = new Set();
  const matches = git('check-ignore', '-v', '--no-index', '--', ...probes.values());
  for (const line of matches.split('\n')) {
    const match = /^\.gitignore:\d+:([^!].*)\t(.+)$/.exec(line);
    if (match) ignored.add(match[2]);
  }
  checkHandoff(rules, [...tracked], ignored);
  console.log(`Handoff paths: ${probes.size} active rules; HEAD, index and non-ignored untracked paths checked. History and owner approval are separate.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) {
    console.error('Handoff blocked:', error.message);
    process.exitCode = 1;
  }
}

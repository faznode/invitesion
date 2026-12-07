#!/usr/bin/env node
/**
 * check-docs-links.mjs — the build guide must resolve on its own (docs/build/phases.md, step A.6).
 *
 * Fails (exit 1) when:
 *   1. a relative markdown link in the maintained entry points does not exist on disk, or
 *   2. a maintained build document cites, in backticks, a repository path that does not exist.
 *
 * A path under `invitation-research/` is the research archive: it may be absent after the owner removes that folder,
 * so it is counted and reported, never an error. A cited path that is itself said to be new or planned is a build
 * step's output and is skipped: the word must stand in the path's own table cell, or in its own sentence outside a
 * table (step A.9). A table row is one line, so a word anywhere on the line used to exempt every path the row cited.
 *
 *   node scripts/check-docs-links.mjs            # from the repository root
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';

const ROOT = process.cwd();
const ENTRY_POINTS = ['README.md', 'AGENTS.md', 'docs/INDEX.md'];
const BUILD_DIR = 'docs/build';
const ARCHIVE = 'invitation-research/';
const REPO_PREFIX = /^(docs|scripts|lib|app|services|contracts|tools|tests|components|templates|public)\//;
// A cell or sentence that says a file is new, planned, missing or absent cites a path that is not expected on disk.
const PLANNED = /\b(new|planned|proposed|add|adds|added by|moves to|create|generated|missing|absent)\b/i;
const NOT_A_PATH = /[*<>{}|…$\s]|\.\.\.|^https?:/;

/**
 * The part of a line a planned-word must share with the path cited at `index`: the path's table cell in a table row,
 * its sentence anywhere else. A pipe or a full stop inside a code span ends nothing.
 */
const scopeOf = (line, index) => {
  const table = /^\s*\|/.test(line);
  const cuts = [];
  let code = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '`') { code = !code; continue; }
    if (code) continue;
    const ends = table ? ch === '|' && line[i - 1] !== '\\' : /[.!?]/.test(ch) && (i + 1 === line.length || /\s/.test(line[i + 1]));
    if (ends) cuts.push(i);
  }
  const start = (cuts.filter((cut) => cut < index).pop() ?? -1) + 1;
  const end = cuts.find((cut) => cut > index) ?? line.length;
  return line.slice(start, end);
};

const walk = (dir) => readdirSync(join(ROOT, dir)).flatMap((name) => {
  const rel = join(dir, name);
  return statSync(join(ROOT, rel)).isDirectory() ? walk(rel) : rel.endsWith('.md') ? [rel] : [];
});

const maintained = existsSync(join(ROOT, BUILD_DIR)) ? walk(BUILD_DIR) : [];
const topLevelBuildDocs = new Set(maintained.filter((f) => dirname(f) === BUILD_DIR));
const files = [...ENTRY_POINTS.filter((f) => existsSync(join(ROOT, f))), ...maintained];

const docsByName = new Map();
for (const doc of existsSync(join(ROOT, 'docs')) ? walk('docs') : []) {
  const name = doc.split('/').pop();
  docsByName.set(name, [...(docsByName.get(name) ?? []), doc]);
}

const missing = [];
let links = 0; let cited = 0; let archive = 0;

for (const file of files) {
  const lines = readFileSync(join(ROOT, file), 'utf8').split('\n');
  let fenced = false;
  lines.forEach((line, i) => {
    if (/^\s*```/.test(line)) { fenced = !fenced; return; }
    if (fenced) return;

    for (const m of line.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = m[1].split('#')[0];
      if (!target || /^(https?:|mailto:|#)/.test(m[1])) continue;
      links += 1;
      const resolved = normalize(join(dirname(file), target));
      if (resolved.startsWith(ARCHIVE)) { archive += 1; continue; }
      if (!existsSync(join(ROOT, resolved))) missing.push(`${file}:${i + 1}  link → ${target}`);
    }

    if (!topLevelBuildDocs.has(file)) return;
    for (const m of line.matchAll(/`([^`]+)`/g)) {
      const token = m[1].replace(/[.,;:]+$/, '').split(/[#§]/)[0].trim();
      if (!token || NOT_A_PATH.test(token)) continue;
      let resolved = null;
      if (REPO_PREFIX.test(token) || token.startsWith(ARCHIVE)) resolved = normalize(token);
      else if (/^(\.\.?\/)?[\w./\-[\]()]+\.md$/.test(token) && !token.includes('(')) resolved = normalize(join(dirname(file), token));
      if (!resolved) continue;
      cited += 1;
      if (resolved.startsWith(ARCHIVE)) { archive += 1; continue; }
      // A module is cited without its extension; a document by its bare name wherever it lives in the maintained tree.
      const candidates = [resolved, `${resolved}.ts`, `${resolved}.tsx`, ...(token.includes('/') ? [] : [token, ...(docsByName.get(token) ?? [])])];
      if (candidates.some((c) => existsSync(join(ROOT, c)))) continue;
      // Only prose says that a file is planned: a path named `…/new/…` or a command with `add` in it says nothing.
      if (PLANNED.test(scopeOf(line, m.index).replace(/`[^`]*`/g, ' '))) continue;
      missing.push(`${file}:${i + 1}  cited path → ${token}`);
    }
  });
}

console.log(`check-docs-links: ${files.length} files, ${links} relative links, ${cited} cited paths, ${archive} research-archive references (not required), ${missing.length} unresolved`);
if (missing.length) {
  for (const row of missing) console.error('  ' + row);
  process.exit(1);
}

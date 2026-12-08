#!/usr/bin/env node
/**
 * translate-lines.mjs: the worklist of step B.17 (ADR-O25), and a guarded way to apply a translation to it.
 *
 * The English-only check counts flagged lines; this tool shows them and writes their translation back. It translates
 * nothing itself: the engineer reads each line and writes the English.
 *
 *   node scripts/dev/translate-lines.mjs --list FILE...            the flagged lines of the files, numbered
 *   node scripts/dev/translate-lines.mjs --list --listed PREFIX... the same for every recorded file under a prefix
 *   node scripts/dev/translate-lines.mjs --apply < edits.txt       write a translation back
 *
 * The format of `--apply`, one edit a line:
 *   ## path/of/file.tsx
 *   40| Earlier text ==> Not opened yet
 *   41| , id: 'Other' ==>
 *   7-12|-
 * The text before `==>` must stand on line 40 of that file; every occurrence on that line is replaced, by nothing when
 * nothing follows `==>`. `7-12|-` removes lines 7 to 12. An edit that does not match is refused and named, and the run
 * exits 1 after writing the edits that did match. Every number is a line number of the file as it stood before the
 * run: removals happen last. `--list` shortens a line longer than 360 characters to its quoted and JSX texts that
 * carry a flagged word.
 *
 * After a run: `pnpm typecheck`, `pnpm test`, then `node scripts/check-english-only.mjs --write`.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { flaggedWords } from '../check-english-only.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const LONG = 360;
const SEPARATOR = ' ==> ';

function segmentsOf(line) {
  const found = [];
  const patterns = [/'((?:[^'\\]|\\.)*)'/g, /"((?:[^"\\]|\\.)*)"/g, /`((?:[^`\\]|\\.)*)`/g, />([^<>{}]+)</g];
  for (const pattern of patterns) {
    for (const match of line.matchAll(pattern)) {
      const text = match[1].trim();
      if (text && flaggedWords(text).length > 0 && !found.includes(text)) found.push(text);
    }
  }
  return found;
}

function list(files) {
  let lines = 0;
  for (const file of files) {
    const rows = [];
    readFileSync(resolve(ROOT, file), 'utf8').split('\n').forEach((line, index) => {
      if (flaggedWords(line).length === 0) return;
      const text = line.trim();
      if (text.length <= LONG) { rows.push(`${index + 1}| ${text}`); return; }
      const segments = segmentsOf(line);
      if (segments.length === 0) rows.push(`${index + 1}| ${text.slice(0, LONG)} …`);
      for (const segment of segments) rows.push(`${index + 1}~ ${segment}`);
    });
    if (rows.length === 0) continue;
    lines += rows.length;
    console.log(`## ${file}`);
    for (const row of rows) console.log(row);
  }
  console.log(`# ${lines} rows.`);
  return 0;
}

function apply(input) {
  const edits = new Map();
  let file = null;
  const refused = [];
  for (const raw of input.split('\n')) {
    if (raw.startsWith('## ')) { file = raw.slice(3).trim(); if (!edits.has(file)) edits.set(file, []); continue; }
    if (!file) continue;
    const removal = /^(\d+)(?:-(\d+))?\|-\s*$/.exec(raw);
    if (removal) {
      const last = Number(removal[2] ?? removal[1]);
      for (let line = Number(removal[1]); line <= last; line += 1) edits.get(file).push({ line, remove: true });
      continue;
    }
    const match = /^(\d+)[|~] (.*)$/.exec(raw);
    if (!match) continue;
    const at = match[2].indexOf(SEPARATOR.trimEnd());
    if (at < 0) { refused.push(`${file}:${match[1]}: no "${SEPARATOR.trim()}"`); continue; }
    edits.get(file).push({ line: Number(match[1]), from: match[2].slice(0, at), to: match[2].slice(at + SEPARATOR.trimEnd().length).replace(/^ /, '') });
  }
  let applied = 0;
  for (const [name, fileEdits] of edits) {
    const path = resolve(ROOT, name);
    let lines = readFileSync(path, 'utf8').split('\n');
    const removed = new Set();
    for (const edit of fileEdits) {
      const current = lines[edit.line - 1];
      if (current === undefined) { refused.push(`${name}:${edit.line}: no such line`); continue; }
      if (edit.remove) { removed.add(edit.line - 1); applied += 1; continue; }
      if (!current.includes(edit.from)) { refused.push(`${name}:${edit.line}: not on the line: ${edit.from}`); continue; }
      lines[edit.line - 1] = current.split(edit.from).join(edit.to);
      applied += 1;
    }
    lines = lines.filter((_, index) => !removed.has(index));
    writeFileSync(path, lines.join('\n'));
    const left = lines.filter((line) => flaggedWords(line).length > 0).length;
    console.log(`${String(fileEdits.length).padStart(4)} edits, ${left} flagged lines left  ${name}`);
  }
  for (const line of refused) console.log(`REFUSED ${line}`);
  console.log(`applied ${applied}; refused ${refused.length}.`);
  return refused.length > 0 ? 1 : 0;
}

function listedUnder(prefixes) {
  const baseline = JSON.parse(readFileSync(resolve(ROOT, 'scripts/english-only-baseline.json'), 'utf8'));
  return Object.keys(baseline.files).filter((name) => prefixes.some((prefix) => name.startsWith(prefix)));
}

const args = process.argv.slice(2);
const names = args.filter((arg) => !arg.startsWith('--'));
if (args.includes('--apply')) process.exitCode = apply(readFileSync(0, 'utf8'));
else if (args.includes('--list')) process.exitCode = list(args.includes('--listed') ? listedUnder(names) : names);
else { console.error('usage: translate-lines.mjs --list FILE... | --list --listed PREFIX... | --apply < edits.txt'); process.exitCode = 2; }

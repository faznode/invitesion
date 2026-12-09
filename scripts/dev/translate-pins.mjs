#!/usr/bin/env node
/**
 * translate-pins.mjs: carry a translation of the working tree into the tests that pin the earlier text (B.17).
 *
 * A test of this repository often quotes the text a screen shows. When the screen is translated, the quote must follow.
 * This tool reads `git diff` of the given source folders, pairs each earlier text with the text that replaced it on
 * the same line, and rewrites those quotes in the given test files: as written, as HTML shows them (`&amp;`), and as a
 * regular expression escapes them (`\.`). A quote that is only a part of an earlier text becomes the whole new text.
 *
 *   node scripts/dev/translate-pins.mjs --from app components -- tests/a.test.ts tests/b.test.ts
 *   node scripts/dev/translate-pins.mjs --dry --from app -- tests/a.test.ts
 *
 * It rewrites nothing it cannot pair, so run `pnpm test` afterwards and translate what is left by hand. It knows
 * nothing of which screen a test reads: give it only the tests that fail because of the translation.
 *
 * Read the diff of every test file it changes. Its first run (nineteenth session, third turn) carried single words
 * too, and those reached quotes of layers that were not translated (`lib/invitation`), so four test files were put
 * back and edited by hand. Single words are no longer carried; a quote of one word is still translated by hand with
 * `scripts/dev/translate-lines.mjs`.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { flaggedWords } from '../check-english-only.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const split = args.indexOf('--');
const sources = args.slice(args.indexOf('--from') + 1, split).filter((arg) => !arg.startsWith('--'));
const tests = split < 0 ? [] : args.slice(split + 1);
if (sources.length === 0 || tests.length === 0) {
  console.error('usage: translate-pins.mjs [--dry] --from SOURCE... -- TEST...');
  process.exit(2);
}

const tokens = (line) => line.match(/\s+|[\p{L}\p{N}]+|./gu) ?? [];
const quoted = (line) => [...line.matchAll(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`|>([^<>{}]+)</g)].map((match) => (match[1] ?? match[2] ?? match[3] ?? match[4]).trim());

/** The earlier and the new text of one changed line: its quoted texts pairwise, and the changed middle of the line. */
function pairsOf(before, after) {
  const found = [];
  const a = quoted(before);
  const b = quoted(after);
  if (a.length === b.length) a.forEach((text, index) => { if (text !== b[index]) found.push([text, b[index]]); });
  const x = tokens(before.trim());
  const y = tokens(after.trim());
  let head = 0;
  while (head < x.length && head < y.length && x[head] === y[head]) head += 1;
  let tail = 0;
  while (tail < x.length - head && tail < y.length - head && x[x.length - 1 - tail] === y[y.length - 1 - tail]) tail += 1;
  found.push([x.slice(head, x.length - tail).join('').trim(), y.slice(head, y.length - tail).join('').trim()]);
  // One word is not a text: a single word stands in many screens and in many layers, and rewriting it everywhere in a test
  // file reaches quotes of code that was not translated. Only a text of two words or more is carried.
  return found.filter(([from, to]) => /\S\s+\S/.test(from) && to.length > 0 && flaggedWords(from).length > 0);
}

const diff = execFileSync('git', ['diff', '-U0', '--', ...sources], { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
const pairs = new Map();
let minus = [];
let plus = [];
const flush = () => {
  if (minus.length > 0 && minus.length === plus.length) {
    minus.forEach((before, index) => { for (const [from, to] of pairsOf(before, plus[index])) if (!pairs.has(from)) pairs.set(from, to); });
  }
  minus = [];
  plus = [];
};
for (const line of diff.split('\n')) {
  if (line.startsWith('@@') || line.startsWith('diff ')) flush();
  else if (line.startsWith('---') || line.startsWith('+++')) continue;
  else if (line.startsWith('-')) minus.push(line.slice(1));
  else if (line.startsWith('+')) plus.push(line.slice(1));
}
flush();

const html = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const pattern = (text) => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const forms = [(text) => text, html, pattern, (text) => pattern(html(text))];
const ordered = [...pairs].sort((a, b) => b[0].length - a[0].length);

let total = 0;
for (const name of tests) {
  const path = resolve(ROOT, name);
  let text = readFileSync(path, 'utf8');
  let count = 0;
  for (const [from, to] of ordered) {
    for (const form of forms) {
      const needle = form(from);
      if (!text.includes(needle)) continue;
      count += text.split(needle).length - 1;
      text = text.split(needle).join(form(to));
    }
  }
  // A quote that is a part of an earlier text: the whole new text takes its place.
  text = text.split('\n').map((line) => {
    if (flaggedWords(line).length === 0) return line;
    let out = line;
    const regexes = [...line.matchAll(/\/((?:[^/\\\n]|\\.)+)\//g)].map((match) => match[1]);
    for (const piece of [...quoted(line), ...regexes]) {
      if (piece.length < 8 || flaggedWords(piece).length === 0) continue;
      for (const form of forms) {
        const hit = ordered.find(([from]) => form(from).includes(piece) && form(from) !== piece);
        if (!hit) continue;
        out = out.split(piece).join(form(hit[1]));
        count += 1;
        break;
      }
    }
    return out;
  }).join('\n');
  total += count;
  console.log(`${String(count).padStart(4)} quotes  ${name}`);
  if (!dry && count > 0) writeFileSync(path, text);
}
console.log(`${pairs.size} pairs read from the diff; ${total} quotes ${dry ? 'would be' : ''} rewritten in ${tests.length} files.`);

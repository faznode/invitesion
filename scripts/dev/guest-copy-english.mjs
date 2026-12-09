#!/usr/bin/env node
/**
 * scripts/dev/guest-copy-english.mjs: the mechanical part of the guest page's step of B.17, as one command.
 *
 * The owner's word (2026-12-09): every text still written in another language is translated into English, and the
 * owner's translation system produces the other language from it. For the guest page that means one set of words in
 * `lib/invitation/guest-copy.ts`, the English one, and every quote of a removed text following to its English entry.
 *
 * What it does, in this order, stopping before it writes when a step cannot be applied exactly:
 *   1. reads both sets of the dictionary and pairs each removed text with its English entry;
 *   2. removes the second set and carries its doc comments and type casts over to the English set, key by key;
 *   3. writes the language rule: a page speaks the language its words exist in, English until a translation is
 *      registered in `GUEST_COPY`, on every layout; the flag's description in `lib/flags.ts` follows;
 *   4. makes English the default copy of the helpers and tests that named the removed set;
 *   5. translates the guest components, only on the lines the English-only check flags;
 *   6. follows the quotes in `tests/`: plain, HTML-escaped and regex-escaped.
 * A trial on 2026-12-09 (twenty-fifth session) left 57 of 1228 unit cases to follow by hand; `docs/build/progress.md`
 * §2 lists them by kind. The unit suite is red between this command and that work: finish both in one turn.
 *
 *   node scripts/dev/guest-copy-english.mjs            apply
 *   node scripts/dev/guest-copy-english.mjs --check    exit 1 while the dictionary still holds two sets
 *
 * A one-off: delete this file in the commit that closes the step.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const DICTIONARY = 'lib/invitation/guest-copy.ts';
const FLAGS = 'lib/flags.ts';
const DEFAULT_COPY_READERS = ['components/invitation/guest-blocks.tsx', 'lib/invitation/ceremony-profile.ts', 'lib/invitation/corporate-mark.ts', 'lib/invitation/portraits.ts'];
const GUEST_COMPONENTS = ['public-renderer.tsx', 'cover-audio.tsx', 'gallery-lightbox.tsx', 'countdown.tsx', 'guest-blocks.tsx', 'gift-copy.tsx', 'gallery.tsx', 'guest-view.ts'].map((name) => `components/invitation/${name}`);

const NEW_HEAD = `import { isFlagOn } from '@/lib/flags';

/**
 * G-018 (I-31): the guest page's own words. English is the source language of the repository (ADR-O25) and the only set
 * written here; the owner's translation system produces every other language from it.
 *
 * One typed dictionary, \`EN\`. A translation is registered in \`GUEST_COPY\` under its language, with the same keys, and an
 * invitation whose host chose that language (\`settings.language\`) then speaks it. Until one is registered every invitation
 * speaks English, so a page never mixes two languages and its document language always matches its words;
 * \`tests/g018-guest-language.test.ts\` holds both rules. Host-written content (names, titles, opening copy, questions,
 * venues), proper names, event time zones and approved quotation text are never translated: they are the host's words.
 *
 * Server-only by use: client islands receive just the strings they need as props, so a guest page's bundle never carries
 * this dictionary.
 */

/** The languages a host may choose for an invitation (\`settings.language\`). */
export type GuestLanguage = 'id' | 'en';
export const GUEST_LANGUAGES: readonly GuestLanguage[] = ['id', 'en'];

/** The language the guest page's words are written in (ADR-O25). */
export const GUEST_SOURCE_LANGUAGE: GuestLanguage = 'en';

/**
 * The language a guest page speaks: the invitation's \`settings.language\` where the guest page's words exist in it
 * (\`GUEST_COPY\`), the source language otherwise (unset, unknown, or not translated yet). \`FLAG_GUEST_LANGUAGE=off\` is the
 * rollback: every invitation speaks the source language.
 */
export function guestLanguageOf(language: string | null | undefined, env: Record<string, string | undefined> = process.env): GuestLanguage {
  const chosen = GUEST_LANGUAGES.find((known) => known === language);
  return chosen && GUEST_COPY[chosen] && isFlagOn('GUEST_LANGUAGE', env) ? chosen : GUEST_SOURCE_LANGUAGE;
}

/**
 * The one language every guest surface of an invitation speaks: the page, its document language (\`<html lang>\`), title,
 * link preview (Open Graph and \`og.png\`), calendar entry and guest pass. Every layout follows \`guestLanguageOf\`, so one
 * invitation never mixes languages and the document language always matches the words this dictionary gives the page.
 * The classic layout (frozen, D-041) follows the same rule; the words it still prints from its own file
 * (\`components/invitation/public-renderer.tsx\`) belong to the remainder that is still to translate.
 */
export function guestPageLanguage(
  config: { theme?: { familyId?: string | null }; settings?: { language?: string | null } } | null | undefined,
  env: Record<string, string | undefined> = process.env,
): GuestLanguage {
  return guestLanguageOf(config?.settings?.language, env);
}
`.split('\n');

const NEW_REGISTRY = `/**
 * The guest page's words by language. English, the source, is the only set written in the repository; the owner's
 * translation system registers each language it produces here, with the same keys. A language with no entry reads the
 * source (\`guestCopy\`), and no invitation is told that it speaks that language (\`guestLanguageOf\`).
 */
export const GUEST_COPY: Partial<Record<GuestLanguage, GuestCopy>> & { en: GuestCopy } = { en: EN };

export function guestCopy(language: GuestLanguage): GuestCopy {
  return GUEST_COPY[language] ?? EN;
}`.split('\n');

const NEW_FLAG_COMMENT = [
  "   * G-018 (I-31): a guest page speaks its invitation's language (`settings.language`) where the guest page's words exist",
  '   * in it (`GUEST_COPY` in `lib/invitation/guest-copy.ts`), and English, the source language (ADR-O25), otherwise: labels,',
  '   * dates and notices, the document language, metadata, the link preview and the guest pass. Off renders every guest page',
  '   * in the source language (the rollback); the stored setting is neither read nor removed.',
];

/** Doc comments of the removed set that quoted its words: the English set gets these instead. */
const COMMENT_FOR_KEY = {
  holderPrefix: ["    /** Printed before the account holder's name as its own text node. */"],
  parentsLine: ['    /** "Second daughter of Mr Budi & Mrs Ani". */'],
  lightbox: ['  /** `{n}` and `{total}` are filled in the island; "Photo 1 of 5" is `photoLabel` in `gallery.ts`. */'],
};

const fail = (message) => {
  console.error(`guest-copy-english: ${message}. Nothing more was written.`);
  process.exit(2);
};
const read = (file) => readFileSync(file, 'utf8');
const filesUnder = (dir, pattern, out = []) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) filesUnder(path, pattern, out);
    else if (pattern.test(name)) out.push(path);
  }
  return out;
};

const lines = read(DICTIONARY).split('\n');
const secondStart = lines.indexOf('const ID = {');
if (secondStart < 0) {
  console.log(`${DICTIONARY} holds one set: nothing to do.`);
  process.exit(0);
}
if (process.argv.includes('--check')) {
  console.log(`${DICTIONARY} still holds two sets.`);
  process.exit(1);
}

// 1. Pair each removed text with its English entry, read from the module itself.
const probe = join(mkdtempSync(join(tmpdir(), 'guest-copy-')), 'pairs.ts');
writeFileSync(
  probe,
  `import { GUEST_COPY } from ${JSON.stringify(resolve(DICTIONARY))};
const pairs: [string, string][] = [];
const walk = (a: unknown, b: unknown) => {
  if (typeof a === 'string' && typeof b === 'string') { if (a !== b) pairs.push([a, b]); return; }
  if (a && typeof a === 'object' && b && typeof b === 'object') for (const key of Object.keys(a)) walk((a as any)[key], (b as any)[key]);
};
walk((GUEST_COPY as any).id, (GUEST_COPY as any).en);
process.stdout.write(JSON.stringify(pairs));
`,
);
const pairs = JSON.parse(execFileSync('npx', ['tsx', probe], { encoding: 'utf8' }));
const english = new Map();
const ambiguous = new Set();
for (const [removed, kept] of pairs) {
  if (english.has(removed) && english.get(removed) !== kept) ambiguous.add(removed);
  else if (!english.has(removed)) english.set(removed, kept);
}

// 2. One set: the English block, with the removed block's doc comments and casts.
const secondEnd = lines.indexOf('};', secondStart);
const englishStart = lines.indexOf('const EN: GuestCopy = {');
const englishEnd = lines.indexOf('};', englishStart);
if (secondEnd < 0 || englishStart < 0 || englishEnd < 0) fail('the two blocks of the dictionary were not found');
const removedBlock = lines.slice(secondStart + 1, secondEnd);
const englishBlock = lines.slice(englishStart + 1, englishEnd);
const keyOf = (line) => {
  const match = /^(\s*)([A-Za-z_]\w*)\s*:/.exec(line || '');
  return match ? { indent: match[1], key: match[2] } : null;
};
const anchors = [];
for (let i = 0; i < removedBlock.length; i++) {
  const line = removedBlock[i];
  if (/^\s*\/\*\*/.test(line)) {
    const comment = [line];
    let j = i;
    while (!removedBlock[j].includes('*/')) comment.push(removedBlock[++j]);
    const key = keyOf(removedBlock[j + 1]);
    if (!key) fail(`a doc comment of the removed set has no key after it: ${line.trim()}`);
    anchors.push({ at: j + 1, order: 0, type: 'comment', ...key, comment });
    i = j;
    continue;
  }
  const key = keyOf(line);
  const tuple = / as (Pair|Triple),\s*$/.exec(line);
  if (key && tuple) anchors.push({ at: i, order: 1, type: 'tuple', ...key, cast: tuple[1] });
  const record = /^(\s*)\} as Record<string, string>,$/.exec(line);
  if (record) {
    let opener = i - 1;
    while (opener >= 0 && !(keyOf(removedBlock[opener])?.indent === record[1] && /\{\s*$/.test(removedBlock[opener]))) opener--;
    if (opener < 0) fail('a record cast of the removed set has no opening key');
    anchors.push({ at: opener, order: 2, type: 'record', ...keyOf(removedBlock[opener]) });
  }
}
anchors.sort((a, b) => a.at - b.at || a.order - b.order);
const commentBefore = new Map();
const tupleAt = new Map();
const recordClose = new Set();
let pointer = 0;
for (const anchor of anchors) {
  let at = pointer;
  for (; at < englishBlock.length; at++) {
    const key = keyOf(englishBlock[at]);
    if (key && key.indent === anchor.indent && key.key === anchor.key) break;
  }
  if (at >= englishBlock.length) fail(`the English set has no key ${anchor.key}`);
  pointer = at;
  if (anchor.type === 'comment') commentBefore.set(at, COMMENT_FOR_KEY[anchor.key] ?? anchor.comment);
  else if (anchor.type === 'tuple') tupleAt.set(at, anchor.cast);
  else {
    let close = at + 1;
    while (close < englishBlock.length && englishBlock[close] !== `${anchor.indent}},`) close++;
    if (close >= englishBlock.length) fail(`the English set does not close ${anchor.key}`);
    recordClose.add(close);
  }
}
const oneSet = [];
englishBlock.forEach((line, at) => {
  if (commentBefore.has(at)) oneSet.push(...commentBefore.get(at));
  if (tupleAt.has(at)) {
    const cast = line.replace(/\],\s*$/, `] as ${tupleAt.get(at)},`);
    if (cast === line) fail(`a tuple cast did not apply: ${line.trim()}`);
    line = cast;
  }
  if (recordClose.has(at)) line = line.replace(/\},$/, '} as Record<string, string>,');
  oneSet.push(line);
});

// 3. The language rule around the one set, and the flag's description.
const datesAt = lines.findIndex((line) => line.startsWith("/** Dates and times in the guest's language"));
if (datesAt < 0 || datesAt > secondStart) fail('the date locale table that ends the head of the dictionary was not found');
const between = lines.slice(datesAt, secondStart).filter((line) => !line.startsWith('const ID_ORDINALS'));
const tail = lines.slice(englishEnd + 1);
const registryAt = tail.findIndex((line) => line.startsWith('export const GUEST_COPY:'));
const registryEnd = tail.indexOf('}', registryAt);
if (registryAt < 0 || registryEnd < 0) fail('the registry at the end of the dictionary was not found');
const flagLines = read(FLAGS).split('\n');
const flagAt = flagLines.indexOf('  GUEST_LANGUAGE: true,');
let flagCommentAt = flagAt - 1;
while (flagCommentAt >= 0 && flagLines[flagCommentAt] !== '  /**') flagCommentAt--;
if (flagAt < 0 || flagCommentAt < 0 || flagLines[flagAt - 1] !== '   */') fail(`the description of GUEST_LANGUAGE in ${FLAGS} was not found`);

writeFileSync(
  DICTIONARY,
  [...NEW_HEAD, ...between, 'const EN = {', ...oneSet, '};', '', 'export type GuestCopy = typeof EN;', ...tail.slice(0, registryAt), ...NEW_REGISTRY, ...tail.slice(registryEnd + 1)].join('\n'),
);
writeFileSync(FLAGS, [...flagLines.slice(0, flagCommentAt + 1), ...NEW_FLAG_COMMENT, ...flagLines.slice(flagAt - 1)].join('\n'));
console.log(`1-3. ${DICTIONARY}: one set (${anchors.filter((a) => a.type === 'comment').length} doc comments, ${tupleAt.size + recordClose.size} casts carried over); ${pairs.length} texts paired.`);

// 4. English is the default copy.
const tests = filesUnder('tests', /\.(ts|tsx)$/);
for (const file of [...DEFAULT_COPY_READERS, ...tests]) {
  const text = read(file);
  if (text.includes('GUEST_COPY.id')) writeFileSync(file, text.split('GUEST_COPY.id').join('GUEST_COPY.en'));
}

// 5 and 6. Follow each removed text to its English entry.
const html = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
const regex = (text) => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const plain = [];
const escaped = [];
for (const [removed, kept] of english) {
  if (ambiguous.has(removed)) continue;
  plain.push([removed, kept]);
  if (html(removed) !== removed) plain.push([html(removed), html(kept)]);
  const htmlOnly = (text) => text.replace(/&/g, '&amp;').replace(/'/g, '&#x27;');
  const a = regex(removed);
  const b = regex(htmlOnly(removed));
  if (a !== removed) escaped.push([a, regex(htmlOnly(kept))]);
  if (b !== a && b !== removed) escaped.push([b, regex(htmlOnly(kept))]);
}
plain.sort((a, b) => b[0].length - a[0].length);
escaped.sort((a, b) => b[0].length - a[0].length);
const letter = /[A-Za-z]/;
/** A quote is followed when it stands as a whole word; inside a single-quoted literal an apostrophe is escaped. */
function follow(line, shortest) {
  let changed = line;
  for (const [removed, kept] of plain) {
    const text = removed.trim();
    if (text.length < shortest && !(text.includes(' ') && text.length >= 8)) continue;
    let from = 0;
    for (;;) {
      const at = changed.indexOf(removed, from);
      if (at < 0) break;
      const before = changed[at - 1] || '';
      const after = changed[at + removed.length] || '';
      if ((letter.test(removed[0]) && letter.test(before)) || (letter.test(removed[removed.length - 1]) && letter.test(after))) {
        from = at + removed.length;
        continue;
      }
      const head = changed.slice(0, at);
      const insideSingleQuotes = (head.match(/(?<!\\)'/g) || []).length % 2 === 1;
      const replacement = insideSingleQuotes ? kept.replace(/'/g, "\\'") : kept;
      changed = head + replacement + changed.slice(at + removed.length);
      from = at + replacement.length;
    }
  }
  return changed;
}
let componentLines = 0;
for (const file of GUEST_COMPONENTS) {
  let listed = '';
  try {
    listed = execFileSync('node', ['scripts/check-english-only.mjs', '--lines', file], { encoding: 'utf8' });
  } catch (error) {
    listed = String(error.stdout || '');
  }
  const flagged = new Set([...listed.matchAll(/^[^:\n]+:(\d+): \[/gm)].map((match) => Number(match[1])));
  const content = read(file).split('\n');
  content.forEach((line, index) => {
    if (!flagged.has(index + 1)) return;
    const next = follow(line, 3);
    if (next !== line) {
      content[index] = next;
      componentLines++;
    }
  });
  writeFileSync(file, content.join('\n'));
}
let testLines = 0;
for (const file of tests) {
  const before = read(file);
  let text = before
    .split('\n')
    .map((line) => follow(line, 10))
    .join('\n');
  for (const [removed, kept] of escaped) if (removed.replace(/\\/g, '').trim().length >= 8) text = text.split(removed).join(kept);
  // A regular expression read against HTML needs the apostrophe as React writes it; one of them is a negative assertion.
  text = text.split("/Yes, I'll be there/").join('/Yes, I&#x27;ll be there/');
  if (text !== before) {
    writeFileSync(file, text);
    const after = text.split('\n');
    testLines += before.split('\n').filter((line, index) => line !== after[index]).length;
  }
}
console.log(`4-6. ${componentLines} component lines and ${testLines} test lines followed; texts with two English entries, left alone: ${[...ambiguous].join(' | ') || 'none'}.`);
console.log('Left by hand (docs/build/progress.md §2): the hashes of the classic layout, the texts a function builds, the short labels,');
console.log('the cases of tests/g018-guest-language.test.ts that describe the old rule, the fixture words this command changed inside');
console.log('host content, the database checks and harness gates that quote a guest text. Then: pnpm typecheck && pnpm test, and');
console.log('node scripts/check-english-only.mjs --write.');

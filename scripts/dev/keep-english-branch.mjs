#!/usr/bin/env node
/**
 * keep-english-branch.mjs: a tool for step B.17 (ADR-O25, English is the source language).
 *
 * Much of the remainder is a text written by hand in two languages with a choice between them. This tool reads a
 * file with the TypeScript parser and keeps the English half of each such construct:
 *
 *   1. a choice           en ? 'Guests' : 'Other'                       -> 'Guests'
 *                         (also isEn, isEnglish, !en, x === 'en', x !== 'en', x === 'id')
 *                         but never a choice between the two locale codes, en ? 'en' : 'id': that is not a text.
 *                         Its reader names a currency or a number format for the visitor (AR-56).
 *   2. the helper         t(locale, 'Other', 'Guests')                  -> 'Guests'
 *                         (only where `t` is imported from the locale helpers)
 *   3. a copy map         const COPY = { id: {...}, en: {...} }        -> const COPY = {...}   (the English one)
 *                         with COPY[locale] and COPY.en                -> COPY
 *   4. a pair of members  { en: 'Live', id: 'Other', tone: '...' }    -> { en: 'Live', tone: '...' }
 *                         and its type { en: string; id: string }      -> { en: string }
 *
 * Then it removes a chooser that nothing reads any more (`const en = locale === 'en'`), when removing it has no effect.
 *
 * It works on the syntax tree, never on text patterns, so it cannot cut a string or a nested choice in half.
 * It translates nothing: a line that is still flagged afterwards (an identifier, a comment, a text that only ever
 * existed in one language) is read and translated by hand with `scripts/dev/translate-lines.mjs`. It follows no
 * reference into another file: after constructs 3 and 4, `pnpm typecheck` names every reader that still asks for the
 * other language.
 *
 * Usage:
 *   node scripts/dev/keep-english-branch.mjs FILE...            rewrite the files in place
 *   node scripts/dev/keep-english-branch.mjs --dry FILE...      report what would change, write nothing
 *   node scripts/dev/keep-english-branch.mjs --listed PREFIX... every file of the recorded remainder under a prefix
 *
 * After a run: `pnpm typecheck`, `pnpm test`, read the diff, then `node scripts/check-english-only.mjs --write`.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const CHOOSERS = new Set(['en', 'isEn', 'isEnglish']);

function parse(file, text) {
  const kind = file.endsWith('.tsx') || file.endsWith('.jsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  return ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kind);
}

function applyEdits(text, edits) {
  const ordered = [...edits].sort((a, b) => b.start - a.start);
  let out = text;
  let floor = Infinity;
  let applied = 0;
  for (const edit of ordered) {
    if (edit.end > floor) continue; // inside an edit that was already applied
    out = out.slice(0, edit.start) + edit.text + out.slice(edit.end);
    floor = edit.start;
    applied += 1;
  }
  return { text: out, applied };
}

/** Which branch of a conditional is English: 'true', 'false', or null when the condition is not a language choice. */
export function englishBranchOf(condition) {
  let node = condition;
  while (ts.isParenthesizedExpression(node)) node = node.expression;
  if (ts.isIdentifier(node) && CHOOSERS.has(node.text)) return 'true';
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.ExclamationToken) {
    const inner = englishBranchOf(node.operand);
    if (inner === 'true') return 'false';
    if (inner === 'false') return 'true';
    return null;
  }
  if (ts.isBinaryExpression(node)) {
    const kind = node.operatorToken.kind;
    const equal = kind === ts.SyntaxKind.EqualsEqualsEqualsToken || kind === ts.SyntaxKind.EqualsEqualsToken;
    const unequal = kind === ts.SyntaxKind.ExclamationEqualsEqualsToken || kind === ts.SyntaxKind.ExclamationEqualsToken;
    if (!equal && !unequal) return null;
    const literal = ts.isStringLiteralLike(node.right) ? node.right : ts.isStringLiteralLike(node.left) ? node.left : null;
    const subject = literal === node.right ? node.left : node.right;
    if (!literal || !(ts.isIdentifier(subject) || ts.isPropertyAccessExpression(subject))) return null;
    if (literal.text === 'en') return equal ? 'true' : 'false';
    if (literal.text === 'id') return equal ? 'false' : 'true';
  }
  return null;
}

/**
 * True when both halves of a conditional are the bare locale codes, as in `en ? 'en' : 'id'`. Such a choice is not a
 * text: its reader turns the code into a currency or a number format for the visitor, so keeping "the English half"
 * changes what a customer is charged (AR-56: it did, in the checkout action). The tool leaves it as written.
 */
export function isLocaleCodeChoice(node) {
  const isCode = (branch) => {
    let inner = branch;
    while (ts.isParenthesizedExpression(inner)) inner = inner.expression;
    return ts.isStringLiteralLike(inner) && /^(en|id)$/.test(inner.text);
  };
  return isCode(node.whenTrue) && isCode(node.whenFalse);
}

/** An expression that needs no parentheses wherever a parenthesised expression stood. */
function standsAlone(node) {
  return (
    ts.isStringLiteralLike(node) || ts.isTemplateExpression(node) || ts.isNumericLiteral(node) || ts.isIdentifier(node) ||
    ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node) || ts.isCallExpression(node) ||
    ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isJsxFragment(node) ||
    ts.isArrayLiteralExpression(node) || ts.isParenthesizedExpression(node) ||
    node.kind === ts.SyntaxKind.TrueKeyword || node.kind === ts.SyntaxKind.FalseKeyword || node.kind === ts.SyntaxKind.NullKeyword
  );
}

/** True when the file imports the two-language helper `t(locale, other, english)` from the locale helpers. */
function importsTranslator(source) {
  return source.statements.some((statement) => {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) return false;
    if (!/(^|\/)(locale-server|i18n)$/.test(statement.moduleSpecifier.text)) return false;
    const bindings = statement.importClause?.namedBindings;
    return Boolean(bindings && ts.isNamedImports(bindings) && bindings.elements.some((element) => element.name.text === 't' && !element.propertyName));
  });
}

/** Constructs 1 and 2, one pass: the outermost ones, each replaced by the text of its English half. */
function keepEnglishOnce(file, text) {
  const source = parse(file, text);
  const translator = importsTranslator(source);
  const edits = [];
  const keptOf = (node) => {
    if (ts.isConditionalExpression(node)) {
      const branch = isLocaleCodeChoice(node) ? null : englishBranchOf(node.condition);
      return branch ? (branch === 'true' ? node.whenTrue : node.whenFalse) : null;
    }
    if (translator && ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 't' && node.arguments.length === 3) {
      return node.arguments[2];
    }
    return null;
  };
  const visit = (node) => {
    const kept = keptOf(node);
    if (kept) {
      let target = node;
      // `(en ? 'a' : 'b')` loses its parentheses when what is kept needs none.
      if (ts.isParenthesizedExpression(node.parent) && standsAlone(kept)) target = node.parent;
      // `{en ? 'Guests' : 'Other'}` as a JSX child becomes plain text when the text needs no escaping.
      if (
        ts.isJsxExpression(target.parent) && target.parent.expression === target &&
        (ts.isJsxElement(target.parent.parent) || ts.isJsxFragment(target.parent.parent)) &&
        ts.isStringLiteral(kept) && /^[A-Za-z0-9 ,.:;!?()+\-–—…·/%#@*=_]+$/.test(kept.text) && kept.text.trim() === kept.text
      ) {
        edits.push({ start: target.parent.getStart(source), end: target.parent.getEnd(), text: kept.text });
        return;
      }
      edits.push({ start: target.getStart(source), end: target.getEnd(), text: kept.getText(source) });
      return; // a nested construct inside the kept half is taken by the next pass
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  if (edits.length === 0) return { text, count: 0 };
  const result = applyEdits(text, edits);
  return { text: result.text, count: result.applied };
}

function unwrapInitializer(node) {
  let current = node;
  while (current && (ts.isAsExpression(current) || ts.isSatisfiesExpression(current) || ts.isParenthesizedExpression(current))) current = current.expression;
  return current;
}

function memberName(member) {
  const name = member.name;
  return name && (ts.isIdentifier(name) || ts.isStringLiteral(name)) ? name.text : null;
}

/** The English value of `{ id: ..., en: ... }`, or null when the object is anything else. */
function englishOfPair(object) {
  if (!object || !ts.isObjectLiteralExpression(object) || object.properties.length !== 2) return null;
  const values = new Map();
  for (const property of object.properties) {
    if (!ts.isPropertyAssignment(property) || !memberName(property)) return null;
    values.set(memberName(property), property.initializer);
  }
  return values.has('id') && values.has('en') ? values.get('en') : null;
}

function dedent(text) {
  const lines = text.split('\n');
  const rest = lines.slice(1).filter((line) => line.trim() !== '');
  if (rest.length === 0 || !rest.every((line) => line.startsWith('  '))) return text;
  return [lines[0], ...lines.slice(1).map((line) => (line.startsWith('  ') ? line.slice(2) : line))].join('\n');
}

/** Construct 3: a copy map declared in this file becomes its English value, and its lookups lose their key. */
function collapseCopyMaps(file, text) {
  const source = parse(file, text);
  const names = new Set();
  const edits = [];
  const find = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
      const object = unwrapInitializer(node.initializer);
      const english = englishOfPair(object);
      if (english) {
        names.add(node.name.text);
        edits.push({ start: object.getStart(source), end: object.getEnd(), text: dedent(english.getText(source)) });
        return;
      }
    }
    ts.forEachChild(node, find);
  };
  find(source);
  if (names.size === 0) return { text, count: 0 };
  const use = (node) => {
    if (ts.isElementAccessExpression(node) && ts.isIdentifier(node.expression) && names.has(node.expression.text)) {
      edits.push({ start: node.getStart(source), end: node.getEnd(), text: node.expression.text });
      return;
    }
    if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression) && names.has(node.expression.text) && node.name.text === 'en') {
      edits.push({ start: node.getStart(source), end: node.getEnd(), text: node.expression.text });
      return;
    }
    if (ts.isIndexedAccessTypeNode(node)) {
      let object = node.objectType;
      while (ts.isParenthesizedTypeNode(object)) object = object.type;
      if (ts.isTypeQueryNode(object) && ts.isIdentifier(object.exprName) && names.has(object.exprName.text)) {
        edits.push({ start: node.getStart(source), end: node.getEnd(), text: `typeof ${object.exprName.text}` });
        return;
      }
    }
    ts.forEachChild(node, use);
  };
  use(source);
  return { text: applyEdits(text, edits).text, count: names.size };
}

function removalOf(source, members, index) {
  if (index + 1 < members.length) return { start: members[index].getStart(source), end: members[index + 1].getStart(source), text: '' };
  if (index > 0) return { start: members[index - 1].getEnd(), end: members[index].getEnd(), text: '' };
  return { start: members[index].getStart(source), end: members[index].getEnd(), text: '' };
}

/** Construct 4: `id` beside `en`, both texts in an object, or both `string` in a type. */
function dropOtherLanguageMembers(file, text) {
  const source = parse(file, text);
  const edits = [];
  const isText = (node) => ts.isStringLiteralLike(node) || ts.isTemplateExpression(node);
  const visit = (node) => {
    if (ts.isObjectLiteralExpression(node) && node.properties.length > 2) {
      const at = (name) => node.properties.findIndex((property) => ts.isPropertyAssignment(property) && memberName(property) === name && isText(property.initializer));
      if (at('en') >= 0 && at('id') >= 0) edits.push(removalOf(source, node.properties, at('id')));
    }
    if (ts.isObjectLiteralExpression(node) && node.properties.length === 2 && !ts.isVariableDeclaration(node.parent)) {
      // `{ en: 'done', id: 'other' }` as a value inside a larger map keeps its shape and loses `id`.
      const at = (name) => node.properties.findIndex((property) => ts.isPropertyAssignment(property) && memberName(property) === name && isText(property.initializer));
      if (at('en') >= 0 && at('id') >= 0) edits.push(removalOf(source, node.properties, at('id')));
    }
    if (ts.isTypeLiteralNode(node)) {
      const at = (name) => node.members.findIndex((member) => ts.isPropertySignature(member) && memberName(member) === name && member.type?.kind === ts.SyntaxKind.StringKeyword);
      if (at('en') >= 0 && at('id') >= 0) edits.push(removalOf(source, node.members, at('id')));
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  if (edits.length === 0) return { text, count: 0 };
  const result = applyEdits(text, edits);
  return { text: result.text, count: result.applied };
}

/** True when evaluating the expression can do nothing but produce a value. */
function isInert(node) {
  if (ts.isParenthesizedExpression(node)) return isInert(node.expression);
  if (ts.isIdentifier(node) || ts.isStringLiteralLike(node) || ts.isNumericLiteral(node)) return true;
  if (ts.isPropertyAccessExpression(node)) return isInert(node.expression);
  if (ts.isBinaryExpression(node)) return isInert(node.left) && isInert(node.right);
  if (ts.isPrefixUnaryExpression(node)) return isInert(node.operand);
  return false;
}

function countReferences(source, name) {
  let count = 0;
  const visit = (node) => {
    if (ts.isIdentifier(node) && node.text === name) count += 1;
    ts.forEachChild(node, visit);
  };
  visit(source);
  return count;
}

/** Removes `const en = <inert expression>;` when `en` is read nowhere else in the file. Reports what it could not. */
function dropUnreadChoosers(file, text) {
  const source = parse(file, text);
  const edits = [];
  const kept = [];
  const visit = (node) => {
    if (ts.isVariableStatement(node) && node.declarationList.declarations.length === 1) {
      const declaration = node.declarationList.declarations[0];
      if (ts.isIdentifier(declaration.name) && CHOOSERS.has(declaration.name.text) && declaration.initializer) {
        if (countReferences(source, declaration.name.text) === 1) {
          if (isInert(declaration.initializer) && !node.modifiers?.length) {
            let end = node.getEnd();
            while (text[end] === ' ' || text[end] === '\t') end += 1;
            if (text[end] === '\r') end += 1;
            let start = node.getStart(source);
            const lineStart = text.lastIndexOf('\n', start - 1) + 1;
            const ownLine = text.slice(lineStart, start).trim() === '' && text[end] === '\n';
            if (ownLine) { start = lineStart; end += 1; }
            edits.push({ start, end, text: '' });
          } else {
            kept.push(declaration.name.text);
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return { text: applyEdits(text, edits).text, dropped: edits.length, kept };
}

export function keepEnglish(file, input) {
  let text = input;
  let choices = 0;
  for (let pass = 0; pass < 12; pass += 1) {
    const result = keepEnglishOnce(file, text);
    if (result.count === 0) break;
    text = result.text;
    choices += result.count;
  }
  const maps = collapseCopyMaps(file, text);
  text = maps.text;
  const members = dropOtherLanguageMembers(file, text);
  text = members.text;
  let dropped = 0;
  let unreadKept = [];
  if (choices > 0) {
    const result = dropUnreadChoosers(file, text);
    text = result.text;
    dropped = result.dropped;
    unreadKept = result.kept;
  }
  return { text, choices, maps: maps.count, members: members.count, dropped, unreadKept };
}

function listedUnder(prefixes) {
  const baseline = JSON.parse(readFileSync(resolve(ROOT, 'scripts/english-only-baseline.json'), 'utf8'));
  return Object.keys(baseline.files)
    .filter((file) => prefixes.some((prefix) => file.startsWith(prefix)))
    .filter((file) => /\.(ts|tsx|mts|cts)$/.test(file));
}

function main(argv) {
  const dry = argv.includes('--dry');
  const listed = argv.includes('--listed');
  const names = argv.filter((arg) => !arg.startsWith('--'));
  const files = listed ? listedUnder(names) : names;
  if (files.length === 0) {
    console.error('usage: node scripts/dev/keep-english-branch.mjs [--dry] FILE... | --listed PREFIX...');
    return 2;
  }
  let changedFiles = 0;
  const totals = { choices: 0, maps: 0, members: 0 };
  for (const file of files) {
    const path = resolve(ROOT, file);
    const input = readFileSync(path, 'utf8');
    const result = keepEnglish(file, input);
    if (result.text === input) continue;
    changedFiles += 1;
    totals.choices += result.choices;
    totals.maps += result.maps;
    totals.members += result.members;
    const note = result.unreadKept.length ? `  (unread, kept because its value has an effect: ${result.unreadKept.join(', ')})` : '';
    console.log(`${String(result.choices).padStart(4)} choices, ${result.maps} maps, ${result.members} members, ${result.dropped} choosers removed  ${file}${note}`);
    if (!dry) writeFileSync(path, result.text);
  }
  console.log(`${dry ? 'would change' : 'changed'} ${changedFiles} of ${files.length} files; ${totals.choices} choices, ${totals.maps} copy maps, ${totals.members} members.`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}

import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { permanentId } from '../../lib/invitation/asset-mood';
import { invitationTemplates } from '../../lib/invitation/templates';

const catalog = new Map(invitationTemplates.map(({ id, slug }) => [slug, id]));

function ungroup(node: ts.Expression) {
  while (ts.isParenthesizedExpression(node)) node = node.expression;
  return node;
}

function checkObject(node: ts.ObjectLiteralExpression) {
  const ids = new Set<number>();
  const slugs = new Set<string>();
  for (const property of node.properties) {
    if (!ts.isPropertyAssignment(property)) continue;
    const name = ts.isComputedPropertyName(property.name) ? ungroup(property.name.expression) : property.name;
    if (!ts.isStringLiteralLike(name) && !(ts.isIdentifier(name) && name === property.name)) continue;
    const value = ungroup(property.initializer);
    if (name.text === 'id' && (ts.isNumericLiteral(value) || (ts.isStringLiteralLike(value) && /^\d+$/.test(value.text)))) {
      ids.add(Number(value.text));
    }
    if (name.text === 'slug' && ts.isStringLiteralLike(value)) slugs.add(value.text);
  }
  for (const slug of slugs) {
    const id = catalog.get(slug);
    if (id !== undefined && ids.has(id)) throw new Error('Found a private catalog record in browser JavaScript.');
  }
}

function checkMoodReferences(text: string) {
  for (const [value] of text.matchAll(/[A-Z]{3}-[A-Z]{2}-[FP]-[A-Z]{2,3}-\d{4}(?!\d)/g)) {
    if (permanentId.safeParse(value).success) throw new Error('Found a private mood reference in browser JavaScript.');
  }
}

// Bundlers can spell property names and values with character escapes, including inside JSON.parse literals.
const mayContainRecord = (text: string) => (text.includes('slug') && text.includes('id')) || /\\[xu]/.test(text);

/** Only sibling properties form a record. Public slugs in unrelated objects must not count. */
export function checkClientCatalog(script: string) {
  checkMoodReferences(script);
  if (!mayContainRecord(script)) return;
  const inspect = (source: string, embedded: boolean) => {
    const input = /^\s*\{/.test(source) ? `(${source})` : source;
    const file = ts.createSourceFile('client.js', input, ts.ScriptTarget.Latest, false, ts.ScriptKind.JS);
    function visit(node: ts.Node) {
      if (ts.isObjectLiteralExpression(node)) checkObject(node);
      if (ts.isStringLiteral(node) || ts.isTemplateLiteralToken(node)) {
        if (node.text.length >= 16) checkMoodReferences(node.text);
        if (!embedded && ts.isStringLiteralLike(node) && mayContainRecord(node.text) && /[\[{]/.test(node.text)) {
          inspect(node.text, true);
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(file);
  };
  inspect(/^\s*[\[{]\s*\\"/.test(script) ? script.replaceAll('\\"', '"') : script, false);
}

export function checkClientChunks(directory: string) {
  const files = readdirSync(directory, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.js'));
  if (!files.length) throw new Error('No production client scripts to check.');
  for (const file of files) {
    try { checkClientCatalog(readFileSync(join(directory, file), 'utf8')); }
    catch (error) { throw new Error(`Client catalog check failed in ${file}`, { cause: error }); }
  }
  return files.length;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`ADR-O49: checked ${checkClientChunks('.next/static/chunks')} client scripts for private catalog records and mood IDs.`);
}

// ADR-O33 (one language and no language choice until the owner's translation system ships): nothing a request carries
// names a second language. The document says the source language on every page except a guest invitation page (G-018),
// no frame declares another language around the platform's own text, the proxy reads no language cookie, and Clerk's
// forms get no second dictionary.
//
// Found on 2026-12-10 by reading every reader of the locale that was left: a browser that kept the removed switcher's
// cookie got a document named Indonesian, an Indonesian price word and Indonesian sign-in forms on English pages, and
// three frames (the join pages and both pages of the creation wizard) named Indonesian to every visitor.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { resolveLocale, SOURCE_LOCALE } from '../lib/i18n';

const root = process.cwd();
const source = (path: string) => readFileSync(join(root, path), 'utf8');

function sourceFiles(dir: string): string[] {
  return readdirSync(join(root, dir)).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(join(root, path)).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

/** Every literal `lang` attribute in a source text that names another language than the source language. */
function foreignLangLiterals(text: string): string[] {
  return [...text.matchAll(/\blang=["']([^"']+)["']/g)].map((match) => match[1]).filter((value) => value !== SOURCE_LOCALE);
}

test('ADR-O33: the source language is English and the one policy resolves it for every visitor', () => {
  assert.equal(SOURCE_LOCALE, 'en');
  assert.equal(resolveLocale(), 'en');
});

test('ADR-O33: the document names the source language unless the page is a guest invitation page', () => {
  const layout = source('app/layout.tsx');
  assert.match(layout, /const lang = \(await guestDocumentLanguage\(\)\) \?\? SOURCE_LOCALE;/);
  assert.doesNotMatch(layout, /getLocale/, 'the locale of a request does not reach the document');
  assert.doesNotMatch(layout, /alternateLocale/, 'no second language is announced to a link preview');
});

test('ADR-O33: neither the proxy nor a page rendered outside it reads a language choice from a request', () => {
  const proxy = source('proxy.ts');
  assert.match(proxy, /const locale = resolveLocale\(\);/);
  assert.doesNotMatch(proxy, /cookies\.get\('locale(-pref)?'\)/, 'no cookie decides the language');
  assert.doesNotMatch(source('lib/locale-server.ts'), /cookies/, 'the fallback outside the proxy reads no cookie either');
});

test('ADR-O33: no file of the platform hard-codes a second language around its own text', () => {
  // A guest page passes its invitation's language as an expression (`lang={view.contentLang}`, G-018), and the editor's
  // language option marks its own name the same way. A literal other than the source language is a frame left behind.
  const found: string[] = [];
  for (const path of [...sourceFiles('app'), ...sourceFiles('components')]) {
    for (const value of foreignLangLiterals(source(path))) found.push(`${path}: lang="${value}"`);
  }
  assert.deepEqual(found, []);
  // The reader itself: it finds a literal in either quote, and lets the source language and an expression pass.
  assert.deepEqual(foreignLangLiterals('<div lang="id"><p lang=\'jv\'>x</p><b lang="en">y</b><main lang={view.contentLang} />'), ['id', 'jv']);
});

test('ADR-O33: Clerk gets no second dictionary and the free plan has one word', () => {
  assert.doesNotMatch(source('lib/auth/clerk-appearance.ts'), /@clerk\/localizations|clerkLocalization/);
  assert.doesNotMatch(source('components/auth/auth-provider.tsx'), /localization=/);
  const plans = source('components/site/pricing/plan-sheets.tsx');
  assert.match(plans, /name: 'Draft and preview', price: 'Free'/);
});

test('ADR-O33: no reader of the locale chooses a wording by it', () => {
  // A price still takes the locale as a number format (`lib/payment/money.ts`), which is a format and not a wording;
  // `lib/locale-server.ts` only checks that the header holds a known locale.
  const allowed = new Set(['lib/payment/money.ts', 'lib/locale-server.ts']);
  const found: string[] = [];
  for (const path of [...sourceFiles('app'), ...sourceFiles('components'), ...sourceFiles('lib')]) {
    if (allowed.has(path)) continue;
    if (/\blocale\s*(===|!==)\s*'(id|en)'\s*\?/.test(source(path))) found.push(path);
  }
  assert.deepEqual(found, []);
});

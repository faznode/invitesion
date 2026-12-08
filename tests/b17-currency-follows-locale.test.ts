// Step B.17 (ADR-O25), finding AR-56 (twentieth session, 2026-12-08).
//
// Keeping the English half of a two-language choice is a translation only where both halves are words. A choice
// between the two locale codes is not a text: `currencyForLocale` answers IDR for one code and USD for the other, so
// keeping "the English half" of `currencyForLocale(en ? 'en' : 'id')` changes what a customer is charged. The tool
// `scripts/dev/keep-english-branch.mjs` did exactly that to the checkout action, and every test stayed green,
// because nothing read how the action chooses its currency. These tests read it.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { currencyForLocale } from '../lib/pricing';

const ROOT = process.cwd();
const source = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const CHECKOUT = 'app/(customer)/dashboard/invitations/[id]/checkout';

function sources(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? sources(`${dir}/${entry.name}`) : /\.tsx?$/.test(entry.name) ? [`${dir}/${entry.name}`] : [],
  );
}

test('the currency belongs to the locale: one code is charged in IDR, the other in USD', () => {
  assert.equal(currencyForLocale('id'), 'IDR');
  assert.equal(currencyForLocale('en'), 'USD');
});

test('the checkout action charges, and the two pages quote, in the currency of the visitor’s own locale', () => {
  assert.match(
    source(`${CHECKOUT}/actions.ts`),
    /const locale = await getLocale\(\);\n\s*const currency = currencyForLocale\(locale === 'en' \? 'en' : 'id'\);\n\s*const price = activationPrice\(isPremium, currency\);/,
    'the action reads the locale and charges in its currency',
  );
  assert.match(source(`${CHECKOUT}/page.tsx`), /const quoteCurrency = currencyForLocale\(en \? 'en' : 'id'\);/, 'the checkout page quotes in it');
  assert.match(source('app/(customer)/dashboard/templates/page.tsx'), /const currency = currencyForLocale\(en \? 'en' : 'id'\);/, 'the theme list prices in it');
});

test('no file of the application hands the currency a fixed locale code', () => {
  const files = ['app', 'components', 'lib'].flatMap(sources);
  assert.ok(files.length > 300, 'the scan reads the application');
  const fixed = files.filter((path) => /currencyForLocale\(\s*['"`](?:en|id)['"`]\s*\)/.test(source(path)));
  assert.deepEqual(fixed, [], 'a fixed code fixes the currency for every visitor');
});

test('the tool that keeps the English half leaves a choice between the two locale codes as it is written', () => {
  const dir = mkdtempSync(join(tmpdir(), 'b17-currency-'));
  try {
    const file = join(dir, 'sample.tsx');
    writeFileSync(
      file,
      [
        "export const label = en ? 'Guests' : 'Other';",
        "export const currency = currencyForLocale(en ? 'en' : 'id');",
        "export const charged = currencyForLocale(locale === 'en' ? 'en' : 'id');",
        "export const amount = formatMoney(price, en ? 'en' : 'id');",
        "export const day = value.toLocaleDateString(en ? 'en-GB' : 'id-ID');",
        '',
      ].join('\n'),
    );
    execFileSync(process.execPath, [join(ROOT, 'scripts/dev/keep-english-branch.mjs'), file], { cwd: ROOT, encoding: 'utf8' });
    const after = readFileSync(file, 'utf8');
    assert.match(after, /export const label = 'Guests';/, 'a choice between two texts keeps its English half');
    assert.match(after, /currencyForLocale\(en \? 'en' : 'id'\)/, 'the currency still follows the visitor');
    assert.match(after, /currencyForLocale\(locale === 'en' \? 'en' : 'id'\)/, 'also where the chooser is written out');
    assert.match(after, /formatMoney\(price, en \? 'en' : 'id'\)/, 'and an amount is still formatted for the visitor');
    assert.match(after, /toLocaleDateString\('en-GB'\)/, 'a date format still follows the language of the text beside it');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

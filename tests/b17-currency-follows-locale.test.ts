// Step B.17 (ADR-O25), finding AR-56 (twentieth session, 2026-12-08).
//
// Keeping the English half of a two-language choice is a translation only where both halves are words. A choice
// between the two locale codes is not a text: when this test was written, `currencyForLocale(en ? 'en' : 'id')` named
// the currency a customer was charged in, and the tool `scripts/dev/keep-english-branch.mjs` collapsed it in the
// checkout action while every test stayed green. The tool has left such a choice alone since, and this test holds that.
//
// The rule the choice carried is gone: since step B.8 (ADR-O26) the currency follows the visitor's country, the function
// `currencyForLocale` no longer exists, and `tests/b8-currency-follows-country.test.ts` pins every place that chooses a
// currency. The sample below keeps the old call as plain text, which is all the tool reads.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const ROOT = process.cwd();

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
    assert.match(after, /currencyForLocale\(en \? 'en' : 'id'\)/, 'a choice between two codes is left as written');
    assert.match(after, /currencyForLocale\(locale === 'en' \? 'en' : 'id'\)/, 'also where the chooser is written out');
    assert.match(after, /formatMoney\(price, en \? 'en' : 'id'\)/, 'and an amount is still formatted for the visitor');
    assert.match(after, /toLocaleDateString\('en-GB'\)/, 'a date format still follows the language of the text beside it');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

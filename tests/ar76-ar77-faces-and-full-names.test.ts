// AR-76 and AR-77 (forty-second session). AR-76: a production build puts every world's face into stylesheets the other
// site pages load, so a preloaded world face was fetched by pages that draw none of it; no world face is preloaded now.
// AR-77: the publish rule asks a wedding for full names, and its sentence says so (the owner's word, 2026-12-10).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

test('AR-76: no world page preloads its display face', () => {
  for (const world of ['family', 'birthdays', 'community']) {
    const file = source(`components/worlds/${world}/type.ts`);
    const calls = [...file.matchAll(/= \w+\(\{[^}]*\}\);/g)];
    assert.equal(calls.length, 1, `${world}: one face is declared`);
    assert.match(calls[0][0], /preload: false/, `${world}: the face is fetched where text is set in it, not preloaded`);
    assert.match(calls[0][0], /display: 'swap'/, `${world}: text shows in the fallback until the face arrives`);
  }
});

test('AR-76: the faces the homepage shows side by side are not preloaded either', () => {
  const calls = [...source('components/site/faces.ts').matchAll(/= \w+\(\{[^}]*\}\);/g)];
  assert.equal(calls.length, 3);
  for (const [call] of calls) assert.match(call, /preload: false/);
});

test('AR-77: the blocker for missing names says which names the rule asks for', () => {
  const rules = source('lib/invitation/publish-rules.ts');
  assert.match(rules, /reasons\.push\('The full names on the invitation are not filled in yet\.'\)/);
  assert.doesNotMatch(rules, /'The names on the invitation/, 'the sentence that named no kind of name is gone');
});

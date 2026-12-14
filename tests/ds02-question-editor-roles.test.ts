import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// DS-02/03 (session 78): the nested registration question editor uses the workspace roles, not raw palette classes,
// and every control stays at least 44 px. The amber change notes stay until a caution role exists (DS-02).
const source = readFileSync(join(process.cwd(), 'app/(customer)/dashboard/invitations/[id]/manage/question-editor.tsx'), 'utf8');

test('no raw slate, rose, white or black classes in the question editor', () => {
  assert.doesNotMatch(source, /\b(?:text|bg|border|ring)-(?:slate|rose|red|gray|zinc)-\d{2,3}\b/);
  assert.doesNotMatch(source, /\b(?:bg|text)-(?:white|black)\b/);
});

test('every button, input, select and check row of the question editor is 44 px', () => {
  assert.match(source, /const input =\s*'[^']*\bh-11\b/);
  assert.match(source, /const iconButton =\s*'[^']*\bh-11 w-11\b/);
  for (const cls of source.matchAll(/<(?:button|label)\b[^>]*className="([^"]+)"/g)) {
    const own = cls[1];
    if (/\bflex\b|\binline-flex\b/.test(own)) assert.match(own, /\b(?:min-h-11|h-11)\b/, own);
  }
});

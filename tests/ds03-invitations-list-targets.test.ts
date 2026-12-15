import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// DS-03 (session 78): the invitations list's actions are at least 44 px (Tailwind 11) on a phone.
// Rendered at 360 px with the fixture host, Build an event, Edit invitation, Planner, View live page,
// Publish and Unpublish measured 40 px.
const source = readFileSync(join(process.cwd(), 'app/(customer)/dashboard/invitations/page.tsx'), 'utf8');

test('no action on the list keeps the 40 px size class', () => {
  assert.doesNotMatch(source, /\bmin-h-10\b/);
});

test('every button-styled action on the list is at least 44 px', () => {
  // Button styling = inline-flex with rounded-lg; the inline-flex caption labels are not actions.
  const actions = [...source.matchAll(/className="(inline-flex[^"]*)"/g)]
    .map((m) => m[1])
    .filter((cls) => /\brounded-lg\b/.test(cls));
  assert.ok(actions.length >= 6, `expected the list actions, found ${actions.length}`);
  for (const cls of actions) assert.match(cls, /\bmin-h-11\b/, `below 44 px: ${cls}`);
});

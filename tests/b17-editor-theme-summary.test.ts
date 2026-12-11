import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// B.17, surface 1 (the dashboard): a word the English-only check does not know, found by reading the screen
// (twenty-third session, second turn). The theme card's summary line named the theme in use in Indonesian.
const source = readFileSync('app/(customer)/dashboard/invitations/[id]/edit/editor-theme.tsx', 'utf8');

test('B.17: the theme card names the theme in use in English', () => {
  assert.match(source, /`In use: \$\{current\.name\}`/);
  assert.match(source, /'No catalog theme is in use yet\.'/, 'the same words as the line beside it');
  assert.deepEqual(source.match(/`[^`]*: \$\{current\.name\}`/g), ['`In use: ${current.name}`']);
});

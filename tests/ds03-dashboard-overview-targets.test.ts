import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// DS-03 (session 78): the overview's standalone actions are at least 44 px (Tailwind 11) on a phone.
// Rendered at 360 px with the fixture host they measured 36-40 px, and "See all" 20 px tall.
// The inline "See the waiting list" link sits inside a sentence (WCAG 2.5.8 inline exception) and is not listed.
const source = readFileSync(join(process.cwd(), 'app/(customer)/dashboard/page.tsx'), 'utf8');

/** The className of the tag that contains `marker`. */
function classOfTag(marker: string): string {
  const at = source.indexOf(marker);
  assert.ok(at >= 0, `marker not found: ${marker}`);
  const tag = source.slice(source.lastIndexOf('<', at));
  const cls = tag.match(/className=\{?[`"]([^`"]+)[`"]/);
  assert.ok(cls, `no className on the tag of ${marker}`);
  return cls[1];
}

const targets: ReadonlyArray<readonly [string, string]> = [
  ['first-run Choose a theme', 'mt-7 inline-flex'],
  ['New invitation', 'border-brand-200 bg-white px-3.5'],
  ['Open invitation', 'bg-slate-900 px-3 py-2'],
  ['See all', '<Link href="/dashboard/invitations" '],
  ['Browse the guides', '<Link href="/resources/help-center"'],
  ['support email', '<a href="mailto:hello@invitesion.id"'],
];

for (const [label, marker] of targets) {
  test(`${label} is 44 px with a visible focus outline`, () => {
    const cls = classOfTag(marker);
    assert.match(cls, /\bmin-h-11\b/, `${label} is below 44 px: ${cls}`);
    assert.doesNotMatch(cls, /\bmin-h-10\b/, `${label} keeps a smaller size class`);
    assert.match(cls, /focus-visible:outline-2/, `${label} has no visible focus outline`);
  });
}

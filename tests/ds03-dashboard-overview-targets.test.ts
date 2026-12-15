import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// DS-03 (session 78): the overview's standalone actions are at least 44 px (Tailwind 11) on a phone.
// Rendered at 360 px with the fixture host they measured 36-40 px, and "See all" 20 px tall.
// The inline "See the waiting list" link sits inside a sentence (WCAG 2.5.8 inline exception) and is not listed.
const source = readFileSync(join(process.cwd(), 'app/(customer)/dashboard/page.tsx'), 'utf8');

/** The className of the link tag that contains `marker`. */
function classOfTag(marker: string): string {
  const at = source.indexOf(marker);
  assert.ok(at >= 0, `marker not found: ${marker}`);
  const openLink = source.lastIndexOf('<Link', at);
  const openAnchor = source.lastIndexOf('<a', at);
  const start = Math.max(openLink, openAnchor);
  assert.ok(start >= 0, `no enclosing link tag for ${marker}`);
  const tag = source.slice(start, source.indexOf('>', start) + 1);
  const cls = tag.match(/className=\{?[`"]([^`"]+)[`"]/);
  assert.ok(cls, `no className on the tag of ${marker}`);
  return cls[1];
}

const targets: ReadonlyArray<readonly [string, string]> = [
  ['first-run Choose a theme', 'mt-7 inline-flex'],
  ['New invitation', 'New invitation'],
  ['Open invitation', 'href={`/dashboard/invitations/${id}/manage`}'],
  ['See all', 'href="/dashboard/invitations"'],
  ['Browse the guides', 'href="/resources/help-center"'],
  ['support email', 'href="mailto:hello@invitesion.com"'],
];

for (const [label, marker] of targets) {
  test(`${label} is 44 px with a visible focus outline`, () => {
    const cls = classOfTag(marker);
    assert.match(cls, /\bmin-h-11\b/, `${label} is below 44 px: ${cls}`);
    assert.doesNotMatch(cls, /\bmin-h-10\b/, `${label} keeps a smaller size class`);
    assert.match(cls, /focus-visible:outline-2/, `${label} has no visible focus outline`);
  });
}

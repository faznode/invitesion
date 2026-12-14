import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// DS-03 (session 78): rendered at 360 px with the fixture host, the templates page's Use theme and
// Open my invitations measured 40 px, and the profile's Save 40 px, file input 38 px and consent checkbox 16 px.
// The profile text inputs sit in a 44 px (h-11) box inside their label, so the clickable target is already 44 px.
const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const templates = read('app/(customer)/dashboard/templates/page.tsx');
const profile = read('app/(customer)/dashboard/profile/page.tsx');

test('templates: no 40 px action and both actions show a focus outline', () => {
  assert.doesNotMatch(templates, /\bmin-h-10\b/);
  const open = templates.slice(templates.lastIndexOf('className=', templates.indexOf('Open my invitations')));
  assert.match(open.slice(0, 400), /min-h-11[^"]*focus-visible:outline-2/);
  const use = templates.slice(templates.lastIndexOf('className=', templates.indexOf('Use theme')));
  assert.match(use.slice(0, 400), /min-h-11[^"]*focus-visible:outline-2/);
});

test('profile: Save, the file input and the consent label are 44 px; the checkbox is 20 px with a focus outline', () => {
  assert.match(profile, /<button type="submit" className="inline-flex min-h-11/);
  assert.match(profile, /type="file"[\s\S]{0,140}className="block min-h-11/);
  assert.match(profile, /<label className="flex min-h-11 cursor-pointer items-start gap-3">/);
  assert.match(profile, /name="marketingConsent"[^>]*h-5 w-5[^>]*focus-visible:outline-2/);
  assert.match(profile, /flex h-11 items-center rounded-lg border/, 'the text-field box stays 44 px');
});

test('profile: field icons are lucide components, not emoji', () => {
  assert.doesNotMatch(profile, /\p{Extended_Pictographic}/u);
  assert.match(profile, /from 'lucide-react'/);
});

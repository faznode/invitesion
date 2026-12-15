import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// DS-03 (session 78): every action in the signed-in shell is at least 44 px (Tailwind 11) on a phone.
// Session 77 measured the menu at 40 px and the profile avatar at 36 px at 360 px wide.
const source = readFileSync(join(process.cwd(), 'app/(customer)/dashboard/customer-shell.tsx'), 'utf8');

function classOf(marker: string): string {
  const at = source.indexOf(marker);
  assert.ok(at >= 0, `marker not found: ${marker}`);
  const cls = source.slice(at).match(/className=\{?[`"]([^`"]+)[`"]/);
  assert.ok(cls, `no className after ${marker}`);
  return cls[1];
}

function assertTarget(cls: string, label: string) {
  const square = /\bh-11\b/.test(cls) && /\bw-11\b/.test(cls);
  const minHeight = /\bmin-h-11\b/.test(cls);
  assert.ok(square || minHeight, `${label} is below 44 px: ${cls}`);
  assert.doesNotMatch(cls, /\b(?:h|w)-(?:9|10)\b|\bmin-h-10\b/, `${label} keeps a smaller size class`);
}

test('the phone menu button is 44 px', () => assertTarget(classOf("aria-label={'Open menu'}"), 'menu'));
test('the phone profile link is 44 px', () => assertTarget(classOf("aria-label={'Profile & account'}"), 'profile'));
test('the drawer close button is 44 px', () => assertTarget(classOf("aria-label={'Close menu'}"), 'close'));
test('sign out is 44 px', () => assertTarget(classOf('redirectUrl="/sign-in"'), 'sign out'));
test('the brand link is 44 px', () => assertTarget(classOf('<Link href="/dashboard" className'), 'brand'));

test('the drawer keeps its modal contract', () => {
  assert.match(source, /useModalDrawer\(open, setOpen\)/);
  assert.match(source, /<header inert=\{open\}/);
  assert.match(source, /<main inert=\{open\}/);
  assert.match(source, /aria-hidden=\{!open\} inert=\{!open\}/);
  assert.match(source, /ref=\{drawer\.triggerRef\}/);
  assert.match(source, /ref=\{drawer\.initialFocusRef\}/);
});

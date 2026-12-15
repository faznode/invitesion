import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { likePattern, readConsoleQuery } from '../components/admin/console-filter-bar';

const FILES = [
  'app/(admin)/admin/[entry]/(console)/admin-shell.tsx',
  'components/admin/console-filter-bar.tsx',
  'components/admin/console-primitives.tsx',
  'components/admin/console-copy-button.tsx',
] as const;

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

const shellSource = read('app/(admin)/admin/[entry]/(console)/admin-shell.tsx');
const filterBarSource = read('components/admin/console-filter-bar.tsx');
const primitivesSource = read('components/admin/console-primitives.tsx');
const copyButtonSource = read('components/admin/console-copy-button.tsx');

const RAW_PALETTE =
  /\b(?:text|bg|border|ring|outline|divide)-(?:slate|gray|zinc|neutral|stone|red|rose|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|brand)-\d{2,3}\b/;

function classAfter(source: string, marker: string): string {
  const at = source.indexOf(marker);
  assert.ok(at >= 0, `marker not found: ${marker}`);
  const match = source.slice(at, at + 1200).match(/className=(?:\{`([^`]+)`\}|"([^"]+)")/);
  assert.ok(match, `no className near ${marker}`);
  return match[1] ?? match[2];
}

function assertTouchTarget(cls: string, label: string) {
  const square = /\bh-11\b/.test(cls) && /\bw-11\b/.test(cls);
  const minHeight = /\bmin-h-11\b/.test(cls);
  assert.ok(square || minHeight, `${label} is below 44 px: ${cls}`);
  assert.doesNotMatch(cls, /\b(?:h|w)-(?:9|10)\b|\bmin-h-(?:9|10)\b/, `${label} keeps a smaller size class`);
}

test('DS-02: admin shell and shared admin components use semantic tokens only (no raw palette, brand-*, white/black, or dark:)', () => {
  for (const path of FILES) {
    const source = read(path);
    assert.doesNotMatch(source, RAW_PALETTE, `${path} contains a raw Tailwind palette or brand-* class`);
    assert.doesNotMatch(source, /\b(?:bg|text|border|ring)-(?:white|black)\b/, `${path} contains raw white/black class`);
    assert.doesNotMatch(source, /\bdark:/, `${path} contains dark: variant on light-only platform surface`);
    assert.doesNotMatch(source, /#[0-9a-fA-F]{3,8}\b/, `${path} contains a raw hex colour`);
  }
});

test('Hallmark Floor: no transition-all, backdrop-blur, or tracked-uppercase labels, and all transitions respect reduced motion', () => {
  for (const path of FILES) {
    const source = read(path);
    assert.doesNotMatch(source, /\btransition-all\b|transition:\s*all/, `${path} uses transition-all`);
    assert.doesNotMatch(source, /\bbackdrop-blur\b/, `${path} uses backdrop-blur`);
    assert.doesNotMatch(source, /\buppercase\s+tracking-/, `${path} uses tracked uppercase label`);
    if (/\btransition-/.test(source)) {
      assert.match(source, /motion-reduce:transition-none/, `${path} transitions without motion-reduce fallback`);
    }
  }
});

test('DS-03: every interactive control in admin-shell.tsx is at least 44 px with visible focus-visible ring', () => {
  assert.match(shellSource, /focus-visible:outline-ring/);
  assertTouchTarget(classAfter(shellSource, 'const brand ='), 'brand link');
  assertTouchTarget(classAfter(shellSource, "aria-label={'Open menu'}"), 'mobile menu button');
  assertTouchTarget(classAfter(shellSource, "aria-label={'Account settings'}"), 'mobile account link');
  assertTouchTarget(classAfter(shellSource, 'ref={drawer.initialFocusRef}'), 'drawer close button');
  assertTouchTarget(classAfter(shellSource, 'redirectUrl="/sign-in"'), 'sign-out button');
  assertTouchTarget(classAfter(shellSource, 'aria-current={active ?'), 'nav link');
  assertTouchTarget(classAfter(shellSource, 'href={`${base}/general`}'), 'sidebar account link');
  assert.match(shellSource, /href="#admin-main"[\s\S]*?focus:min-h-11/, 'skip-to-content link is 44 px when focused');
});

test('admin-shell.tsx preserves single main landmark, skip link target, modal drawer contract, and all 10 console routes', () => {
  assert.equal((shellSource.match(/<main\b/g) ?? []).length, 1);
  assert.match(shellSource, /<main inert=\{open\} id="admin-main"/);
  assert.match(shellSource, /href="#admin-main"/);
  assert.match(shellSource, /useModalDrawer\(open, setOpen\)/);
  assert.match(shellSource, /aria-hidden=\{!open\} inert=\{!open\}/);
  assert.equal((shellSource.match(/onClick=\{drawer\.close\}/g) ?? []).length, 2);

  for (const label of [
    'Overview',
    'Invitations',
    'Customers',
    'Orders',
    'Coupons',
    'Announcements',
    'Themes',
    'Activity',
    'Security',
    'Account',
  ]) {
    assert.ok(shellSource.includes(`'${label}'`), `missing console nav route: ${label}`);
  }
});

test('DS-03: every interactive control in console-filter-bar.tsx is at least 44 px with focus-visible ring', () => {
  assert.match(filterBarSource, /focus-visible:outline-ring/);
  assert.doesNotMatch(filterBarSource, /\bmin-h-(?:9|10)\b/);
  assertTouchTarget(classAfter(filterBarSource, 'aria-current={isActive ?'), 'filter chip');
  assertTouchTarget(classAfter(filterBarSource, '<select'), 'compact category select');
  assertTouchTarget(classAfter(filterBarSource, 'type="search"'), 'search input');
  assertTouchTarget(classAfter(filterBarSource, 'type="submit"'), 'search submit button');
});

test('shared admin primitives and copy button enforce 44 px targets, focus rings, and live status announcements', () => {
  assert.match(primitivesSource, /focus-visible:outline-ring/);
  assertTouchTarget(classAfter(primitivesSource, 'href={backHref}'), 'back link');
  assertTouchTarget(classAfter(primitivesSource, 'href={item.href}'), 'linked KPI cell');
  assert.match(copyButtonSource, /focus-visible:outline-ring/);
  assertTouchTarget(classAfter(copyButtonSource, 'onClick={onCopy}'), 'copy button');
  assert.match(copyButtonSource, /role="status"/);
});

test('console-filter-bar query helpers trim, clamp, and escape ILIKE wildcards', () => {
  assert.equal(readConsoleQuery(undefined), '');
  assert.equal(readConsoleQuery(42), '');
  assert.equal(readConsoleQuery('  budi & sari  '), 'budi & sari');
  assert.equal(readConsoleQuery('a'.repeat(90)).length, 64);

  assert.equal(likePattern('budi'), '%budi%');
  assert.equal(likePattern('100%_off\\deal'), '%100\\%\\_off\\\\deal%');
});

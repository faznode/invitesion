import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const FILES = [
  'app/(admin)/admin/[entry]/(console)/activity/page.tsx',
  'app/(admin)/admin/[entry]/(console)/activity/loading.tsx',
  'app/(admin)/admin/[entry]/(console)/general/page.tsx',
  'app/(admin)/admin/[entry]/(console)/security/page.tsx',
  'app/(admin)/admin/[entry]/(console)/not-found.tsx',
  'app/(admin)/admin/[entry]/(console)/error.tsx',
] as const;

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

const RAW_PALETTE =
  /\b(?:text|bg|border|ring|outline|divide|accent)-(?:slate|gray|zinc|neutral|stone|red|rose|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|brand)-\d{2,3}\b/;

const EMOJI_ICONS = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]|◎|𝕏/u;

test('DS-02: admin utility pages use semantic tokens only (no raw palette, brand-*, white/black, hex, or dark:)', () => {
  for (const path of FILES) {
    const source = read(path);
    assert.doesNotMatch(source, RAW_PALETTE, `${path} contains a raw Tailwind palette or brand-* class`);
    assert.doesNotMatch(source, /\b(?:bg|text|border|ring)-(?:white|black)\b/, `${path} contains raw white/black class`);
    assert.doesNotMatch(source, /\bdark:/, `${path} contains dark: variant on light-only platform surface`);
    assert.doesNotMatch(source, /#[0-9a-fA-F]{3,8}\b/, `${path} contains a raw hex colour`);
  }
});

test('Hallmark Floor: no emojis, transition-all, bare transition, backdrop-blur, tracked-uppercase, or card shadows; reduced-motion safe', () => {
  for (const path of FILES) {
    const source = read(path);
    assert.doesNotMatch(source, EMOJI_ICONS, `${path} contains an emoji or symbol icon`);
    assert.doesNotMatch(source, /\btransition-all\b|transition:\s*all/, `${path} uses transition-all`);
    assert.doesNotMatch(source, /\btransition\s+(?:hover:|group-hover:|duration-)/, `${path} uses bare transition`);
    assert.doesNotMatch(source, /\bbackdrop-blur\b/, `${path} uses backdrop-blur`);
    assert.doesNotMatch(source, /\buppercase\s+tracking-/, `${path} uses tracked uppercase label`);
    assert.doesNotMatch(source, /\bshadow-(?:sm|md|lg|xl)\b/, `${path} puts a drop shadow on a flat surface`);
    if (/\btransition-/.test(source)) {
      assert.match(source, /motion-reduce:transition-none/, `${path} transitions without motion-reduce fallback`);
    }
    if (/\banimate-pulse\b/.test(source)) {
      assert.match(source, /motion-reduce:animate-none/, `${path} pulses without motion-reduce fallback`);
    }
  }
});

test('general/page.tsx replaces emoji icons with lucide-react icons marked aria-hidden="true" and preserves admin auth assert', () => {
  const source = read('app/(admin)/admin/[entry]/(console)/general/page.tsx');
  assert.match(source, /from 'lucide-react'/);
  assert.match(source, /aria-hidden="true"/);
  assert.match(source, /const user=assertAuthorizedAdmin\(await getUser\(\)\);/);
  assert.match(source, /role="status"/);
  assert.match(source, /role="alert"/);
  assert.match(source, /min-h-11/);
  assert.match(source, /focus-visible:outline-ring/);
});

test('activity, security, not-found, and error pages preserve auth asserts, landmarks, touch targets, and focus rings', () => {
  const activity = read('app/(admin)/admin/[entry]/(console)/activity/page.tsx');
  assert.match(activity, /assertAuthorizedAdmin\(await getUser\(\)\);/);
  assert.match(activity, /ConsolePageHeader/);
  assert.match(activity, /ConsoleStatusBadge/);
  assert.match(activity, /ConsoleEmptyState/);
  assert.match(activity, /min-h-11/);
  assert.match(activity, /focus-visible:outline-ring/);

  const loading = read('app/(admin)/admin/[entry]/(console)/activity/loading.tsx');
  assert.doesNotMatch(loading, /['"]use client['"]/);
  assert.doesNotMatch(loading, /<main[\s>]/);
  assert.match(loading, /role="status"/);

  const security = read('app/(admin)/admin/[entry]/(console)/security/page.tsx');
  assert.match(security, /assertAuthorizedAdmin\(await getUser\(\)\);/);
  assert.match(security, /ConsolePageHeader/);
  assert.match(security, /aria-hidden="true"/);

  const notFound = read('app/(admin)/admin/[entry]/(console)/not-found.tsx');
  assert.match(notFound, /^'use client';/);
  assert.match(notFound, /useParams/);
  assert.match(notFound, /min-h-11/);
  assert.match(notFound, /focus-visible:outline-ring/);

  const errorBoundary = read('app/(admin)/admin/[entry]/(console)/error.tsx');
  assert.match(errorBoundary, /^'use client';/);
  assert.match(errorBoundary, /<h1\b/);
  assert.doesNotMatch(errorBoundary, /<main[\s>]/);
  assert.match(errorBoundary, /onClick=\{\(\) => reset\(\)\}/);
  assert.match(errorBoundary, /min-h-11/);
  assert.match(errorBoundary, /focus-visible:outline-ring/);
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const OVERVIEW = 'app/(admin)/admin/[entry]/(console)/page.tsx';
const ORDERS = 'app/(admin)/admin/[entry]/(console)/orders/page.tsx';
const ORDERS_LOADING = 'app/(admin)/admin/[entry]/(console)/orders/loading.tsx';
const COUPONS = 'app/(admin)/admin/[entry]/(console)/coupons/page.tsx';
const COUPONS_LOADING = 'app/(admin)/admin/[entry]/(console)/coupons/loading.tsx';

const ALL_FILES = [OVERVIEW, ORDERS, ORDERS_LOADING, COUPONS, COUPONS_LOADING] as const;
const PAGES = [OVERVIEW, ORDERS, COUPONS] as const;
const LOADERS = [ORDERS_LOADING, COUPONS_LOADING] as const;

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

const RAW_PALETTE =
  /\b(?:text|bg|border|ring|outline|divide)-(?:slate|gray|zinc|neutral|stone|red|rose|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|brand)-\d{2,3}\b/;
const EMOJI = /\p{Extended_Pictographic}/u;

test('DS-02: admin overview, orders, coupons, and loaders use semantic tokens only', () => {
  for (const path of ALL_FILES) {
    const source = read(path);
    assert.doesNotMatch(source, RAW_PALETTE, `${path} contains a raw Tailwind palette or brand-* class`);
    assert.doesNotMatch(source, /\b(?:bg|text|border|ring)-(?:white|black)\b/, `${path} contains raw white/black class`);
    assert.doesNotMatch(source, /\bdark:/, `${path} contains dark: variant on light-only platform surface`);
    assert.doesNotMatch(source, /#[0-9a-fA-F]{3,8}\b/, `${path} contains a raw hex colour literal`);
  }
});

test('Hallmark Floor: no transition-all, shadows on flat cards, sub-12px text, emojis, or middle-dot meta strings', () => {
  for (const path of ALL_FILES) {
    const source = read(path);
    assert.doesNotMatch(source, /\btransition-all\b|transition:\s*all/, `${path} uses transition-all`);
    assert.doesNotMatch(source, /\bbackdrop-blur\b/, `${path} uses backdrop-blur`);
    assert.doesNotMatch(source, /\buppercase\s+tracking-/, `${path} uses tracked uppercase labels`);
    assert.doesNotMatch(source, /\bshadow-(?:sm|md|lg|xl)\b/, `${path} adds drop shadows to flat cards`);
    assert.doesNotMatch(source, /\btext-\[(?:10|11)px\]/, `${path} uses sub-12px text`);
    assert.doesNotMatch(source, / · /, `${path} uses middle-dot-joined meta strings`);
    assert.doesNotMatch(source, EMOJI, `${path} contains an emoji icon`);
    if (/\btransition-/.test(source)) {
      assert.match(source, /motion-reduce:transition-none/, `${path} transitions without motion-reduce fallback`);
    }
  }
});

test('DS-03: interactive controls are at least 44px with focus-visible rings and tabular numerals', () => {
  for (const path of PAGES) {
    const source = read(path);
    assert.match(source, /\bmin-h-11\b/, `${path} missing 44px min-h-11 touch target`);
    assert.doesNotMatch(source, /\bmin-h-(?:9|10)\b/, `${path} retains a sub-44px control height`);
    assert.match(source, /focus-visible:outline-ring/, `${path} missing focus-visible ring token`);
    assert.match(source, /\btabular-nums\b/, `${path} missing tabular-nums on numeric data`);
  }
});

test('overview page uses CSS custom properties for chart status colors, Wave 1 primitives, and private entry links', () => {
  const source = read(OVERVIEW);
  assert.match(source, /assertAuthorizedAdmin\(await getUser\(\)\);/);
  assert.match(source, /assertPrivateAdminEntry\(entry\);/);
  assert.match(source, /const base = `\/admin\/\$\{entry\}`;/);
  assert.doesNotMatch(source, /href\s*=\s*["'`]\.\.?\//, 'dot-relative link remains in overview');
  assert.match(source, /published:\s*'var\(--yes\)'/);
  assert.match(source, /draft:\s*'var\(--janur\)'/);
  assert.match(source, /expired:\s*'var\(--mist-2\)'/);
  assert.match(source, /empty:\s*'var\(--line\)'/);
  assert.match(source, /<ConsolePageHeader\b/);
  assert.match(source, /<ConsoleKpiStrip\b/);
  assert.match(source, /<ConsoleSectionCard\b/);
  assert.doesNotMatch(source, /Good morning|Good afternoon|Good evening|Welcome back/);
});

test('orders page reuses Wave 1 filter bar and copy button while preserving auth and settlement forms', () => {
  const source = read(ORDERS);
  assert.match(source, /assertAuthorizedAdmin\(await getUser\(\)\);/);
  assert.match(source, /<ConsolePageHeader\b/);
  assert.match(source, /<ConsoleFilterBar\b/);
  assert.match(source, /<ConsoleCopyButton\b/);
  assert.match(source, /<ConsoleSectionCard\b/);
  assert.match(source, /<ConsoleEmptyState\b/);
  assert.match(source, /<form action=\{confirmOrderPaid\}>/);
  assert.match(source, /<form action=\{closeOrderUnpaid\}>/);
  assert.match(source, /role="status"/);
  assert.match(source, /role="alert"/);
});

test('coupons page uses Wave 1 primitives, copy control, preserved actions, and 100% English copy', () => {
  const source = read(COUPONS);
  assert.match(source, /assertAuthorizedAdmin\(await getUser\(\)\);/);
  assert.match(source, /<ConsolePageHeader\b/);
  assert.match(source, /<ConsoleKpiStrip\b/);
  assert.match(source, /<ConsoleCopyButton\b/);
  assert.match(source, /<ConsoleSectionCard\b/);
  assert.match(source, /<ConsoleEmptyState\b/);
  assert.match(source, /action=\{createCouponAction\}/);
  assert.match(source, /action=\{setCouponActiveAction\}/);
  assert.match(source, /action=\{disableCouponAction\}/);
  assert.doesNotMatch(source, /\b(?:Persentase|Nominal|terpakai)\b/, 'Indonesian copy remains on coupons page');
});

test('DS-07: orders and coupons loading states are server components with status role, reduced-motion pulse, and no extra main', () => {
  for (const path of LOADERS) {
    const source = read(path);
    assert.doesNotMatch(source, /['"]use client['"]/, `${path} should be a server component`);
    assert.doesNotMatch(source, /<main[\s>]/, `${path} must not render a second main landmark`);
    assert.match(source, /role="status"/, `${path} missing role="status"`);
    assert.match(source, /aria-live="polite"/, `${path} missing aria-live="polite"`);
    assert.match(source, /motion-safe:animate-pulse/, `${path} pulse must respect reduced motion`);
  }
});

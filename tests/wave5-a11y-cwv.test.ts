// Wave 5 cross-surface WCAG 2.2 AA & Core Web Vitals regression invariants.
// Covers Customer Dashboard, Admin Console, Public SEO surfaces, root layout, and guest route isolation.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';

const ROOT = process.cwd();
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');

function walk(dir: string, ext: RegExp): string[] {
  const full = join(ROOT, dir);
  if (!existsSync(full)) return [];
  const out: string[] = [];
  for (const name of readdirSync(full)) {
    const abs = join(full, name);
    if (statSync(abs).isDirectory()) {
      out.push(...walk(relative(ROOT, abs), ext));
    } else if (ext.test(name)) {
      out.push(relative(ROOT, abs));
    }
  }
  return out;
}

const CUSTOMER_FILES = [
  ...walk('app/(customer)/dashboard', /\.(tsx|ts|css)$/),
  ...walk('components/dashboard', /\.(tsx|ts|css)$/),
];

const ADMIN_FILES = [
  ...walk('app/(admin)/admin/[entry]/(console)', /\.(tsx|ts|css)$/),
  ...walk('components/admin', /\.(tsx|ts|css)$/),
];

const PUBLIC_FILES = [
  'app/page.tsx',
  ...walk('app/pricing', /\.(tsx|ts|css)$/),
  ...walk('app/templates', /\.(tsx|ts|css)$/),
  ...walk('app/event-types', /\.(tsx|ts|css)$/),
  ...walk('app/features', /\.(tsx|ts|css)$/),
  ...walk('app/resources', /\.(tsx|ts|css)$/),
  ...walk('components/site', /\.(tsx|ts|css)$/),
].filter((file) => existsSync(join(ROOT, file)));

const ALL_SURFACE_FILES = [...CUSTOMER_FILES, ...ADMIN_FILES, ...PUBLIC_FILES];
const ALL_TSX = ALL_SURFACE_FILES.filter((file) => file.endsWith('.tsx'));
const ALL_CSS = ALL_SURFACE_FILES.filter((file) => file.endsWith('.css'));

test('zero transition-all or CSS transition: all across dashboard, admin, and public surfaces', () => {
  const offenders: string[] = [];
  for (const file of ALL_SURFACE_FILES) {
    const lines = read(file).split('\n');
    lines.forEach((line, index) => {
      if (/\btransition-all\b|transition\s*:\s*all\b|transition-property\s*:\s*all\b/.test(line)) {
        offenders.push(`${file}:${index + 1}`);
      }
    });
  }
  assert.deepEqual(offenders, []);
});

test('zero raw Tailwind palette classes in customer dashboard and admin console (DS-02)', () => {
  const rawPalette =
    /\b(?:bg|text|border|ring|from|to|via)-(?:white|black|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)(?:-\d{2,3})?(?:\/\d+)?\b/g;
  const offenders: string[] = [];
  for (const file of [...CUSTOMER_FILES, ...ADMIN_FILES].filter((f) => f.endsWith('.tsx'))) {
    const lines = read(file).split('\n');
    lines.forEach((line, index) => {
      const matches = (line.match(rawPalette) ?? []).filter((token) => !/^(?:bg|text|border)-sky$/.test(token));
      if (matches.length > 0) {
        offenders.push(`${file}:${index + 1}: ${matches.join(', ')}`);
      }
    });
  }
  assert.deepEqual(offenders, []);
});

test('every <img> across customer, admin, and public surfaces declares alt, width, and height', () => {
  const offenders: string[] = [];
  for (const file of ALL_TSX) {
    const source = read(file);
    for (const match of source.matchAll(/<img\b([^>]*?)>/gs)) {
      const attrs = match[1];
      const missing: string[] = [];
      if (!/\balt=/.test(attrs)) missing.push('alt');
      if (!/\bwidth=/.test(attrs)) missing.push('width');
      if (!/\bheight=/.test(attrs)) missing.push('height');
      if (missing.length > 0) {
        const line = source.slice(0, match.index).split('\n').length;
        offenders.push(`${file}:${line} missing [${missing.join(', ')}]`);
      }
    }
  }
  assert.deepEqual(offenders, []);
});

test('every inline <svg> across customer, admin, and public surfaces has an explicit accessible treatment', () => {
  const offenders: string[] = [];
  for (const file of ALL_TSX) {
    const source = read(file);
    for (const match of source.matchAll(/<svg\b([^>]*?)>/gs)) {
      if (!/aria-hidden|aria-label|aria-labelledby|role=["']img["']/.test(match[1])) {
        const line = source.slice(0, match.index).split('\n').length;
        offenders.push(`${file}:${line}`);
      }
    }
  }
  assert.deepEqual(offenders, []);
});

test('motion utilities and CSS animations honour prefers-reduced-motion across all surfaces', () => {
  const tsxOffenders: string[] = [];
  for (const file of ALL_TSX) {
    const lines = read(file).split('\n');
    lines.forEach((line, index) => {
      if (/(?<!motion-safe:)animate-(?:spin|pulse|bounce|ping)\b/.test(line) && !/motion-reduce:/.test(line)) {
        tsxOffenders.push(`${file}:${index + 1}`);
      }
    });
  }
  assert.deepEqual(tsxOffenders, []);

  const cssOffenders: string[] = [];
  for (const file of ALL_CSS) {
    const css = read(file);
    if (/@keyframes|\banimation\s*:|\btransition\s*:/.test(css) && !/prefers-reduced-motion/.test(css)) {
      cssOffenders.push(file);
    }
  }
  assert.deepEqual(cssOffenders, []);
});

test('all three shells expose a Skip to content link and a focusable main target', () => {
  const customerShell = read('app/(customer)/dashboard/customer-shell.tsx');
  assert.match(customerShell, /href="#dashboard-content"/);
  assert.match(customerShell, /Skip to content/);
  assert.match(customerShell, /id="dashboard-content"[^>]*tabIndex=\{-1\}/);

  const adminShell = read('app/(admin)/admin/[entry]/(console)/admin-shell.tsx');
  assert.match(adminShell, /href="#admin-main"/);
  assert.match(adminShell, /Skip to content/);
  assert.match(adminShell, /<main[^>]*id="admin-main"[^>]*tabIndex=\{-1\}/);

  const siteShell = read('components/site/site-shell.tsx');
  assert.match(siteShell, /href="#main"/);
  assert.match(siteShell, /Skip to content/);
  assert.match(siteShell, /<main id="main" tabIndex=\{-1\}>/);
});

test('no decorative role="img" carries invalid aria-pressed attributes in public site components', () => {
  const offenders: string[] = [];
  for (const file of PUBLIC_FILES.filter((f) => f.endsWith('.tsx'))) {
    const source = read(file);
    if (/aria-pressed=[^>]*role="img"|role="img"[^>]*aria-pressed=/.test(source)) {
      offenders.push(file);
    }
  }
  assert.deepEqual(offenders, []);
});

test('root layout and globals preserve WCAG zoom, font preload discipline, and guest-route isolation', () => {
  const layout = read('app/layout.tsx');
  const layoutCode = layout.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(layoutCode, /\b(?:maximumScale|userScalable)\b/, 'WCAG 1.4.4 pinch-zoom must stay enabled');
  assert.doesNotMatch(
    layoutCode,
    /\b(?:ClerkProvider|AuthProvider|SiteShell|CustomerShell|AdminShell)\b/,
    'root layout must stay lean for guest routes',
  );
  assert.match(layoutCode, /Plus_Jakarta_Sans\(/);
  assert.equal((layoutCode.match(/preload:\s*false/g) ?? []).length, 3, 'secondary fonts must not preload on every route');

  const globals = read('app/globals.css');
  assert.match(globals, /html,\s*body\s*\{\s*overflow-x:\s*clip;/);
  assert.match(globals, /color-scheme:\s*light;/);

  for (const guestPage of ['app/i/[slug]/page.tsx', 'app/i/[slug]/[guestSlug]/page.tsx']) {
    const code = read(guestPage).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert.doesNotMatch(
      code,
      /ClerkProvider|AuthProvider|SiteShell|CustomerShell|AdminShell|components\/three|components\/dashboard|components\/admin/,
      `${guestPage} must stay isolated from heavy platform shells`,
    );
  }
});

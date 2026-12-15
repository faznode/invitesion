// DS-02 / DS-03 / DS-07: semantic tokens, >=44px targets, Hallmark Floor discipline, and safe loading skeletons
// across the customer dashboard overview, invitations list, templates, profile, and workspace not-found screens.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import WorkspaceNotFound from '../app/(customer)/dashboard/not-found';
import ProfileLoading from '../app/(customer)/dashboard/profile/loading';
import TemplatesLoading from '../app/(customer)/dashboard/templates/loading';

const ROOT = process.cwd();
const source = (path: string) => readFileSync(join(ROOT, path), 'utf8');

const UI_FILES = [
  'app/(customer)/dashboard/page.tsx',
  'app/(customer)/dashboard/not-found.tsx',
  'app/(customer)/dashboard/invitations/page.tsx',
  'app/(customer)/dashboard/templates/page.tsx',
  'app/(customer)/dashboard/templates/loading.tsx',
  'app/(customer)/dashboard/profile/page.tsx',
  'app/(customer)/dashboard/profile/loading.tsx',
] as const;

const RAW_PALETTE =
  /\b(?:bg|text|border|ring|divide|outline|accent|from|to|via)-(?:white|black|slate|gray|zinc|neutral|stone|red|rose|pink|fuchsia|purple|violet|indigo|blue|sky-\d|cyan|teal|emerald|green|lime|yellow|amber|orange|brand)(?:-\d{2,3})?(?:\/\d+)?\b/;

const DISALLOWED_SMALL_TARGET = /\b(?:min-h-8|min-h-9|min-h-10|h-10)\b/;
const DISALLOWED_MOTION = /\btransition-all\b|transition:\s*all\b|\btransition\s+(?:hover:|focus|group-hover)/;
const DISALLOWED_EYEBROW = /\buppercase\s+tracking-(?:wide|wider|widest)\b/;
const EMOJI_OR_DINGBAT = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
const TINY_TYPE = /\btext-\[(?:[0-9]|10)px\]/;

test('DS-02: every owned user-overview page and skeleton uses semantic tokens only', () => {
  for (const file of UI_FILES) {
    const code = source(file);
    assert.doesNotMatch(code, RAW_PALETTE, `${file} carries a raw Tailwind palette or legacy brand class`);
    assert.doesNotMatch(code, /\bdark:/, `${file} carries a dark: variant on a light-only surface (DS-06)`);
    assert.doesNotMatch(code, /\bbackdrop-blur\b/, `${file} uses glass/backdrop-blur`);
    assert.doesNotMatch(code, /\bshadow-(?:sm|md)\b/, `${file} combines shadow-sm/md with flat card hairlines`);
    assert.doesNotMatch(code, TINY_TYPE, `${file} uses sub-11px typography`);
  }
});

test('DS-03 & Hallmark Floor: 44px touch targets, explicit reduced-motion transitions, zero emoji/dingbats, zero tracked-uppercase eyebrows', () => {
  for (const file of UI_FILES) {
    const code = source(file);
    assert.doesNotMatch(code, DISALLOWED_SMALL_TARGET, `${file} keeps a sub-44px control size class`);
    assert.doesNotMatch(code, DISALLOWED_MOTION, `${file} uses transition-all or bare transition`);
    assert.doesNotMatch(code, DISALLOWED_EYEBROW, `${file} uses a tracked-uppercase eyebrow`);
    assert.doesNotMatch(code, EMOJI_OR_DINGBAT, `${file} contains an emoji or dingbat icon`);
    if (/\btransition-/.test(code)) {
      assert.match(code, /\bmotion-reduce:transition-none\b/, `${file} transitions without a reduced-motion guard`);
    }
  }
});

test('overview uses a plain noun heading with no hero greeting and tabular numbers on metrics', () => {
  const overview = source('app/(customer)/dashboard/page.tsx');
  assert.doesNotMatch(overview, /Hello,|Welcome back/i, 'overview omits hero greetings');
  assert.match(overview, /title="Overview"/, 'overview uses a plain noun h1 through DashboardPageHeader');
  assert.match(overview, /\btabular-nums\b/, 'overview metrics use tabular-nums');
});

test('templates page uses lucide icons instead of dingbats and preserves tabular pricing', () => {
  const templates = source('app/(customer)/dashboard/templates/page.tsx');
  assert.doesNotMatch(templates, /✦/, 'templates page removed the legacy dingbat icons');
  assert.match(templates, /from 'lucide-react'/);
  assert.match(templates, /\btabular-nums\b/, 'template prices use tabular-nums');
});

test('profile page sets standard autocomplete hints on contact inputs', () => {
  const profile = source('app/(customer)/dashboard/profile/page.tsx');
  for (const hint of ['autoComplete="name"', 'autoComplete="email"', 'autoComplete="tel"']) {
    assert.ok(profile.includes(hint), `profile missing ${hint}`);
  }
});

test('DS-07: safe loading skeletons exist only on leaf segments without notFound() or nested access layouts and announce status cleanly', () => {
  assert.equal(
    existsSync(join(ROOT, 'app/(customer)/dashboard/invitations/loading.tsx')),
    false,
    'invitations/ sits above invitations/[id]/layout.tsx so it must not stream a loading.tsx',
  );
  const safeSegments = [
    ['app/(customer)/dashboard/templates/page.tsx', TemplatesLoading],
    ['app/(customer)/dashboard/profile/page.tsx', ProfileLoading],
  ] as const;

  for (const [pagePath, Skeleton] of safeSegments) {
    assert.doesNotMatch(source(pagePath), /\bnotFound\(/, `${pagePath} must have no notFound() path`);
    const html = renderToStaticMarkup(createElement(Skeleton));
    assert.match(html, /role="status"/, `${pagePath} skeleton announces status`);
    assert.match(html, /aria-live="polite"/, `${pagePath} skeleton uses polite live region`);
    assert.match(html, /sr-only/, `${pagePath} skeleton carries accessible loading text`);
    assert.match(html, /aria-hidden="true"/, `${pagePath} skeleton hides decorative placeholders`);
    assert.match(html, /motion-safe:animate-pulse/, `${pagePath} skeleton respects reduced motion`);
  }
});

test('workspace not-found page renders a single h1 and 44px recovery links', async () => {
  const element = await WorkspaceNotFound();
  const html = renderToStaticMarkup(element);
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1, 'single h1 on not-found page');
  for (const href of ['/dashboard', '/dashboard/invitations', '/dashboard/templates']) {
    assert.ok(html.includes(`href="${href}"`), `not-found links to ${href}`);
  }
  assert.match(html, /min-h-11/);
});

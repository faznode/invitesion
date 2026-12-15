// DS-02 / DS-03 / DS-07: semantic tokens, >=44px touch targets, Hallmark Floor discipline, reduced-motion
// micro-interactions, and safe loading boundaries across customer receipts, event planner, workspace, and blueprint routes.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { PlannerEditor } from '../app/(customer)/dashboard/invitations/[id]/planner/planner-editor';
import { PrintButton } from '../app/(customer)/dashboard/receipts/[number]/print-button';

// `staff-link-form.tsx` imports a server action module (`./actions`) which pulls `drizzle` at load time; stub it for pure SSR testing.
const workspaceActionsPath = require.resolve('../app/(customer)/dashboard/workspace/actions');
require.cache[workspaceActionsPath] = {
  id: workspaceActionsPath,
  filename: workspaceActionsPath,
  loaded: true,
  exports: {
    createStaffLinkAction: async () => ({ status: 'idle' }),
  },
} as unknown as NodeJS.Module;
const { StaffLinkForm } = require('../app/(customer)/dashboard/workspace/staff-link-form') as typeof import('../app/(customer)/dashboard/workspace/staff-link-form');

const ROOT = process.cwd();
const source = (path: string) => readFileSync(join(ROOT, path), 'utf8');

const UI_FILES = [
  'app/(customer)/dashboard/receipts/page.tsx',
  'app/(customer)/dashboard/receipts/[number]/page.tsx',
  'app/(customer)/dashboard/receipts/[number]/print-button.tsx',
  'app/(customer)/dashboard/invitations/[id]/planner/page.tsx',
  'app/(customer)/dashboard/invitations/[id]/planner/planner-editor.tsx',
  'app/(customer)/dashboard/planner/page.tsx',
  'app/(customer)/dashboard/planner/[id]/page.tsx',
  'app/(customer)/dashboard/planner/[id]/planner-editor.tsx',
  'app/(customer)/dashboard/workspace/page.tsx',
  'app/(customer)/dashboard/workspace/staff-link-form.tsx',
  'app/(customer)/dashboard/event-blueprint/page.tsx',
] as const;

const INTERACTIVE_UI_FILES = [
  'app/(customer)/dashboard/receipts/page.tsx',
  'app/(customer)/dashboard/receipts/[number]/page.tsx',
  'app/(customer)/dashboard/receipts/[number]/print-button.tsx',
  'app/(customer)/dashboard/invitations/[id]/planner/planner-editor.tsx',
  'app/(customer)/dashboard/workspace/page.tsx',
  'app/(customer)/dashboard/workspace/staff-link-form.tsx',
] as const;

const RAW_PALETTE =
  /\b(?:bg|text|border|ring|divide|outline|accent|from|to|via)-(?:white|black|slate|gray|zinc|neutral|stone|red|rose|pink|fuchsia|purple|violet|indigo|blue|sky-\d|cyan|teal|emerald|green|lime|yellow|amber|orange|brand)(?:-\d{2,3})?(?:\/\d+)?\b/;

const DISALLOWED_SMALL_TARGET = /\b(?:min-h-8|min-h-9|min-h-10|h-9|h-10)\b/;
const DISALLOWED_MOTION = /\btransition-all\b|transition:\s*all\b|\btransition\s+(?:hover:|focus|group-hover|enabled:)/;
const DISALLOWED_EYEBROW = /\buppercase\s+tracking-(?:wide|wider|widest|\[)/;
const EMOJI_OR_DINGBAT = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
const TINY_TYPE = /\btext-\[(?:[0-9]|10)px\]/;
const HARDCODED_HEX = /#[0-9a-fA-F]{3,6}\b/;

test('DS-02: every owned user-ops page and client component uses semantic tokens only', () => {
  for (const file of UI_FILES) {
    const code = source(file);
    assert.doesNotMatch(code, RAW_PALETTE, `${file} carries a raw Tailwind palette or legacy brand class`);
    assert.doesNotMatch(code, HARDCODED_HEX, `${file} carries a hardcoded hex colour`);
    assert.doesNotMatch(code, /\bdark:/, `${file} carries a dark: variant on a light-only surface (DS-06)`);
    assert.doesNotMatch(code, /\bbackdrop-blur\b/, `${file} uses glass/backdrop-blur`);
    assert.doesNotMatch(code, /\bshadow-(?:sm|md|lg|xl|2xl)\b/, `${file} combines drop shadow with flat card hairlines`);
    assert.doesNotMatch(code, /\bfont-serif\b/, `${file} introduces serif typography outside guest templates`);
    assert.doesNotMatch(code, TINY_TYPE, `${file} uses sub-11px typography`);
    assert.doesNotMatch(code, /<main\b/, `${file} renders a duplicate <main> inside the dashboard shell`);
  }
});

test('DS-03 & Hallmark Floor: >=44px touch targets, focus-visible ring, reduced-motion transitions, zero emojis/eyebrows/middle-dots', () => {
  for (const file of UI_FILES) {
    const code = source(file);
    assert.doesNotMatch(code, DISALLOWED_SMALL_TARGET, `${file} keeps a sub-44px control size class`);
    assert.doesNotMatch(code, DISALLOWED_MOTION, `${file} uses transition-all or bare transition`);
    assert.doesNotMatch(code, DISALLOWED_EYEBROW, `${file} uses a tracked-uppercase eyebrow`);
    assert.doesNotMatch(code, EMOJI_OR_DINGBAT, `${file} contains an emoji or dingbat icon`);
    assert.doesNotMatch(code, /\s·\s/, `${file} uses a middle-dot-joined meta string`);
    assert.doesNotMatch(code, /←\s/, `${file} glues an arrow glyph to link text`);
    if (/\btransition-/.test(code) || /\btransition\[/.test(code)) {
      assert.match(code, /\bmotion-reduce:transition-none\b/, `${file} transitions without a reduced-motion guard`);
    }
  }
  for (const file of INTERACTIVE_UI_FILES) {
    const code = source(file);
    assert.match(code, /\b(?:min-h-11|h-11)\b/, `${file} is missing 44px touch target sizing`);
    assert.match(code, /\bfocus-visible:outline-ring\b/, `${file} is missing semantic focus-visible outline-ring`);
  }
});

test('receipts pages preserve flag gates, tabular numbers, copy button, and 44px print control', () => {
  const list = source('app/(customer)/dashboard/receipts/page.tsx');
  const detail = source('app/(customer)/dashboard/receipts/[number]/page.tsx');
  for (const code of [list, detail]) {
    assert.match(code, /if \(!isFlagOn\('RECEIPTS'\)\) notFound\(\);/);
    assert.match(code, /metadataBehindFlag\('RECEIPTS',/);
    assert.match(code, /\btabular-nums\b/);
    assert.match(code, /DashboardCopyButton/);
  }
  const printHtml = renderToStaticMarkup(createElement(PrintButton, { label: 'Print or save as PDF' }));
  assert.match(printHtml, /min-h-11/);
  assert.match(printHtml, /focus-visible:outline-ring/);
  assert.match(printHtml, /motion-reduce:transition-none/);
  assert.match(printHtml, /Print or save as PDF/);
});

test('event planner editor renders one h1, 44px controls, progressbar, and copy/save affordances', () => {
  const html = renderToStaticMarkup(
    createElement(PlannerEditor, {
      invitationId: 42,
      slug: 'budi-sari',
      eventType: 'wedding',
      locale: 'en',
      initial: {
        enabled: true,
        eventName: 'Budi & Sari Wedding',
        coordinatorName: 'Dina',
        coordinatorPhone: '08123456789',
        notes: 'Sound check at 08:00',
        checklist: [
          { title: 'Confirm sound check', done: true },
          { title: 'Print seating chart', done: false },
        ],
      },
    }),
  );
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1, 'single h1 on planner page');
  assert.equal((html.match(/<main\b/g) ?? []).length, 0, 'no duplicate main on planner page');
  assert.match(html, /role="progressbar"/);
  assert.match(html, /tabular-nums/);
  assert.match(html, /autoComplete="tel"|autocomplete="tel"/i);
  assert.match(html, /Copy phone/);
  assert.match(html, /min-h-11/);
  assert.match(html, /Save changes/);
});

test('workspace page and staff link form keep flag gates, confirmation guards, and 44px controls', () => {
  const page = source('app/(customer)/dashboard/workspace/page.tsx');
  assert.match(page, /if \(!isFlagOn\('WORKSPACES'\)\) notFound\(\);/);
  assert.match(page, /metadataBehindFlag\('WORKSPACES',/);
  assert.match(page, /ConfirmActionForm/);
  assert.match(page, /DashboardMetricStrip/);

  const formSource = source('app/(customer)/dashboard/workspace/staff-link-form.tsx');
  assert.match(formSource, /DashboardCopyButton/);
  const formHtml = renderToStaticMarkup(
    createElement(StaffLinkForm, {
      locale: 'en',
      roleNames: { manager: 'Manager', desk: 'Check-in desk' },
    }),
  );
  assert.match(formHtml, /h-11/);
  assert.match(formHtml, /min-h-11/);
  assert.match(formHtml, /Create link/);
});

test('DS-07: gated and redirect user-ops routes do not add loading.tsx that would commit HTTP 200 before notFound or redirect', () => {
  const gatedOrRedirectSegments = [
    'app/(customer)/dashboard/receipts/loading.tsx',
    'app/(customer)/dashboard/receipts/[number]/loading.tsx',
    'app/(customer)/dashboard/workspace/loading.tsx',
    'app/(customer)/dashboard/invitations/[id]/planner/loading.tsx',
    'app/(customer)/dashboard/planner/loading.tsx',
    'app/(customer)/dashboard/planner/[id]/loading.tsx',
    'app/(customer)/dashboard/event-blueprint/loading.tsx',
  ] as const;

  for (const loadingPath of gatedOrRedirectSegments) {
    assert.equal(existsSync(join(ROOT, loadingPath)), false, `${loadingPath} must not stream above a notFound/redirect check`);
  }
  assert.equal(
    existsSync(join(ROOT, 'app/(customer)/dashboard/invitations/[id]/loading.tsx')),
    true,
    'invitation leaf routes still inherit the gated invitations/[id]/loading.tsx skeleton',
  );
});

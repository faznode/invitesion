// DS-02 / DS-03: semantic tokens, 44px touch targets, reduced-motion discipline, and shared primitives across
// `app/(customer)/dashboard/customer-shell.tsx` and `components/dashboard/*`.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import './support/render-guest-page';
import { ConfirmActionForm } from '../components/dashboard/confirm-action-form';
import { DashboardCopyButton } from '../components/dashboard/copy-button';
import {
  DashboardEmptyState,
  DashboardMetricStrip,
  DashboardNotice,
  DashboardPageHeader,
  DashboardStatusBadge,
  DashboardSurface,
} from '../components/dashboard/dashboard-primitives';
import { rsvpTone } from '../components/dashboard/guest-filters';
import { RegistrationPanel } from '../components/dashboard/registration-panel';

const ROOT = process.cwd();
const DASHBOARD_COMPONENTS = readdirSync(join(ROOT, 'components/dashboard'))
  .filter((name) => name.endsWith('.tsx'))
  .sort()
  .map((name) => `components/dashboard/${name}`);

const OWNED_FILES = ['app/(customer)/dashboard/customer-shell.tsx', ...DASHBOARD_COMPONENTS];

const source = (path: string) => readFileSync(join(ROOT, path), 'utf8');

const RAW_PALETTE =
  /\b(?:bg|text|border|ring|divide|outline|from|to|via)-(?:white|black|slate|gray|zinc|neutral|stone|red|rose|pink|fuchsia|purple|violet|indigo|blue|sky-\d|cyan|teal|emerald|green|lime|yellow|amber|orange|brand)(?:-\d{2,3})?(?:\/\d+)?\b/;

const DISALLOWED_SMALL_TARGET = /\b(?:min-h-8|min-h-9|min-h-10|h-10)\b/;
const DISALLOWED_MOTION = /\btransition-all\b|transition:\s*all\b/;
const DISALLOWED_EYEBROW = /\buppercase\s+tracking-(?:wide|wider|widest)\b/;
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

test('DS-02: customer shell and every shared dashboard component use semantic tokens only', () => {
  for (const file of OWNED_FILES) {
    const code = source(file);
    assert.doesNotMatch(code, RAW_PALETTE, `${file} carries a raw Tailwind palette or legacy brand class`);
    assert.doesNotMatch(code, /\bdark:/, `${file} carries a dark: variant on a light-only surface (DS-06)`);
    assert.doesNotMatch(code, /\bbackdrop-blur\b/, `${file} uses glass/backdrop-blur`);
    assert.doesNotMatch(code, /\bshadow-sm\b/, `${file} combines shadow-sm with flat card hairlines`);
  }
});

test('DS-03 & Hallmark Floor: 44px touch targets, reduced-motion guards, no transition-all, no emoji, no tracked-uppercase headers', () => {
  for (const file of OWNED_FILES) {
    const code = source(file);
    assert.doesNotMatch(code, DISALLOWED_SMALL_TARGET, `${file} keeps a sub-44px control size class`);
    assert.doesNotMatch(code, DISALLOWED_MOTION, `${file} uses transition-all`);
    assert.doesNotMatch(code, DISALLOWED_EYEBROW, `${file} uses a tracked-uppercase eyebrow or header`);
    assert.doesNotMatch(code, EMOJI, `${file} contains an emoji icon`);
    if (/\btransition-/.test(code)) {
      assert.match(code, /\bmotion-reduce:transition-none\b/, `${file} transitions without a reduced-motion guard`);
    }
  }
});

test('customer shell includes a Skip to content link and neutral active nav indicator', () => {
  const shell = source('app/(customer)/dashboard/customer-shell.tsx');
  assert.match(shell, /href="#dashboard-content"/);
  assert.match(shell, />\s*Skip to content\s*</);
  assert.match(shell, /id="dashboard-content"/);
  assert.match(shell, /bg-janur/, 'single platform accent marks the active navigation item');
});

test('guest-filters rsvpTone returns semantic token washes for every reply state', () => {
  for (const status of ['CONFIRMED', 'MAYBE', 'DECLINED', 'PENDING', 'UNKNOWN']) {
    const cls = rsvpTone(status);
    assert.doesNotMatch(cls, RAW_PALETTE, `${status}: ${cls}`);
  }
  assert.match(rsvpTone('CONFIRMED'), /text-yes/);
  assert.match(rsvpTone('MAYBE'), /text-maybe/);
  assert.match(rsvpTone('DECLINED'), /text-no/);
  assert.match(rsvpTone('PENDING'), /text-muted-foreground/);
});

test('host-insights table headers are 100% English', () => {
  const insights = source('components/dashboard/host-insights.tsx');
  assert.doesNotMatch(insights, /\b(?:Kelompok|Membuka|Diundang)\b/);
  assert.match(insights, />Group<\/th>/);
  assert.match(insights, />Opened<\/th>/);
  assert.match(insights, />Invited<\/th>/);
});

test('shared dashboard primitives render clean semantic markup', () => {
  const header = renderToStaticMarkup(
    createElement(DashboardPageHeader, {
      title: 'Guest list',
      description: 'Track answers and sending status for this invitation.',
      backHref: '/dashboard/invitations/7/manage',
      backLabel: 'Control center',
      slug: 'budi-sari',
      badge: createElement(DashboardStatusBadge, { tone: 'yes', children: 'Live' }),
    }),
  );
  assert.match(header, /<h1[^>]*>Guest list<\/h1>/);
  assert.match(header, /href="\/dashboard\/invitations\/7\/manage"/);
  assert.match(header, /\/budi-sari/);
  assert.match(header, /text-yes[^>]*>Live<\/span>/);

  const metrics = renderToStaticMarkup(
    createElement(DashboardMetricStrip, {
      items: [
        { label: 'Guests', value: 0 },
        { label: 'Confirmed', value: 14, note: '14 people' },
        { label: 'Checked in', value: null },
      ],
    }),
  );
  assert.match(metrics, /<dt[^>]*>Guests<\/dt><dd[^>]*>0<\/dd>/, 'zero prints as 0');
  assert.match(metrics, /<dt[^>]*>Confirmed<\/dt><dd[^>]*>14<\/dd>/);
  assert.match(metrics, /<dt[^>]*>Checked in<\/dt><dd[^>]*>—<\/dd>/, 'missing prints as muted dash');
  assert.match(metrics, /tabular-nums/);

  const okNotice = renderToStaticMarkup(createElement(DashboardNotice, { tone: 'yes', children: 'Saved.' }));
  assert.match(okNotice, /role="status"/);
  const errNotice = renderToStaticMarkup(createElement(DashboardNotice, { tone: 'no', children: 'Could not save.' }));
  assert.match(errNotice, /role="alert"/);

  const surface = renderToStaticMarkup(createElement(DashboardSurface, { as: 'section', className: 'p-5', children: 'Body' }));
  assert.match(surface, /^<section class="rounded-xl border border-border bg-card p-5">Body<\/section>$/);

  const empty = renderToStaticMarkup(
    createElement(DashboardEmptyState, {
      title: 'No guests yet.',
      description: 'Add your first guest or import a spreadsheet.',
    }),
  );
  assert.match(empty, /No guests yet\./);

  const copyBtn = renderToStaticMarkup(createElement(DashboardCopyButton, { value: 'https://invitesion.test/i/demo', label: 'Copy link' }));
  assert.match(copyBtn, /min-h-11/);
  assert.match(copyBtn, /role="status"/);
  assert.match(copyBtn, /Copy link/);

  const confirm = renderToStaticMarkup(
    createElement(ConfirmActionForm, {
      action: async () => {},
      fields: { invitationId: 7 },
      triggerLabel: 'Close registration',
      confirmLabel: 'Confirm close',
    }),
  );
  assert.match(confirm, /type="button"/);
  assert.match(confirm, /min-h-11/);
  assert.match(confirm, /Close registration/);
  assert.doesNotMatch(confirm, /Confirm close/, 'confirmation button appears only after arming');
});

test('RegistrationPanel offers one-click Copy link when registration URL is open', () => {
  const html = renderToStaticMarkup(
    createElement(RegistrationPanel, {
      invitationId: 7,
      url: 'https://invitesion.test/register/tok123',
      pending: [],
      linkAction: async () => {},
      decisionAction: async () => {},
    }),
  );
  assert.match(html, /Copy link/);
  assert.match(html, /aria-label="Copy registration link"/);
  assert.match(html, /Replace the link/);
  assert.match(html, /Close registration/);
});

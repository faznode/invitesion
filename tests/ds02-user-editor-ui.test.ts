// DS-02 / DS-03: semantic platform tokens, >=44px touch targets, reduced-motion discipline, tactile section tabs,
// in-place save/conflict feedback, and preserved editor contracts across `app/(customer)/dashboard/invitations/[id]/edit/*`.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import './support/render-guest-page';
import { CardExportChoice } from '../app/(customer)/dashboard/invitations/[id]/edit/editor-card-export';
import { DesignLockNote } from '../app/(customer)/dashboard/invitations/[id]/edit/editor-design-lock';
import { EventSeatsField } from '../app/(customer)/dashboard/invitations/[id]/edit/editor-event-seats';
import { LinkPreviewCard } from '../app/(customer)/dashboard/invitations/[id]/edit/editor-link-preview';
import { GuestPasscodeChoice } from '../app/(customer)/dashboard/invitations/[id]/edit/editor-passcode';
import { ConflictBanner, SaveStatus, type EditorSave } from '../app/(customer)/dashboard/invitations/[id]/edit/editor-save';
import { GuestShareChoice } from '../app/(customer)/dashboard/invitations/[id]/edit/editor-share';
import { ThemeSwitch } from '../app/(customer)/dashboard/invitations/[id]/edit/editor-theme';
import type { AutosaveSnapshot } from '../lib/invitation/autosave';

const ROOT = process.cwd();
const EDIT_DIR = 'app/(customer)/dashboard/invitations/[id]/edit';
const OWNED_FILES = readdirSync(join(ROOT, EDIT_DIR))
  .filter((name) => name.endsWith('.tsx'))
  .sort()
  .map((name) => `${EDIT_DIR}/${name}`);

const source = (path: string) => readFileSync(join(ROOT, path), 'utf8');

const RAW_PALETTE =
  /\b(?:bg|text|border|ring|divide|outline|from|to|via|accent)-(?:white|black|slate|gray|zinc|neutral|stone|red|rose|pink|fuchsia|purple|violet|indigo|blue|sky-\d|cyan|teal|emerald|green|lime|yellow|amber|orange|brand)(?:-\d{2,3})?(?:\/\d+)?\b/;
const DISALLOWED_SMALL_TARGET = /\b(?:min-h-8|min-h-9|min-h-10|h-8|h-9|h-10)\b/;
const DISALLOWED_MOTION = /\btransition-all\b|transition:\s*all\b|["'`\s]transition["'`\s]/;
const DISALLOWED_EYEBROW = /\buppercase\s+tracking-(?:wide|wider|widest)\b/;
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

test('DS-02: every editor file uses semantic platform tokens only, with flat hairline surfaces', () => {
  assert.equal(OWNED_FILES.length, 13, 'all 13 files in the invitation editor route are checked');
  for (const file of OWNED_FILES) {
    const code = source(file);
    assert.doesNotMatch(code, RAW_PALETTE, `${file} carries a raw Tailwind palette or legacy brand class`);
    assert.doesNotMatch(code, /\bdark:/, `${file} carries a dark: variant on a light-only surface (DS-06)`);
    assert.doesNotMatch(code, /\bbackdrop-blur\b/, `${file} uses glass/backdrop-blur`);
    assert.doesNotMatch(code, /\bshadow-sm\b/, `${file} combines shadow-sm with flat hairline surfaces`);
  }
});

test('DS-03 & Hallmark Floor: >=44px controls, reduced-motion guards, no transition-all, no emoji, no tracked-uppercase eyebrows', () => {
  for (const file of OWNED_FILES) {
    const code = source(file);
    assert.doesNotMatch(code, DISALLOWED_SMALL_TARGET, `${file} keeps a sub-44px control size class`);
    assert.doesNotMatch(code, DISALLOWED_MOTION, `${file} uses transition-all or bare transition`);
    assert.doesNotMatch(code, DISALLOWED_EYEBROW, `${file} uses a tracked-uppercase eyebrow`);
    assert.doesNotMatch(code, EMOJI, `${file} contains an emoji icon`);
    if (/\btransition-/.test(code)) {
      assert.match(code, /\bmotion-reduce:transition-none\b/, `${file} transitions without motion-reduce:transition-none`);
    }
    if (/\banimate-spin\b/.test(code)) {
      assert.match(code, /\bmotion-reduce:animate-none\b/, `${file} spins without motion-reduce:animate-none`);
    }
    if (/\b(?:active:scale-|group-hover:-?translate-)/.test(code)) {
      assert.match(code, /\bmotion-reduce:transform-none\b/, `${file} transforms without motion-reduce:transform-none`);
    }
  }
});

test('editor provides tactile 44px section tabs, keyboard-accessible file inputs, and clean focus outlines', () => {
  const editor = source(`${EDIT_DIR}/editor.tsx`);
  assert.match(editor, /<nav aria-label="Invitation sections"/, 'tactile section tab bar for quick switching');
  assert.match(editor, /aria-current=\{active \? 'page' : undefined\}/);
  assert.match(editor, /type="file"[^>]*className="sr-only"/, 'file upload inputs stay keyboard-focusable');
  assert.match(editor, /has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring/);
  assert.doesNotMatch(editor, />→</, 'Control Center uses ChevronRight instead of a text arrow');
  assert.match(editor, /deadline:x\?\?null/, 'AR-55 null-clear for rsvp.deadline preserved');
  assert.match(editor, /maxGuestsPerRsvp:x\?Number\(x\):null/, 'AR-55 null-clear for rsvp.maxGuestsPerRsvp preserved');
});

function makeSave(overrides: Partial<AutosaveSnapshot>): EditorSave {
  return {
    snapshot: {
      status: 'saved',
      dirty: false,
      baseVersion: 2,
      conflictVersion: null,
      problem: null,
      savedAt: null,
      auto: false,
      ...overrides,
    },
    flush: () => {},
    overwrite: () => {},
    reload: () => {},
  };
}

test('SaveStatus and ConflictBanner render semantic tones, tabular-nums timestamps, and >=44px recovery controls', () => {
  const saved = renderToStaticMarkup(
    createElement(SaveStatus, { save: makeSave({ status: 'saved', savedAt: Date.UTC(2026, 11, 15, 10, 30) }), en: true }),
  );
  assert.match(saved, /role="status"/);
  assert.match(saved, /text-yes/);
  assert.match(saved, /tabular-nums/);
  assert.match(saved, /Saved at /);

  const failed = renderToStaticMarkup(
    createElement(SaveStatus, {
      save: makeSave({ status: 'failed', problem: { kind: 'retry', reason: 'network' } }),
      en: true,
    }),
  );
  assert.match(failed, /text-destructive/);
  assert.match(failed, /min-h-11[^>]*>.*Try again/);

  const conflict = renderToStaticMarkup(
    createElement(ConflictBanner, { save: makeSave({ status: 'conflict', conflictVersion: 3 }), en: true }),
  );
  assert.match(conflict, /role="alert"/);
  assert.match(conflict, /bg-butter\/55/);
  assert.equal((conflict.match(/\bmin-h-11\b/g) ?? []).length, 2, 'both conflict resolution buttons are >=44px');
  assert.match(conflict, /Load the latest version/);
  assert.match(conflict, /Keep this tab/);
});

test('editor sub-components render >=44px targets and semantic styling cleanly', () => {
  const lock = renderToStaticMarkup(
    createElement(DesignLockNote, { layout: 'Gapura', palette: 'Ivory', swatch: { bg: '#ffffff', accent: '#f0b91f', ink: '#17161b' } }),
  );
  assert.match(lock, /Design locked by the template/);
  assert.match(lock, /bg-muted\/50/);

  const preview = renderToStaticMarkup(
    createElement(LinkPreviewCard, {
      link: { slug: 'budi-sari', origin: 'https://invitesion.example', imageServed: false, inviteOnlyOn: false },
      eventType: 'wedding',
      config: { couple: { bride: { nickName: 'Sari' }, groom: { nickName: 'Budi' } }, settings: { title: 'Budi & Sari' } },
      coverOnly: false,
      dirty: false,
    }),
  );
  assert.match(preview, /dir="auto"/);
  assert.match(preview, /Copy link/);
  assert.match(preview, /min-h-11/);

  const passcode = renderToStaticMarkup(
    createElement(GuestPasscodeChoice, { invitationId: 7, initial: { enabled: true, setAt: '2026-12-15T10:00:00Z' } }),
  );
  assert.match(passcode, /Save the passcode/);
  assert.match(passcode, /Turn the passcode off/);
  assert.ok((passcode.match(/\bmin-h-11\b/g) ?? []).length >= 3, 'input, submit, and disable controls are >=44px');

  const cards = renderToStaticMarkup(
    createElement(CardExportChoice, { value: true, cardsHref: '/dashboard/invitations/7/cards', onChange: () => {} }),
  );
  assert.match(cards, /min-h-11/);
  assert.match(cards, /accent-primary/);

  const share = renderToStaticMarkup(createElement(GuestShareChoice, { value: true, classic: false, onChange: () => {} }));
  assert.match(share, /min-h-11/);
  assert.match(share, /accent-primary/);

  const theme = renderToStaticMarkup(
    createElement(ThemeSwitch, {
      options: [{ name: 'Sage Garden', tier: 'standard', palette: 'Sage', swatch: ['#fff', '#aaa', '#111'] }],
      tier: 'standard',
      design: 'Sage Garden',
      onPick: () => {},
    }),
  );
  assert.match(theme, /min-h-11/);
  assert.match(theme, /bg-butter\/45/);

  const seats = renderToStaticMarkup(
    createElement(EventSeatsField, { event: { id: 'ev-1', title: 'Talk', capacity: 40, whenFull: 'queue' }, offered: true, onChange: () => {} }),
  );
  assert.match(seats, /min-h-11/);
  assert.match(seats, /tabular-nums/);
});

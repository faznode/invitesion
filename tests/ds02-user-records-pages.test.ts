// DS-02 / DS-03: semantic platform tokens, >=44px touch targets, reduced-motion discipline, 100% English copy,
// and lively interaction contracts across `/dashboard/invitations/[id]/logs`, `/wishes`, `/cards`, `/history`,
// and `/memories`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import './support/render-guest-page';
import { HistoryAnnouncer } from '../app/(customer)/dashboard/invitations/[id]/history/restore-version';
import { GiftsSection } from '../app/(customer)/dashboard/invitations/[id]/logs/gifts-section';
import { GuestFilter } from '../app/(customer)/dashboard/invitations/[id]/logs/guest-filter';
import { GuestsSection } from '../app/(customer)/dashboard/invitations/[id]/logs/guests-section';
import { TablesSection } from '../app/(customer)/dashboard/invitations/[id]/logs/tables-section';
import { WishesBookCard } from '../app/(customer)/dashboard/invitations/[id]/wishes/book-card';

const ROOT = process.cwd();
const source = (path: string) => readFileSync(join(ROOT, path), 'utf8');

const UI_FILES = [
  'app/(customer)/dashboard/invitations/[id]/logs/page.tsx',
  'app/(customer)/dashboard/invitations/[id]/logs/tables-section.tsx',
  'app/(customer)/dashboard/invitations/[id]/logs/guest-filter.tsx',
  'app/(customer)/dashboard/invitations/[id]/logs/guests-section.tsx',
  'app/(customer)/dashboard/invitations/[id]/logs/gifts-section.tsx',
  'app/(customer)/dashboard/invitations/[id]/wishes/page.tsx',
  'app/(customer)/dashboard/invitations/[id]/wishes/book-card.tsx',
  'app/(customer)/dashboard/invitations/[id]/cards/page.tsx',
  'app/(customer)/dashboard/invitations/[id]/history/page.tsx',
  'app/(customer)/dashboard/invitations/[id]/history/restore-version.tsx',
  'app/(customer)/dashboard/invitations/[id]/memories/page.tsx',
] as const;

const RAW_PALETTE =
  /\b(?:bg|text|border|ring|divide|outline|accent|from|to|via)-(?:white|black|slate|gray|zinc|neutral|stone|red|rose|pink|fuchsia|purple|violet|indigo|blue|sky-\d|cyan|teal|emerald|green|lime|yellow|amber|orange|brand)(?:-\d{2,3})?(?:\/\d+)?\b/;

const DISALLOWED_SMALL_TARGET = /\b(?:min-h-8|min-h-9|min-h-10|h-10)\b/;
const DISALLOWED_MOTION = /\btransition-all\b|transition:\s*all\b/;
const DISALLOWED_EYEBROW = /\buppercase\s+tracking-(?:wide|wider|widest)\b/;
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

test('DS-02: logs, wishes, cards, history, and memories UI files use semantic platform tokens only', () => {
  for (const file of UI_FILES) {
    const code = source(file);
    assert.doesNotMatch(code, RAW_PALETTE, `${file} carries a raw Tailwind palette or legacy brand class`);
    assert.doesNotMatch(code, /\bdark:/, `${file} carries a dark: variant on a light-only surface (DS-06)`);
    assert.doesNotMatch(code, /\bbackdrop-blur\b/, `${file} uses glass/backdrop-blur`);
    assert.doesNotMatch(code, /\bshadow-(?:sm|md)\b/, `${file} combines shadow with flat card hairlines`);
  }
});

test('DS-03 & Hallmark Floor: >=44px targets, focus-visible rings, reduced-motion guards, no transition-all, no emoji, no tracked-uppercase eyebrows, no middle dots', () => {
  for (const file of UI_FILES) {
    const code = source(file);
    assert.doesNotMatch(code, DISALLOWED_SMALL_TARGET, `${file} keeps a sub-44px control size class`);
    assert.doesNotMatch(code, DISALLOWED_MOTION, `${file} uses transition-all`);
    assert.doesNotMatch(code, DISALLOWED_EYEBROW, `${file} uses a tracked-uppercase eyebrow`);
    assert.doesNotMatch(code, EMOJI, `${file} contains an emoji icon`);
    assert.doesNotMatch(code, / · /, `${file} joins metadata with a middle dot`);
    assert.doesNotMatch(code, /→/, `${file} glues an arrow glyph into copy`);
    assert.match(code, /\bfocus-visible:outline-ring\b/, `${file} sets visible semantic focus outlines`);
    if (/\btransition-/.test(code)) {
      assert.match(code, /\bmotion-reduce:transition-none\b/, `${file} transitions without a reduced-motion guard`);
    }
    if (/\banimate-spin\b/.test(code)) {
      assert.match(code, /\bmotion-reduce:animate-none\b/, `${file} spins without a reduced-motion guard`);
    }
  }
});

test('ADR-O25: residual Indonesian placeholder and id in logs and memories are 100% English', () => {
  const guests = source('app/(customer)/dashboard/invitations/[id]/logs/guests-section.tsx');
  assert.doesNotMatch(guests, /\bKursi\b/);
  assert.match(guests, /placeholder="Seat"/);

  const memories = source('app/(customer)/dashboard/invitations/[id]/memories/page.tsx');
  assert.doesNotMatch(memories, /foto-/);
  assert.match(memories, /id=\{`photos-\$\{review\}`\}/);
});

test('flag gates, metadataBehindFlag, and legacy seatingPlan import seam remain intact', () => {
  const logsPage = source('app/(customer)/dashboard/invitations/[id]/logs/page.tsx');
  assert.match(logsPage, /metadataBehindFlag\('HOST_LOGS'/);
  assert.match(logsPage, /if \(!isFlagOn\('HOST_LOGS'\)\) notFound\(\);/);
  assert.match(logsPage, /planTables\(access\.invitation\.config\)/);

  const tablesSection = source('app/(customer)/dashboard/invitations/[id]/logs/tables-section.tsx');
  assert.match(tablesSection, /action=\{importPlanTablesAction\}/);

  const wishesPage = source('app/(customer)/dashboard/invitations/[id]/wishes/page.tsx');
  assert.match(wishesPage, /isFlagOn\('WISHES_BOOK'\)/);
  assert.match(wishesPage, /dir="auto"/);

  const cardsPage = source('app/(customer)/dashboard/invitations/[id]/cards/page.tsx');
  assert.match(cardsPage, /metadataBehindFlag\('CARD_EXPORT'/);
  assert.match(cardsPage, /if \(!isFlagOn\('CARD_EXPORT'\)\) notFound\(\);/);

  const historyPage = source('app/(customer)/dashboard/invitations/[id]/history/page.tsx');
  assert.match(historyPage, /metadataBehindFlag\('VERSION_HISTORY'/);
  assert.match(historyPage, /if \(!isFlagOn\('VERSION_HISTORY'\)\) notFound\(\);/);

  const memoriesPage = source('app/(customer)/dashboard/invitations/[id]/memories/page.tsx');
  assert.match(memoriesPage, /if \(!isFlagOn\('POST_EVENT_MEMORY'\)\) notFound\(\);/);
  assert.match(memoriesPage, /dir="auto"/);
});

test('rendered components emit semantic markup, tabular numbers, dir="auto", and >=44px touch targets', () => {
  const tablesHtml = renderToStaticMarkup(
    createElement(TablesSection, {
      invitationId: 7,
      planPending: 2,
      tables: [
        { id: 1, name: 'VIP Family', capacity: 4, assigned: 5, over: true },
        { id: 2, name: 'Friends', capacity: null, assigned: 3, over: false },
      ],
    }),
  );
  assert.match(tablesHtml, /Copy tables from plan/);
  assert.match(tablesHtml, /Over capacity/);
  assert.match(tablesHtml, /tabular-nums/);
  assert.match(tablesHtml, /dir="auto"/);
  assert.match(tablesHtml, /min-h-11/);
  assert.match(tablesHtml, /h-11/);
  assert.doesNotMatch(tablesHtml, RAW_PALETTE);
  assert.doesNotMatch(tablesHtml, / · /);

  const filterHtml = renderToStaticMarkup(createElement(GuestFilter));
  assert.match(filterHtml, /id="host-logs-guest-search"/);
  assert.match(filterHtml, /role="status"/);
  assert.match(filterHtml, /h-11/);
  assert.match(filterHtml, /tabular-nums/);
  assert.doesNotMatch(filterHtml, RAW_PALETTE);

  const guestsHtml = renderToStaticMarkup(
    createElement(GuestsSection, {
      invitationId: 7,
      focus: 10,
      tables: [{ id: 1, name: 'VIP Family', capacity: 8 }],
      guests: [
        {
          guestId: 10,
          name: 'Budi & Sari',
          category: 'Family',
          tableId: 1,
          seat: 'A1',
          souvenirAt: new Date('2026-12-12T12:00:00Z'),
          checkedInAt: new Date('2026-12-12T11:30:00Z'),
        },
        {
          guestId: 11,
          name: 'Dewi',
          category: null,
          tableId: null,
          seat: null,
          souvenirAt: null,
          checkedInAt: null,
        },
      ],
    }),
  );
  assert.match(guestsHtml, /placeholder="Seat"/);
  assert.match(guestsHtml, /bg-butter\/35/);
  assert.match(guestsHtml, /dir="auto"/);
  assert.match(guestsHtml, /tabular-nums/);
  assert.match(guestsHtml, /min-h-11/);
  assert.doesNotMatch(guestsHtml, RAW_PALETTE);
  assert.doesNotMatch(guestsHtml, / · /);

  const giftsHtml = renderToStaticMarkup(
    createElement(GiftsSection, {
      invitationId: 7,
      guests: [{ guestId: 10, name: 'Budi & Sari', category: 'Family', tableId: null, seat: null, souvenirAt: null, checkedInAt: null }],
      sides: {
        applies: true,
        labels: { bride: 'Family of Sari (bride)', groom: 'Family of Budi (groom)' },
        order: ['bride', 'groom'],
      },
      gifts: [
        {
          id: 99,
          guestId: 10,
          giverName: 'Budi & Sari',
          kind: 'envelope',
          amount: 500_000,
          note: 'Warm wishes',
          receivedAt: new Date('2026-12-12T12:15:00Z'),
          side: 'bride',
        },
      ],
    }),
  );
  assert.match(giftsHtml, /name="requestKey"/);
  assert.match(giftsHtml, /dir="auto"/);
  assert.match(giftsHtml, /tabular-nums/);
  assert.match(giftsHtml, /min-h-11/);
  assert.match(giftsHtml, /h-11/);
  assert.doesNotMatch(giftsHtml, RAW_PALETTE);
  assert.doesNotMatch(giftsHtml, / · /);

  const bookHtml = renderToStaticMarkup(createElement(WishesBookCard, { invitationId: 7, visible: 12 }));
  assert.match(bookHtml, /href="\/dashboard\/invitations\/7\/wishes\/book"/);
  assert.match(bookHtml, /min-h-11/);
  assert.match(bookHtml, /tabular-nums/);
  assert.doesNotMatch(bookHtml, RAW_PALETTE);

  const announcerHtml = renderToStaticMarkup(
    createElement(HistoryAnnouncer, null, createElement('ol', null, createElement('li', null, 'Version 2'))),
  );
  assert.match(announcerHtml, /role="status"/);
  assert.doesNotMatch(announcerHtml, RAW_PALETTE);
});

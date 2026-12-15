// DS-02 / DS-03: semantic tokens, >=44px touch targets, reduced-motion discipline, 100% English copy,
// and lively interaction contracts across `/dashboard/guests`, `/dashboard/invitations/[id]/guests`,
// `/checkin`, and `/team`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import './support/render-guest-page';
import { CheckinScanner } from '../app/(customer)/dashboard/invitations/[id]/checkin/checkin-scanner';
import { AnswerOverview, GuestAnswers } from '../app/(customer)/dashboard/invitations/[id]/guests/answer-summary';
import {
  AddGuestInvites,
  GuestEventAnswers,
  GuestInvites,
  InviteOnlyPanel,
} from '../app/(customer)/dashboard/invitations/[id]/guests/event-access';
import { SeatsPanel } from '../app/(customer)/dashboard/invitations/[id]/guests/event-seats';
import { TeamInvite } from '../app/(customer)/dashboard/invitations/[id]/team/team-invite';

const ROOT = process.cwd();
const source = (path: string) => readFileSync(join(ROOT, path), 'utf8');

const UI_FILES = [
  'app/(customer)/dashboard/guests/page.tsx',
  'app/(customer)/dashboard/invitations/[id]/guests/page.tsx',
  'app/(customer)/dashboard/invitations/[id]/guests/answer-summary.tsx',
  'app/(customer)/dashboard/invitations/[id]/guests/event-access.tsx',
  'app/(customer)/dashboard/invitations/[id]/guests/event-seats.tsx',
  'app/(customer)/dashboard/invitations/[id]/guests/import/page.tsx',
  'app/(customer)/dashboard/invitations/[id]/checkin/page.tsx',
  'app/(customer)/dashboard/invitations/[id]/checkin/checkin-scanner.tsx',
  'app/(customer)/dashboard/invitations/[id]/team/page.tsx',
  'app/(customer)/dashboard/invitations/[id]/team/team-invite.tsx',
] as const;

const RAW_PALETTE =
  /\b(?:bg|text|border|ring|divide|outline|accent|from|to|via)-(?:white|black|slate|gray|zinc|neutral|stone|red|rose|pink|fuchsia|purple|violet|indigo|blue|sky-\d|cyan|teal|emerald|green|lime|yellow|amber|orange|brand)(?:-\d{2,3})?(?:\/\d+)?\b/;

const DISALLOWED_SMALL_TARGET = /\b(?:min-h-8|min-h-9|min-h-10|h-10)\b/;
const DISALLOWED_MOTION = /\btransition-all\b|transition:\s*all\b/;
const DISALLOWED_EYEBROW = /\buppercase\s+tracking-(?:wide|wider|widest)\b/;
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

test('DS-02: guests, check-in, and team pages use semantic platform tokens only', () => {
  for (const file of UI_FILES) {
    const code = source(file);
    assert.doesNotMatch(code, RAW_PALETTE, `${file} carries a raw Tailwind palette or legacy brand class`);
    assert.doesNotMatch(code, /\bdark:/, `${file} carries a dark: variant on a light-only surface (DS-06)`);
    assert.doesNotMatch(code, /\bbackdrop-blur\b/, `${file} uses glass/backdrop-blur`);
    assert.doesNotMatch(code, /\bshadow-(?:sm|md)\b/, `${file} combines shadow with flat card hairlines`);
  }
});

test('DS-03 & Hallmark Floor: 44px touch targets, reduced-motion guards, no transition-all, no emoji, no tracked-uppercase eyebrows, no middle-dot strings', () => {
  for (const file of UI_FILES) {
    const code = source(file);
    assert.doesNotMatch(code, DISALLOWED_SMALL_TARGET, `${file} keeps a sub-44px control size class`);
    assert.doesNotMatch(code, DISALLOWED_MOTION, `${file} uses transition-all`);
    assert.doesNotMatch(code, DISALLOWED_EYEBROW, `${file} uses a tracked-uppercase eyebrow or header`);
    assert.doesNotMatch(code, EMOJI, `${file} contains an emoji icon`);
    assert.doesNotMatch(code, / · /, `${file} joins metadata with a middle dot`);
    if (/\btransition-/.test(code)) {
      assert.match(code, /\bmotion-reduce:transition-none\b/, `${file} transitions without a reduced-motion guard`);
    }
  }
});

test('ADR-O25: previously Indonesian labels in answer-summary and team-invite are 100% English', () => {
  const summary = source('app/(customer)/dashboard/invitations/[id]/guests/answer-summary.tsx');
  assert.doesNotMatch(summary, /\b(?:terkecil|terbesar)\b/i);
  assert.match(summary, />Lowest<\/dt>/);
  assert.match(summary, />Highest<\/dt>/);

  const invite = source('app/(customer)/dashboard/invitations/[id]/team/team-invite.tsx');
  assert.doesNotMatch(invite, /Ajak anggota tim/i);
  assert.match(invite, /Invite a team member/);
});

test('rendered components emit semantic markup, tabular numbers, and 44px touch targets', () => {
  const answerHtml = renderToStaticMarkup(
    createElement(AnswerOverview, {
      questions: [
        {
          id: 'kids',
          label: 'Children',
          type: 'number',
          answered: 2,
          unanswered: 1,
          orphaned: false,
          options: [],
          numbers: { total: 3, min: 1, max: 2 },
        },
      ],
      events: [
        {
          id: 'reception',
          title: 'Reception',
          counts: { PENDING: 1, CONFIRMED: 4, DECLINED: 0, MAYBE: 1 },
          seats: 7,
          invited: 6,
          inviteOnly: false,
        },
      ],
    }),
  );
  assert.match(answerHtml, /tabular-nums/);
  assert.match(answerHtml, /Total<\/dt><dd[^>]*>3<\/dd>/);
  assert.match(answerHtml, /Lowest<\/dt><dd[^>]*>1<\/dd>/);
  assert.match(answerHtml, /Highest<\/dt><dd[^>]*>2<\/dd>/);
  assert.doesNotMatch(answerHtml, RAW_PALETTE);

  const guestAnswersHtml = renderToStaticMarkup(
    createElement(GuestAnswers, { lines: [{ key: 'q', label: 'Meal', value: 'Vegetarian' }] }),
  );
  assert.match(guestAnswersHtml, /min-h-11/);
  assert.doesNotMatch(guestAnswersHtml, RAW_PALETTE);

  const seatsHtml = renderToStaticMarkup(
    createElement(SeatsPanel, {
      standings: [
        {
          id: 'gala',
          title: 'Gala',
          capacity: 10,
          whenFull: 'queue',
          seatsTaken: 8,
          seatsLeft: 2,
          seatsOver: 0,
          waiting: [{ guestId: 1, name: 'Budi & Sari', party: 3, joinedAt: '2026-12-10T08:00:00Z' }],
        },
      ],
      unlisted: [],
    }),
  );
  assert.match(seatsHtml, /tabular-nums/);
  assert.match(seatsHtml, /data-seats-free-while-waiting/);
  assert.doesNotMatch(seatsHtml, RAW_PALETTE);

  const inviteOnlyEvents = [{ id: 'vip', title: 'VIP Dinner', invited: 5 }];
  const accessHtml = renderToStaticMarkup(
    createElement(
      'div',
      null,
      createElement(InviteOnlyPanel, { invitationId: 7, events: inviteOnlyEvents, categories: ['Family'] }),
      createElement(AddGuestInvites, { events: inviteOnlyEvents }),
      createElement(GuestInvites, {
        invitationId: 7,
        guestId: 2,
        guestName: 'Sari',
        events: inviteOnlyEvents,
        invited: new Set(['vip']),
      }),
      createElement(GuestEventAnswers, {
        invitationId: 7,
        guestId: 2,
        events: [
          { id: 'ceremony', title: 'Ceremony' },
          { id: 'vip', title: 'VIP Dinner' },
        ],
        answers: { ceremony: { status: 'CONFIRMED', attending: 2 } },
        maybe: true,
      }),
    ),
  );
  assert.match(accessHtml, /min-h-11/);
  assert.match(accessHtml, /h-11/);
  assert.match(accessHtml, /aria-pressed="true"/);
  assert.doesNotMatch(accessHtml, RAW_PALETTE);

  const scannerHtml = renderToStaticMarkup(
    createElement(CheckinScanner, {
      invitationId: 7,
      roster: [
        { id: 1, name: 'Budi', key: 'k1', checkedInAt: '2026-12-10T08:00:00Z' },
        { id: 2, name: 'Sari', key: 'k2', checkedInAt: null },
      ],
      manual: true,
      passesShown: true,
    }),
  );
  assert.match(scannerHtml, /tabular-nums/);
  assert.match(scannerHtml, /Connected/);
  assert.match(scannerHtml, /for="checkin-guest-search"/);
  assert.match(scannerHtml, /min-h-11/);
  assert.doesNotMatch(scannerHtml, RAW_PALETTE);

  const teamHtml = renderToStaticMarkup(createElement(TeamInvite, { invitationId: 7 }));
  assert.match(teamHtml, /Invite a team member/);
  assert.match(teamHtml, /min-h-11/);
  assert.match(teamHtml, /h-11/);
  assert.doesNotMatch(teamHtml, RAW_PALETTE);
});

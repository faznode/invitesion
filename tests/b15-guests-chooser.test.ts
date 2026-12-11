// Step B.15, part 3 (docs/build/phases.md, B.15 item (5); D-098): `/dashboard/guests` is a thin chooser into the
// per-invitation roster, not a second guest list.
// 1. Where the address leads is one pure rule: no invitation shows the empty state, one invitation goes straight to
//    its roster, an old `?invitation=<id>` link goes to that roster with its filter, several show the chooser.
// 2. The chooser writes nothing and lists no guest: no form, no action, no WhatsApp link, and it reads only the four
//    columns its counts need (no name, no phone). The retired list's action file is gone since the step's clean-up
//    (nineteenth session): the three database checks that drove its two actions drive the roster's actions instead
//    (`scripts/verify-roster-api.ts`, `scripts/verify-team-access-api.ts`, `scripts/verify-workspaces.ts`).
// 3. The roster carries what the retired list showed and it did not: the `Sent` tile.
// The pin of manual Mark as sent is `tests/b15-mark-as-sent.test.ts`. Fictional data only.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { guestsEntry, rosterHref } from '../lib/invitation/guests-chooser';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const CHOOSER = 'app/(customer)/dashboard/guests/page.tsx';
const ROSTER = 'app/(customer)/dashboard/invitations/[id]/guests/page.tsx';

test('the roster\u2019s address, with the filter an old link carried', () => {
  assert.equal(rosterHref(7), '/dashboard/invitations/7/guests');
  assert.equal(rosterHref(7, {}), '/dashboard/invitations/7/guests');
  assert.equal(rosterHref(7, { rsvp: 'CONFIRMED' }), '/dashboard/invitations/7/guests?rsvp=CONFIRMED');
  assert.equal(rosterHref(7, { q: 'Budi & Sari', rsvp: 'MAYBE' }), '/dashboard/invitations/7/guests?q=Budi+%26+Sari&rsvp=MAYBE');
  // An empty filter adds nothing, and nothing but the two filter keys is ever carried.
  assert.equal(rosterHref(7, { q: '', rsvp: '' }), '/dashboard/invitations/7/guests');
  assert.equal(rosterHref(7, { q: 'a', added: '1', error: 'x' } as { q: string }), '/dashboard/invitations/7/guests?q=a');
});

test('where /dashboard/guests leads: empty, straight to the one roster, or the chooser', () => {
  assert.deepEqual(guestsEntry([], {}), { kind: 'empty' });
  assert.deepEqual(guestsEntry([4], {}), { kind: 'roster', href: '/dashboard/invitations/4/guests' });
  assert.deepEqual(guestsEntry([4], { q: 'Sari' }), { kind: 'roster', href: '/dashboard/invitations/4/guests?q=Sari' });
  assert.deepEqual(guestsEntry([9, 4, 2], {}), { kind: 'choose' });
});

test('an old ?invitation=<id> link lands on that roster; an id that is not the host\u2019s is ignored, not answered', () => {
  assert.deepEqual(guestsEntry([9, 4, 2], { invitation: '4' }), { kind: 'roster', href: '/dashboard/invitations/4/guests' });
  assert.deepEqual(guestsEntry([9, 4, 2], { invitation: '2', rsvp: 'PENDING', q: 'Budi' }), { kind: 'roster', href: '/dashboard/invitations/2/guests?q=Budi&rsvp=PENDING' });
  // Somebody else's id, a missing one and text that is no id all fall back to what the host's own list decides.
  for (const invitation of ['5', '0', '-4', '4.5', '4abc', '', 'everyone']) {
    assert.deepEqual(guestsEntry([9, 4, 2], { invitation }), { kind: 'choose' }, `several invitations, ?invitation=${invitation}`);
    assert.deepEqual(guestsEntry([4], { invitation }), { kind: 'roster', href: '/dashboard/invitations/4/guests' }, `one invitation, ?invitation=${invitation}`);
    assert.deepEqual(guestsEntry([], { invitation }), { kind: 'empty' }, `no invitation, ?invitation=${invitation}`);
  }
});

test('the chooser decides with the rule, links with it, and neither writes nor lists a guest', () => {
  const page = source(CHOOSER);
  assert.match(page, /const entry = guestsEntry\(invites\.map\(\(inv\) => inv\.id\), query\);/);
  assert.match(page, /if \(entry\.kind === 'roster'\) redirect\(entry\.href\);/);
  assert.match(page, /href=\{rosterHref\(inv\.id\)\}/, 'each card opens its roster');
  assert.match(page, /href="\/dashboard\/templates"/, 'the empty state leads to making an invitation');

  assert.doesNotMatch(page, /<form|'use server'|from '\.\/actions'/, 'no form and no action');
  // The retired list's action file: no page, component or library imports it, so the app serves neither action.
  const files = (dir: string): string[] =>
    readdirSync(join(process.cwd(), dir), { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory() ? files(`${dir}/${entry.name}`) : /\.tsx?$/.test(entry.name) ? [`${dir}/${entry.name}`] : [],
    );
  const importers = ['app', 'components', 'lib'].flatMap(files).filter((path) => {
    const code = source(path);
    return /dashboard\/guests\/actions['"]/.test(code) || (path.startsWith('app/(customer)/dashboard/guests/') && /from '\.\/actions'/.test(code));
  });
  assert.deepEqual(importers, [], 'the retired list\u2019s actions are imported by nothing the app serves');
  // The step's clean-up (nineteenth session): the file itself is gone, and the chooser's folder holds its page only.
  assert.equal(existsSync(join(process.cwd(), 'app/(customer)/dashboard/guests/actions.ts')), false, 'the retired list\u2019s action file is gone');
  assert.deepEqual(readdirSync(join(process.cwd(), 'app/(customer)/dashboard/guests')), ['page.tsx'], 'the chooser is one page');
  assert.doesNotMatch(page, /guestWhatsApp|guestPath|guestLinkSegment|GuestWhatsAppAction|GuestFilters/, 'no guest row, no personal link');
  // Counts only: the five columns they need, never a whole guest row (names and phones stay in the roster). The fifth
  // is step E.4's slice 4: a waiting party has answered, so "No reply yet" reads the wait; it holds event ids, party
  // sizes and a time, and nothing that names or reaches a guest.
  assert.match(page, /\.select\(\{ invitationId: guests\.invitationId, rsvpStatus: guests\.rsvpStatus, attendingCount: guests\.attendingCount, sentAt: guests\.sentAt, rsvpWaiting: guests\.rsvpWaiting \}\)/);
  assert.doesNotMatch(page, /\.select\(\)\s*\.from\(guests\)/);
  assert.doesNotMatch(page, /guests\.(name|phone|slug|linkToken)\b/);
  // The host's own invitations only, and none that is deleted: the scope the list had.
  assert.match(page, /\.where\(and\(eq\(invitations\.userId, user\.id\), isNull\(invitations\.deletedAt\)\)\)/);
});

test('the roster shows six tiles, Sent among them', () => {
  const roster = source(ROSTER);
  assert.match(
    roster,
    /const metrics=\[\['Total guests',rows\.length\],\['Confirmed',rsvp\.CONFIRMED\],\['Maybe',rsvp\.MAYBE\],\['Sent',rows\.filter\(x=>x\.sentAt\)\.length\],\['Checked in',rows\.filter\(x=>x\.checkedInAt\)\.length\],\['Invitation opens',rows\.reduce\(\(n,x\)=>n\+x\.openedCount,0\)\]\];/,
  );
  assert.match(roster, /<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">\{metrics\.map\(/, 'six tiles: two, three, then six in a row');
});

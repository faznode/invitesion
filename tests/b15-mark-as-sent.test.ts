// Step B.15, part 3 (docs/build/phases.md, B.15 item (5)): what the step must not lose when `/dashboard/guests`
// becomes a chooser into the per-invitation roster.
// 1. Manual "Mark as sent" stays on the per-invitation roster: one form per guest posts the operation `sent` to
//    `updateGuestOperation`, which hands it to the roster writer, which stamps `sentAt`.
// 2. The `Sent` counter stays on a page a host reaches. When this pin was written only the all-guests page showed it;
//    the change that turned that page into a chooser added the `Terkirim` tile to the roster, which is the branch the
//    second test takes now (`tests/b15-guests-chooser.test.ts` holds the chooser and the six tiles).
// A pin of behaviour that exists, so it was green on its first run by design; the last test shows that each pin bites.
// Fictional data only.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const ROSTER = 'app/(customer)/dashboard/invitations/[id]/guests';
const roster = source(`${ROSTER}/page.tsx`);
const actions = source(`${ROSTER}/actions.ts`);
const allGuests = source('app/(customer)/dashboard/guests/page.tsx');

/** The roster's button: a form per guest that posts the operation `sent` to `updateGuestOperation`. */
const hasMarkAsSent = (page: string) =>
  /<Op id=\{id\} guest=\{g\.id\} value="sent" label=\{g\.sentAt\?'Kirim ulang':'Tandai dikirim'\}\/>/.test(page) &&
  /function Op\([^)]*\)\{return <form action=\{updateGuestOperation\}>.*<input type="hidden" name="operation" value=\{value\}\/>/.test(page);
/** A count of the guests whose invitation was marked as sent. */
const hasSentCounter = (page: string) => /\.filter\(\(?x\)?\s*=>\s*x\.sentAt\)\.length/.test(page);

test('manual Mark as sent is on the per-invitation roster, and it is a roster write', () => {
  assert.ok(hasMarkAsSent(roster), 'the button, its two labels and the operation it posts');
  assert.match(actions, /export async function updateGuestOperation\(formData: FormData\)/);
  assert.match(
    actions,
    /if \(ROSTER_OPERATIONS\.includes\(operation\)\) \{\s*const outcome = await rosterOperation\(caller, \{ invitationId, guestId, operation: operation as RosterOperation \}\);/,
    'the action hands a roster operation to the roster writer before anything else',
  );
  assert.match(source('lib/invitation/roster-outcomes.ts'), /export type RosterOperation = 'sent' \| 'checkin' \| 'undo-checkin';/);
  assert.match(
    source('lib/invitation/roster-next.ts'),
    /if \(input\.operation === 'sent'\) await tx\.update\(guests\)\.set\(\{ sentAt: new Date\(\) \}\)\.where\(where\);/,
    'the writer stamps the time; marking again stamps it again',
  );
});

test('the Sent counter is on a page a host reaches: the all-guests page until it is a chooser, then the roster', () => {
  assert.ok(hasSentCounter(allGuests) || hasSentCounter(roster), 'the counter is on neither page: the step lost it');
  if (hasSentCounter(allGuests)) {
    // The state before the chooser: that page lists guests itself, with its own counter and its own button.
    assert.match(allGuests, /<Metric label=\{en \? 'Sent' : 'Terkirim'\} value=\{rows\.filter\(\(x\) => x\.sentAt\)\.length\}\/>/);
    assert.match(allGuests, /<form action=\{markGuestSent\}>/);
  } else {
    assert.match(roster, /\['Terkirim',rows\.filter\(x=>x\.sentAt\)\.length\]/, 'the roster carries the counter the chooser no longer shows');
  }
});

test('each pin bites: a roster without the operation, a page without the counter', () => {
  assert.equal(hasMarkAsSent(roster.replace('value="sent"', 'value="seen"')), false);
  assert.equal(hasMarkAsSent(roster.replace('<form action={updateGuestOperation}>', '<form>')), false);
  assert.equal(hasMarkAsSent(''), false);
  assert.equal(hasSentCounter("const metrics=[['Total tamu',rows.length],['Check-in',rows.filter(x=>x.checkedInAt).length]];"), false);
  assert.equal(hasSentCounter("const metrics=[['Terkirim',rows.filter(x=>x.sentAt).length]];"), true, 'the shape the roster will carry');
  assert.equal(hasSentCounter('rows.filter((x) => x.sentAt).length'), true, 'the shape the all-guests page carries');
});

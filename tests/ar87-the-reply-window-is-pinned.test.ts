// AR-87 (docs/build/audit-register.md; accepted by the owner in the fifty-seventh session, 2026-12-11, D-154).
//
// The two reply writers do not decide a reply on the same read. The engine (`guest_rsvp`) decides inside its
// transaction, on the invitation's and the guest's rows it has just locked. The TypeScript writer (`submitRsvp`)
// decides on the rows `openInvitationFor` read before the transaction; `commitGuestRsvp` then reads, under its lock,
// only what the seats are counted with. A host's change committed in between (replies closed, an event removed, a
// question changed, a headcount lowered, the invitation unpublished) reaches that one reply through the engine and not
// through the TypeScript writer.
//
// The owner accepted this window as it stands, on one condition: it ends when the engine is the only reply writer
// (`BACKEND_RSVP=rust`; D-144, point 3). Nobody fixes the TypeScript writer meanwhile.
//
// This file holds the window to its size. Each test names one edge of it. A change that widens the window (a new read
// between the first read and the lock, a row handed to the commit instead of read under its lock, a seat counted before
// the lock) fails here instead of passing unannounced. A change that closes the window fails here too, on purpose:
// AR-87 is then closed in the register and this file is rewritten to pin the closed state.
//
// What a reply does inside the window is proven on a database by `scripts/verify-rsvp-capacity.ts`, scenario (7).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const action = source('app/i/[slug]/actions.ts');
const commit = source('lib/invitation/rsvp-commit.ts');
const engine = source('services/api/src/rsvp/http.rs');

const RULE =
  'AR-87: the owner accepted the window exactly as it stood on 2026-12-11 (D-154). Change it only together with the row in docs/build/audit-register.md and this test.';

const positions = (text: string, needle: string) => {
  const found: number[] = [];
  for (let at = text.indexOf(needle); at !== -1; at = text.indexOf(needle, at + needle.length)) found.push(at);
  return found;
};

const once = (text: string, needle: string, what: string) => {
  const found = positions(text, needle);
  assert.equal(found.length, 1, `${what} is expected once and was found ${found.length} times. ${RULE}`);
  return found[0];
};

/** The reply action alone: the file holds the wish action too, which opens the invitation the same way. */
const replyAction = () => {
  const from = once(action, 'export async function submitRsvp(', 'the reply action');
  const to = action.indexOf('\nasync function rsvpSaved(', from);
  assert.ok(to !== -1, 'the reply action ends where `rsvpSaved` begins');
  return action.slice(from, to);
};

/** The window opens at the TypeScript writer's first read and closes where its transaction starts. */
const OPENS = 'const context = await openInvitationFor(slug, guestSlug);';
const CLOSES = 'let outcome = await commitRsvp(rsvpKey);';

const windowSource = () => {
  const reply = replyAction();
  const from = once(reply, OPENS, 'the read that opens the window');
  const to = once(reply, CLOSES, 'the commit that closes the window');
  assert.ok(from < to, `the first read comes before the commit. ${RULE}`);
  return reply.slice(from + OPENS.length, to);
};

test('AR-87: the window exists only where the TypeScript writer writes', () => {
  // With `BACKEND_RSVP=rust` the action returns before the first read: the condition on which the window ends.
  const reply = replyAction();
  const engineBranch = once(reply, "if (backendFor('RSVP') === 'rust') {", 'the branch that hands the reply to the engine');
  assert.ok(engineBranch < reply.indexOf(OPENS), `the engine's branch comes first and always ends in a redirect. ${RULE}`);
});

test('AR-87: nothing new is awaited between the first read and the commit', () => {
  const awaited = [...windowSource().matchAll(/\bawait\s+([A-Za-z_$][\w$]*)\s*\(/g)].map((match) => match[1]);
  // The form key's lookup, the replay it may answer, and the limits. Each further read here makes the window longer.
  assert.deepEqual(awaited, ['lookupIdempotent', 'rsvpSaved', 'guestWriteRefusal'], RULE);
});

test('AR-87: the reply is decided once, on the rows read before the lock', () => {
  assert.equal(positions(action, 'decideGuestRsvp(').length, 1, `the action decides a reply in one place. ${RULE}`);
  assert.ok(
    windowSource().includes('decideGuestRsvp({ config: context.config, guest: context.guest, submission, flags, now: Date.now() })'),
    `the decision reads the context of the first read. ${RULE}`,
  );
  // The commit takes the decision as it is and never decides again; when it does, the window is closed.
  assert.doesNotMatch(commit, /\bdecideGuestRsvp\s*\(/, RULE);
});

test('AR-87: the commit is handed the decision and no row', () => {
  const block = /export type RsvpCommitInput = \{([\s\S]*?)\n\};/.exec(commit);
  assert.ok(block, 'the commit declares its input');
  const fields = [...block[1].matchAll(/^ {2}(\w+)\??:/gm)].map((match) => match[1]);
  // A config or a guest's row among these would be counted with as it was before the lock.
  assert.deepEqual(fields, ['invitationId', 'guestId', 'write', 'flags', 'scope', 'key', 'hash', 'now'], RULE);
});

test('AR-87: what the commit reads under its lock, and in which order', () => {
  const transaction = commit.slice(once(commit, 'return database.transaction(', 'the commit’s transaction'));
  const order = [
    // Only a live invitation is locked, so a deletion before the lock stores nothing (B-031).
    '.select({ config: invitations.config })',
    'isNull(invitations.deletedAt)',
    ".for('no key update')",
    ".for('update')",
    // The seats are counted with the config the locked read returned (D-134).
    'normalizeStoredConfig(invitation.config',
    'decideSeats(',
    'recordIdempotent(',
    '.update(guests)',
    'seatWaitingInTransaction(',
  ];
  const found = order.map((landmark) => once(transaction, landmark, `"${landmark}" in the commit`));
  assert.deepEqual(found, [...found].sort((a, b) => a - b), `the commit keeps its order: ${order.join(' → ')}. ${RULE}`);
  // Whether the invitation is still published and inside its active period is asked before the lock only: that is the
  // window. The engine asks it under its lock (`check_open`).
  assert.doesNotMatch(transaction, /invitations\.(status|expiresAt)/, RULE);
});

test('AR-87: the engine decides under its lock, so the window ends with the TypeScript writer', () => {
  const from = once(engine, 'pub async fn guest_rsvp(', 'the engine’s reply writer');
  const commitAt = engine.indexOf('tx.commit()', from);
  assert.ok(commitAt !== -1, 'the engine’s reply writer commits');
  let at = from;
  for (const landmark of [
    '.begin()',
    'select status, expires_at, config from invitations where id = $1 and deleted_at is null for no key update',
    'check_open(',
    'for update',
    'decide_guest_rsvp(',
  ]) {
    const next = engine.indexOf(landmark, at);
    assert.ok(next !== -1 && next < commitAt, `the engine reaches "${landmark}" in this order, inside its transaction. ${RULE}`);
    at = next + landmark.length;
  }
});

test('AR-87: the register says the window is accepted, on which condition, and names this file', () => {
  const row = source('docs/build/audit-register.md')
    .split('\n')
    .find((line) => line.startsWith('| **AR-87**'));
  assert.ok(row, 'the register holds a row for AR-87');
  assert.match(row, /ACCEPTED/, 'the row says the owner accepted the window');
  assert.ok(row.includes('D-154'), 'the row names the decision');
  assert.ok(row.includes('BACKEND_RSVP'), 'the row names the condition on which the window ends');
  assert.ok(row.includes('tests/ar87-the-reply-window-is-pinned.test.ts'), 'the row names the test that holds the window');
});

// Step B.13 (ADR-O24; contracts.md §11): the active period, one rule in one place. Before this step six readers compared
// `expires_at` inline and two writers computed the period's start inline, with no shared vector at the boundary. The
// rule is three pure functions (`lib/invitation/active-period.ts`), ported to the engine
// (`services/api/src/payment/decision.rs`); both suites run `contracts/vectors/active-period.json`
// (`services/api/tests/active_period_vectors.rs` is the engine's side).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
// The render support comes first: it stands in for `server-only`, which the readers below import.
import { fixtureGuest, formCount, LAYOUTS, renderGuestPage, withFamily } from './support/render-guest-page';
import { ACTIVE_PERIOD_MONTHS, activePeriodFor, activePeriodOver, addMonths } from '../lib/invitation/active-period';
import { inviteShareAvailable } from '../lib/invitation/invite-share';
import { invitationWritable } from '../lib/invitation/post-event';
import { cardExportState } from '../lib/invitation/print-card';
import * as publishRules from '../lib/invitation/publish-rules';
import { registrationOpen } from '../lib/invitation/roster-rules';
import { decideActivation } from '../lib/payment/settlement-decision';

// The month rule is evaluated in UTC, the time zone of every deployment and of the engine.
process.env.TZ = 'UTC';

type Vectors = {
  months: number;
  boundary: { name: string; expiresAt: string | null; now: string; over: boolean }[];
  start: { name: string; stored: { publishedAt: string | null; expiresAt: string | null }; now: string; expect: { publishedAt: string; expiresAt: string } }[];
  addMonths: { from: string; months: number; to: string }[];
};

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const vectors = JSON.parse(source('contracts/vectors/active-period.json')) as Vectors;
const at = (iso: string | null) => (iso === null ? null : new Date(iso));

test('the boundary is strict: active at the instant of expires_at, read-only one millisecond later', () => {
  assert.ok(vectors.boundary.length >= 6);
  for (const { name, expiresAt, now, over } of vectors.boundary) {
    assert.equal(activePeriodOver(at(expiresAt), new Date(now)), over, name);
    assert.equal(activePeriodOver(at(expiresAt), new Date(now).getTime()), over, `${name} (milliseconds)`);
  }
  const end = new Date('2027-12-07T03:00:00.000Z');
  assert.equal(activePeriodOver(end, end), false);
  assert.equal(activePeriodOver(end, end.getTime() + 1), true);
  assert.equal(activePeriodOver(null, Number.MAX_SAFE_INTEGER), false);
  assert.equal(activePeriodOver(undefined, new Date()), false);
  assert.ok(vectors.boundary.some((entry) => entry.over) && vectors.boundary.some((entry) => !entry.over));
});

test('the period is written once: twelve calendar months from the first publication, never extended', () => {
  assert.equal(vectors.months, ACTIVE_PERIOD_MONTHS);
  assert.equal(ACTIVE_PERIOD_MONTHS, 12);
  for (const { name, stored, now, expect } of vectors.start) {
    const period = activePeriodFor({ publishedAt: at(stored.publishedAt), expiresAt: at(stored.expiresAt) }, new Date(now));
    assert.deepEqual({ publishedAt: period.publishedAt.toISOString(), expiresAt: period.expiresAt.toISOString() }, expect, name);
  }
  // Acceptance case 5 (contracts.md §11), spelled out.
  assert.equal(activePeriodFor({}, new Date('2026-08-31T10:15:30.000Z')).expiresAt.toISOString(), '2027-08-31T10:15:30.000Z');
  assert.equal(activePeriodFor({}, new Date('2028-02-29T10:15:30.250Z')).expiresAt.toISOString(), '2029-02-28T10:15:30.250Z');
});

test('months are whole calendar months, clamped to the end of a shorter month, the time of day kept', () => {
  assert.ok(vectors.addMonths.length >= 6);
  for (const { from, months, to } of vectors.addMonths) assert.equal(addMonths(new Date(from), months).toISOString(), to, `${from} + ${months}`);
  assert.equal(publishRules.addMonths, addMonths, 'publish-rules re-exports the one implementation');
  assert.equal(publishRules.ACTIVE_PERIOD_MONTHS, ACTIVE_PERIOD_MONTHS);
});

test('acceptance case 4: a second paid order and a new publication keep both dates', () => {
  const published = new Date('2026-01-10T03:00:00.000Z');
  const expires = new Date('2027-01-10T03:00:00.000Z');
  const order = { invitationId: 7, templateId: null };
  const unpublished = { status: 'DRAFT', templateId: null, publishedAt: published, expiresAt: expires };
  const again = decideActivation(order, unpublished as never, new Date('2026-06-01T08:00:00.000Z'));
  assert.deepEqual(again, { kind: 'activated', publishedAt: published, expiresAt: expires });
  const afterTheEnd = decideActivation(order, unpublished as never, new Date('2027-03-01T08:00:00.000Z'));
  assert.deepEqual(afterTheEnd, { kind: 'activated', publishedAt: published, expiresAt: expires }, 'paying again does not renew (Q-O22 is not decided)');
  const first = decideActivation(order, { status: 'DRAFT', templateId: null, publishedAt: null, expiresAt: null } as never, new Date('2026-12-07T03:00:00.000Z'));
  assert.deepEqual(first, { kind: 'activated', publishedAt: new Date('2026-12-07T03:00:00.000Z'), expiresAt: new Date('2027-12-07T03:00:00.000Z') });
  assert.match(source('lib/invitation/publish.ts'), /const \{ publishedAt, expiresAt \} = activePeriodFor\(invitation, new Date\(\)\);/);
  assert.match(source('lib/payment/settlement-decision.ts'), /return \{ kind: 'activated', \.\.\.activePeriodFor\(invitation, paidAt\) \};/);
});

test('every reader asks the one rule: no inline comparison of an invitation\u2019s expires_at is left', () => {
  const readers = [
    'lib/invitation/public.ts',
    'lib/invitation/invite-share.ts',
    'lib/invitation/post-event.ts',
    'lib/invitation/print-card.ts',
    'lib/invitation/roster-rules.ts',
    'app/i/[slug]/actions.ts',
  ];
  for (const path of readers) {
    const text = source(path);
    assert.match(text, /activePeriodOver\(/, `${path} calls the rule`);
    assert.doesNotMatch(text, /\bexpiresAt(?:\.getTime\(\))?\s*[<>]=?/, `${path} compares nothing inline`);
  }
  // The engine's guest writes (replies and wishes through `check_open`) and its registration link ask its port.
  const port = source('services/api/src/payment/decision.rs');
  assert.match(port, /pub fn active_period_over\(expires_at: Option<PrimitiveDateTime>, now: PrimitiveDateTime\) -> bool \{\s*expires_at\.is_some_and\(\|at\| at < now\)/);
  assert.match(port, /pub fn active_period_for\(/);
  assert.match(source('services/api/src/guest_link.rs'), /status == "EXPIRED" \|\| active_period_over\(expires_at, now\)/);
  assert.match(source('services/api/src/roster/http.rs'), /if active_period_over\(link\.expires_at, now\) \{/);
  for (const path of ['services/api/src/guest_link.rs', 'services/api/src/roster/http.rs']) {
    assert.doesNotMatch(source(path), /expires_at\.is_some_and\(/, `${path} compares nothing inline`);
  }
});

test('acceptance case 3: past the period the page stays readable and takes no response; sharing and cards are off', () => {
  const end = new Date('2027-12-07T03:00:00.000Z');
  const events = [{ id: 'ev-reception', title: 'Reception (fictional)', startAt: '2027-05-01T09:00:00+07:00' }];
  for (const { label, familyId } of LAYOUTS) {
    const config = withFamily({ events } as never, familyId);
    const expired = renderGuestPage({ config, guest: fixtureGuest(), readOnly: true });
    assert.equal(formCount(expired), 0, `${label}: a read-only page takes no reply and no wish`);
    assert.ok(expired.includes('Reception (fictional)'), `${label}: the invitation stays readable`);
  }
  const invitation = { status: 'PUBLISHED', expiresAt: end };
  const onFamily = { theme: { familyId: 'gapura' } } as never;
  assert.equal(inviteShareAvailable(invitation, onFamily, end.getTime(), { FLAG_GUEST_SHARE: 'on' }), true);
  assert.equal(inviteShareAvailable(invitation, onFamily, end.getTime() + 1, { FLAG_GUEST_SHARE: 'on' }), false, 'the share action is off');
  const withCards = { settings: { cardExport: true } } as never;
  assert.equal(cardExportState(invitation, withCards, end.getTime(), { FLAG_CARD_EXPORT: 'on' }), 'available');
  assert.equal(cardExportState(invitation, withCards, end.getTime() + 1, { FLAG_CARD_EXPORT: 'on' }), 'expired');
  assert.equal(invitationWritable(invitation, end.getTime()), true);
  assert.equal(invitationWritable(invitation, end.getTime() + 1), false, 'a guest photo and a wish follow the same rule');
  // The page's read-only state is this rule and nothing else.
  assert.match(source('lib/invitation/public.ts'), /const expired = invitation\.status === 'EXPIRED' \|\| activePeriodOver\(invitation\.expiresAt, Date\.now\(\)\);/);
});

test('a reader at the boundary: a registration link is open at expires_at and closed one millisecond later', () => {
  const end = new Date('2027-12-07T03:00:00.000Z');
  const invitation = { status: 'PUBLISHED', expiresAt: end };
  assert.equal(registrationOpen(invitation, end), true);
  assert.equal(registrationOpen(invitation, new Date(end.getTime() + 1)), false);
  assert.equal(registrationOpen({ status: 'PUBLISHED', expiresAt: null }, end), true, 'no expiry, no end');
  assert.equal(registrationOpen({ status: 'DRAFT', expiresAt: end }, end), false, 'a draft has no open link');
  // The guests' photo upload and the wish form share one writable rule, which asks the same function.
  assert.match(source('lib/invitation/post-event.ts'), /if \(invitation\.status === 'DRAFT' \|\| invitation\.status === 'EXPIRED'\) return false;\s*return !activePeriodOver\(invitation\.expiresAt, now\);/);
});

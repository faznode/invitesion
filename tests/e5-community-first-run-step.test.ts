// Step E.5, the last part of its row (D-147, fifty-fourth session): a Community draft's first-run steps name the link.
//
// The dashboard's readiness strip has four steps. Its guests step said "Each gets their own link" for every invitation,
// which is the wrong lead for an event whose guests sign themselves up. Where `selfRegistrationEntry` answers `lead`
// (the Community profile, with `OCCASION_PROFILES` and `SELF_REGISTRATION` both on), the step names the registration
// link and opens the guests page at its panel. It words a step and reads one row; it opens nothing (D-143, point 1).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { guestsStep } from '../lib/invitation/guests-step';
import { selfRegistrationEntry } from '../lib/occasions/profiles';
import { OCCASIONS } from '../lib/occasions/registry';

const page = readFileSync(new URL('../app/(customer)/dashboard/page.tsx', import.meta.url), 'utf8');
const BOTH_ON = { FLAG_OCCASION_PROFILES: 'on', FLAG_SELF_REGISTRATION: 'on' };
const community = OCCASIONS.find((occasion) => occasion.id === 'community-event');
const wedding = OCCASIONS.find((occasion) => occasion.id === 'wedding');
const LIST = '/dashboard/invitations/9/guests';

test('E.5: for an invitation whose host writes the list, the guests step reads as it always did', () => {
  assert.deepEqual(guestsStep({ invitationId: 9, entry: 'offered', listed: 0, linkOpen: false, live: false }), { href: LIST, body: 'Each gets their own link', done: false });
  assert.deepEqual(guestsStep({ invitationId: 9, entry: 'offered', listed: 12, linkOpen: false, live: true }), { href: LIST, body: '12 on the list', done: true });
  // An open link changes nothing where the profile does not lead with it: the panel is offered on the page, not in the strip.
  assert.deepEqual(guestsStep({ invitationId: 9, entry: 'offered', listed: 0, linkOpen: true, live: true }), { href: LIST, body: 'Each gets their own link', done: false });
});

test('E.5: where self-registration leads, the step names the link and opens the guests page at its panel', () => {
  const PANEL = `${LIST}#registration`;
  assert.deepEqual(guestsStep({ invitationId: 9, entry: 'lead', listed: 0, linkOpen: false, live: false }), { href: PANEL, body: 'Guests sign up by a link', done: false });
  assert.deepEqual(guestsStep({ invitationId: 9, entry: 'lead', listed: 0, linkOpen: true, live: false }), { href: PANEL, body: 'Link works once you publish', done: true }, 'a draft’s link takes no registration yet');
  assert.deepEqual(guestsStep({ invitationId: 9, entry: 'lead', listed: 0, linkOpen: true, live: true }), { href: PANEL, body: 'Registration link is open', done: true });
  assert.deepEqual(guestsStep({ invitationId: 9, entry: 'lead', listed: 3, linkOpen: false, live: true }), { href: PANEL, body: '3 on the list', done: true }, 'approved guests count whether the link is still open or not');
  const panel = readFileSync(new URL('../components/dashboard/registration-panel.tsx', import.meta.url), 'utf8');
  assert.match(panel, /<section id="registration"/, 'the address the step opens exists on the guests page');
});

test('E.5: only the Community profile with both flags on changes the step; a flag only closes', () => {
  assert.ok(community && wedding);
  assert.equal(selfRegistrationEntry(community, BOTH_ON), 'lead');
  assert.equal(selfRegistrationEntry(wedding, BOTH_ON), 'offered');
  for (const env of [{}, { FLAG_OCCASION_PROFILES: 'on' }, { FLAG_SELF_REGISTRATION: 'on' }]) assert.equal(selfRegistrationEntry(community, env), 'offered', JSON.stringify(env));
});

test('E.5: the dashboard reads the entry and the link, and writes nothing', () => {
  assert.match(page, /const registrationOn = isFlagOn\('SELF_REGISTRATION'\);/);
  assert.match(page, /const guestEntry = registrationOn \? selfRegistrationEntry\(occasionOfInvitation\(\{ occasionId: current\.occasionId \?\? null, templateCategory: template\?\.category \?\? null \}\)\) : 'offered';/);
  // The link is looked up only where it is named, and only for this customer's own invitation (`id` is `current.id`).
  assert.match(page, /const \[registrationLink\] = guestEntry === 'lead' \? await db\.select\(\{ invitationId: guestRegistrationLinks\.invitationId \}\)\.from\(guestRegistrationLinks\)\.where\(eq\(guestRegistrationLinks\.invitationId, id\)\)\.limit\(1\) : \[\];/);
  assert.match(page, /\{ icon: Users, title: 'Guests', \.\.\.guestsStep\(\{ invitationId: id, entry: guestEntry, listed: summary\.total, linkOpen: registrationLink !== undefined, live \}\) \},/);
  assert.doesNotMatch(page, /\.(insert|update|delete)\(/, 'the dashboard page stores nothing');
  assert.doesNotMatch(page, /guestRegistrationLinks\.token/, 'and never loads the link’s secret');
});

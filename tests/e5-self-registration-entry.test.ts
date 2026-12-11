// Step E.5, slice 1 (D-143): self-registration is the default entry of the Community profile. The registry's row
// (`MODULE_STATES`, step E.1) says "on" for Community and "offered" for Organisation; `selfRegistrationEntry` is its
// first reader, and the host's guests page leads with the registration link where it answers `lead`. Both flags are
// off by default, so no host sees a difference until the owner opens them: the public form's notice is F.1's.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RegistrationPanel } from '../components/dashboard/registration-panel';
import { NICHE_PROFILES, selfRegistrationEntry } from '../lib/occasions/profiles';
import { OCCASIONS } from '../lib/occasions/registry';

const BOTH_ON = { FLAG_OCCASION_PROFILES: 'on', FLAG_SELF_REGISTRATION: 'on' };

test('E.5: the registry row decides: Community leads with self-registration, every other profile keeps the page as it was', () => {
  assert.deepEqual(NICHE_PROFILES.filter((profile) => profile.modules['self-registration'] === 'on').map((profile) => profile.id), ['community']);
  for (const occasion of OCCASIONS) {
    const expected = occasion.status === 'active' && occasion.nicheProfile === 'community' ? 'lead' : 'offered';
    assert.equal(selfRegistrationEntry(occasion, BOTH_ON), expected, occasion.id);
  }
  assert.ok(OCCASIONS.some((occasion) => selfRegistrationEntry(occasion, BOTH_ON) === 'lead'), 'at least one occasion leads with the link');
  assert.equal(selfRegistrationEntry(null, BOTH_ON), 'offered', 'an invitation known by its event type alone');
});

test('E.5: a flag only closes: with either flag off no occasion leads, the defaults included', () => {
  const closed: Array<Record<string, string>> = [
    {},
    { FLAG_OCCASION_PROFILES: 'on' },
    { FLAG_SELF_REGISTRATION: 'on' },
    { FLAG_OCCASION_PROFILES: 'on', FLAG_SELF_REGISTRATION: 'off' },
    { FLAG_OCCASION_PROFILES: 'off', FLAG_SELF_REGISTRATION: 'on' },
  ];
  for (const env of closed) {
    for (const occasion of OCCASIONS) assert.equal(selfRegistrationEntry(occasion, env), 'offered', `${occasion.id} ${JSON.stringify(env)}`);
  }
});

const action = async () => {};
const panel = (lead: boolean) =>
  renderToStaticMarkup(createElement(RegistrationPanel, { invitationId: 7, url: null, pending: [], linkAction: action, decisionAction: action, lead }));

test('E.5: the panel that leads says how guests arrive; the host still opens the link and still approves each request', () => {
  const leading = panel(true);
  assert.match(leading, /data-registration-lead/);
  assert.match(leading, /How guests arrive: self-registration/);
  assert.match(leading, /Each request waits for your approval/);
  assert.match(leading, /You can still add a guest by hand below\./);
  assert.match(leading, /Open registration/, 'the link is closed until the host opens it');

  const offered = panel(false);
  assert.doesNotMatch(offered, /data-registration-lead|How guests arrive/);
  assert.match(offered, /Share the registration link so guests can sign up themselves\./);
});

test('E.5: the panel tells the host when the link takes no registration yet, since a draft\'s link answers not found', () => {
  const draft = renderToStaticMarkup(createElement(RegistrationPanel, { invitationId: 7, url: null, pending: [], linkAction: action, decisionAction: action, lead: true, live: false }));
  assert.match(draft, /data-registration-not-live/);
  assert.match(draft, /This invitation is not live right now, so the registration link takes no registrations\. Share the link once the invitation is published and active\./);
  assert.doesNotMatch(panel(true), /data-registration-not-live/, 'a live invitation reads no such note');
  const page = readFileSync('app/(customer)/dashboard/invitations/[id]/guests/page.tsx', 'utf8');
  assert.match(page, /live=\{registrationOpen\(inv,new Date\(\)\)\}/, 'the rule the public page and both writers use');
});

test('E.5: the guests page draws the panel once: first for a profile that leads with it, in its old place otherwise', () => {
  const page = readFileSync('app/(customer)/dashboard/invitations/[id]/guests/page.tsx', 'utf8');
  assert.match(page, /const registrationLeads=registrationOn&&selfRegistrationEntry\(occasionOfInvitation\(\{occasionId:inv\.occasionId\?\?null,templateCategory:template\?\.category\?\?null\}\)\)==='lead';/);
  const first = page.indexOf('{registrationOn&&registrationLeads&&registrationPanel()}');
  const old = page.indexOf('{registrationOn&&!registrationLeads&&registrationPanel()}');
  assert.ok(first > 0 && old > 0);
  assert.ok(first < page.indexOf('<AnswerOverview '), 'leading: above the answers, the invite-only panel and the seats');
  assert.ok(page.indexOf('<SeatsPanel ') < old && old < page.indexOf('Add a guest'), 'otherwise: where it always was');
  assert.equal(page.split('<RegistrationPanel ').length - 1, 1, 'one panel, two places');
  // The reader decides an order and writes nothing.
  const profiles = readFileSync('lib/occasions/profiles.ts', 'utf8');
  assert.doesNotMatch(profiles, /@\/lib\/db|drizzle|use server/);
});

// Step E.3 (b) (docs/build/phases.md, Phase E): a creation for every active occasion, and what its profile declares.
//
// This file works at the rule both creation writers share (`creationDecision`, B-037): it creates nothing in a
// database. The writers against a database are `scripts/verify-creation-api.ts` (job `database`) and the engine's
// suite (job `rust`).
//
// It pins: (1) every active occasion is created on the form its category gives, stores its own occasion id, and is
// refused on any other form; (2) the invitation it stores finds its profile with the flag on and none with it off;
// (3) the editor names the profile's sections for it; (4) every field has a stored path, including D-158's five facts.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { ACTIVE_EVENT_TYPES, creationDecision, creationOccasionId, type CreationInput } from '../lib/invitation/creation-rules';
import { resolveEventType } from '../lib/invitation/template-event-types';
import { editorWordingFor } from '../lib/occasions/editor-wording';
import { activeProfileFor, nicheProfileOf, occasionOfInvitation } from '../lib/occasions/profiles';
import { OCCASIONS } from '../lib/occasions/registry';

const ON = { FLAG_OCCASION_PROFILES: 'true' };
const OFF = {};
const active = OCCASIONS.filter((occasion) => occasion.status === 'active');
const excluded = OCCASIONS.filter((occasion) => occasion.status === 'excluded');

const vectors = JSON.parse(readFileSync(join(process.cwd(), 'contracts/vectors/creation-rules.json'), 'utf8')) as {
  decisions: { name: string; input: CreationInput; expect: { kind: string } }[];
};
/** A creation the shared vectors accept, from a template; each occasion replaces its category and its form. */
const accepted = vectors.decisions.find(({ input, expect }) => expect.kind === 'write' && input.templateCategory !== null);

test('E.3 (b): the launch list is 23 active occasions and 4 excluded ones', () => {
  assert.equal(active.length, 23);
  assert.equal(excluded.length, 4);
  assert.ok(accepted, 'the vectors hold an accepted creation from a template');
});

test('E.3 (b): every active occasion is created on the form its category gives, and on no other', () => {
  assert.ok(accepted);
  for (const occasion of active) {
    const form = resolveEventType(occasion.id);
    assert.ok(form && ACTIVE_EVENT_TYPES.includes(form), `${occasion.id} has an active form`);
    const input: CreationInput = { ...accepted.input, templateCategory: occasion.id, eventType: form };
    assert.deepEqual(creationDecision(input), { kind: 'write' }, occasion.id);
    assert.equal(creationOccasionId(occasion.id), occasion.id, `${occasion.id} stores its own id`);

    for (const other of ACTIVE_EVENT_TYPES.filter((type) => type !== form)) {
      const refused = creationDecision({ ...input, eventType: other });
      assert.equal(refused.kind, 'creation', `${occasion.id} on ${other}`);
      assert.ok(refused.kind === 'creation' && refused.issues.some((issue) => issue.reason === 'event-type'));
    }
  }
});

test('E.3 (b): an excluded occasion is refused, first and alone', () => {
  assert.ok(accepted);
  for (const occasion of excluded) {
    const form = resolveEventType(occasion.id) ?? 'wedding';
    assert.deepEqual(
      creationDecision({ ...accepted.input, templateCategory: occasion.id, eventType: form }),
      { kind: 'creation', issues: [{ path: 'templateCategory', reason: 'category-excluded' }] },
      occasion.id,
    );
  }
});

test('E.3 (b): the stored invitation finds its profile with the flag on, and the editor names its sections', () => {
  for (const occasion of active) {
    const form = resolveEventType(occasion.id) as string;
    const stored = occasionOfInvitation({ occasionId: creationOccasionId(occasion.id), templateCategory: occasion.id });
    assert.equal(stored?.id, occasion.id);

    const profile = activeProfileFor(occasion.id, ON);
    assert.ok(profile, `${occasion.id} has a profile`);
    assert.equal(profile.id, occasion.nicheProfile);
    assert.equal(profile, nicheProfileOf(occasion));
    assert.equal(activeProfileFor(occasion.id, OFF), null, 'off, no profile is read (the rollback)');

    const wording = editorWordingFor(form, occasion.id, ON);
    for (const text of [wording.profileTab, wording.profileDesc, wording.profileSummary, wording.eventsTab]) {
      assert.ok(text.trim().length > 0, `${occasion.id} names every section`);
    }
    assert.equal(editorWordingFor(form, occasion.id, OFF).source, 'form');
  }
});

test('E.3 (a): every profile field has a path and the five facts use the existing D-158 paths', () => {
  const unstored: string[] = [];
  for (const occasion of active) {
    const profile = nicheProfileOf(occasion);
    assert.ok(profile);
    const asked = profile.fields.filter((field) => !field.occasions || field.occasions.includes(occasion.id));
    assert.ok(asked.some((field) => field.required), `${occasion.id} is asked for a name`);
    for (const field of asked) {
      if (field.stored === null) unstored.push(`${occasion.id}: ${field.id}`);
      else assert.match(field.stored, /^[a-zA-Z]+(\.[a-zA-Z[\]]+)+$/, `${occasion.id}: ${field.id} names a field of the contract`);
    }
  }
  assert.deepEqual(unstored, []);
  const paths = Object.fromEntries(active.flatMap((occasion) => nicheProfileOf(occasion)!.fields.map((field) => [field.id, field.stored])));
  assert.equal(paths['years-together'], 'ceremonyProfile.ceremonyNote');
  assert.equal(paths['school-and-class'], 'ceremonyProfile.achievement');
  assert.equal(paths['years-of-service'], 'corporateProfile.description');
  assert.equal(paths['parents-names'], 'ceremonyProfile.ceremonyNote');
  assert.equal(paths.announcement, 'ceremonyProfile.thanksgivingTitle');
});

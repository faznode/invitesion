// E.2, its rule (ADR-O18; docs/build/phases.md, Phase E): which occasion id a creation stores, and how a stored
// invitation finds its occasion. The column and the two writers that store it are the rest of the step.
//
// This file pins: (1) the shared vectors hold what the rule decides, for every catalog category and for names that are
// not one (the engine's suite runs the same cases, `services/api/tests/creation_vectors.rs`); (2) the rule agrees with
// the registry: an active occasion stores its own id, an excluded one and a form name store nothing; (3) a stored
// invitation keeps working: its stored id wins, an invitation without one is found by its template's category as
// before, and one with neither is known by its event type alone; (4) off, the flag gives a stored invitation no profile.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { CORE_EVENT_TYPES, creationOccasionId } from '../lib/invitation/creation-rules';
import { templateEventTypes } from '../lib/invitation/template-event-types';
import { activeProfileFor, occasionOfInvitation } from '../lib/occasions/profiles';
import { OCCASIONS } from '../lib/occasions/registry';

const vectors = JSON.parse(readFileSync(join(process.cwd(), 'contracts/vectors/creation-rules.json'), 'utf8')) as {
  occasionIds: { templateCategory: string | null; expect: string | null }[];
};

test('E.2: the vectors hold the occasion id the rule stores, for every catalog category', () => {
  const categories = vectors.occasionIds.map((entry) => entry.templateCategory);
  for (const category of Object.keys(templateEventTypes)) assert.ok(categories.includes(category), `${category} is a case`);
  assert.ok(categories.includes(null), 'a creation without a template is a case');
  for (const { templateCategory, expect } of vectors.occasionIds) {
    assert.equal(creationOccasionId(templateCategory), expect, String(templateCategory));
  }
});

test('E.2: an active occasion stores its own id; an excluded one, a form name and no template store nothing', () => {
  for (const occasion of OCCASIONS) {
    assert.equal(creationOccasionId(occasion.id), occasion.status === 'active' ? occasion.id : null, occasion.id);
    assert.equal(creationOccasionId(occasion.pages.eventType === occasion.id ? 'no-such-name' : occasion.pages.eventType), null, 'an address is not an id');
  }
  for (const form of CORE_EVENT_TYPES) {
    if (!Object.hasOwn(templateEventTypes, form)) assert.equal(creationOccasionId(form), null, `${form} is a form, not an occasion`);
  }
  assert.equal(creationOccasionId(null), null);
  assert.equal(creationOccasionId('toString'), null, 'an inherited property name is not a category');
});

test('E.2: a stored invitation finds its occasion by its stored id, then by its template, then not at all', () => {
  assert.equal(occasionOfInvitation({ occasionId: 'anniversary', templateCategory: 'wedding' })?.id, 'anniversary', 'the stored id wins');
  assert.equal(occasionOfInvitation({ occasionId: null, templateCategory: 'graduation' })?.id, 'graduation', 'as before the step');
  assert.equal(occasionOfInvitation({ occasionId: 'no-such-occasion', templateCategory: 'graduation' })?.id, 'graduation', 'an unknown stored id falls back');
  assert.equal(occasionOfInvitation({ occasionId: null, templateCategory: null }), null, 'known by its event type alone');
  for (const form of CORE_EVENT_TYPES) {
    if (!Object.hasOwn(templateEventTypes, form)) {
      assert.equal(occasionOfInvitation({ occasionId: null, templateCategory: form }), null, `a row seeded on the form ${form}`);
    }
  }

  const excluded = OCCASIONS.find((occasion) => occasion.status === 'excluded');
  assert.ok(excluded);
  const found = occasionOfInvitation({ occasionId: null, templateCategory: excluded.id });
  assert.equal(found?.id, excluded.id, 'a stored invitation of an excluded category is still found');
  assert.equal(activeProfileFor(excluded.id, { FLAG_OCCASION_PROFILES: 'on' }), null, 'and has no profile');
});

test('E.2: off, the flag gives a stored invitation no profile; on, the profile of its occasion', () => {
  const stored = { occasionId: 'anniversary', templateCategory: 'anniversary' };
  const occasion = occasionOfInvitation(stored);
  assert.ok(occasion);
  assert.equal(activeProfileFor(occasion.id, {}), null);
  assert.equal(activeProfileFor(occasion.id, { FLAG_OCCASION_PROFILES: 'on' })?.id, 'couple', 'an anniversary gets the couple\u2019s profile (AR-38)');
});

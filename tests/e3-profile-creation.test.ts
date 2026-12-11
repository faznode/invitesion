import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ACTIVE_EVENT_TYPES, creationDecision } from '../lib/invitation/creation-rules';
import { resolveEventType } from '../lib/invitation/template-event-types';
import { themeSwitchOptions } from '../lib/invitation/theme-switch';
import { EMPTY_TRIAL_INPUT, initialDraftConfig, trialFieldsFor, trialSaveIssues } from '../lib/invitation/trial';
import { hasHonouree } from '../lib/invitation/publish-rules';
import { OCCASIONS } from '../lib/occasions/registry';
import { creationEventType } from '../lib/occasions/profile-form';

const on = { FLAG_OCCASION_PROFILES: 'on' };
const types = { couple: 'wedding', celebrant: 'birthday', 'family-arrival': 'tasyakuran', organisation: 'corporate', community: 'corporate' };

test('E.3: the selected writer accepts exactly the enabled form, never an excluded occasion or a mismatched form', () => {
  for (const occasion of OCCASIONS) {
    for (const env of [on, {}]) {
      const form = creationEventType(occasion.id, env);
      assert.equal(form, env === on && occasion.nicheProfile ? types[occasion.nicheProfile] : resolveEventType(occasion.id));
      for (const eventType of ACTIVE_EVENT_TYPES) {
        const decision = creationDecision({ eventType, templateCategory: occasion.id, templateCatalogId: null, templateTier: 'standard', config: {} }, env);
        assert.equal(decision.kind, occasion.status === 'active' && form === eventType ? 'write' : 'creation', `${occasion.id} / ${eventType}`);
      }
      if (occasion.status === 'active') assert.ok(themeSwitchOptions(form!, undefined, undefined, occasion.id).length, occasion.id);
    }
  }
});

test('E.3: the wizard asks for the right names, including two partners but no extra birthday or ceremony fields', () => {
  for (const occasion of OCCASIONS.filter((entry) => entry.status === 'active')) {
    const form = creationEventType(occasion.id, on)!;
    const fields = trialFieldsFor(form, undefined, occasion.id, on);
    assert.doesNotMatch(JSON.stringify(fields), /thanksgiving/i);
    assert.equal(fields.secondRequired, occasion.nicheProfile === 'couple');
    const issues = trialSaveIssues(form, { ...EMPTY_TRIAL_INPUT, first: 'Alex' }, undefined, occasion.id, on);
    assert.deepEqual(issues.map((issue) => issue.field), fields.secondRequired ? ['second'] : []);
    assert.deepEqual(trialFieldsFor(form, undefined, occasion.id, {}), trialFieldsFor(form));
  }
});

test('E.3: a profile draft supplies the publish name and D-158 paths with an optional date', () => {
  const input = { ...EMPTY_TRIAL_INPUT, first: 'Alex', second: 'Sam', fact: 'Class of 27' };
  const build = (id: string) => {
    const form = creationEventType(id, on)!;
    const { config } = initialDraftConfig({}, form, { input, key: 'test' }, on, id);
    assert.ok(hasHonouree(form, config), id);
    assert.equal(config.events, undefined);
    return config;
  };
  const pair = build('anniversary');
  assert.equal(pair.couple?.bride?.fullName, 'Alex');
  assert.equal(pair.couple?.groom?.fullName, 'Sam');
  assert.equal(pair.ceremonyProfile?.ceremonyNote, input.fact);
  const graduate = build('graduation');
  assert.equal(graduate.birthdayPerson?.fullName, 'Alex');
  assert.equal(graduate.ceremonyProfile?.achievement, input.fact);
  assert.equal(graduate.ceremonyProfile?.thanksgivingCategory, 'graduation');
  assert.equal(build('retirement').corporateProfile?.description, input.fact);
  for (const id of ['baby-shower', 'gender-reveal']) {
    const family = build(id);
    assert.equal(family.ceremonyProfile?.ceremonyNote, 'Alex');
    assert.equal(family.ceremonyProfile?.thanksgivingTitle, 'Sam');
    assert.equal(family.corporateProfile, undefined);
  }
  for (const id of ['community-event', 'reunion', 'shows']) {
    assert.equal(build(id).corporateProfile?.organizationName, 'Sam');
  }
  assert.equal(build('birthday').ceremonyProfile, undefined, 'a stray milestone cannot populate another form');
});

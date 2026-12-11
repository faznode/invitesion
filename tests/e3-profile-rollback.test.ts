import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildGuestView } from '../components/invitation/guest-view';
import { themeSwitchOptions } from '../lib/invitation/theme-switch';
import { EMPTY_TRIAL_INPUT, initialDraftConfig } from '../lib/invitation/trial';
import { trialPreviewInvitation, trialPreviewProps } from '../lib/invitation/trial-preview';
import { hasHonouree } from '../lib/invitation/publish-rules';
import { editorWordingFor, formEditorWording } from '../lib/occasions/editor-wording';
import { familyNameChange, legacyCoupleHeadline } from '../lib/occasions/legacy-profile';
import { creationEventType } from '../lib/occasions/profile-form';
import { OCCASIONS } from '../lib/occasions/registry';

const on = { FLAG_OCCASION_PROFILES: 'on' };
const off = { FLAG_OCCASION_PROFILES: 'off' };
const input = { ...EMPTY_TRIAL_INPUT, first: 'Alex', second: 'Morgan', fact: 'Milestone 42' };

test('rollback: old and new drafts keep their own storage, names and theme choices in both modes', () => {
  const changed: string[] = [];
  for (const { id, status } of OCCASIONS) {
    if (status !== 'active') continue;
    const old = creationEventType(id, off)!;
    if (old !== creationEventType(id, on)) changed.push(id);
    for (const created of [on, off]) {
      const type = creationEventType(id, created)!;
      const { config } = initialDraftConfig({}, type, { input, key: 'rollback' }, created, id);
      const draft = trialPreviewInvitation(type, config, { occasionId: id });
      const copy = structuredClone(draft);
      for (const mode of [off, on, off]) {
        const wording = editorWordingFor(type, id, mode);
        if (mode === off && type === old) assert.deepEqual(wording, formEditorWording(type));
        const stored = trialPreviewProps(draft, config).config;
        // The old wizard collected nicknames only, except for corporate events. A nickname is not a full name.
        assert.equal(hasHonouree(type, stored), created === on || type === 'corporate', id);
        assert.match(JSON.stringify(stored), /Alex/, id);
        assert.ok(themeSwitchOptions(type, undefined, undefined, id).length, id);
      }
      assert.deepEqual(draft, copy);
    }
  }
  assert.deepEqual(changed.sort(), ['anniversary', 'community-event', 'graduation', 'retirement']);
});

test('rollback: a saved milestone still renders and has an input, but cannot cross to an unrelated occasion', () => {
  const previous = process.env.FLAG_OCCASION_PROFILES;
  try {
    for (const id of ['anniversary', 'graduation', 'retirement']) {
      const type = creationEventType(id, on)!;
      const { config } = initialDraftConfig({}, type, { input, key: 'rollback' }, on, id);
      const view = (occasionId: string | null) => buildGuestView(trialPreviewProps(trialPreviewInvitation(type, config, { occasionId }), config));
      for (const mode of [on, off, on]) {
        process.env.FLAG_OCCASION_PROFILES = mode.FLAG_OCCASION_PROFILES;
        assert.equal(view(id).ceremonyProfile?.rows[0].value, input.fact);
        assert.ok(editorWordingFor(type, id, mode).form?.fields.fact);
        assert.equal(view(null).ceremonyProfile, null);
        assert.equal(view(type).ceremonyProfile, null);
      }
    }
  } finally {
    if (previous === undefined) delete process.env.FLAG_OCCASION_PROFILES;
    else process.env.FLAG_OCCASION_PROFILES = previous;
  }
});

test('community programmes follow the stored form across rollback and never appear on unrelated legacy pages', () => {
  const previous = process.env.FLAG_OCCASION_PROFILES;
  const config = { corporateProfile: { eventName: 'Market day', organizationName: 'Market group', agenda: [{ title: 'Welcome' }] } };
  const view = (type: 'corporate' | 'tasyakuran', occasionId: string | null) =>
    buildGuestView(trialPreviewProps(trialPreviewInvitation(type, config, { occasionId }), config));
  try {
    for (const mode of [on, off, on]) {
      process.env.FLAG_OCCASION_PROFILES = mode.FLAG_OCCASION_PROFILES;
      const modern = view('corporate', 'community-event');
      assert.equal(modern.programme?.agenda[0]?.title, 'Welcome');
      assert.equal(modern.organiser, 'Market group');
      const legacy = view('tasyakuran', 'community-event');
      assert.equal(legacy.programme?.agenda[0]?.title, mode === on ? 'Welcome' : undefined);
      assert.equal(legacy.organiser, mode === on ? 'Market group' : undefined);
      for (const other of [null, 'graduation', 'gender-reveal']) {
        assert.equal(view('tasyakuran', other).programme, null);
        assert.equal(view('tasyakuran', other).organiser, undefined);
      }
    }
  } finally {
    if (previous === undefined) delete process.env.FLAG_OCCASION_PROFILES;
    else process.env.FLAG_OCCASION_PROFILES = previous;
  }
});

test('legacy names: partial, oversized or independently edited headlines are not replaced', () => {
  const pair = { bride: { fullName: 'Alex' }, groom: { fullName: 'Sam' } };
  const reversed = { ...pair, displayOrder: 'groom-first' as const };
  assert.equal(legacyCoupleHeadline({}, { bride: pair.bride }, 'Our day'), undefined);
  assert.equal(legacyCoupleHeadline({}, pair, 'Our day'), undefined);
  assert.equal(legacyCoupleHeadline({}, pair), 'Alex & Sam');
  assert.equal(legacyCoupleHeadline(pair, reversed, 'Alex & Sam'), 'Sam & Alex');
  assert.equal(legacyCoupleHeadline(pair, { ...pair, groom: { fullName: 'x'.repeat(160) } }, 'Alex & Sam'), undefined);
  const old = { nickName: 'Alex', ceremonyNote: 'A personal message' };
  assert.equal({ ...old, ...familyNameChange(old, 'Sam') }.ceremonyNote, old.ceremonyNote);
  assert.equal(familyNameChange({ honoureeName: 'Alex', ceremonyNote: 'Alex' }, 'Sam').ceremonyNote, 'Sam');
});

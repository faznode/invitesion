// Step E.3, first slice (AR-38): the editor names an invitation's profile and events sections from its occasion's
// niche profile when `FLAG_OCCASION_PROFILES` is on, and from the form it is stored with otherwise.
//
// Six active occasions borrow a form named for another occasion, so a graduation's editor said "Host & thanksgiving"
// and a retirement's "Organiser". The wording is resolved once, on the server (`lib/occasions/editor-wording.ts`),
// and the editor no longer derives a section's name from the form. The fields inside a borrowed form are the next slice.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { resolveEventType } from '../lib/invitation/template-event-types';
import { editorWordingFor, formEditorWording } from '../lib/occasions/editor-wording';
import { OCCASIONS } from '../lib/occasions/registry';

const ON = { FLAG_OCCASION_PROFILES: 'true' };
const OFF = {};
const active = OCCASIONS.filter((occasion) => occasion.status === 'active');
const excluded = OCCASIONS.filter((occasion) => occasion.status === 'excluded');
const formOf = (occasionId: string) => resolveEventType(occasionId) as string;
const editorFolder = 'app/(customer)/dashboard/invitations/[id]/edit';
const source = (file: string) => readFileSync(join(process.cwd(), editorFolder, file), 'utf8');
const allText = (wording: ReturnType<typeof formEditorWording>) =>
  [wording.profileTab, wording.profileDesc, wording.profileSummary, wording.eventsTab].join(' | ');

test('E.3: with the flag off every form keeps the wording the editor had', () => {
  const before: Record<string, [profileTab: string, eventsTab: string, profileSummary: string]> = {
    wedding: ['Couple', 'Events', 'Names, parents, birth order, photos and Instagram.'],
    birthday: ['Birthday person', 'Party details', 'Name, age, date of birth, parents, photo and message.'],
    aqiqah: ['Baby & family', 'Aqiqah event', 'The baby’s name, the parents, the date of birth and a prayer.'],
    khitanan: ['Child & family', 'Khitanan event', 'The child’s name, the parents, age, photo and message.'],
    tasyakuran: ['Host & thanksgiving', 'Thanksgiving events', 'The host, the family and a message of thanks.'],
    corporate: ['Organiser', 'Event agenda', 'Organisation name, contact person, logo and event description.'],
  };
  for (const [form, [profileTab, eventsTab, profileSummary]] of Object.entries(before)) {
    const wording = formEditorWording(form);
    assert.deepEqual([wording.profileTab, wording.eventsTab, wording.profileSummary], [profileTab, eventsTab, profileSummary], form);
    assert.equal(wording.source, 'form');
  }
  assert.equal(formEditorWording('tasyakuran').profileDesc, 'Fill in the host and the details of the thanksgiving.');
  assert.equal(formEditorWording('a form nobody registered').profileTab, 'Couple');
  for (const occasion of OCCASIONS) {
    assert.deepEqual(editorWordingFor(formOf(occasion.id), occasion.id, OFF), formEditorWording(formOf(occasion.id)), occasion.id);
  }
});

test('E.3: with the flag on, an occasion on a borrowed form is named by its profile', () => {
  const borrowed = active.filter((occasion) => editorWordingFor(formOf(occasion.id), occasion.id, ON).source === 'profile');
  assert.deepEqual(
    borrowed.map((occasion) => occasion.id).sort(),
    ['anniversary', 'baby-shower', 'community-event', 'gender-reveal', 'graduation', 'retirement', 'reunion', 'shows'],
  );
  for (const occasion of borrowed) {
    const text = allText(editorWordingFor(formOf(occasion.id), occasion.id, ON));
    assert.doesNotMatch(text, /thanksgiving/i, `${occasion.id} is not named as a thanksgiving`);
    assert.doesNotMatch(text, /undefined|null/, occasion.id);
  }
  const graduation = editorWordingFor('tasyakuran', 'graduation', ON);
  assert.equal(graduation.profileTab, 'Guest of honour');
  assert.equal(graduation.eventsTab, 'Celebration details');
  assert.match(graduation.profileDesc, /^Fill in who the graduation is for\./);
  // A retirement honours one person: on the corporate form it was named "Organiser".
  assert.equal(editorWordingFor('corporate', 'retirement', ON).profileTab, 'Guest of honour');
  assert.equal(editorWordingFor('tasyakuran', 'anniversary', ON).profileTab, 'Couple');
  assert.equal(editorWordingFor('tasyakuran', 'baby-shower', ON).profileTab, 'Parents & announcement');
  assert.equal(editorWordingFor('tasyakuran', 'community-event', ON).profileTab, 'Group & event');
});

test('E.3: an occasion on its profile’s own form keeps the form’s wording, flag on or off', () => {
  for (const occasion of active) {
    const form = formOf(occasion.id);
    const wording = editorWordingFor(form, occasion.id, ON);
    if (wording.source === 'form') assert.deepEqual(wording, formEditorWording(form), occasion.id);
  }
  assert.equal(editorWordingFor('birthday', 'birthday', ON).profileTab, 'Birthday person');
  assert.equal(editorWordingFor('wedding', 'bridal-shower', ON).profileTab, 'Couple');
  assert.equal(editorWordingFor('corporate', 'conference', ON).profileTab, 'Organiser');
});

test('E.3: an excluded occasion and an invitation known by its form alone keep the form’s wording (ADR-O22)', () => {
  assert.ok(excluded.length > 0);
  for (const occasion of excluded) {
    const form = formOf(occasion.id) ?? occasion.profile;
    assert.deepEqual(editorWordingFor(form, occasion.id, ON), formEditorWording(form), occasion.id);
  }
  assert.deepEqual(editorWordingFor('tasyakuran', null, ON), formEditorWording('tasyakuran'));
  assert.deepEqual(editorWordingFor('tasyakuran', 'no such occasion', ON), formEditorWording('tasyakuran'));
});

test('E.3: the editor takes its section names from the server, not from the form', () => {
  const editor = source('editor.tsx');
  for (const derived of ["'Thanksgiving events'", "'Birthday person'", 'coupleDesc', "? 'Organiser'"]) {
    assert.equal(editor.includes(derived), false, `editor.tsx no longer derives ${derived}`);
  }
  assert.match(editor, /wording: EditorWording/);
  const page = source('page.tsx');
  assert.match(page, /editorWordingFor\(invitation\.eventType, ownOccasion\?\.id \?\? null\)/);
  assert.match(page, /wording=\{wording\}/);
});

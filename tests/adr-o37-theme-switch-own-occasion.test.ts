// ADR-O37 (the owner's answer to Q-O27, 2026-12-10): the editor's theme switch offers the themes of the invitation's
// own occasion. The themes of other occasions are in the theme list, under their own categories.
//
// Since step E.2 an invitation stores its occasion (a graduation, not only the form it shares with an anniversary, a
// baby shower and a community event). Before this rule a graduation was offered every active theme on its form. The
// designs are mocks and the owner replaces them: the rule keys on the registry's occasion id, which a theme's category
// names too, so a theme added to a category reaches that occasion's invitations with no change to the rule.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { isDiscoverableTemplate } from '../lib/catalog/discovery';
import { resolveEventType } from '../lib/invitation/template-event-types';
import { invitationTemplates } from '../lib/invitation/templates';
import { themeSwitchOptions } from '../lib/invitation/theme-switch';
import { OCCASIONS } from '../lib/occasions/registry';

const active = OCCASIONS.filter((occasion) => occasion.status === 'active');
const excluded = OCCASIONS.filter((occasion) => occasion.status === 'excluded');
const themesOf = (category: string) => invitationTemplates.filter((template) => isDiscoverableTemplate(template) && template.category === category);
const formOf = (category: string) => resolveEventType(category) as string;
const sorted = (ids: number[]) => [...ids].sort((a, b) => a - b);
const editorFolder = 'app/(customer)/dashboard/invitations/[id]/edit';

test('ADR-O37: every active occasion is offered its own themes, and no other occasion’s', () => {
  let narrowed = 0;
  for (const occasion of active) {
    const form = formOf(occasion.id);
    assert.ok(form, `${occasion.id} has a form`);
    const offered = themeSwitchOptions(form, undefined, undefined, occasion.id);
    assert.deepEqual(sorted(offered.map((option) => option.id)), sorted(themesOf(occasion.id).map((template) => template.id)), occasion.id);
    if (offered.length < themeSwitchOptions(form).length) narrowed += 1;
  }
  assert.ok(narrowed > 0, 'some occasions share a form, and their list is shorter than the form’s');
});

test('ADR-O37: Standard themes still come before Premium ones', () => {
  for (const occasion of active) {
    const tiers = themeSwitchOptions(formOf(occasion.id), undefined, undefined, occasion.id).map((option) => option.tier);
    assert.ok(tiers.lastIndexOf('standard') < (tiers.includes('premium') ? tiers.indexOf('premium') : tiers.length), occasion.id);
  }
});

test('ADR-O37: without an occasion, or with an excluded or unknown one, the list is the form’s, as before', () => {
  for (const form of new Set(active.map((occasion) => formOf(occasion.id)))) {
    const before = themeSwitchOptions(form);
    assert.ok(before.length > 0, `${form} lists themes`);
    assert.deepEqual(themeSwitchOptions(form, undefined, undefined, null), before, `${form}: no stored occasion`);
    assert.deepEqual(themeSwitchOptions(form, undefined, undefined, undefined), before, `${form}: nothing passed`);
    assert.deepEqual(themeSwitchOptions(form, undefined, undefined, 'mystery'), before, `${form}: an unknown id`);
    for (const occasion of excluded) assert.deepEqual(themeSwitchOptions(form, undefined, undefined, occasion.id), before, `${form}: ${occasion.id}`);
  }
});

test('ADR-O37: the theme in use stays offered, at the front, when it belongs to another occasion', () => {
  const withThemes = active.filter((occasion) => themesOf(occasion.id).length > 0);
  const own = withThemes.find((occasion) => withThemes.some((other) => other.id !== occasion.id && formOf(other.id) === formOf(occasion.id)));
  assert.ok(own, 'two active occasions with themes share a form');
  const other = withThemes.find((occasion) => occasion.id !== own.id && formOf(occasion.id) === formOf(own.id));
  assert.ok(other);
  const inUse = themesOf(other.id)[0];
  const offered = themeSwitchOptions(formOf(own.id), inUse.id, undefined, own.id);
  assert.equal(offered[0].id, inUse.id, 'the theme the invitation uses is first');
  assert.deepEqual(sorted(offered.slice(1).map((option) => option.id)), sorted(themesOf(own.id).map((template) => template.id)), 'then its own occasion’s themes');
});

test('ADR-O37: the editor’s page hands the switch the invitation’s own occasion, and the picker points to the theme list', () => {
  const page = readFileSync(join(process.cwd(), editorFolder, 'page.tsx'), 'utf8');
  assert.match(page, /const stored = await loadInvitationOccasion\(id, user\.id\);/);
  assert.match(page, /const ownOccasion = stored \? occasionOfInvitation\(stored\) : null;/);
  assert.match(page, /themeSwitchOptions\([^\n]*ownOccasion\?\.id \?\? null\);/);
  const picker = readFileSync(join(process.cwd(), editorFolder, 'editor-theme.tsx'), 'utf8');
  assert.match(picker, /<Link href="\/dashboard\/templates"/, 'the themes of other occasions are one link away');
});

// Step E.7, first slice (D-123, D-125): the creation wizard offers the visitor's own occasion first, then its group.
//
// The owner's word (2026-12-10): the user's need comes first; a user who arrives for a business invitation is shown
// the business options, and showing other categories is the user's option. The wizard listed every design of the
// form, so a visitor who opened it from a conference design was offered a reunion's and a retirement's designs, which
// share the form and belong to other groups. It now lists the designs of the visitor's own occasion first, then the
// designs of the same browsing group, and names the way to every other group: the catalog.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { creatableTemplateBySlug, discoverableTemplates, isExcludedCategory } from '../lib/catalog/discovery';
import { occasionOfCategory } from '../lib/invitation/occasion';
import { templateEventTypes } from '../lib/invitation/template-event-types';
import { invitationTemplates } from '../lib/invitation/templates';
import { themeSwitchOptions, wizardThemeOptions } from '../lib/invitation/theme-switch';
import { OCCASIONS } from '../lib/occasions/registry';

const source = (file: string) => readFileSync(join(process.cwd(), file), 'utf8');
const startable = discoverableTemplates.filter((template) => !isExcludedCategory(template.category));
type Design = (typeof startable)[number];
const formOf = (template: Design) => templateEventTypes[template.category];
const offeredFor = (template: Design) => wizardThemeOptions(formOf(template), occasionOfCategory(template.category), template.category);
const occasionOfDesign = (id: number) => OCCASIONS.find((entry) => entry.id === invitationTemplates.find((template) => template.id === id)?.category);
const groupOf = (template: Design) => OCCASIONS.find((entry) => entry.id === template.category)?.group;

test('every wizard offers its own design, its own occasion first, and no design of another group', () => {
  assert.ok(startable.length > 0);
  for (const template of startable) {
    assert.ok(creatableTemplateBySlug(template.slug), `${template.slug} opens the wizard`);
    const offered = offeredFor(template);
    assert.ok(offered.some((option) => option.id === template.id), `${template.slug} is offered in its own wizard`);
    const firstOther = offered.findIndex((option) => option.otherOccasion !== null);
    const own = firstOther === -1 ? offered : offered.slice(0, firstOther);
    const others = firstOther === -1 ? [] : offered.slice(firstOther);
    assert.ok(own.length > 0, `${template.slug}: the list starts with the visitor's own occasion`);
    for (const option of own) assert.equal(occasionOfDesign(option.id)?.id, template.category);
    for (const option of others) {
      const entry = occasionOfDesign(option.id);
      assert.notEqual(entry?.id, template.category, `${template.slug}: an own design after another occasion's`);
      assert.equal(entry?.group, groupOf(template), `${template.slug}: "${option.name}" belongs to another group`);
      assert.equal(option.otherOccasion, entry?.label, `${template.slug}: "${option.name}" is named by its occasion`);
    }
  }
});

test('nothing of the group is dropped, and nothing is added: the list is the form\'s list, kept to the group', () => {
  for (const template of startable) {
    const form = themeSwitchOptions(formOf(template), undefined, occasionOfCategory(template.category));
    const expected = form.filter((option) => occasionOfDesign(option.id)?.group === groupOf(template)).map((option) => option.id);
    assert.deepEqual(offeredFor(template).map((option) => option.id).sort((a, b) => a - b), expected.sort((a, b) => a - b), template.slug);
  }
});

test('a conference is no longer offered a design of another group that shares its form', () => {
  const conference = startable.find((template) => template.category === 'conference');
  assert.ok(conference, 'a conference design exists');
  const form = themeSwitchOptions('corporate');
  const offered = offeredFor(conference);
  assert.ok(offered.length < form.length, 'the corporate form carries designs of more than one group');
  assert.equal(offered[0].id, conference.id);
  const names = (list: { id: number }[]) => list.map((option) => occasionOfDesign(option.id)?.id);
  assert.ok(names(form).includes('reunion') && !names(offered).includes('reunion'));
  assert.ok(names(offered).includes('product-launch'), 'the other business occasions stay offered');
});

test('a category that is not an active occasion narrows nothing', () => {
  const form = themeSwitchOptions('corporate');
  assert.deepEqual(wizardThemeOptions('corporate', undefined, 'no-such-occasion').map((option) => option.id), form.map((option) => option.id));
  const excluded = OCCASIONS.find((entry) => entry.status === 'excluded');
  assert.ok(excluded);
  const sameForm = themeSwitchOptions(excluded.profile);
  assert.deepEqual(wizardThemeOptions(excluded.profile, undefined, excluded.id).map((option) => option.id), sameForm.map((option) => option.id));
});

test('the page names the occasion and the way to the others, and a design of another occasion says whose it is', () => {
  const page = source('app/create/[slug]/page.tsx');
  assert.match(page, /wizardThemeOptions\(eventType, occasion, template\.category\)/);
  assert.match(page, /occasion: option\.otherOccasion/);
  assert.match(page, /occasionLabel=\{ownOccasion\?\.label \?\? null\}/);
  const wizard = source('app/create/[slug]/trial-wizard.tsx');
  assert.match(wizard, /\{theme\.occasion \? `\$\{theme\.occasion\} · ` : null\}/);
  assert.match(wizard, /\{occasionLabel \? `Your occasion: \$\{occasionLabel\}\. ` : null\}/);
  assert.match(wizard, /Planning another kind of event\?/);
  assert.match(wizard, /href="\/templates"/);
});

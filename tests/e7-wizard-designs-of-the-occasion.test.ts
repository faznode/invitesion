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
import { themeSwitchOptions, wizardThemeOptions, wizardThemesOfOtherForms } from '../lib/invitation/theme-switch';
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

// Second slice (ADR-O39, the owner's word of 2026-12-10): within one category a visitor sees the other designs of
// that category. The choices are one form's, so the rest of the category is offered as links to its own wizards.
test('the whole category is reachable from every wizard: its choices and its links are every design of the group, once each', () => {
  const byId = (a: number, b: number) => a - b;
  let wizardsWithLinks = 0;
  for (const template of startable) {
    const group = groupOf(template);
    assert.ok(group, `${template.slug} belongs to a browsing group`);
    const kind = occasionOfCategory(template.category);
    const choices = offeredFor(template).map((option) => option.id);
    const links = wizardThemesOfOtherForms(formOf(template), kind, template.category);
    if (links.length > 0) wizardsWithLinks += 1;
    const reached = [...choices, ...links.map((option) => option.id)];
    assert.equal(new Set(reached).size, reached.length, `${template.slug}: a design is offered twice`);
    // B-032: a memorial keeps to memorial designs, and no other wizard leads to one.
    const whole = startable.filter((candidate) => groupOf(candidate) === group && occasionOfCategory(candidate.category) === kind).map((candidate) => candidate.id);
    assert.deepEqual([...reached].sort(byId), [...whole].sort(byId), `${template.slug}: every design of its category, and no other`);
    for (const link of links) {
      const design = invitationTemplates.find((candidate) => candidate.id === link.id);
      assert.ok(design && creatableTemplateBySlug(design.slug), `${template.slug}: "${link.name}" has a wizard of its own`);
      assert.notEqual(formOf(design as Design), formOf(template), `${template.slug}: "${link.name}" shares the form, so it is a choice and not a link`);
      assert.equal(link.occasion, occasionOfDesign(link.id)?.label, `${template.slug}: "${link.name}" is named by its occasion`);
    }
  }
  assert.ok(wizardsWithLinks > 0, 'at least one category spans more than one form');
});

test('an anniversary reaches every wedding-category design, where it reached only its own form\u2019s before', () => {
  const anniversary = startable.find((template) => template.category === 'anniversary');
  assert.ok(anniversary, 'an anniversary design exists');
  const choices = offeredFor(anniversary);
  const links = wizardThemesOfOtherForms(formOf(anniversary), occasionOfCategory(anniversary.category), anniversary.category);
  const whole = startable.filter((candidate) => groupOf(candidate) === groupOf(anniversary));
  assert.ok(links.length > 0 && choices.length < whole.length, 'its category spans more than its form');
  assert.equal(choices.length + links.length, whole.length);
});

test('a category that is not an active occasion gets no link', () => {
  assert.deepEqual(wizardThemesOfOtherForms('corporate', undefined, 'no-such-occasion'), []);
  const excluded = OCCASIONS.find((entry) => entry.status === 'excluded');
  assert.ok(excluded);
  assert.deepEqual(wizardThemesOfOtherForms(excluded.profile, undefined, excluded.id), []);
});

test('the page hands the rest of the category to the wizard, which lists it as links to those wizards', () => {
  const page = source('app/create/[slug]/page.tsx');
  assert.match(page, /wizardThemesOfOtherForms\(eventType, occasion, template\.category\)/);
  assert.match(page, /entry && creatableTemplateBySlug\(entry\.slug\) \?/, 'a link is made only to a wizard that exists');
  assert.match(page, /moreInCategory=\{moreInCategory\}/);
  const wizard = source('app/create/[slug]/trial-wizard.tsx');
  assert.match(wizard, /data-more-in-category=""/);
  assert.match(wizard, /href=\{`\/create\/\$\{theme\.slug\}`\}/);
  assert.match(wizard, /each one opens with its own form/);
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

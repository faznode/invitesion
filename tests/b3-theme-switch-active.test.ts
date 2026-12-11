// Step B.3 (LK-03, AR-03, BA-006; ADR-O22): the editor's theme tab offers themes of active categories only, plus the
// invitation's own. Six internal event types carry the catalog's categories, and one form is shared by active categories
// (a baby shower among them) and excluded ones. Before this step the picker listed by form alone, so a baby shower was
// offered the excluded categories' themes: new theme choices for occasions that are not offered at all.
//
// The writers judge every switch again, and they judged by tier alone: a request that did not come from the editor could
// still store an excluded category's theme. They refuse it now (`excluded-template`), in both writers, on the shared
// vectors of `contracts/vectors/content-rules.json`.
//
// Nothing here counts the catalog: the current templates are mocks the owner replaces (ADR-O23), so every expectation is
// computed from the catalog and the excluded set as they are.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { EXCLUDED_CATEGORIES, isExcludedCategory } from '../lib/catalog/discovery';
import { contentDecision } from '../lib/invitation/content-rules';
import { occasionOfCategory } from '../lib/invitation/occasion';
import { resolveEventType } from '../lib/invitation/template-event-types';
import { invitationTemplates, templateCategories, type InvitationTemplate } from '../lib/invitation/templates';
import { EXCLUDED_CATALOG_THEMES, THEME_ISSUE_REASONS, themeChangeIssues } from '../lib/invitation/theme-entitlement';
import { themeSwitchOptions } from '../lib/invitation/theme-switch';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const templateOf = (id: number) => {
  const template = invitationTemplates.find((candidate) => candidate.id === id);
  assert.ok(template, `the picker offers catalog themes only (${id})`);
  return template;
};
/** The form (internal event type) a category's invitations are stored with. Every catalog category has one. */
const formOf = (category: string) => {
  const form = resolveEventType(category);
  assert.ok(form, `${category} resolves to a form`);
  return form;
};
/** What the editor offers an invitation that uses `template`: the page's own call (`edit/page.tsx`). */
const offeredTo = (template: InvitationTemplate) =>
  themeSwitchOptions(formOf(template.category), template.id, occasionOfCategory(template.category)).map((option) => templateOf(option.id));
const ids = (templates: readonly InvitationTemplate[]) => templates.map((template) => template.id).sort((a, b) => a - b);
/** Every active theme an invitation of this category may switch to: its form's, and its occasion's where it has one. */
const activeChoicesFor = (category: string) =>
  invitationTemplates.filter(
    (template) =>
      !isExcludedCategory(template.category) &&
      resolveEventType(template.category) === resolveEventType(category) &&
      (!occasionOfCategory(category) || occasionOfCategory(template.category) === occasionOfCategory(category)),
  );

test('a baby-shower invitation is offered no theme of an excluded category', () => {
  const baby = invitationTemplates.find((template) => template.category === 'baby-shower');
  assert.ok(baby, 'the catalog has a baby-shower theme');
  const form = resolveEventType(baby.category);
  const excludedOnTheForm = invitationTemplates.filter((template) => isExcludedCategory(template.category) && resolveEventType(template.category) === form);
  assert.ok(excludedOnTheForm.length > 0, 'the case is real: an excluded category shares the baby shower\u2019s form');

  const offered = offeredTo(baby);
  assert.ok(offered.some((template) => template.id === baby.id), 'its own theme is offered');
  for (const template of offered) assert.ok(!isExcludedCategory(template.category), `${template.slug} (${template.category}) is not offered`);
  for (const template of excludedOnTheForm) assert.ok(!offered.includes(template), `${template.slug} is left out`);
  assert.deepEqual(ids(offered), ids(activeChoicesFor(baby.category)), 'and it loses no active theme of its form');
});

test('every active category is offered every active theme of its form, and nothing else', () => {
  let checked = 0;
  for (const category of templateCategories.filter((candidate) => !isExcludedCategory(candidate))) {
    const own = invitationTemplates.find((template) => template.category === category);
    if (!own) continue;
    checked += 1;
    const offered = offeredTo(own);
    assert.deepEqual(ids(offered), ids(activeChoicesFor(category)), category);
    assert.equal(new Set(ids(offered)).size, offered.length, `${category}: no theme twice`);
  }
  assert.ok(checked > 0);
});

test('a stored invitation of an excluded category keeps its own theme and is offered no other excluded one', () => {
  let checked = 0;
  for (const category of EXCLUDED_CATEGORIES) {
    for (const own of invitationTemplates.filter((template) => template.category === category)) {
      checked += 1;
      const [first, ...rest] = offeredTo(own);
      assert.equal(first.id, own.id, `${own.slug}: the theme in use stays, at the front`);
      for (const template of rest) assert.ok(!isExcludedCategory(template.category), `${own.slug} is not offered ${template.slug} (${template.category})`);
      assert.ok(!rest.some((template) => template.id === own.id), `${own.slug}: its own theme is listed once`);
      assert.deepEqual(ids(rest), ids(activeChoicesFor(category)), `${own.slug}: the rest is what an active invitation of the form is offered`);
    }
  }
  assert.ok(checked > 0, 'the catalog still holds stored themes of excluded categories');
});

test('without a theme in use, as in the creation wizard, only active themes are listed', () => {
  const forms = new Set(invitationTemplates.map((template) => formOf(template.category)));
  for (const form of forms) {
    const offered = themeSwitchOptions(form).map((option) => templateOf(option.id));
    for (const template of offered) assert.ok(!isExcludedCategory(template.category), `${form}: ${template.slug}`);
    assert.deepEqual(themeSwitchOptions(form, -1), themeSwitchOptions(form), `${form}: an unknown theme adds nothing`);
  }
});

test('the writers refuse what the picker does not offer: no write switches to a theme of an excluded category', () => {
  const excluded = invitationTemplates.filter((template) => isExcludedCategory(template.category));
  assert.ok(excluded.length > 0, 'the catalog still holds themes of excluded categories');
  assert.deepEqual(EXCLUDED_CATALOG_THEMES, excluded.map((template) => template.id), 'the writers\u2019 list is the catalog\u2019s excluded themes, in catalog order');
  for (const template of invitationTemplates) {
    for (const tier of ['standard', 'premium'] as const) {
      const onTheTheme = themeChangeIssues({ templateId: template.id, paletteId: template.paletteId }, tier).filter((issue) => issue.path === 'theme.templateId');
      if (isExcludedCategory(template.category)) {
        // Excluded in every tier, and never worded as an upgrade.
        assert.deepEqual(onTheTheme, [{ path: 'theme.templateId', reason: 'excluded-template' }], `${template.slug}, ${tier}`);
      } else {
        assert.ok(!onTheTheme.some((issue) => issue.reason === 'excluded-template'), `${template.slug}, ${tier}`);
      }
    }
  }
});

test('through the write decision: an active invitation cannot take an excluded theme; a stored one keeps its own and may leave it', () => {
  const baby = invitationTemplates.find((template) => template.category === 'baby-shower' && template.tier === 'free');
  assert.ok(baby);
  const excluded = invitationTemplates.filter((template) => isExcludedCategory(template.category));
  const themeOf = (template: InvitationTemplate) => ({ templateId: template.id, paletteId: template.paletteId });
  // A Premium entitlement, so the only refusal left is the one this step adds.
  const decide = (stored: Record<string, unknown>, next: Record<string, unknown>) =>
    contentDecision(
      { invitationId: 7, eventType: formOf(baby.category), storedConfig: { theme: stored }, config: { theme: next }, touchedSections: ['theme'], baseVersion: 3, currentVersion: 3 },
      'premium',
    );
  const refused = { kind: 'theme', issues: [{ path: 'theme.templateId', reason: 'excluded-template' }] };
  for (const target of excluded) {
    assert.deepEqual(decide(themeOf(baby), themeOf(target)), refused, `baby shower → ${target.slug}`);
    assert.deepEqual(decide({}, { templateId: target.id }), refused, `an invitation without a theme → ${target.slug}`);
    assert.equal(decide(themeOf(target), { ...themeOf(target), headline: 'Edited' }).kind, 'write', `${target.slug}: the invitation that stores it saves as before`);
    assert.equal(decide(themeOf(target), themeOf(baby)).kind, 'write', `${target.slug}: and may switch to an active theme`);
    for (const other of excluded) {
      if (other.id !== target.id) assert.deepEqual(decide(themeOf(target), themeOf(other)), refused, `${target.slug} → ${other.slug}`);
    }
  }
});

test('the refusal reaches the editor through both writers', () => {
  assert.ok((THEME_ISSUE_REASONS as readonly string[]).includes('excluded-template'));
  // Both facades map the Rust writer's problems through the shared lists, so the new reason is not dropped on the way.
  for (const file of ['lib/invitation/content-api.ts', 'lib/invitation/create-api.ts']) {
    assert.match(source(file), /const THEME_REASONS: ReadonlySet<string> = new Set<string>\(THEME_ISSUE_REASONS\);/, file);
    assert.match(source(file), /const THEME_PATHS: ReadonlySet<string> = new Set<string>\(THEME_ISSUE_PATHS\);/, file);
  }
});

test('the rule is the catalog\u2019s one discovery rule, and the editor hands the picker the stored theme', () => {
  const switchCode = source('lib/invitation/theme-switch.ts');
  assert.match(switchCode, /isDiscoverableTemplate\(template\) &&\s*\(resolveEventType\(template\.category\) === eventType \|\|\s*\(own && creationEventType\(own\.id,/);
  assert.match(switchCode, /!own \|\| template\.category === own\.id/);
  assert.match(
    source('app/(customer)/dashboard/invitations/[id]/edit/page.tsx'),
    /themeSwitchOptions\(invitation\.eventType, typeof storedTemplateId === 'number' \? storedTemplateId : undefined, occasionOf\(config\), ownOccasion\?\.id \?\? null\)/,
  );
});

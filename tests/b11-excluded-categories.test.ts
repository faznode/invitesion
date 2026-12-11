// B.11 (ADR-O22, D-091; docs/build/contracts.md §9; AR-04): a new invitation cannot start from an excluded category.
// One list decides (`EXCLUDED_CATEGORIES`). The shared creation rule refuses first and alone, so both writers refuse from
// the same vectors (`tests/b037-creation-rules.test.ts`, `services/api/tests/creation_vectors.rs`). Every entry point
// refuses earlier, before a template row, a trial cookie or a draft exists. The rule keys on the category, never on the
// form several categories share, and a stored invitation of an excluded category keeps opening and saving. The database
// flows through both writers run in `scripts/verify-creation-api.ts` (job `rust`). Fictional data only.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
// First: the stand-ins for `server-only` and POSTGRES_URL that the creation facade and the template lookup need at import.
import './support/render-guest-page';
import { CATALOG_GROUPS, EXCLUDED_CATEGORIES, creatableTemplateBySlug, isExcludedCategory } from '../lib/catalog/discovery';
import { contentDecision } from '../lib/invitation/content-rules';
import {
  ACTIVE_EVENT_TYPES,
  CORE_EVENT_TYPES,
  creationDecision,
  isCategoryExcludedRefusal,
  isCreationExcluded,
  isExcludedTemplateCategory,
} from '../lib/invitation/creation-rules';
import { catalogDefaultConfig } from '../lib/invitation/template-defaults';
import { resolveEventType, templateEventTypes } from '../lib/invitation/template-event-types';
import { invitationTemplates, templateCategories, type InvitationTemplate } from '../lib/invitation/templates';
import { themeSwitchOptions } from '../lib/invitation/theme-switch';
import { initialDraftConfig } from '../lib/invitation/trial';

const ROOT = process.cwd();
const source = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const REFUSAL = { kind: 'creation' as const, issues: [{ path: 'templateCategory' as const, reason: 'category-excluded' as const }] };
const excludedTemplates = invitationTemplates.filter((template) => isExcludedCategory(template.category));
const activeTemplates = invitationTemplates.filter((template) => !isExcludedCategory(template.category));

/** Every source file under the given folders, as repository paths. */
function filesUnder(folders: string[]): string[] {
  const found: string[] = [];
  const walk = (folder: string) => {
    for (const entry of readdirSync(join(ROOT, folder), { withFileTypes: true })) {
      const path = `${folder}/${entry.name}`;
      if (entry.isDirectory()) {
        if (!['node_modules', '.next', 'target', '.out'].includes(entry.name)) walk(path);
      } else if (/\.(ts|tsx|mjs|js|rs)$/.test(entry.name)) {
        found.push(path);
      }
    }
  };
  folders.forEach(walk);
  return found;
}

/** The decision a writer makes for a draft from this catalog template: the row it reads and the config creation stores. */
function decisionFor(template: InvitationTemplate) {
  const eventType = templateEventTypes[template.category];
  return creationDecision({
    eventType,
    templateCategory: template.category,
    templateCatalogId: template.id,
    templateTier: template.tier === 'free' ? 'standard' : 'premium',
    config: initialDraftConfig(catalogDefaultConfig(template), eventType, null, {}).config,
  });
}

test('one list: four excluded categories, 23 active ones in the five groups, and no reader of the old name', () => {
  assert.deepEqual([...EXCLUDED_CATEGORIES].sort(), ['aqiqah-khitanan', 'holiday-gathering', 'syukuran', 'tahlilan']);
  for (const category of EXCLUDED_CATEGORIES) assert.ok((templateCategories as readonly string[]).includes(category), `${category} is a catalog category`);
  const grouped = CATALOG_GROUPS.flatMap((group) => group.categories);
  assert.equal(grouped.length, 23, 'the launch list of docs/build/decisions.md §7');
  assert.deepEqual([...grouped].sort(), templateCategories.filter((category) => !isExcludedCategory(category)).sort(), 'every active category is in exactly one group, and no excluded one is');
  for (const category of EXCLUDED_CATEGORIES) assert.ok(excludedTemplates.some((template) => template.category === category), `${category} has a template to stand for it`);

  // The old name survives as a deprecated alias for the frozen research archive only. No product file may read it: the
  // one place that holds it is its definition.
  const oldName = ['HIDDEN', 'CATEGORIES'].join('_');
  const readers = filesUnder(['app', 'components', 'lib', 'scripts', 'services/api/src', 'services/api/tests', 'tests', 'tools']).filter((file) => source(file).includes(oldName));
  assert.deepEqual(readers, ['lib/catalog/discovery.ts']);
});

test('the shared rule refuses every template of an excluded category and writes every template of an active one', () => {
  assert.ok(excludedTemplates.length > 0 && activeTemplates.length > 0);
  for (const template of excludedTemplates) assert.deepEqual(decisionFor(template), REFUSAL, template.slug);
  for (const template of activeTemplates) assert.deepEqual(decisionFor(template), { kind: 'write' }, `${template.slug} (${template.category})`);
  for (const group of CATALOG_GROUPS) {
    assert.ok(activeTemplates.some((template) => group.categories.includes(template.category)), `${group.id}: a template that still creates`);
  }
});

test('an excluded category refuses first and alone: a wrong event type or theme adds nothing to the answer', () => {
  const decision = creationDecision({ eventType: 'birthday', templateCategory: 'tahlilan', templateCatalogId: 103, templateTier: 'standard', config: { theme: { templateId: 104 } } });
  assert.deepEqual(decision, REFUSAL);
  assert.equal(isCategoryExcludedRefusal(REFUSAL), true);
  assert.equal(isCategoryExcludedRefusal({ kind: 'creation', issues: [{ path: 'eventType', reason: 'event-type' }] }), false);
  assert.equal(isCategoryExcludedRefusal({ kind: 'template-missing' }), false);
  assert.equal(isCategoryExcludedRefusal({ kind: 'created', invitationId: 1, slug: 'budi-sari', replayed: false }), false);
});

test('D-091: the rule keys on the category, never on the form several categories share', () => {
  assert.deepEqual([...ACTIVE_EVENT_TYPES], ['wedding', 'birthday', 'tasyakuran', 'corporate']);
  assert.deepEqual(CORE_EVENT_TYPES.filter((type) => !ACTIVE_EVENT_TYPES.includes(type)), ['aqiqah', 'khitanan']);

  const onTasyakuran = Object.entries(templateEventTypes).filter(([, form]) => form === 'tasyakuran').map(([category]) => category);
  assert.deepEqual(onTasyakuran.filter((category) => !isExcludedCategory(category)).sort(), ['anniversary', 'baby-shower', 'community-event', 'gender-reveal', 'graduation']);
  for (const category of onTasyakuran) assert.equal(isCreationExcluded(category, 'tasyakuran'), isExcludedCategory(category), category);

  // Without a template, the four forms an active category resolves to start; the two others do not.
  for (const form of ACTIVE_EVENT_TYPES) assert.equal(isCreationExcluded(null, form), false, form);
  for (const form of ['aqiqah', 'khitanan']) {
    assert.equal(isCreationExcluded(null, form), true, form);
    assert.deepEqual(creationDecision({ eventType: form, templateCategory: null, templateCatalogId: null, templateTier: 'standard', config: {} }), REFUSAL, form);
  }
  // A template row seeded before the catalog carries a core event type as its category: it is judged as that form.
  for (const form of CORE_EVENT_TYPES) assert.equal(isExcludedTemplateCategory(form), !ACTIVE_EVENT_TYPES.includes(form), `a row seeded as ${form}`);
  // Left to the event-type rule: an unknown category or type is not "excluded", and no inherited name passes as a category.
  for (const other of ['mystery', '', 'constructor', 'toString', '__proto__', 'hasOwnProperty']) {
    assert.equal(isExcludedTemplateCategory(other), false, JSON.stringify(other));
    assert.equal(isCreationExcluded(null, other), false, JSON.stringify(other));
  }
});

test('the mapping stays, and a stored invitation of an excluded category still saves', () => {
  assert.deepEqual(
    EXCLUDED_CATEGORIES.map((category) => [category, resolveEventType(category)]),
    [['aqiqah-khitanan', 'aqiqah'], ['tahlilan', 'tasyakuran'], ['holiday-gathering', 'tasyakuran'], ['syukuran', 'tasyakuran']],
    'a stored invitation still resolves its form',
  );
  for (const form of ['aqiqah', 'khitanan']) assert.equal(resolveEventType(form), form, `${form} stays a core type for stored records`);
  // The content rule of an editor save never asks for the category: the stored draft of each excluded template saves.
  for (const template of excludedTemplates) {
    const eventType = templateEventTypes[template.category];
    const stored = initialDraftConfig(catalogDefaultConfig(template), eventType, null, {}).config;
    const edited = { ...stored, ceremonyProfile: { ...stored.ceremonyProfile, nickName: 'The Hartono Family' } };
    const decision = contentDecision({ invitationId: 41, eventType, storedConfig: stored, config: edited, touchedSections: ['ceremonyProfile'], baseVersion: 1, currentVersion: 1 }, 'standard');
    assert.deepEqual(decision, { kind: 'write', nextVersion: 2 }, template.slug);
  }
});

test('the lookup creation uses answers nothing for an excluded slug, before any row is read or written', async () => {
  for (const template of excludedTemplates) assert.equal(creatableTemplateBySlug(template.slug), undefined, template.slug);
  for (const template of activeTemplates) assert.equal(creatableTemplateBySlug(template.slug), template, template.slug);
  assert.equal(creatableTemplateBySlug('no-such-theme'), undefined);

  // This process's database is an unreachable placeholder: an answer proves that no statement ran.
  const { getTemplateRowBySlug } = await import('../lib/invitation/template-sync');
  for (const template of excludedTemplates) assert.equal(await getTemplateRowBySlug(template.slug), null, template.slug);
  assert.match(
    source('lib/invitation/template-sync.ts'),
    /export async function getTemplateRowBySlug\(slug: string\): Promise<Template \| null> \{\n {2}const tpl = creatableTemplateBySlug\(slug\);\n {2}if \(!tpl\) return null;\n {2}const \{ row \} = await upsertCatalogTemplate\(tpl\);/,
    'refused on the catalog entry, before the upsert',
  );
});

test('the one entry refuses before a writer is selected: no token is asked for and no request is sent', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('no request expected');
  });
  const { createDraftInvitation } = await import('../lib/invitation/creation');
  let tokens = 0;
  const caller = {
    userId: 1,
    ownerToken: async () => {
      tokens += 1;
      return 'token';
    },
  };
  // Under `next` a creation that was not refused would open a transaction on the unreachable placeholder database and
  // throw; under `rust` it would ask for the token and send a request. Neither happens.
  for (const backend of ['next', 'rust']) {
    const env = { API_BASE_URL: 'http://api.invalid', INTERNAL_API_SECRET: 's'.repeat(40), BACKEND_CONTENT: backend };
    for (const template of excludedTemplates) {
      const row = { id: 7, name: template.name, category: template.category, defaultConfig: catalogDefaultConfig(template) };
      const outcome = await createDraftInvitation(caller, { eventType: templateEventTypes[template.category], template: row, title: template.name }, env);
      assert.deepEqual(outcome, REFUSAL, `${backend}: ${template.slug}`);
    }
    for (const form of ['aqiqah', 'khitanan']) {
      assert.deepEqual(await createDraftInvitation(caller, { eventType: form, template: null }, env), REFUSAL, `${backend}: without a template, ${form}`);
    }
  }
  assert.equal(tokens, 0);
  assert.equal(fetchMock.mock.callCount(), 0);
  const facade = source('lib/invitation/creation.ts');
  const guard = facade.indexOf('if (isCreationExcluded(input.template?.category ?? null, input.eventType))');
  assert.ok(guard > 0 && guard < facade.indexOf('const request = prepareDraftRequest(input, env);'), 'before the content is prepared');
  assert.ok(guard < facade.indexOf("if (backendFor('CONTENT', env) === 'rust')"), 'before a writer is selected');
});

test('entry points refuse first: the wizard answers not found, the dashboard answers error=category', () => {
  const wizard = source('app/create/[slug]/page.tsx');
  assert.match(wizard, /const template = creatableTemplateBySlug\(\(await params\)\.slug\);\n {2}if \(!template\) notFound\(\);/, 'the wizard page: 404, as for an unknown slug');
  assert.ok(wizard.indexOf('if (!template) notFound();') < wizard.indexOf('readTrialState()'), "before the visitor's kept content is read");
  assert.match(source('app/create/preview/page.tsx'), /const template = creatableTemplateBySlug\(/, 'no preview of a draft that cannot start');
  assert.match(source('app/create/save/page.tsx'), /const template = state \? creatableTemplateBySlug\(state\.slug\) : undefined;/, 'no draft waiting');

  const actions = source('app/create/actions.ts');
  const refusal = actions.indexOf("if (!creatableTemplateBySlug(parsed.data.slug)) return { result: { ok: false, errors: { slug: 'That design was not found.' } } };");
  assert.ok(refusal > 0 && refusal < actions.indexOf('await writeTrialState(prepared.state);'), 'updateTrial and saveTrial: answered as unknown before the cookie is written');
  assert.doesNotMatch(actions, /getTemplateBySlug\(parsed\.data\.slug\)/);
  assert.match(actions, /const template = state \? creatableTemplateBySlug\(state\.slug\) : undefined;/, 'confirmTrialSave: kept content of an excluded template is no draft');
  assert.match(actions, /const template = await getTemplateRowBySlug\(state\.slug\);/, 'the save reads its row through the guarded lookup');

  const use = source('app/(customer)/dashboard/templates/use/page.tsx');
  assert.match(use, /if \(slug && !excluded && isFlagOn\('CREATION_WIZARD'\)\) redirect\(templateUseHref\(slug, true\)\);/, 'never passed on to the wizard');
  const useRefusal = use.indexOf("if (excluded) redirect('/dashboard/templates?error=category');");
  assert.ok(useRefusal > 0 && useRefusal < use.indexOf('await getTemplateRowBySlug(slug)'), 'before the lookup could read or upsert a row');
  assert.ok(useRefusal < use.indexOf('createDraftInvitation('), 'before the writer');
  assert.ok(use.indexOf('const user = await getUser();') < useRefusal, 'after the access check: a stranger learns nothing');

  const action = source('app/(customer)/dashboard/templates/actions.ts');
  const actionRefusal = action.indexOf("if (isExcludedTemplateCategory(template.category)) redirect('/dashboard/templates?error=category');");
  assert.ok(actionRefusal > 0 && actionRefusal < action.indexOf("if (isFlagOn('CREATION_WIZARD'))"), 'useTemplate: before the wizard is offered');
  assert.ok(actionRefusal < action.indexOf('createDraftInvitation('), 'useTemplate: before the writer');
  for (const caller of [use, action]) {
    assert.match(caller, /if \(isCategoryExcludedRefusal\(outcome\)\) redirect\('\/dashboard\/templates\?error=category'\);/, "a writer's refusal reads the same");
  }

  // DS-08: the refusal uses states that exist (design-system.md §9): the root not-found screen and the dashboard's alert.
  assert.match(source('app/not-found.tsx'), /export default async function NotFound\(\)/);
  assert.match(source('app/(customer)/dashboard/templates/page.tsx'), /\{query\.error && \(\n\s+<p role="alert"/);
});

test('the wizard and the home quick-start offer active categories only', () => {
  const wizard = source('app/create/[slug]/page.tsx');
  assert.match(wizard, /return entry && !isExcludedCategory\(entry\.category\) \? \[\{ slug: entry\.slug,/, "the wizard filters the themes it offers");
  // The page's own expression, for every form the wizard can open: every active theme of the form and nothing else.
  for (const form of ACTIVE_EVENT_TYPES) {
    const offered = themeSwitchOptions(form).flatMap((option) => {
      const entry = invitationTemplates.find((candidate) => candidate.id === option.id);
      return entry && !isExcludedCategory(entry.category) ? [entry.slug] : [];
    });
    const expected = activeTemplates.filter((template) => templateEventTypes[template.category] === form).map((template) => template.slug);
    assert.ok(offered.length > 0, form);
    assert.deepEqual([...offered].sort(), [...expected].sort(), form);
  }
  // The home quick-start names occasions, never a template: none is an excluded category or a form without an active one.
  const quickStart = source('components/site/home/create-cta.tsx');
  const kinds = [...quickStart.matchAll(/\bid: '([a-z-]+)'/g)].map((match) => match[1]);
  assert.ok(kinds.length > 0, 'the quick-start declares the occasions it offers');
  for (const kind of kinds) {
    assert.equal(isExcludedCategory(kind), false, kind);
    assert.equal(isCreationExcluded(null, kind), false, kind);
  }
});

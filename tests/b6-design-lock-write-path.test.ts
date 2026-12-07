// Step B.6 (AR-11, LK-20): the design lock in the shared write path. Before this step the lock lived in the editor's
// route only, so every other caller of the shared path, and the engine once it is the writer (C4), stored a changed
// locked design path. The rule is one function per side (`designLockIssues`, `design_lock_issues`), judged by the facade
// before a writer is chosen and by each writer under the invitation's row lock; the shared vectors pin both sides
// (`tests/b035-content-rules.test.ts`, `services/api/tests/content_vectors.rs`).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { contentDecision, referenceAndThemeRefusal, type ContentWriteInput } from '../lib/invitation/content-rules';
import { creationDecision } from '../lib/invitation/creation-rules';
import {
  DESIGN_LOCK_REASON,
  DesignLockError,
  designLockIssues,
  designLockViolations,
  keepStoredDesign,
  LOCKED_DESIGN_PATHS,
} from '../lib/invitation/design-lock';
import { detailConfigSchema, mergeDetailConfig } from '../lib/invitation/detail-config';
import { resolveEventType } from '../lib/invitation/template-event-types';
import { invitationTemplates } from '../lib/invitation/templates';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const paths = (stored: unknown, next: unknown) => designLockIssues(stored, next).map((issue) => issue.path);

const own = invitationTemplates.find((template) => template.tier === 'free' && template.paletteId)!;
const target = invitationTemplates.find((template) => template.id !== own.id && template.paletteId && template.paletteId !== own.paletteId)!;

/** A stored config the strict content schema accepts, with every locked path set. */
const stored = {
  theme: { templateId: own.id, paletteId: own.paletteId, familyId: 'kartu', fontPairing: 'sans', sectionOrder: 'story-first' },
  settings: { fontFamily: 'Cormorant' },
  gallery: { layout: 'grid' },
};

test('the shared rule names every locked path a write sets, changes or clears, in the order of the locked paths', () => {
  const changed = {
    theme: { templateId: own.id, paletteId: 'neon', familyId: 'lontar', fontPairing: 'serif-display', sectionOrder: 'photos-last' },
    settings: { fontFamily: 'Inter' },
    gallery: { layout: 'masonry' },
  };
  assert.deepEqual(paths(stored, changed), [...LOCKED_DESIGN_PATHS]);
  assert.deepEqual(paths(stored, { theme: { templateId: own.id } }), [...LOCKED_DESIGN_PATHS], 'clearing is a change of look');
  // A config without a template that takes one is a switch, so that template's own palette is the one value it may bring.
  assert.deepEqual(paths({}, stored), LOCKED_DESIGN_PATHS.filter((path) => path !== 'theme.paletteId'), 'so is a first value on an invitation without one');
  assert.deepEqual(paths({}, { ...stored, theme: { ...stored.theme, templateId: undefined } }), [...LOCKED_DESIGN_PATHS], 'without a template the palette is a change too');
  assert.deepEqual(paths(stored, stored), []);
  assert.deepEqual(paths(stored, { ...stored, quote: { enabled: true, text: 'Welcome' }, theme: { ...stored.theme, cover: { headline: 'Save the date' } } }), [], 'content beside the design is free');
  for (const issue of designLockIssues(stored, changed)) assert.equal(issue.reason, DESIGN_LOCK_REASON);
});

test('a switch to another catalog template brings that template\u2019s own palette, and only that palette', () => {
  const theme = (over: Record<string, unknown>) => ({ ...stored, theme: { ...stored.theme, ...over } });
  assert.deepEqual(paths(stored, theme({ templateId: target.id, paletteId: target.paletteId })), []);
  assert.deepEqual(paths(stored, theme({ templateId: target.id })), [], 'a switch may keep the stored palette');
  assert.deepEqual(paths(stored, theme({ templateId: target.id, paletteId: 'not-its-own' })), ['theme.paletteId']);
  assert.deepEqual(paths(stored, theme({ templateId: target.id, paletteId: target.paletteId, fontPairing: 'serif-display' })), ['theme.fontPairing']);
  assert.deepEqual(paths(stored, theme({ paletteId: target.paletteId })), ['theme.paletteId'], 'no switch, no new palette');
  assert.deepEqual(paths(stored, theme({ templateId: 9, paletteId: 'neon' })), ['theme.paletteId'], 'an unknown template brings no palette');
  assert.deepEqual(paths(stored, theme({ templateId: target.id, paletteId: '' })), ['theme.paletteId'], 'a switch does not clear the palette either');
});

test('a stored design is read as the content contract reads it: only text counts, and only a design family it knows', () => {
  const legacy = { theme: { familyId: 'retired-family', paletteId: 12, sectionOrder: '', fontPairing: null }, settings: { fontFamily: 7 }, gallery: 'broken' };
  assert.deepEqual(paths(legacy, {}), [], 'a save that drops what the contract no longer reads changes no design');
  assert.deepEqual(paths(legacy, { theme: { familyId: 'gapura' } }), ['theme.familyId'], 'a known family is a new design value');
  assert.deepEqual(paths('broken', {}), []);
  assert.deepEqual(paths(null, { gallery: { layout: 'grid' } }), ['gallery.layout']);
  assert.deepEqual(paths([], { theme: [] }), []);
});

test('the shared rule and the route\u2019s rule agree on every patch: what the route refuses, the shared path refuses', () => {
  const patches: Record<string, unknown>[] = [
    { quote: { enabled: true, text: 'Welcome' } },
    { theme: { cover: { headline: 'Save the date' } } },
    { theme: { ...stored.theme } },
    { theme: { paletteId: 'sand' } },
    { theme: { paletteId: '' } },
    { theme: { sectionOrder: 'standard', fontPairing: 'serif-display' } },
    { theme: { familyId: 'riang' } },
    { theme: { templateId: target.id, paletteId: target.paletteId } },
    { theme: { templateId: target.id, paletteId: 'sand', familyId: 'riang' } },
    { settings: { fontFamily: 'Inter' } },
    { gallery: { layout: 'carousel' } },
    { gallery: { layout: 'grid' }, settings: { fontFamily: 'Cormorant' } },
  ];
  let refused = 0;
  for (const patch of patches) {
    const parsed = detailConfigSchema.partial().parse(patch);
    const whole = detailConfigSchema.parse(mergeDetailConfig(stored, parsed as Record<string, unknown>));
    const route = [...designLockViolations(stored, parsed)].sort();
    assert.deepEqual([...paths(stored, whole)].sort(), route, JSON.stringify(patch));
    if (route.length) refused += 1;
  }
  assert.ok(refused >= 6 && refused < patches.length, 'the patches cover refusals and saves');
});

test('the decision: a stale base first, then the lock on every path, then references and the theme', () => {
  const input = (over: Partial<ContentWriteInput>): ContentWriteInput => ({
    invitationId: 7, eventType: 'wedding', storedConfig: stored, config: stored, touchedSections: ['quote'], baseVersion: 2, currentVersion: 2, ...over,
  });
  const locked = (...names: string[]) => ({ kind: 'design', issues: names.map((path) => ({ path, reason: 'design-locked' })) });
  const withOrder = { ...stored, theme: { ...stored.theme, sectionOrder: 'standard' } };
  assert.deepEqual(contentDecision(input({}), 'standard'), { kind: 'write', nextVersion: 3 });
  assert.deepEqual(contentDecision(input({ config: withOrder }), 'premium'), locked('theme.sectionOrder'), 'whatever the save sent, whatever the tier');
  assert.deepEqual(contentDecision(input({ config: withOrder, touchedSections: ['theme'] }), 'standard'), locked('theme.sectionOrder'));
  assert.deepEqual(contentDecision(input({ config: withOrder, baseVersion: 1 }), 'standard'), { kind: 'conflict', currentVersion: 2 });
  const protectedUpload = { bride: { photoUrl: '/media/protected/7/0123456789abcdef01234567.png' } };
  assert.equal(contentDecision(input({ config: { ...withOrder, couple: protectedUpload }, touchedSections: ['theme', 'couple'] }), 'standard').kind, 'design', 'before references');
  assert.equal(contentDecision(input({ config: { ...stored, couple: protectedUpload }, touchedSections: ['couple'] }), 'standard').kind, 'media', 'references still refuse');
});

test('a creation is not judged by the lock: it stores the template\u2019s design for the first time', () => {
  const config = { theme: { templateId: own.id, paletteId: own.paletteId, familyId: 'gapura', sectionOrder: 'standard', fontPairing: 'sans' }, settings: { fontFamily: 'Cormorant' }, gallery: { layout: 'grid' } };
  assert.deepEqual(
    designLockIssues({}, config).map((issue) => issue.path),
    LOCKED_DESIGN_PATHS.filter((path) => path !== 'theme.paletteId'),
    'against an empty stored config every path but the template\u2019s own palette would be a change',
  );
  assert.equal(referenceAndThemeRefusal({ invitationId: 0, eventType: 'wedding', storedConfig: {}, config, touchedSections: Object.keys(config) }, 'standard'), null);
  const eventType = resolveEventType(own.category)!;
  assert.deepEqual(
    creationDecision({ eventType, templateCategory: own.category, templateCatalogId: own.id, templateTier: 'standard', config }),
    { kind: 'write' },
  );
  assert.match(source('lib/invitation/creation-rules.ts'), /referenceAndThemeRefusal\(/);
  assert.doesNotMatch(source('lib/invitation/creation-rules.ts'), /contentDecision\(/, 'a creation never reaches the lock');
  const engine = source('services/api/src/content/creation.rs');
  assert.match(engine, /reference_and_theme_refusal\(&content, input\.template_tier\)/);
  assert.doesNotMatch(engine, /\bcontent_decision\(/);
});

test('a restore keeps the stored design, so the lock never refuses it', () => {
  const version = {
    theme: { templateId: target.id, paletteId: target.paletteId, familyId: 'gapura', fontPairing: 'serif-display', sectionOrder: 'photos-last', cover: { headline: 'Old headline' } },
    settings: { fontFamily: 'Inter' },
    gallery: { layout: 'masonry' },
  };
  assert.deepEqual(designLockIssues(stored, keepStoredDesign(stored, version)), []);
  assert.deepEqual(designLockIssues({}, keepStoredDesign({}, version)), [], 'a stored config without a design stays without one');
});

test('every caller of the shared write path gets the refusal: the facade first, each writer under the row lock, one answer', () => {
  const facade = source('lib/invitation/content.ts');
  const save = facade.slice(facade.indexOf('export async function saveInvitationContent('), facade.indexOf('/** Exactly one writer per call'));
  const check = save.indexOf('designLockIssues(state.config, validated)');
  assert.ok(check > 0 && check < save.indexOf('writeContent('), 'the facade refuses before a writer is chosen');
  assert.match(save, /if \(locked\.length\) return \{ kind: 'design', issues: locked \};/);

  const rules = source('lib/invitation/content-rules.ts');
  const decision = rules.slice(rules.indexOf('export function contentDecision('));
  assert.ok(decision.indexOf("kind: 'conflict'") < decision.indexOf('designLockIssues(input.storedConfig, input.config)'));
  assert.ok(decision.indexOf('designLockIssues(') < decision.indexOf('referenceAndThemeRefusal(input, tier)'));

  const engine = source('services/api/src/content/rules.rs');
  const engineDecision = engine.slice(engine.indexOf('pub fn content_decision('));
  assert.ok(engineDecision.indexOf('ContentDecision::Conflict') < engineDecision.indexOf('design_lock_issues(input.stored_config, input.config)'));
  assert.ok(engineDecision.indexOf('design_lock_issues(') < engineDecision.indexOf('reference_and_theme_refusal(input, tier)'));
  assert.match(source('services/api/src/content/http.rs'), /ContentDecision::Design\(issues\) => \{\s*return Err\(ApiError::Unprocessable\("content\.design_locked", Subject::Issues\(issues\)\)\);/);

  assert.match(source('lib/invitation/content-api.ts'), /case 'content\.design_locked':\s*return \{ kind: 'design', issues: designIssues\(error\.extras\.issues\) \};/);
  const answer = /case 'design':\s*return apiError\(422, 'DESIGN_LOCKED', 'The template design is locked; only its content can change', \{ paths: outcome\.issues\.map\(\(issue\) => issue\.path\) \}\);/;
  assert.match(source('app/api/invitations/[id]/detail/route.ts'), answer);
  assert.match(source('app/api/invitations/[id]/versions/[versionNo]/restore/route.ts'), answer);
  assert.match(source('lib/invitation/service.ts'), /case 'design':\s*throw new DesignLockError\(outcome\.issues\.map\(\(issue\) => issue\.path\)\);/);

  const error = new DesignLockError(['theme.paletteId']);
  assert.equal(error.name, 'DesignLockError');
  assert.deepEqual(error.paths, ['theme.paletteId']);
});

test('the end-to-end checks assert the lock below the route instead of reporting it', () => {
  const check = source('scripts/verify-content-api.ts');
  assert.doesNotMatch(check, /openLeaks/, 'LK-20 is no longer a report');
  assert.match(check, /check\(`\$\{backend\}: LK-20 \(step B\.6\) below the route a changed locked path is refused by the shared write path and by the writer itself, and nothing is stored`/);
  assert.match(check, /'CLOSED'\} {2}\$\{backend\}: LK-20 below the route/);
  assert.match(check, /writeContentThroughApi\(\{ \.\.\.lkRequest, ownerToken: /, 'the engine is asked directly');
  assert.match(check, /writeContentNext\(\{ \.\.\.lkRequest, userId: owner\.id \}\)/, 'the TypeScript writer is asked directly');
  const entitlement = source('scripts/verify-theme-entitlement.ts');
  assert.match(entitlement, /error instanceof DesignLockError/, 'the entitlement check tells the lock apart from the entitlement');
});

// B-035: the content writer's decision (`lib/invitation/content-rules.ts`) on the shared vectors that the Rust port runs
// too (`services/api/tests/content_vectors.rs`): the palette registry, the catalog's theme tiers (B-036) and the
// child-photo fields the rules read, the upload-key grammar, and every decision (version first, then D-040 references,
// then the theme: B-041 and B-036's switch within the tier), including when the tier is looked up. The vectors are
// generated from these rules by `scripts/api/content-vectors.ts`; a rule change fails here until they are regenerated
// and the Rust port follows.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { contentDecision, contentNeedsTier, type ContentWriteInput } from '../lib/invitation/content-rules';
import { DESIGN_LOCK_REASON, LOCKED_DESIGN_PATHS, templatePaletteId } from '../lib/invitation/design-lock';
import { CLEARABLE_RSVP_FIELDS, mergeDetailConfig } from '../lib/invitation/detail-config';
import { FAMILY_IDS } from '../lib/invitation/families';
import { isProtectedMediaPath, isUploadedMediaPath, mediaPathInvitationId } from '../lib/invitation/image-url';
import { childPhotoField, GIFT_QRIS_FIELD } from '../lib/invitation/media-ownership';
import { paletteIds } from '../lib/invitation/palettes';
import { SCHEDULE_ISSUE_PATH, SCHEDULE_REASON, scheduleIssues } from '../lib/invitation/schedule-rules';
import { invitationTemplates } from '../lib/invitation/templates';
import { CATALOG_THEME_TIERS, FALLBACK_PALETTE_ID, paletteTier } from '../lib/invitation/theme-entitlement';

type Vectors = {
  fallbackPalette: string;
  palettes: [string, string][];
  templates: [number, string][];
  lockedDesignPaths: string[];
  designLockReason: string;
  scheduleReason: string;
  designFamilies: string[];
  templatePalettes: [number, string][];
  childPhotoFields: Record<string, string | null>;
  giftQrisField: string;
  mediaPaths: { value: string; uploaded: boolean; protected: boolean; invitation: number | null }[];
  decisions: { name: string; input: ContentWriteInput; tier: 'standard' | 'premium'; needsTier: boolean; expect: unknown }[];
  clearableRsvpFields: string[];
  mergeCases: { name: string; current: Record<string, unknown>; patch: Record<string, unknown>; expect: Record<string, unknown> }[];
};

const vectors = JSON.parse(readFileSync(join(process.cwd(), 'contracts/vectors/content-rules.json'), 'utf8')) as Vectors;

test('the vectors carry the live palette registry, the fallback palette and the media fields', () => {
  assert.deepEqual(vectors.palettes, paletteIds.map((id) => [id, paletteTier(id)]));
  assert.equal(vectors.fallbackPalette, FALLBACK_PALETTE_ID);
  assert.equal(paletteTier(FALLBACK_PALETTE_ID), 'standard');
  assert.ok(vectors.palettes.some(([, tier]) => tier === 'premium'), 'at least one Premium palette is covered');
  for (const [type, field] of Object.entries(vectors.childPhotoFields)) assert.equal(childPhotoField(type), field, type);
  assert.equal(vectors.giftQrisField, GIFT_QRIS_FIELD);
});

test("the vectors carry the live catalog's theme tiers (B-036)", () => {
  assert.deepEqual(vectors.templates, CATALOG_THEME_TIERS.map(([id, tier]) => [id, tier]));
  assert.ok(vectors.templates.some(([, tier]) => tier === 'premium') && vectors.templates.some(([, tier]) => tier === 'standard'));
});

test('upload keys follow the stored grammar exactly', () => {
  assert.ok(vectors.mediaPaths.length >= 15);
  for (const sample of vectors.mediaPaths) {
    assert.equal(isUploadedMediaPath(sample.value), sample.uploaded, `uploaded ${JSON.stringify(sample.value)}`);
    assert.equal(isProtectedMediaPath(sample.value), sample.protected, `protected ${JSON.stringify(sample.value)}`);
    assert.equal(mediaPathInvitationId(sample.value), sample.invitation, `invitation ${JSON.stringify(sample.value)}`);
  }
});

test('every decision and tier lookup matches the vectors', () => {
  assert.ok(vectors.decisions.length >= 30);
  const kinds = new Set<string>();
  for (const { name, input, tier, needsTier, expect } of vectors.decisions) {
    assert.equal(contentNeedsTier(input), needsTier, `${name}: needsTier`);
    const decision = contentDecision(input, tier);
    kinds.add(decision.kind);
    assert.deepEqual(decision, expect, name);
  }
  assert.deepEqual([...kinds].sort(), ['conflict', 'design', 'media', 'schedule', 'theme', 'write'], 'every outcome is covered');
});

test('the schedule: an event ends after it starts, judged on the events a save sent, by instants', () => {
  assert.equal(vectors.scheduleReason, SCHEDULE_REASON);
  const refused = vectors.decisions.filter(({ expect }) => (expect as { kind: string }).kind === 'schedule');
  assert.ok(refused.length >= 6, `the schedule rule is covered (${refused.length} refusals)`);
  for (const { name, expect } of refused) {
    for (const issue of (expect as { issues: { path: string; reason: string }[] }).issues) {
      assert.match(issue.path, SCHEDULE_ISSUE_PATH, name);
      assert.equal(issue.reason, SCHEDULE_REASON, name);
    }
  }
  const saved = vectors.decisions.filter(({ name, expect }) => name.startsWith('schedule:') && (expect as { kind: string }).kind === 'write');
  assert.ok(saved.length >= 6, `what the rule lets through is covered too (${saved.length} saves)`);

  const event = (startAt: unknown, endAt: unknown) => ({ title: 'Ceremony', startAt, endAt });
  const early = { events: [event('2026-06-01T10:00:00+07:00', '2026-06-01T09:00:00+07:00')] };
  assert.deepEqual(scheduleIssues(early, ['events']), [{ path: 'events.0.endAt', reason: SCHEDULE_REASON }]);
  assert.deepEqual(scheduleIssues(early, ['quote']), [], 'events the save did not send are not judged');
  assert.deepEqual(scheduleIssues({ events: [event('2026-06-01T10:00:00+07:00', '2026-06-01T09:00:00+05:00')] }, ['events']), [], 'instants, not clock times');
  for (const broken of [null, undefined, 'broken', 7, [], { events: 'soon' }, { events: [null, 'x', [], event(1, 2), event('soon', 'later')] }]) {
    assert.deepEqual(scheduleIssues(broken, ['events']), [], JSON.stringify(broken));
  }
});

test('step B.6: the vectors carry the locked paths, the reason, the design families and each theme\u2019s own palette', () => {
  assert.deepEqual(vectors.lockedDesignPaths, [...LOCKED_DESIGN_PATHS]);
  assert.equal(vectors.designLockReason, DESIGN_LOCK_REASON);
  assert.deepEqual(vectors.designFamilies, [...FAMILY_IDS]);
  assert.deepEqual(vectors.templatePalettes, invitationTemplates.map((template) => [template.id, template.paletteId]));
  for (const [id, paletteId] of vectors.templatePalettes) assert.equal(templatePaletteId(id), paletteId, String(id));
  const locked = vectors.decisions.filter(({ expect }) => (expect as { kind: string }).kind === 'design');
  assert.ok(locked.length >= 20, `the lock is covered (${locked.length} refusals)`);
  for (const path of LOCKED_DESIGN_PATHS) {
    assert.ok(
      locked.some(({ expect }) => (expect as { issues: { path: string }[] }).issues.some((issue) => issue.path === path)),
      `${path} is refused in at least one vector`,
    );
  }
});

test('a stale base is refused whatever the content, and the next version is the stored one plus one', () => {
  const input: ContentWriteInput = {
    invitationId: 7,
    eventType: 'wedding',
    storedConfig: {},
    config: { couple: { bride: { photoUrl: '/media/protected/7/0123456789abcdef01234567.png' } }, theme: { paletteId: 'neon' } },
    touchedSections: ['couple', 'theme'],
    baseVersion: 4,
    currentVersion: 9,
  };
  assert.deepEqual(contentDecision(input, 'standard'), { kind: 'conflict', currentVersion: 9 });
  assert.deepEqual(contentDecision({ ...input, config: {}, baseVersion: 9 }, 'standard'), { kind: 'write', nextVersion: 10 });
});

test('AR-55: clearable optional RSVP fields and merge/clear behavior match the shared vectors', () => {
  assert.deepEqual(vectors.clearableRsvpFields, [...CLEARABLE_RSVP_FIELDS]);
  assert.ok(vectors.mergeCases.length >= 6, `merge/clear vectors are covered (${vectors.mergeCases.length} cases)`);
  for (const { name, current, patch, expect } of vectors.mergeCases) {
    assert.deepEqual(mergeDetailConfig(current, patch), expect, name);
  }
});

// Template design lock (owner brief, 2026-12-02): a save changes a template's content, never its layout, fonts or colours.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { designLockViolations, LOCKED_DESIGN_PATHS, templatePaletteId } from '../lib/invitation/design-lock';
import { invitationTemplates } from '../lib/invitation/templates';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

const current = invitationTemplates.find((template) => template.paletteId)!;
const stored = {
  theme: { templateId: current.id, paletteId: 'sage', familyId: 'kartu', fontPairing: 'serif', sectionOrder: 'story-first', cover: { headline: 'Sari & Raka' } },
  settings: { title: 'Sari & Raka', fontFamily: 'Cormorant' },
  gallery: { enabled: true, layout: 'grid' },
};

test('content edits save: words, dates, photos, and an editor echoing the stored design back', () => {
  assert.deepEqual(designLockViolations(stored, { settings: { title: 'Sari & Raka, see you there' } }), []);
  assert.deepEqual(designLockViolations(stored, { theme: { ...stored.theme, cover: { headline: 'Save the date', imageUrl: '/media/cover.webp' } } }), []);
  assert.deepEqual(designLockViolations(stored, { gallery: { enabled: false, assetIds: [4, 2] } }), []);
  assert.deepEqual(designLockViolations({}, { theme: { paletteId: '' } }), [], 'unset stays unset');
});

test('every design field is refused when a save changes it, clearing included', () => {
  const patch = {
    theme: { paletteId: 'neon', familyId: 'lontar', fontPairing: 'sans', sectionOrder: 'gallery-first' },
    settings: { fontFamily: 'Comic Sans' },
    gallery: { layout: 'masonry' },
  };
  assert.deepEqual(designLockViolations(stored, patch).sort(), [...LOCKED_DESIGN_PATHS].sort());
  assert.deepEqual(designLockViolations(stored, { theme: { paletteId: null } }), ['theme.paletteId']);
});

test('switching templates brings the new template palette, and only that palette', () => {
  const target = invitationTemplates.find((template) => template.id !== current.id && template.paletteId && template.paletteId !== 'sage')!;
  assert.equal(templatePaletteId(target.id), target.paletteId);
  assert.deepEqual(designLockViolations(stored, { theme: { ...stored.theme, templateId: target.id, paletteId: target.paletteId } }), []);
  assert.deepEqual(designLockViolations(stored, { theme: { ...stored.theme, templateId: target.id, paletteId: 'not-its-own' } }), ['theme.paletteId']);
  assert.deepEqual(designLockViolations(stored, { theme: { ...stored.theme, templateId: target.id, fontPairing: 'sans' } }), ['theme.fontPairing']);
  assert.deepEqual(designLockViolations(stored, { theme: { paletteId: target.paletteId } }), ['theme.paletteId'], 'no switch, no new palette');
});

test('the save handler refuses a locked change before it writes, and the editor offers no design pickers', () => {
  const route = source('app/api/invitations/[id]/detail/route.ts');
  const check = route.indexOf('designLockViolations(');
  assert.ok(check > 0 && check < route.indexOf('saveInvitationContent('), 'checked before the write');
  assert.match(route, /apiError\(422, 'DESIGN_LOCKED'/);
  const editor = source('app/(customer)/dashboard/invitations/[id]/edit/editor.tsx');
  assert.doesNotMatch(editor, /<PaletteChoice|<LayoutChoices|familyId:x\|\|undefined/);
  assert.match(editor, /<DesignLockNote /);
});

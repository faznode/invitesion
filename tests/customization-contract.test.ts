// ADR-O31 (the owner, 2026-12-09): a design is fully customizable in its content, every text and every image a guest
// sees, and fixed in its design, its own assets and supporting elements. The catalog's designs are mocks; these checks
// are the workflow a real design meets: the host's screens offer every content field, every catalog design starts an
// invitation with content and its own design only, and the write rule refuses the design while it lets the content pass.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { RENDER_CAPABILITIES } from '../lib/invitation/content-contract';
import { FIXED_DESIGN, HOST_IMAGE_PATHS, NOT_OFFERED_TO_HOST, OWNER_NAMED_CONTENT, hostContentFields, presetLeaves } from '../lib/invitation/customization';
import { designLockIssues, LOCKED_DESIGN_PATHS } from '../lib/invitation/design-lock';
import { detailConfigSchema } from '../lib/invitation/detail-config';
import { catalogDefaultConfig, presetConfigFromTemplateDefaults, TEMPLATE_OWNED_KEYS } from '../lib/invitation/template-defaults';
import { invitationTemplates } from '../lib/invitation/templates';

const HOST_SCREENS = join(process.cwd(), 'app/(customer)/dashboard/invitations/[id]');

// The host's screens, as the statements that write content. The editor writes one tab per statement, and a statement
// belongs to the sections it patches; each other file of the editor's folder belongs to the sections it names; the
// manage centre is one screen whose files hand a section to each other, so its folder is one statement.
type Statement = { text: string; writes: (section: string) => boolean };
const read = (folder: string) =>
  readdirSync(join(HOST_SCREENS, folder))
    .filter((file) => /\.tsx?$/.test(file))
    .map((file) => ({ file, text: readFileSync(join(HOST_SCREENS, folder, file), 'utf8') }));
const mentions = (text: string) => (section: string) => new RegExp(`\\b${section}\\b`).test(text);
const editorSource = read('edit').find(({ file }) => file === 'editor.tsx')?.text ?? '';
const manageCentre = read('manage').map(({ text }) => text).join('\n');
const statements: Statement[] = [
  ...editorSource.split(/\n(?= if\(tab===)/).map((tab) => ({ text: tab, writes: (section: string) => tab.includes(`patch('${section}'`) })),
  ...read('edit').filter(({ file }) => file !== 'editor.tsx').map(({ text }) => ({ text, writes: mentions(text) })),
  { text: manageCentre, writes: mentions(manageCentre) },
];

// The gallery's photos are uploads, not a field the editor patches: its tab hands the upload to the gallery's own form.
const GALLERY_UPLOAD = /<Gallery media=\{media\} add=\{addGallery\}/;

/** A statement that writes the section also names the field: as a key it sets, a property it reads, or a quoted name. */
function offered(section: string, path: string): boolean {
  if (`${section}.${path}` === 'gallery.assetIds') return GALLERY_UPLOAD.test(editorSource) && /function Gallery\(/.test(editorSource);
  const leaf = path.split('.').pop() ?? path;
  const named = new RegExp(`(\\b${leaf}\\s*:|\\.${leaf}\\b|['"\`]${leaf}['"\`])`);
  return statements.some((statement) => statement.writes(section) && named.test(statement.text));
}

test('ADR-O31: every content field a guest page shows has an input on the host screens', () => {
  const fields = hostContentFields();
  assert.ok(fields.length > 100, `the render map is read (${fields.length} fields)`);
  const missing = fields.filter((field) => !(field.key in NOT_OFFERED_TO_HOST) && !offered(field.section, field.path)).map((field) => field.key);
  assert.deepEqual(missing, [], 'a guest reads these and no host screen changes them');
});

test('ADR-O31: the fields this turn found without an input have one, each in the statement of its own section', () => {
  for (const key of ['settings.openingCopy', 'events.address', 'events.note', 'events.endAt', 'ceremonyProfile.birthTime', 'corporateProfile.agenda', 'corporateProfile.speakers', 'couple.displayOrder', 'gift.note', 'story.date']) {
    const [section, ...path] = key.split('.');
    assert.ok(offered(section, path.join('.')), key);
  }
});

// The owner's answer on "every text" (the twenty-eighth session): "editable name, date, location etc". Each example is
// held by name, so a later change that drops one of them from the render map or from the host's screens fails here
// with the owner's own word for it.
test("ADR-O31: the owner's examples, a name, a date and a location, are each content with an input on the host screens", () => {
  const fields = new Map(hostContentFields().map((field) => [field.key, field]));
  const locked = new Set<string>(LOCKED_DESIGN_PATHS);
  for (const [kind, keys] of Object.entries(OWNER_NAMED_CONTENT)) {
    assert.ok(keys.length > 0, `${kind}: at least one field carries it`);
    for (const key of keys) {
      const field = fields.get(key);
      assert.ok(field, `${kind}: ${key} is a field a guest page shows`);
      assert.equal(field.kind, 'content', `${kind}: ${key} is a text or a choice, not an upload`);
      assert.equal(key in NOT_OFFERED_TO_HOST, false, `${kind}: ${key} is never left without an input`);
      assert.equal(locked.has(key), false, `${kind}: ${key} is no part of the fixed design`);
      assert.ok(offered(field.section, field.path), `${kind}: ${key} has an input`);
    }
  }
});

test('ADR-O31: the list of content the host screens do not offer holds no text and no image, and nothing stale', () => {
  const fields = hostContentFields();
  for (const [key, reason] of Object.entries(NOT_OFFERED_TO_HOST)) {
    const field = fields.find((candidate) => candidate.key === key);
    assert.ok(field, `${key}: still a field a guest page shows`);
    assert.equal(field.kind, 'content', `${key}: an image is never left without an upload`);
    assert.ok(reason.length > 20, `${key}: carries its reason`);
    assert.equal(offered(field.section, field.path), false, `${key}: has an input now, so it leaves the list`);
    const [section, ...path] = key.split('.');
    const shape = path.reduce<unknown>((schema, name) => (schema as { shape?: Record<string, unknown>; unwrap?: () => unknown } | undefined)?.shape?.[name] ?? undefined, unwrap(detailConfigSchema.shape[section as keyof typeof detailConfigSchema.shape]));
    assert.notEqual(typeName(shape), 'ZodString', `${key}: a free text is never left without an input`);
  }
});

/** Through optional, nullable and default wrappers to the schema that decides the value's type. */
function unwrap(schema: unknown): unknown {
  let current = schema as { _def?: { typeName?: string; innerType?: unknown; schema?: unknown } } | undefined;
  while (current?._def && ['ZodOptional', 'ZodNullable', 'ZodDefault', 'ZodEffects'].includes(current._def.typeName ?? '')) {
    current = (current._def.innerType ?? current._def.schema) as typeof current;
  }
  return current;
}
const typeName = (schema: unknown): string | undefined => (unwrap(schema) as { _def?: { typeName?: string } } | undefined)?._def?.typeName;

test('ADR-O31: every image a host supplies is content with an upload, and none is part of the fixed design', () => {
  const fields = hostContentFields();
  const uploads = statements.filter((statement) => /<ImageUpload\b|<GalleryUpload\b|type="file"/.test(statement.text));
  assert.ok(uploads.length > 0, 'the host screens upload images');
  for (const key of HOST_IMAGE_PATHS) {
    const field = fields.find((candidate) => candidate.key === key);
    assert.ok(field, `${key}: a field of the render map or an upload the invitation owns`);
    assert.equal(field.kind, 'image', key);
    assert.equal((LOCKED_DESIGN_PATHS as readonly string[]).includes(key), false, `${key}: an image is content, never the locked design`);
    assert.ok(offered(field.section, field.path), `${key}: has an upload on the host screens`);
  }
  // Every field of the render map that names an image is listed, so a new image field cannot arrive unlisted.
  const named = fields.filter((field) => /(photoUrl|imageUrl|logoUrl|ImageUrl)$/.test(field.path)).map((field) => field.key);
  assert.deepEqual(named.filter((key) => !(HOST_IMAGE_PATHS as readonly string[]).includes(key)), [], 'an image field of the render map that the list misses');
});

test('ADR-O31: the design stays as made: each fixed path is refused by the write rule, while a text and an image pass', () => {
  const stored = {
    theme: { templateId: 1, familyId: 'gapura', sectionOrder: 'events-first', fontPairing: 'classic', paletteId: 'ivory', cover: { imageUrl: '/uploads/1/cover-a.webp' } },
    settings: { fontFamily: 'serif', openingCopy: 'The sample sentence of the design.' },
    gallery: { layout: 'grid' },
  };
  assert.deepEqual(designLockIssues(stored, structuredClone(stored)), [], 'the stored design passes unchanged');
  for (const path of FIXED_DESIGN.paths) {
    const [section, key] = path.split('.');
    const next = structuredClone(stored) as Record<string, Record<string, unknown>>;
    next[section][key] = 'another-value';
    assert.deepEqual(designLockIssues(stored, next).map((issue) => issue.path), [path], `${path}: a change is refused`);
    delete next[section][key];
    assert.deepEqual(designLockIssues(stored, next).map((issue) => issue.path), [path], `${path}: clearing it is refused`);
  }
  const rewritten = structuredClone(stored);
  rewritten.settings.openingCopy = 'With joy, we invite you to celebrate with us.';
  rewritten.theme.cover.imageUrl = '/uploads/1/cover-b.webp';
  assert.deepEqual(designLockIssues(stored, rewritten), [], 'the host rewrites the text and replaces the image');
  // What a design keeps for itself never becomes the invitation's: the invitation's schema refuses each key.
  for (const key of FIXED_DESIGN.templateKeys) {
    assert.equal(detailConfigSchema.safeParse({ [key]: {} }).success, false, `${key}: refused by the invitation's schema`);
    assert.equal(key in RENDER_CAPABILITIES, false, `${key}: no content section`);
  }
  assert.deepEqual([...FIXED_DESIGN.templateKeys], [...TEMPLATE_OWNED_KEYS]);
});

test('ADR-O31: every catalog design starts an invitation with content the host can change and its own design, nothing else', () => {
  assert.ok(invitationTemplates.length > 0);
  let texts = 0;
  for (const template of invitationTemplates) {
    const started = presetConfigFromTemplateDefaults(catalogDefaultConfig(template));
    assert.ok(started.ok, `${template.slug}: its defaults start a valid invitation`);
    assert.deepEqual(started.ok && started.droppedKeys, [...TEMPLATE_OWNED_KEYS], `${template.slug}: its own art stays with the design`);
    for (const leaf of presetLeaves(template.preset)) {
      assert.notEqual(leaf.role, 'unknown', `${template.slug}: ${leaf.path} is neither content nor the design's own value`);
      if (leaf.role !== 'content' || typeof leaf.value !== 'string') continue;
      const [section, ...names] = leaf.path.replace(/\[\d+\]/g, '').split('.');
      const field = hostContentFields().find((candidate) => candidate.section === section && candidate.path.split('.').pop() === names[names.length - 1]);
      // A text no guest page shows (stored only, or the host's own tools) needs no input to be harmless.
      if (!field || field.key in NOT_OFFERED_TO_HOST) continue;
      texts += 1;
      assert.ok(offered(section, names.join('.')), `${template.slug}: the host can rewrite ${leaf.path}`);
    }
  }
  assert.ok(texts > 0, 'the designs carry sample texts, and each was checked');
});

test('ADR-O31: a preset value is sorted into content, the design, or neither', () => {
  const leaves = presetLeaves({
    settings: { openingCopy: 'Sample', fontFamily: 'serif', linkSlug: 'x' },
    theme: { templateId: 3, paletteId: 'ivory', familyId: 'kartu', cover: { headline: 'Sample' } },
    gift: { accounts: [{ label: 'Bank Example', holder: 'Budi' }] },
    events: [{ title: 'Reception' }],
    gallery: { layout: 'grid', assetIds: [1, 2] },
    art: { cover: '/theme-art/x.webp' },
    couple: { bride: { nickName: 'Sari', shoeSize: 38 } },
  });
  const role = (path: string) => leaves.find((leaf) => leaf.path === path)?.role;
  assert.equal(role('settings.openingCopy'), 'content');
  assert.equal(role('settings.fontFamily'), 'design');
  assert.equal(role('settings.linkSlug'), 'content');
  assert.equal(role('theme.templateId'), 'content');
  assert.equal(role('theme.paletteId'), 'design');
  assert.equal(role('theme.familyId'), 'design');
  assert.equal(role('theme.cover.headline'), 'content');
  assert.equal(role('gift.accounts[0].label'), 'content');
  assert.equal(role('events[0].title'), 'content');
  assert.equal(role('gallery.layout'), 'design');
  assert.equal(role('gallery.assetIds'), 'content');
  assert.equal(role('art.cover'), 'unknown', "a design's own key is no invitation content");
  assert.equal(role('couple.bride.nickName'), 'content');
  assert.equal(role('couple.bride.shoeSize'), 'unknown');
});

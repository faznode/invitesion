import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const ROOT = process.cwd();
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');

const UI_FILES = [
  'app/(admin)/admin/[entry]/(console)/customers/page.tsx',
  'app/(admin)/admin/[entry]/(console)/customers/[id]/page.tsx',
  'app/(admin)/admin/[entry]/(console)/invitations/page.tsx',
  'app/(admin)/admin/[entry]/(console)/invitations/loading.tsx',
  'app/(admin)/admin/[entry]/(console)/announcements/page.tsx',
  'app/(admin)/admin/[entry]/(console)/announcements/loading.tsx',
  'app/(admin)/admin/[entry]/(console)/templates/page.tsx',
  'app/(admin)/admin/[entry]/(console)/templates/[slug]/page.tsx',
  'app/(admin)/admin/[entry]/(console)/templates/catalog-admin-ui.tsx',
  'app/(admin)/admin/[entry]/(console)/templates/copy.ts',
] as const;

const RAW_PALETTE =
  /\b(?:text|bg|border|ring|outline|divide)-(?:slate|gray|zinc|neutral|stone|red|rose|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|brand)-\d{2,3}\b/;

const EMOJI_OR_DINGBAT = /[\u2600-\u27BF\u{1F300}-\u{1FAFF}]/u;

test('DS-02: admin content pages, UI helpers, and loading states use semantic tokens only', () => {
  for (const path of UI_FILES) {
    const source = read(path);
    assert.doesNotMatch(source, RAW_PALETTE, `${path} contains a raw Tailwind palette or brand-* class`);
    assert.doesNotMatch(source, /\b(?:bg|text|border|ring)-(?:white|black)\b/, `${path} contains raw white/black class`);
    assert.doesNotMatch(source, /\bdark:/, `${path} contains dark: variant on light-only platform surface`);
    assert.doesNotMatch(source, /#[0-9a-fA-F]{3,8}\b/, `${path} contains a raw hex colour`);
  }

  // Real template palette swatches remain data-driven via inline style on Swatch / SwatchRow.
  const catalogUi = read('app/(admin)/admin/[entry]/(console)/templates/catalog-admin-ui.tsx');
  assert.equal((catalogUi.match(/style=\{\{ backgroundColor: color \}\}/g) ?? []).length, 2);
});

test('Hallmark Floor: zero emojis/dingbats, zero transition-all, zero tracked-uppercase labels, zero shadows, zero middle-dot meta', () => {
  for (const path of UI_FILES) {
    const source = read(path);
    assert.doesNotMatch(source, EMOJI_OR_DINGBAT, `${path} contains an emoji or dingbat icon`);
    assert.doesNotMatch(source, /\btransition-all\b|transition:\s*all/, `${path} uses transition-all`);
    assert.doesNotMatch(source, /\bbackdrop-blur\b/, `${path} uses backdrop-blur`);
    assert.doesNotMatch(source, /\buppercase\s+tracking-/, `${path} uses tracked-uppercase label`);
    assert.doesNotMatch(source, /\bshadow-(?:xs|sm|md|lg|xl|2xl)\b/, `${path} uses card drop shadow on flat surface`);
    assert.doesNotMatch(source, /·/, `${path} joins metadata with a middle dot`);
    if (/\btransition-/.test(source)) {
      assert.match(source, /motion-reduce:transition-none/, `${path} transitions without motion-reduce fallback`);
    }
  }
});

test('DS-03: interactive controls use 44px touch targets (min-h-11) and visible focus-visible outlines', () => {
  const interactivePages = [
    'app/(admin)/admin/[entry]/(console)/customers/page.tsx',
    'app/(admin)/admin/[entry]/(console)/customers/[id]/page.tsx',
    'app/(admin)/admin/[entry]/(console)/invitations/page.tsx',
    'app/(admin)/admin/[entry]/(console)/announcements/page.tsx',
    'app/(admin)/admin/[entry]/(console)/templates/page.tsx',
    'app/(admin)/admin/[entry]/(console)/templates/[slug]/page.tsx',
  ] as const;

  for (const path of interactivePages) {
    const source = read(path);
    assert.match(source, /focus-visible:outline-ring/, `${path} missing outline-ring focus style`);
    assert.match(source, /\bmin-h-11\b/, `${path} missing 44px touch target class`);
    assert.doesNotMatch(source, /\bmin-h-(?:9|10)\b/, `${path} keeps a sub-44px min-height class`);
    assert.match(source, /\btabular-nums\b/, `${path} missing tabular-nums on counts/dates`);
  }
});

test('Wave 1 primitives and in-place copy controls are reused across admin content pages', () => {
  const pagesUsingHeader = [
    'app/(admin)/admin/[entry]/(console)/customers/page.tsx',
    'app/(admin)/admin/[entry]/(console)/customers/[id]/page.tsx',
    'app/(admin)/admin/[entry]/(console)/invitations/page.tsx',
    'app/(admin)/admin/[entry]/(console)/announcements/page.tsx',
    'app/(admin)/admin/[entry]/(console)/templates/page.tsx',
    'app/(admin)/admin/[entry]/(console)/templates/[slug]/page.tsx',
  ] as const;

  for (const path of pagesUsingHeader) {
    const source = read(path);
    assert.match(source, /ConsolePageHeader/, `${path} should use ConsolePageHeader`);
    assert.match(source, /ConsoleSectionCard/, `${path} should use ConsoleSectionCard`);
  }

  for (const path of [
    'app/(admin)/admin/[entry]/(console)/customers/[id]/page.tsx',
    'app/(admin)/admin/[entry]/(console)/invitations/page.tsx',
    'app/(admin)/admin/[entry]/(console)/templates/[slug]/page.tsx',
  ]) {
    assert.match(read(path), /ConsoleCopyButton/, `${path} should reuse ConsoleCopyButton`);
  }
});

test('DS-07: safe loading skeletons exist only on non-notFound routes and never above [id] or [slug] child pages', () => {
  assert.equal(existsSync(join(ROOT, 'app/(admin)/admin/[entry]/(console)/invitations/loading.tsx')), true);
  assert.equal(existsSync(join(ROOT, 'app/(admin)/admin/[entry]/(console)/announcements/loading.tsx')), true);
  assert.equal(existsSync(join(ROOT, 'app/(admin)/admin/[entry]/(console)/customers/loading.tsx')), false);
  assert.equal(existsSync(join(ROOT, 'app/(admin)/admin/[entry]/(console)/templates/loading.tsx')), false);

  for (const path of [
    'app/(admin)/admin/[entry]/(console)/invitations/loading.tsx',
    'app/(admin)/admin/[entry]/(console)/announcements/loading.tsx',
  ]) {
    const source = read(path);
    assert.match(source, /role="status"/, `${path} should announce loading state`);
    assert.match(source, /motion-safe:animate-pulse/, `${path} should gate pulse animation with motion-safe`);
  }
});

test('Critical preservation: auth guards, excluded badges, and announcement form controls stay intact', () => {
  const announcementsPage = read('app/(admin)/admin/[entry]/(console)/announcements/page.tsx');
  for (const name of ['placement', 'tone', 'title', 'message', 'ctaLabel', 'ctaHref', 'worlds', 'startsAt', 'endsAt', 'dismissible', 'active']) {
    assert.match(announcementsPage, new RegExp(`name="${name}"`), `announcements form missing name="${name}"`);
  }
  for (const action of ['saveAnnouncementAction', 'setAnnouncementActiveAction', 'deleteAnnouncementAction']) {
    assert.match(announcementsPage, new RegExp(`action=\\{${action}\\}`), `announcements page missing ${action}`);
  }

  const templatesList = read('app/(admin)/admin/[entry]/(console)/templates/page.tsx');
  const templatesDetail = read('app/(admin)/admin/[entry]/(console)/templates/[slug]/page.tsx');
  assert.match(templatesList, /isExcludedCategory\(row\.category\)[\s\S]*?\{copy\.excluded\}/);
  assert.match(templatesDetail, /\{excluded && <ConsoleStatusBadge tone="caution">\{copy\.excluded\}<\/ConsoleStatusBadge>\}/);
});

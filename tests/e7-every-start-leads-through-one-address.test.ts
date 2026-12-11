// Step E.7 (docs/build/phases.md, E.7; CW-02, CW-07; D-153): every control of the public site that starts a draft
// leads through one address, and the home page's quick start carries what the visitor typed into the wizard.
//
// `startDraftHref` decides the address from `FLAG_CREATION_WIZARD`. A server component calls it; a client component is
// handed it by its server parent, because the browser has no flag. The quick start asks an occasion and a line for the
// cover: a named kind opens the wizard of that occasion, "something else" opens the occasion step, and the line fills
// the wizard's empty name fields. Source pins hold each file to the rule; the pure functions are run.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { creatableTemplateBySlug } from '../lib/catalog/discovery';
import { QUICK_START_KINDS, QUICK_START_LINE_MAX, QUICK_START_NAMES_PARAM, quickStartLine, withQuickStartNames } from '../lib/invitation/quick-start';
import { TRIAL_NAME_MAX, trialFieldsFor, trialNamesFromLine } from '../lib/invitation/trial';
import { quickStartTargets } from '../lib/invitation/wizard-occasions';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

/** The files that hold a control which starts a draft, outside the pricing page and the registry's pages (D-149). */
const SERVER_FILES = ['components/site/site-footer.tsx', 'components/site/home/sections.tsx'];
const CLIENT_FILES = ['components/site/site-header.tsx', 'components/site/home/hero.tsx'];

test('no control of the site chrome or the home page names /sign-up itself', () => {
  for (const file of [...SERVER_FILES, ...CLIENT_FILES]) {
    assert.doesNotMatch(source(file), /href="\/sign-up"/, `${file} leads to sign-up without asking startDraftHref`);
  }
});

test('a server component asks startDraftHref where its control is', () => {
  for (const file of SERVER_FILES) {
    const text = source(file);
    assert.match(text, /import \{ startDraftHref \} from '@\/lib\/invitation\/start-draft-href';/, file);
    assert.match(text, /<Link href=\{startDraftHref\(\)\}[^>]*>\s*Start a free draft/, file);
  }
});

test('a client component never reads the flag: its server parent hands it the address', () => {
  for (const file of CLIENT_FILES) {
    const text = source(file);
    assert.match(text, /^'use client';/, `${file} is a client component`);
    assert.doesNotMatch(text, /start-draft-href|isFlagOn|process\.env/, `${file} would read a flag the browser does not have`);
    assert.match(text, /href=\{startHref\}/, file);
  }
  // The header has two controls: the bar's and the drawer's.
  assert.equal(source('components/site/site-header.tsx').match(/href=\{startHref\}/g)?.length, 2);
  assert.match(source('components/site/site-shell.tsx'), /startHref=\{startDraftHref\(\)\}/, 'the shell hands the header its address');
  const home = source('app/page.tsx');
  assert.match(home, /const startHref = startDraftHref\(\);/);
  assert.match(home, /<HomeHero [^>]*startHref=\{startHref\}/);
});

test('the quick start is handed the wizard only while the wizard is open', () => {
  assert.match(source('app/page.tsx'), /<CreateCta wizard=\{startHref === '\/create' \? quickStartTargets\(\) : null\} \/>/);
  const form = source('components/site/home/create-cta.tsx');
  assert.match(form, /^'use client';/);
  // The form runs in the browser: it takes the small file, never the catalog behind `wizard-occasions.ts`.
  assert.match(form, /from '@\/lib\/invitation\/quick-start';/);
  assert.doesNotMatch(form, /wizard-occasions|start-draft-href|isFlagOn|process\.env/);
  assert.match(form, /withQuickStartNames\(wizard\[kind\], name\)/, 'with the wizard, the typed line travels in the address');
  // The owner's own label, letter for letter (D-154, point 5): the product's name is in the phrase.
  assert.match(form, /\{wizard \? 'See My Invitesion' : 'Create a free draft'\}/, 'the button of each path');
  assert.match(form, /`\/sign-up\?event=\$\{encodeURIComponent\(kind\)\}&name=\$\{encodeURIComponent\(name\.trim\(\)\)\}`/, 'without it, the path before the wizard');
  assert.doesNotMatch(source('lib/invitation/quick-start.ts'), /^import /m, 'quick-start.ts imports nothing');
});

test('each kind of the quick start opens a wizard of its own occasion', () => {
  const targets = quickStartTargets();
  assert.deepEqual(Object.keys(targets).sort(), [...QUICK_START_KINDS].sort());
  assert.equal(targets.other, '/create', '"something else" opens the occasion step');
  for (const kind of ['wedding', 'birthday'] as const) {
    const slug = decodeURIComponent(targets[kind].replace(/^\/create\//, ''));
    assert.match(targets[kind], /^\/create\/[^/?#]+$/, `${kind} opens a wizard`);
    const template = creatableTemplateBySlug(slug);
    assert.ok(template, `${kind}: an invitation can start from ${slug}`);
    assert.equal(template.category, kind, `${kind} opens a design of its own occasion`);
  }
});

test('the typed line travels as one value and is cut to what the wizard can hold', () => {
  assert.equal(QUICK_START_NAMES_PARAM, 'names');
  assert.equal(QUICK_START_LINE_MAX, TRIAL_NAME_MAX * 2 + 3);
  assert.equal(withQuickStartNames('/create/x', '  Sari & Raka '), '/create/x?names=Sari%20%26%20Raka');
  assert.equal(withQuickStartNames('/create', ''), '/create', 'no line, no query');
  assert.equal(withQuickStartNames('/create', '   '), '/create');
  assert.equal(withQuickStartNames('/create', null), '/create');
  assert.equal(quickStartLine(undefined), '');
  assert.equal(quickStartLine(['Sari', 'Raka']), '', 'a repeated value is no line');
  assert.equal(quickStartLine(' Sari & Raka '), 'Sari & Raka');
  assert.equal(Array.from(quickStartLine('x'.repeat(500))).length, QUICK_START_LINE_MAX);
});

test('a wedding takes the two halves of the line; every other form takes it whole', () => {
  const wedding = trialFieldsFor('wedding');
  assert.deepEqual(trialNamesFromLine('Sari & Raka', wedding), { first: 'Sari', second: 'Raka' });
  assert.deepEqual(trialNamesFromLine('  Sari   &   Raka  ', wedding), { first: 'Sari', second: 'Raka' });
  assert.deepEqual(trialNamesFromLine('Sari', wedding), { first: 'Sari', second: '' }, 'one name: the second field stays for the visitor');
  assert.deepEqual(trialNamesFromLine('Sari & Raka & family', wedding), { first: 'Sari & Raka & family', second: '' }, 'two signs: not split by a guess');
  assert.deepEqual(trialNamesFromLine('& Raka', wedding), { first: '& Raka', second: '' });
  // An event's name may hold a sign of its own, and its second field asks for the organiser.
  assert.deepEqual(trialNamesFromLine('Sales & Marketing Summit', trialFieldsFor('corporate')), { first: 'Sales & Marketing Summit', second: '' });
  assert.deepEqual(trialNamesFromLine('Sari & Raka', trialFieldsFor('birthday')), { first: 'Sari & Raka', second: '' });
  for (const empty of ['', '   ', null, undefined]) {
    assert.deepEqual(trialNamesFromLine(empty, wedding), { first: '', second: '' });
  }
  const long = trialNamesFromLine(`${'a'.repeat(90)} & ${'b'.repeat(90)}`, wedding);
  assert.equal(long.first.length, TRIAL_NAME_MAX);
  assert.equal(long.second.length, TRIAL_NAME_MAX);
});

test('the wizard fills only empty name fields from the line, and sends them once', () => {
  const page = source('app/create/[slug]/page.tsx');
  assert.match(page, /const fromLine = initial\.first \|\| initial\.second \? null : trialNamesFromLine\(quickStartLine\(\(await searchParams\)\[QUICK_START_NAMES_PARAM\]\), fields\);/);
  assert.match(page, /prefilled=\{prefilled\}/);
  const wizard = source('app/create/[slug]/trial-wizard.tsx');
  assert.match(wizard, /if \(openedPrefilled\.current\) sendPrefilled\.current\(\);/, 'the preview and the cookie get the names when the wizard opens');
  // The occasion step passes the line on to the wizard the visitor chooses.
  assert.match(source('app/create/page.tsx'), /href=\{withQuickStartNames\(occasion\.href, line\)\}/);
});

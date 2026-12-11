// Step E.7, fourth slice (docs/build/phases.md, E.7; CW-26; D-149): the occasion is chosen before the design.
//
// The wizard's first step (`/create`) asks why people gather. What it offers is computed from the occasion registry
// and the catalog (`wizardOccasionGroups`): every active occasion that has a design, once, in its own browsing group
// and in the menu's order; never an excluded occasion (ADR-O22). Each choice opens the wizard of a design of that same
// occasion, where the design is the second choice. Source pins hold the page to its flag and the two ways into it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { creatableTemplateBySlug } from '../lib/catalog/discovery';
import { startDraftHref } from '../lib/invitation/start-draft-href';
import { invitationTemplates } from '../lib/invitation/templates';
import { designCountLabel, wizardOccasionGroups } from '../lib/invitation/wizard-occasions';
import { OCCASION_GROUPS, OCCASIONS } from '../lib/occasions/registry';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const groups = wizardOccasionGroups();
const offered = groups.flatMap((group) => group.occasions.map((occasion) => ({ ...occasion, group: group.id })));
const creatableOf = (id: string) => invitationTemplates.filter((template) => template.category === id && creatableTemplateBySlug(template.slug));

test('E.7: every active occasion with a design is offered once, in its own group, and no excluded one is', () => {
  const startable = OCCASIONS.filter((occasion) => occasion.status === 'active' && creatableOf(occasion.id).length > 0);
  assert.ok(startable.length >= 20, `the launch list has 23 active occasions; ${startable.length} have a design`);
  assert.deepEqual(offered.map((choice) => choice.id).sort(), startable.map((occasion) => occasion.id).sort());
  assert.equal(new Set(offered.map((choice) => choice.id)).size, offered.length, 'no occasion is offered twice');
  for (const choice of offered) {
    const occasion = OCCASIONS.find((entry) => entry.id === choice.id);
    assert.ok(occasion, choice.id);
    assert.equal(occasion.status, 'active', choice.id);
    assert.equal(occasion.group, choice.group, `${choice.id} sits in its own group`);
    assert.equal(choice.label, occasion.label, `${choice.id} carries the registry's label`);
  }
  const excluded = OCCASIONS.filter((occasion) => occasion.status === 'excluded');
  assert.equal(excluded.length, 4, 'four categories are excluded (ADR-O22)');
  for (const occasion of excluded) assert.ok(!offered.some((choice) => choice.id === occasion.id), `${occasion.id} is not offered`);
});

test('E.7: the groups and the occasions keep the menu order of the registry', () => {
  const order = OCCASION_GROUPS.map((group) => group.id as string);
  assert.deepEqual(groups.map((group) => group.id), order.filter((id) => groups.some((group) => group.id === id)));
  for (const group of groups) {
    assert.ok(group.occasions.length > 0, `${group.id} has something to offer`);
    const positions = group.occasions.map((choice) => OCCASIONS.find((entry) => entry.id === choice.id)!.position);
    assert.deepEqual(positions, [...positions].sort((a, b) => a - b), `${group.id} in the menu's order`);
  }
});

test('E.7: each choice opens the wizard of a design of that same occasion, and counts its designs', () => {
  for (const choice of offered) {
    const match = /^\/create\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(choice.href);
    assert.ok(match, `${choice.id}: ${choice.href}`);
    const template = creatableTemplateBySlug(match[1]);
    assert.ok(template, `${choice.id}: an invitation can start from ${match[1]}`);
    assert.equal(template.category, choice.id, `${choice.id}: the design is one of its own`);
    const designs = creatableOf(choice.id);
    assert.equal(template.slug, designs[0].slug, `${choice.id}: the first design in the catalog's order`);
    assert.equal(choice.designs, designs.length, choice.id);
  }
  assert.equal(designCountLabel(1), '1 design');
  assert.equal(designCountLabel(12), '12 designs');
});

test('E.7: the first step is a page behind the wizard’s flag, and it reads no account and no database', () => {
  const page = source('app/create/page.tsx');
  assert.match(page, /if \(!isFlagOn\('CREATION_WIZARD'\)\) notFound\(\);/);
  assert.match(page, /metadataBehindFlag\('CREATION_WIZARD', \{/);
  assert.doesNotMatch(page, /export const metadata\b/, 'a closed page names no title (AR-74)');
  assert.match(page, /const groups = wizardOccasionGroups\(\);/);
  // Since D-153 the link is the occasion's own address with the quick start's line, when one came with the visit.
  assert.match(page, /href=\{withQuickStartNames\(occasion\.href, line\)\}/);
  assert.doesNotMatch(page, /@\/lib\/db|getUser|hasSession|cookies\(/);
});

test('E.7 (AR-85): a design page’s own action is there from the first second, on every width', () => {
  // The catalog's way into the wizard is "Use this theme" on the design's page. It was invisible and inert until the
  // visitor pressed "Open Invitation", and absent on a phone; fixture flows FX-01 and FX-06 could not press it.
  const css = source('app/templates/[slug]/preview.module.css');
  const block = (selector: string) => {
    const start = css.indexOf(`${selector} {`);
    assert.ok(start >= 0, selector);
    return css.slice(start, css.indexOf('}', start));
  };
  const zIndex = (selector: string) => Number(/z-index: (\d+)/.exec(block(selector))?.[1]);
  const chips = block('.chipBack,\n.chipUse');
  assert.doesNotMatch(chips, /opacity: 0|pointer-events: none/, 'the two chips are never hidden');
  assert.ok(zIndex('.chipBack,\n.chipUse') > zIndex('.gate'), 'they sit above the cover gate');
  assert.doesNotMatch(css, /\.chipUse \{ display: none; \}/, 'no width removes the action');
  assert.doesNotMatch(css, /data-opened='true'\] \.chip(Use|Back)/, 'and nothing waits for the gate to open');
  const page = source('app/templates/[slug]/preview-client.tsx');
  assert.match(page, /<Link href=\{useHref\} className=\{styles\.chipUse\}>/);
  assert.match(page, /const useHref = templateUseHref\(template\.slug, wizard\);/);
});

test('E.7: the wizard leads back to the occasions, and the pricing page starts there only while the wizard is open', () => {
  const wizard = source('app/create/[slug]/trial-wizard.tsx');
  assert.match(wizard, /href="\/create"/);
  assert.match(wizard, /Pick another occasion/);
  // "Start a free draft" leads to the first step with the flag on and to sign-up with it off: one rule, three screens.
  assert.equal(startDraftHref({ FLAG_CREATION_WIZARD: 'on' }), '/create');
  assert.equal(startDraftHref({ FLAG_CREATION_WIZARD: 'off' }), '/sign-up');
  assert.equal(startDraftHref({}), '/sign-up', 'the flag is off until the owner opens it');
  for (const file of ['app/pricing/page.tsx', 'components/site/pricing/plan-sheets.tsx', 'components/site/registry/registry-pages.tsx']) {
    const text = source(file);
    assert.match(text, /<Link href=\{startDraftHref\(\)\} className=\{s\.btn\}>\n\s*Start a free draft/, file);
    assert.doesNotMatch(text, /href="\/sign-up"/, `${file} has no second way that skips the wizard`);
  }
});

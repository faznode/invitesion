// Step E.7, "Skip for now" (docs/build/phases.md, E.7; CW-26): the wizard saves a draft without an event date. The save
// rule asks for the names alone; a draft without a date holds no wizard event and starts as a draft made from the
// catalog does; the dashboard calls it not ready and publishing refuses it until a schedule exists, so no guest is
// shown an invitation without a date. The attendance mode (in person, online, both) is offered once a date is typed and
// is stored on the wizard's event, because a draft has an event only then (D-130). Source pins hold the wizard's wording
// and both save paths to the one rule.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { detailConfigSchema } from '../lib/invitation/detail-config';
import { publishBlockers } from '../lib/invitation/publish-rules';
import { detailsReady } from '../lib/invitation/readiness';
import { catalogDefaultConfig } from '../lib/invitation/template-defaults';
import { templateEventTypes } from '../lib/invitation/template-event-types';
import { invitationTemplates, type InvitationTemplate } from '../lib/invitation/templates';
import {
  decodeTrialState,
  EMPTY_TRIAL_INPUT,
  encodeTrialState,
  initialDraftConfig,
  trialEventId,
  trialInputSchema,
  trialSaveIssues,
  type TrialInput,
  type TrialState,
} from '../lib/invitation/trial';

type Typed = Omit<TrialInput, 'slug'>;

const KEY = '7c1e4a90-2b3d-4c5e-9f6a-0b1c2d3e4f5a';
const NO_SCHEDULE = 'There is no event schedule yet.';
const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const named = (over: Partial<Typed> = {}): Typed => ({ ...EMPTY_TRIAL_INPUT, first: 'Sari', second: 'Budi', ...over });
const eventTypeOf = (template: InvitationTemplate): string => templateEventTypes[template.category];
const draft = (template: InvitationTemplate, input: Typed | null) =>
  initialDraftConfig(catalogDefaultConfig(template), eventTypeOf(template), input ? { input, key: KEY } : null, {}).config;

test('a save asks for the names the event type needs and never for the date', () => {
  const eventTypes = [...new Set(invitationTemplates.map(eventTypeOf))];
  assert.ok(eventTypes.length >= 5, `the catalog covers the forms (${eventTypes.join(', ')})`);
  for (const eventType of eventTypes) {
    assert.deepEqual(trialSaveIssues(eventType, named()), [], `${eventType}: the names and no date are enough`);
    const asked: string[] = trialSaveIssues(eventType, EMPTY_TRIAL_INPUT).map((issue) => issue.field);
    assert.ok(asked.includes('first'), `${eventType}: the first name is still asked for`);
    assert.ok(!asked.includes('date'), `${eventType}: the date is not`);
  }
  assert.deepEqual(trialSaveIssues('wedding', named({ second: '' })).map((issue) => issue.field), ['second'], 'a wedding still needs both names');
  assert.deepEqual(trialSaveIssues('tasyakuran', EMPTY_TRIAL_INPUT, 'memorial').map((issue) => issue.field), ['first'], 'a memorial: the name alone');
});

test('every catalog design starts a valid draft without a date, and it holds no wizard event', () => {
  for (const template of invitationTemplates) {
    const skipped = draft(template, named());
    assert.ok(detailConfigSchema.safeParse(skipped).success, `${template.slug}: the strict schema accepts it`);
    assert.deepEqual(skipped.events, draft(template, null).events, `${template.slug}: the events a catalog draft starts with, no more`);
    assert.ok(!(skipped.events ?? []).some((event) => event.id === trialEventId(KEY)), `${template.slug}: no wizard event`);
    const dated = draft(template, named({ date: '2027-02-14' }));
    assert.deepEqual(dated.events?.map((event) => event.id), [trialEventId(KEY)], `${template.slug}: a typed date still makes the wizard's event`);
  }
});

test('a draft without a date is not ready, and publishing refuses it until a schedule exists', () => {
  let withoutSchedule = 0;
  for (const template of invitationTemplates) {
    const eventType = eventTypeOf(template);
    const skipped = draft(template, named());
    if ((skipped.events ?? []).length === 0) {
      withoutSchedule += 1;
      assert.ok(publishBlockers(eventType, skipped).includes(NO_SCHEDULE), `${template.slug}: publishing names the missing schedule`);
      assert.equal(detailsReady(eventType, skipped), false, `${template.slug}: the dashboard says the details are not ready`);
    }
    const dated = draft(template, named({ date: '2027-02-14' }));
    assert.ok(!publishBlockers(eventType, dated).includes(NO_SCHEDULE), `${template.slug}: a typed date is a schedule`);
  }
  assert.ok(withoutSchedule > 0, 'at least one design starts with no event of its own');
});

test("the visitor's cookie carries an empty date unchanged", () => {
  const state: TrialState = { v: 1, key: KEY, slug: 'sage-garden', ...named() };
  assert.equal(state.date, '');
  assert.deepEqual(decodeTrialState(encodeTrialState(state)), state);
});

test('the attendance mode rides on the wizard event, and only there', () => {
  const dated = { date: '2027-02-14' };
  for (const template of invitationTemplates) {
    for (const mode of ['virtual', 'hybrid'] as const) {
      const config = draft(template, named({ ...dated, mode }));
      assert.ok(detailConfigSchema.safeParse(config).success, `${template.slug}, ${mode}: the strict schema accepts it`);
      assert.equal(config.events?.[0].deliveryMode, mode, `${template.slug}: ${mode} is stored on the wizard event`);
    }
    const inPerson = draft(template, named({ ...dated, mode: 'in_person' }));
    assert.deepEqual(inPerson.events, draft(template, named(dated)).events, `${template.slug}: in person stores no field, as in the editor`);
    assert.equal('deliveryMode' in (inPerson.events?.[0] ?? {}), false);
    assert.deepEqual(draft(template, named({ mode: 'virtual' })).events, draft(template, null).events, `${template.slug}: no date, no event to carry a mode`);
  }
  assert.equal(trialInputSchema.safeParse({ slug: 'sage-garden', ...named({ mode: 'virtual' }) }).success, true);
  assert.equal(trialInputSchema.safeParse({ slug: 'sage-garden', ...named(), mode: 'on-the-moon' }).success, false, 'one of the three modes only');
  const state: TrialState = { v: 1, key: KEY, slug: 'sage-garden', ...named({ ...dated, mode: 'hybrid' }) };
  assert.deepEqual(decodeTrialState(encodeTrialState(state)), state, 'the cookie carries the mode');
  const older = { v: 1, key: KEY, slug: 'sage-garden', ...named(dated) };
  assert.deepEqual(decodeTrialState(Buffer.from(JSON.stringify(older)).toString('base64url')), older, 'a cookie written before the mode existed still opens');

  const wizard = source('app/create/[slug]/trial-wizard.tsx');
  assert.match(wizard, /\{values\.date \? \(\s*<div className="flex flex-col gap-1\.5">\s*<label htmlFor="trial-mode"/, 'offered only once a date is typed');
  assert.match(wizard, /value=\{values\.mode \?\? 'in_person'\}/, 'in person until the visitor says otherwise');
  for (const label of ['In person', 'Online', 'In person and online']) assert.ok(wizard.includes(`label: '${label}'`), `the editor's word: ${label}`);
  assert.match(source('app/create/[slug]/page.tsx'), /\.\.\.\(carried && state\.mode \? \{ mode: state\.mode \} : \{\}\),/, 'a reload keeps the choice');
});

test('the wizard says the date may wait, and both save paths ask the one rule', () => {
  const wizard = source('app/create/[slug]/trial-wizard.tsx');
  assert.match(wizard, /aria-describedby=\{describedBy\('date', 'trial-date-hint'\)\}/, 'the hint is read with the field');
  assert.match(wizard, /<p id="trial-date-hint"/);
  assert.match(wizard, /No date yet\? Skip it for now and add it in the editor before you publish\./);
  assert.match(wizard, /change\('date', '', true\);/, 'a typed date can be emptied again');
  assert.match(wizard, /<span className="font-normal text-muted-foreground"> \(optional\)<\/span>\s*<\/label>\s*<input\s+id="trial-date"/, 'the date is marked optional');
  const actions = source('app/create/actions.ts');
  assert.equal(actions.match(/trialSaveIssues\(/g)?.length, 2, 'saveTrial and confirmTrialSave ask the same rule');
  assert.doesNotMatch(source('lib/invitation/trial.ts'), /The event date is required/);
});

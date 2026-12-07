// B.14 (docs/build/phases.md; CW-19, CW-24, navigation-map N-5): the signed-in first-run path and the readiness strip.
// 1. Both signed-in empty states (`/dashboard` and `/dashboard/invitations`) lead to `/dashboard/templates`, the one
//    place a signed-in host starts a draft.
// 2. Step 1 of the dashboard's strip ("Details") is done when the stored config has what publishing asks for, by the
//    one rule the invitations page already shows (`publishBlockers`), and never before: a draft as creation stores it
//    is not ready.
// 3. Every caller of `createDraftInvitation` under `app/` refuses an excluded category before the call and reads the
//    writer's own refusal after it (B.11), so a new entry cannot be added without the refusal. Fictional data only.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
// First: the stand-ins for `server-only` and POSTGRES_URL that the catalog modules need at import.
import './support/render-guest-page';
import { isExcludedCategory } from '../lib/catalog/discovery';
import { publishBlockers } from '../lib/invitation/publish-rules';
import { detailsReady } from '../lib/invitation/readiness';
import { catalogDefaultConfig } from '../lib/invitation/template-defaults';
import { templateEventTypes } from '../lib/invitation/template-event-types';
import { invitationTemplates } from '../lib/invitation/templates';
import { initialDraftConfig } from '../lib/invitation/trial';

const ROOT = process.cwd();
const source = (path: string) => readFileSync(join(ROOT, path), 'utf8');

const DASHBOARD = 'app/(customer)/dashboard/page.tsx';
const INVITATIONS = 'app/(customer)/dashboard/invitations/page.tsx';
const EVENT = { title: 'Resepsi', startAt: '2099-03-10T19:00:00+08:00' };
const WEDDING = { couple: { bride: { fullName: 'Sari Lestari' }, groom: { fullName: 'Budi Santoso' } }, events: [EVENT] };

test('a draft as creation stores it is not ready, for every active template', () => {
  const active = invitationTemplates.filter((template) => !isExcludedCategory(template.category));
  assert.ok(active.length > 0);
  for (const template of active) {
    const eventType = templateEventTypes[template.category];
    const { config } = initialDraftConfig(catalogDefaultConfig(template), eventType, null, {});
    assert.equal(detailsReady(eventType, config), false, `${template.slug}: a new draft has no name and no schedule yet`);
  }
});

test('Details flips to done once the name and a dated event are saved, and not before', () => {
  assert.equal(detailsReady('wedding', WEDDING), true);
  assert.equal(detailsReady('wedding', { ...WEDDING, events: [] }), false, 'no schedule');
  assert.equal(detailsReady('wedding', { ...WEDDING, events: [{ title: 'Resepsi' }] }), false, 'no event has a start time');
  assert.equal(detailsReady('wedding', { ...WEDDING, couple: { bride: { fullName: 'Sari Lestari' } } }), false, 'one name is missing');
  assert.equal(detailsReady('birthday', { birthdayPerson: { fullName: 'Budi Santoso' }, events: [EVENT] }), true);
  assert.equal(detailsReady('birthday', WEDDING), false, 'the name the form of this event type asks for');
});

test('a config no reader accepts whole is never ready', () => {
  for (const broken of ['rusak', ['rusak'], { ...WEDDING, events: 'rusak' }]) {
    assert.equal(detailsReady('wedding', broken), false);
  }
  assert.equal(detailsReady('wedding', null), false);
  assert.equal(detailsReady('wedding', undefined), false);
});

test('one rule: Details is done exactly when the invitations page shows no publish blocker', () => {
  const vectors: [string, unknown][] = [
    ['wedding', WEDDING],
    ['wedding', {}],
    ['wedding', { ...WEDDING, events: [] }],
    ['birthday', { birthdayPerson: { fullName: 'Budi Santoso' }, events: [EVENT] }],
    ['corporate', { corporateProfile: { eventName: 'Rapat Tahunan' }, events: [EVENT] }],
    ['corporate', { events: [EVENT] }],
    ['wedding', 'rusak'],
  ];
  for (const [eventType, config] of vectors) {
    assert.equal(detailsReady(eventType, config), publishBlockers(eventType, config).length === 0, `${eventType} ${JSON.stringify(config)}`);
  }
  assert.match(source(INVITATIONS), /publishBlockers\(r\.eventType, r\.config\)/, 'the invitations page reads the same rule');
});

test('the dashboard derives step 1 from the stored config; no step of the strip is written as never done by hand', () => {
  const page = source(DASHBOARD);
  assert.match(page, /title: en \? 'Details' : 'Detail',[^}]*done: detailsReady\(current\.eventType, current\.config\) \}/);
  assert.match(page, /import \{ detailsReady \} from '@\/lib\/invitation\/readiness';/);
  // The preview step keeps `done: false`: nothing stored says a host has looked at the preview.
  assert.equal((page.match(/done: false/g) ?? []).length, 1, 'only the preview step, which has no stored state');
});

test('both signed-in empty states lead to /dashboard/templates', () => {
  const dashboard = source(DASHBOARD);
  const first = dashboard.slice(dashboard.indexOf('if (!current) return'), dashboard.indexOf('const id = current.id'));
  assert.match(first, /<Link href="\/dashboard\/templates"/, 'the dashboard with no invitation');

  const invitations = source(INVITATIONS);
  const start = invitations.indexOf('{!rows.length && (');
  assert.notEqual(start, -1);
  const empty = invitations.slice(start, invitations.indexOf('</section>', start));
  assert.match(empty, /<Link\s+href="\/dashboard\/templates"/, 'the invitations list with no invitation');
  assert.match(empty, /Choose a theme/, 'the same words as the dashboard’s first-run link');
  assert.match(empty, /Pilih tema/);
});

/** Every source file under `app/`, as repository paths. */
function appFiles(folder = 'app'): string[] {
  return readdirSync(join(ROOT, folder), { withFileTypes: true }).flatMap((entry) => {
    const path = `${folder}/${entry.name}`;
    if (entry.isDirectory()) return appFiles(path);
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

test('every creation entry refuses an excluded category before the writer and reads its refusal after', () => {
  const callers = appFiles().filter((path) => /createDraftInvitation\(/.test(source(path)));
  assert.deepEqual(callers.sort(), ['app/(customer)/dashboard/templates/actions.ts', 'app/(customer)/dashboard/templates/use/page.tsx', 'app/buat/actions.ts']);
  for (const path of callers) {
    const text = source(path);
    const call = text.indexOf('await createDraftInvitation(');
    assert.notEqual(call, -1, path);
    const before = text.slice(0, call);
    assert.match(before, /if \((isExcludedTemplateCategory\(template\.category\)|excluded|!creatableTemplateBySlug\(parsed\.data\.slug\))\)/, `${path} refuses before the call`);
    // After the call nothing but `created` goes on to the editor: the two dashboard entries name the refusal and send
    // every other outcome back to the theme list; the wizard's action answers its form through the switch's default.
    assert.match(
      text.slice(call),
      /if \(isCategoryExcludedRefusal\(outcome\)\) redirect\('\/dashboard\/templates\?error=category'\);\s*if \(outcome\.kind !== 'created'\) redirect\(|default:[\s\S]*?return \{ ok: false,/,
      `${path} reads the writer's refusal`,
    );
  }
});

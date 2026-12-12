// Step B.15, part 1 (docs/build/phases.md; AR-43, AR-45, AR-46, AR-47; CW-26, CW-28): no save the Manage Center or
// the editor offers is refused by the strict detail schema, every inline panel save carries the version it was prepared
// from, and the owner can turn check-in on where the scanner is.
// 1. AR-43: the Settings panel edits fields `eventOperations` has. `contactEmail`, which it offered, is not one.
// 2. AR-45: the `secondary-events` panel appended a session without the `startAt` its schema requires, and no guest
//    page reads `secondaryEvents`. The panel and its card are gone; the schedule is the editor's `events`.
// 3. AR-47: the streaming platform is chosen from the schema's own list, never typed.
// 4. CW-28: a panel save sends `expectedVersion` and says in words when the invitation changed elsewhere (409).
// 5. AR-46: the page that says "QR pass is not turned on" holds the switch, and Settings links to it.
// Fictional data only.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
// First: the stand-ins for `server-only` and POSTGRES_URL that the invitation modules need at import.
import './support/render-guest-page';
import { detailConfigSchema, streamingSchema } from '../lib/invitation/detail-config';
import { HOST_ONLY_SECTIONS } from '../lib/invitation/gift-privacy';
import { passCheckInEnabled } from '../lib/invitation/guest-pass';
import { EVENT_OPERATIONS_FIELDS, STREAMING_PLATFORM_OPTIONS, STREAMING_PLATFORMS } from '../lib/invitation/manage-panel';

const ROOT = process.cwd();
const source = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const accepts = (config: unknown) => detailConfigSchema.safeParse(config).success;

const INVITATION = 'app/(customer)/dashboard/invitations/[id]';
const panel = source(`${INVITATION}/manage/module-config-panel.tsx`);
const centre = source(`${INVITATION}/manage/manage-center.tsx`);
const managePage = source(`${INVITATION}/manage/page.tsx`);
const checkinPage = source(`${INVITATION}/checkin/page.tsx`);
const editor = source(`${INVITATION}/edit/editor.tsx`);

test('AR-43: every field the Settings panel edits is a field the schema accepts, filled or cleared', () => {
  assert.deepEqual(
    EVENT_OPERATIONS_FIELDS.map((field) => field.key),
    ['timezone', 'venueContactName', 'venueContactPhone', 'staffNotes'],
  );
  for (const field of EVENT_OPERATIONS_FIELDS) {
    assert.ok(accepts({ eventOperations: { enabled: true, [field.key]: 'Gate B' } }), `${field.key}, filled`);
    assert.ok(accepts({ eventOperations: { enabled: true, [field.key]: '' } }), `${field.key}, cleared`);
  }
  const everything = Object.fromEntries(EVENT_OPERATIONS_FIELDS.map((field) => [field.key, 'Asia/Jakarta']));
  assert.ok(accepts({ eventOperations: { enabled: false, ...everything } }), 'the whole section as the panel sends it');
});

test('AR-43: the field the panel offered and the schema refuses is gone from the panel', () => {
  assert.equal(accepts({ eventOperations: { enabled: true, contactEmail: 'panitia@example.test' } }), false, 'the defect, as it was');
  assert.doesNotMatch(panel, /contactEmail/);
  assert.match(panel, /EVENT_OPERATIONS_FIELDS\.map\(/, 'the panel renders the reviewed list, not its own');
});

test('AR-45: the session the retired panel appended could never be saved, and no guest page reads the section', () => {
  assert.equal(accepts({ secondaryEvents: [{ id: 'event-1', title: 'New session', eligibleGuestIds: [] }] }), false, 'the defect, as it was');
  assert.ok(HOST_ONLY_SECTIONS.includes('secondaryEvents'), 'stored for the host only: the schedule guests see is `events`');
});

test('AR-45: the panel and its card are gone, and the card that opens the editor names the schedule', () => {
  assert.doesNotMatch(panel, /secondaryEvents|secondary-events/);
  assert.doesNotMatch(centre, /slug: 'secondary-events'/);
  assert.match(centre, /slug: 'website',[^}]*schedule[^}]*href: 'edit'/, 'the schedule is edited in the editor');
});

test('AR-47: the editor offers the schema\'s own platforms, and what hosts typed is what the schema refuses', () => {
  assert.deepEqual([...STREAMING_PLATFORMS], [...streamingSchema.shape.platform.unwrap().options], 'the list is the schema\'s, in its order');
  assert.deepEqual(STREAMING_PLATFORM_OPTIONS.map(([value]) => value), [...STREAMING_PLATFORMS]);
  for (const [value, label] of STREAMING_PLATFORM_OPTIONS) {
    assert.ok(streamingSchema.safeParse({ enabled: true, platform: value }).success, value);
    assert.ok(accepts({ streaming: { enabled: true, platform: value, url: 'https://example.test/live' } }), value);
    assert.ok(label.trim().length > 0, `${value} has a name`);
  }
  for (const typed of ['YouTube', 'Zoom', 'Google Meet', 'Instagram', '']) {
    assert.equal(accepts({ streaming: { enabled: true, platform: typed } }), false, `"${typed}", as a host typed it`);
  }
  assert.ok(accepts({ streaming: { enabled: true } }), 'no platform chosen is a valid answer');
});

test('AR-47: the editor renders a select bound to that list and no free-text platform', () => {
  assert.doesNotMatch(editor, /<Input label="Platform"/);
  assert.match(editor, /<Select label="Platform" value=\{v\.platform\} options=\{STREAMING_PLATFORM_OPTIONS\} onChange=\{\(x:string\)=>patch\('streaming',\{\.\.\.v,platform:x\|\|undefined\}\)\}\/>/);
});

test('CW-28: every panel save carries the version it was prepared from, and a stale one is said in words', () => {
  const save = panel.slice(panel.indexOf('async function save'), panel.indexOf('const wrap='));
  assert.match(save, /body:JSON\.stringify\(\{\[key\]:value,expectedVersion:version\}\)/);
  assert.match(save, /r\.status===409/, 'the conflict is told apart from a refused value');
  assert.match(save, /setVersion\(/, 'a saved panel moves to the version the server answered');
  assert.match(managePage, /const invitation = await loadContentState\(id, user\.id\);/, 'the config and its version from one statement');
  assert.match(managePage, /version=\{invitation\.version\}/);
  assert.match(centre, /<ModuleConfigPanel invitationId=\{invitationId\} module=\{selected\.slug\} initial=\{config\} version=\{version\} guestPassOn=\{guestPassOn\} zones=\{selected\.slug === 'settings' \? TRIAL_ZONES : undefined\} \/>/);
  assert.match(panel, /<ZoneOptions zones=\{zones\} \/>/);
  assert.match(panel, /!zones\.includes\(x\.timezone\)/, 'a legacy setting stays selectable until the host changes it');
});

test('B.15: the registration panel offers no input that is saved and never applies', () => {
  // `x` is the registration form in its branch of the panel; the seating branch's own table capacity is another field.
  for (const fragment of ['x.capacity', 'x.deadline', 'x.confirmationMessage', 'Registration limit', 'Allow companions', 'Confirmation message']) {
    assert.ok(!panel.includes(fragment), `the stored-only input (${fragment}) is gone`);
  }
  assert.match(panel, /storedOnlyNotice\('registrationForm'\)/, 'and the panel still says which fields do not apply yet');
});

test('AR-46: the page that reports check-in as off holds the switch for the owner', () => {
  assert.doesNotMatch(checkinPage, /href=\{`\/dashboard\/invitations\/\$\{id\}\/manage`\}/, 'the link that led back to this page is gone');
  assert.match(checkinPage, /<ModuleConfigPanel invitationId=\{id\} module="check-in" initial=\{optIn\.config\} version=\{optIn\.version\} guestPassOn reloadAfterSave \/>/);
  assert.match(checkinPage, /access\.role === 'owner' && !enabled \? await loadEditorContent\(id, user\.id\) : null/, 'only the owner, and only while it is off');
});

test('AR-46: the switch writes the setting the scanner reads, and Settings links to it', () => {
  const asPanelSends = { checkInSettings: { enabled: true, allowManual: true, requireQr: false } };
  assert.ok(accepts(asPanelSends));
  assert.equal(passCheckInEnabled(asPanelSends), true);
  assert.equal(passCheckInEnabled({ checkInSettings: { enabled: false, allowManual: true, requireQr: false } }), false);
  assert.match(panel, /manage\?module=check-in/, 'Settings links to the check-in settings');
  assert.match(panel, /\$\{guestPassOn\?'checkin':'guests'\}/, 'the desk link opens the scanner when passes are on');
  assert.match(panel, /reloadAfterSave/, 'the scanner page reloads itself once the setting is saved');
});

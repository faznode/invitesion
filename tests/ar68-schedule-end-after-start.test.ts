// AR-68 (D-119): an event has to end after it starts. The rule itself is held on the shared vectors
// (`tests/b035-content-rules.test.ts` and the engine's `content_vectors.rs`); this file holds the chain around it:
// every place that names the refusal names it the same way, from the engine's problem to the words a host reads.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { saveResultOf } from '../lib/invitation/autosave';
import { contentDecision } from '../lib/invitation/content-rules';
import { SCHEDULE_REASON } from '../lib/invitation/schedule-rules';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

test('AR-68: the engine and the TypeScript writer name the refusal alike, in the same place of the decision', () => {
  const rules = source('services/api/src/content/rules.rs');
  assert.ok(rules.includes(`pub const SCHEDULE_REASON: &str = "${SCHEDULE_REASON}";`));
  // The order inside the engine's decision: the design lock, the schedule, then the references and the theme.
  const decision = rules.slice(rules.indexOf('pub fn content_decision('));
  const at = (text: string) => decision.indexOf(text);
  assert.ok(at('design_lock_issues(') > 0, 'the decision judges the design lock');
  assert.ok(at('design_lock_issues(') < at('schedule_issues('), 'the lock before the schedule');
  assert.ok(at('schedule_issues(') < at('reference_and_theme_refusal('), 'the schedule before the references and the theme');

  const http = source('services/api/src/content/http.rs');
  assert.match(http, /ContentDecision::Schedule\(issues\) => \{\s*return Err\(ApiError::Unprocessable\("content\.schedule_invalid", Subject::Issues\(issues\)\)\);/);
  for (const contract of ['services/api/src/content/http.rs', 'services/api/openapi.json', 'lib/api/schema.d.ts']) {
    assert.ok(source(contract).includes('an event that ends before it starts (`content.schedule_invalid`)'), contract);
  }
  assert.match(
    source('lib/invitation/content-api.ts'),
    /case 'content\.schedule_invalid':\s*return \{ kind: 'schedule', issues: scheduleIssuesOf\(error\.extras\.issues\) \};/,
  );
});

test('AR-68: a stale base answers first, the schedule before a refused reference', () => {
  const early = { title: 'Ceremony', startAt: '2026-06-01T10:00:00+07:00', endAt: '2026-06-01T09:00:00+07:00' };
  const input = { invitationId: 7, eventType: 'wedding', storedConfig: {}, touchedSections: ['events', 'couple'], baseVersion: 3, currentVersion: 3 };
  const config = { events: [early], couple: { bride: { photoUrl: '/media/protected/7/0123456789abcdef01234567.png' } } };
  assert.deepEqual(contentDecision({ ...input, config }, 'standard'), { kind: 'schedule', issues: [{ path: 'events.0.endAt', reason: SCHEDULE_REASON }] });
  assert.equal(contentDecision({ ...input, config, currentVersion: 4 }, 'standard').kind, 'conflict');
  const corrected = { ...config, events: [{ ...early, endAt: '2026-06-01T11:00:00+07:00' }] };
  assert.equal(contentDecision({ ...input, config: corrected }, 'standard').kind, 'media');
});

test('AR-68: both routes answer 422 INVALID_SCHEDULE with the paths, and a host reads why in plain words', () => {
  const answer = /case 'schedule':\s*return apiError\(422, 'INVALID_SCHEDULE', 'An event has to end after it starts', \{ paths: outcome\.issues\.map\(\(issue\) => issue\.path\) \}\);/;
  assert.match(source('app/api/invitations/[id]/detail/route.ts'), answer);
  assert.match(source('app/api/invitations/[id]/versions/[versionNo]/restore/route.ts'), answer);
  assert.deepEqual(saveResultOf(422, { error: { code: 'INVALID_SCHEDULE' } }), { kind: 'refused', reason: 'schedule' });
  assert.match(
    source('app/(customer)/dashboard/invitations/[id]/edit/editor-save.tsx'),
    /case 'schedule':\s*return 'Not saved yet: an event has to end after it starts\. Check its end time\.';/,
  );
  assert.match(
    source('app/(customer)/dashboard/invitations/[id]/history/restore-version.tsx'),
    /INVALID_SCHEDULE: 'This version has an event that ends before it starts, so it cannot be restored\.',/,
  );
  // The note beside the field compares the way the rule compares, and says what the save does.
  const editor = source('app/(customer)/dashboard/invitations/[id]/edit/editor.tsx');
  assert.match(
    editor,
    /Date\.parse\(e\.endAt\)<=Date\.parse\(e\.startAt\)&&<p role="alert"[^>]*>The end time is not after the start time, so this schedule is not saved\. Change one of the two\.<\/p>/,
  );
  assert.doesNotMatch(editor, /The save does not refuse this yet/);
});

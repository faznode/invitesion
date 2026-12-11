// Step E.3 (c), AR-44: an agenda and a speaker a corporate host typed are read on a public page.
//
// The schema stores `corporateProfile.agenda[]` and `speakers[]`, and the guest page renders them when filled
// (`lib/invitation/programme.ts`, B-029). Until the thirty-eighth session the owner-review preview had no published
// invitation that carried either, so the public page `/i/<slug>` could not be looked at with a programme on it. The
// preview's published product launch is seeded with both; this file holds that the seed keeps them and that the
// renderer's own rule shows them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { programmeOf } from '../lib/invitation/programme';
import { resolveEventType } from '../lib/invitation/template-event-types';

const seed = readFileSync(join(process.cwd(), 'lib/dev/fixture-seed.ts'), 'utf8');
const launch = seed.slice(seed.indexOf("slug: 'kopi-senja-launch'"), seed.indexOf("slug: 'raka-and-friends-reunion'"));

test('the preview\u2019s published product launch is seeded with agenda rows and a speaker row', () => {
  assert.ok(launch.length > 0, 'the plan of kopi-senja-launch is found');
  assert.match(launch, /status: 'PUBLISHED'/, 'a draft has no public page');
  assert.match(launch, /programme: \{\s*agenda: \[/);
  assert.equal((launch.match(/\{ time: '\d\d:\d\d', title: '[^']+'/g) ?? []).length, 2, 'two agenda rows, each with a time and a title');
  assert.match(launch, /speakers: \[\{ name: '[^']+', role: '[^']+', org: '[^']+' \}\]/, 'one speaker with a role and an organisation');
  assert.match(seed, /plan\.programme \? \{ \.\.\.draft, corporateProfile: \{ \.\.\.draft\.corporateProfile, \.\.\.plan\.programme \} \} : draft/, 'the rows are stored where the schema keeps them');
});

test('a product launch uses the corporate programme; only a profiled older community event can also show one', () => {
  assert.equal(resolveEventType('product-launch'), 'corporate');
  const view = readFileSync(join(process.cwd(), 'components/invitation/guest-view.ts'), 'utf8');
  assert.match(view, /const community = isFlagOn\('OCCASION_PROFILES'\) && invitation\.occasionId === 'community-event' && invitation\.eventType === 'tasyakuran'/);
  assert.match(view, /invitation\.eventType === 'corporate' \|\| community\s*\? programmeOf\(\{/);
});

test('the renderer\u2019s rule shows rows like the seeded ones, and drops a row with no title or no name', () => {
  const programme = programmeOf({
    agenda: [
      { time: '18:30', title: 'Doors open and first pour' },
      { time: '19:15', title: 'The story of the Senja blend', speaker: 'Laras Wibisono' },
      { time: '20:00', title: '   ' },
    ],
    speakers: [{ name: 'Laras Wibisono', role: 'Head roaster', org: 'Kopi Senja Studio' }, { name: ' ' }],
  });
  assert.ok(programme);
  assert.deepEqual(programme.agenda, [
    { title: 'Doors open and first pour', time: '18:30', speaker: undefined },
    { title: 'The story of the Senja blend', time: '19:15', speaker: 'Laras Wibisono' },
  ]);
  assert.deepEqual(programme.speakers, [{ name: 'Laras Wibisono', role: 'Head roaster', org: 'Kopi Senja Studio' }]);
  assert.equal(programmeOf({ agenda: [], speakers: [] }), null, 'nothing filled: no programme section at all');
});

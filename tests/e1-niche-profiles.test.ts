// E.1 (ADR-O18; docs/build/phases.md, Phase E): five niche profiles as data, and the flag that keeps them unread.
//
// Before the step an occasion had only its event type: one of six forms named after the first niches built, so an
// anniversary was asked a single honouree's questions and a graduation had no graduate fields (AR-38).
// This file pins: (1) every active occasion names one of the five profiles and an excluded one names none; (2) each
// occasion is on the profile the plan gives it; (3) every profile lists its fields, and a field that names a stored
// path names one the content contract holds today; (4) who is honoured and what the page leads with are the plan's
// own words; (5) every profile gives every module one state, and the table equals the plan's, read from its page;
// (6) a flag only ever closes a module; (7) the profiles flag is off by default, and off no occasion gets a profile.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { isFlagOn } from '../lib/flags';
import { RENDER_CAPABILITIES } from '../lib/invitation/content-contract';
import { NICHE_PROFILES, PROFILE_MODULES, activeProfileFor, moduleStateFor, nicheProfileOf } from '../lib/occasions/profiles';
import { NICHE_PROFILE_IDS, OCCASIONS } from '../lib/occasions/registry';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const PLAN = 'docs/build/reference/08-template-system-and-harness.md';
const plain = (text: string) => text.replace(/[\u2018\u2019]/g, "'").replace(/\*\*|`/g, '').trim();

/** The body rows of the plan's table whose header line starts with `header`, each cell without its markup. */
function planTable(header: string): string[][] {
  const lines = source(PLAN).split('\n');
  const start = lines.findIndex((line) => line.startsWith(header));
  assert.ok(start >= 0, `${PLAN} holds a table that starts with "${header}"`);
  const rows: string[][] = [];
  for (const line of lines.slice(start + 2)) {
    if (!line.startsWith('|')) break;
    rows.push(line.split('|').slice(1, -1).map(plain));
  }
  return rows;
}

/** The plan's table of profiles and their occasions (reference/08 §3; `category-crosswalk.md` §2), by occasion id. */
const PLANNED = {
  couple: ['wedding', 'anniversary', 'bridal-shower'],
  celebrant: ['birthday', 'graduation', 'retirement'],
  'family-arrival': ['baby-shower', 'gender-reveal'],
  organisation: [
    'corporate', 'product-launch', 'conference', 'tradeshow', 'sales-kickoff', 'workshop', 'networking', 'team-building',
    'investor-meeting', 'client-vip', 'employee-appreciation', 'gala',
  ],
  community: ['community-event', 'reunion', 'shows'],
} as const;

const profile = (id: (typeof NICHE_PROFILE_IDS)[number]) => {
  const found = NICHE_PROFILES.find((entry) => entry.id === id);
  assert.ok(found, `the profile ${id} exists`);
  return found;
};

test('E.1: every active occasion names one of the five profiles, and an excluded occasion names none', () => {
  assert.deepEqual(NICHE_PROFILES.map((entry) => entry.id), [...NICHE_PROFILE_IDS], 'five profiles, in the order of their ids');
  assert.equal(NICHE_PROFILE_IDS.length, 5);

  const active = OCCASIONS.filter((occasion) => occasion.status === 'active');
  const excluded = OCCASIONS.filter((occasion) => occasion.status === 'excluded');
  assert.equal(active.length, 23);
  assert.equal(excluded.length, 4);
  for (const occasion of active) {
    assert.ok(occasion.nicheProfile, `${occasion.id} names a profile`);
    assert.equal(nicheProfileOf(occasion)?.id, occasion.nicheProfile, `${occasion.id}: its profile is one of the five`);
  }
  for (const occasion of excluded) {
    assert.equal(occasion.nicheProfile, null, `${occasion.id} is excluded and names no profile (ADR-O22)`);
    assert.equal(nicheProfileOf(occasion), null);
  }
});

test('E.1: each occasion is on the profile the plan gives it, and no profile is left without an occasion', () => {
  for (const id of NICHE_PROFILE_IDS) {
    const named = OCCASIONS.filter((occasion) => occasion.nicheProfile === id).map((occasion) => occasion.id);
    assert.deepEqual([...named].sort(), [...PLANNED[id]].sort(), `the occasions of ${id}`);
  }
  assert.equal(Object.values(PLANNED).flat().length, 23, 'the plan places every active occasion once');
});

test('E.1: every profile lists its fields, and a stored path is a field of today\u2019s content contract', () => {
  const contract = RENDER_CAPABILITIES as unknown as Record<
    string,
    { rendered: readonly string[]; storedOnly: readonly string[]; hostOnly?: readonly string[] }
  >;
  const held = (path: string) => {
    const [root, ...rest] = path.split('.');
    const entry = contract[root];
    return Boolean(entry) && [...entry.rendered, ...entry.storedOnly, ...(entry.hostOnly ?? [])].includes(rest.join('.'));
  };

  for (const entry of NICHE_PROFILES) {
    assert.ok(entry.fields.some((field) => field.required), `${entry.id} asks for at least one fact it cannot do without`);
    assert.equal(new Set(entry.fields.map((field) => field.id)).size, entry.fields.length, `${entry.id}: no field id twice`);
    for (const field of entry.fields) {
      assert.match(field.id, /^[a-z]+(?:-[a-z]+)*$/, `${entry.id}.${field.id}`);
      assert.ok(field.label.trim().length > 0, `${entry.id}.${field.id} has a label`);
      if (field.stored !== null) assert.ok(held(field.stored), `${entry.id}.${field.id}: ${field.stored} is a stored field today`);
      for (const occasion of field.occasions ?? []) {
        assert.ok((PLANNED[entry.id] as readonly string[]).includes(occasion), `${entry.id}.${field.id}: ${occasion} is an occasion of the profile`);
      }
    }
  }

  // The two profiles the plan builds on existing forms need no schema change for what they require.
  for (const id of ['couple', 'celebrant', 'organisation', 'community'] as const) {
    for (const field of profile(id).fields.filter((entry) => entry.required)) {
      assert.notEqual(field.stored, null, `${id}.${field.id} is required and already has a stored field`);
    }
  }
});

test('E.1: who is honoured and what the page leads with are the plan\u2019s own words', () => {
  const rows = planTable('| Profile | Occasions');
  assert.deepEqual(rows.map((row) => row[0]), NICHE_PROFILES.map((entry) => entry.label));
  rows.forEach((row, index) => {
    assert.equal(NICHE_PROFILES[index].honoured, row[2], `${row[0]}: honoured`);
    assert.equal(NICHE_PROFILES[index].leadsWith, row[3], `${row[0]}: leads with`);
  });
});

test('E.1: every profile gives every module one state, and the table is the plan\u2019s own', () => {
  for (const entry of NICHE_PROFILES) {
    assert.deepEqual(Object.keys(entry.modules), PROFILE_MODULES.map((row) => row.id), `${entry.id} decides on every module`);
    for (const state of Object.values(entry.modules)) assert.ok(['on', 'offered', 'none'].includes(state));
  }
  assert.equal(new Set(PROFILE_MODULES.map((row) => row.id)).size, PROFILE_MODULES.length);

  const rows = planTable('| Module | Couple |');
  assert.deepEqual(rows.map((row) => row[0]), PROFILE_MODULES.map((row) => plain(row.label)), 'the same modules, in the same order');
  rows.forEach((row, index) => {
    const moduleId = PROFILE_MODULES[index].id;
    NICHE_PROFILES.forEach((entry, column) => {
      const cell = /^(On|Offered|\u2014)(?: \((.+)\))?$/.exec(row[column + 1]);
      assert.ok(cell, `${row[0]} / ${entry.label}: "${row[column + 1]}" is On, Offered or a dash`);
      const state = cell[1] === 'On' ? 'on' : cell[1] === 'Offered' ? 'offered' : 'none';
      assert.equal(entry.modules[moduleId], state, `${row[0]} / ${entry.label}`);
      assert.equal(entry.moduleNotes[moduleId], cell[2], `${row[0]} / ${entry.label}: what "offered" is limited to`);
    });
  });
});

test('E.1: a flag only ever closes a module, whatever the profile says', () => {
  const community = profile('community');
  assert.equal(community.modules['self-registration'], 'on');
  assert.equal(moduleStateFor(community, 'self-registration', {}), 'none', 'self-registration waits for its notice: off by default');
  assert.equal(moduleStateFor(community, 'self-registration', { FLAG_SELF_REGISTRATION: 'on' }), 'on');

  const couple = profile('couple');
  assert.equal(moduleStateFor(couple, 'reply-per-event', {}), 'on');
  assert.equal(moduleStateFor(couple, 'reply-per-event', { FLAG_INVITE_ONLY_EVENTS: 'off' }), 'none', 'one of two flags off closes the row');
  assert.equal(moduleStateFor(couple, 'self-registration', { FLAG_SELF_REGISTRATION: 'on' }), 'none', 'a flag never opens what the profile does not offer');

  for (const entry of NICHE_PROFILES) {
    for (const row of PROFILE_MODULES) {
      const flags: readonly Parameters<typeof isFlagOn>[0][] = row.flags;
      const closed = flags.some((flag) => !isFlagOn(flag, {}));
      assert.equal(moduleStateFor(entry, row.id, {}), closed ? 'none' : entry.modules[row.id], `${entry.id} / ${row.id} at the defaults`);
    }
  }
});

test('E.1: FLAG_OCCASION_PROFILES is off by default; off, no occasion gets a profile', () => {
  assert.equal(isFlagOn('OCCASION_PROFILES', {}), false);
  assert.match(source('.env.example'), /^# FLAG_OCCASION_PROFILES=off$/m);
  for (const occasion of OCCASIONS) assert.equal(activeProfileFor(occasion.id, {}), null, `${occasion.id}, flag off`);

  const on = { FLAG_OCCASION_PROFILES: 'on' };
  for (const occasion of OCCASIONS) {
    const found = activeProfileFor(occasion.id, on);
    if (occasion.status === 'active') assert.equal(found?.id, occasion.nicheProfile, `${occasion.id}, flag on`);
    else assert.equal(found, null, `${occasion.id} is excluded: no profile, flag on or off`);
  }
  assert.equal(activeProfileFor('no-such-occasion', on), null);
  assert.equal(activeProfileFor('weddings', on), null, 'an address or an alias is not an occasion id');
});

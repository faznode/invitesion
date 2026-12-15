// AR-55: hosts can explicitly clear optional `rsvp.deadline` and `rsvp.maxGuestsPerRsvp` by sending `null` in a
// section save. `mergeDetailConfig` deletes keys patched with `null` so the stored config holds neither key, while
// omitted/`undefined` keys remain preserved and non-clearable fields still reject `null`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { normalizeStoredConfig, prepareConfigWrite } from '../lib/invitation/content-read';
import {
  CLEARABLE_RSVP_FIELDS,
  detailConfigSchema,
  mergeDetailConfig,
  stripClearedOptionalFields,
} from '../lib/invitation/detail-config';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

test('schema accepts explicit null for rsvp.deadline and rsvp.maxGuestsPerRsvp, while rejecting invalid values and null elsewhere', () => {
  assert.deepEqual([...CLEARABLE_RSVP_FIELDS], ['deadline', 'maxGuestsPerRsvp']);

  assert.equal(detailConfigSchema.partial().safeParse({ rsvp: { enabled: true, deadline: null } }).success, true);
  assert.equal(detailConfigSchema.partial().safeParse({ rsvp: { enabled: true, maxGuestsPerRsvp: null } }).success, true);
  assert.equal(
    detailConfigSchema.partial().safeParse({ rsvp: { enabled: true, deadline: null, maxGuestsPerRsvp: null } }).success,
    true,
  );

  // Invalid values for the two fields are still refused.
  assert.equal(detailConfigSchema.partial().safeParse({ rsvp: { enabled: true, deadline: '' } }).success, false);
  assert.equal(detailConfigSchema.partial().safeParse({ rsvp: { enabled: true, deadline: 'not-a-date' } }).success, false);
  assert.equal(detailConfigSchema.partial().safeParse({ rsvp: { enabled: true, maxGuestsPerRsvp: 0 } }).success, false);
  assert.equal(detailConfigSchema.partial().safeParse({ rsvp: { enabled: true, maxGuestsPerRsvp: -2 } }).success, false);
  assert.equal(detailConfigSchema.partial().safeParse({ rsvp: { enabled: true, maxGuestsPerRsvp: 51 } }).success, false);

  // Non-clearable fields still refuse `null`.
  assert.equal(detailConfigSchema.partial().safeParse({ rsvp: { enabled: null } }).success, false);
  assert.equal(detailConfigSchema.partial().safeParse({ theme: { paletteId: null } }).success, false);
  assert.equal(detailConfigSchema.partial().safeParse({ events: [{ id: 'e1', title: 'Ceremony', startAt: null }] }).success, false);
});

test('prepareConfigWrite removes cleared RSVP keys so stored config and reloaded state hold neither key', () => {
  const stored = {
    schemaVersion: 2,
    rsvp: {
      enabled: true,
      perEvent: true,
      deadline: '2026-07-01T23:59:00+07:00',
      maxGuestsPerRsvp: 4,
    },
    quote: { enabled: true, text: 'Welcome' },
  };

  // Clear deadline only.
  const clearDeadlinePatch = detailConfigSchema.partial().parse({ rsvp: { enabled: true, deadline: null } });
  const afterDeadline = prepareConfigWrite(stored, clearDeadlinePatch);
  assert.ok(afterDeadline.rsvp);
  assert.equal('deadline' in afterDeadline.rsvp, false, 'deadline key is removed from stored config');
  assert.equal(afterDeadline.rsvp.maxGuestsPerRsvp, 4, 'other optional RSVP field is preserved');
  assert.equal(afterDeadline.rsvp.perEvent, true, 'other RSVP flags are preserved');

  // Clear maxGuestsPerRsvp only.
  const clearLimitPatch = detailConfigSchema.partial().parse({ rsvp: { enabled: true, maxGuestsPerRsvp: null } });
  const afterLimit = prepareConfigWrite(stored, clearLimitPatch);
  assert.ok(afterLimit.rsvp);
  assert.equal('maxGuestsPerRsvp' in afterLimit.rsvp, false, 'maxGuestsPerRsvp key is removed from stored config');
  assert.equal(afterLimit.rsvp.deadline, '2026-07-01T23:59:00+07:00', 'deadline is preserved');

  // Clear both at once, then reload through normalizeStoredConfig.
  const clearBothPatch = detailConfigSchema
    .partial()
    .parse({ rsvp: { enabled: true, deadline: null, maxGuestsPerRsvp: null } });
  const afterBoth = prepareConfigWrite(stored, clearBothPatch);
  const reloaded = normalizeStoredConfig(afterBoth).config;
  assert.ok(reloaded.rsvp);
  assert.equal('deadline' in reloaded.rsvp, false);
  assert.equal('maxGuestsPerRsvp' in reloaded.rsvp, false);
  assert.equal(reloaded.rsvp.enabled, true);
  assert.equal(reloaded.rsvp.perEvent, true);
  assert.deepEqual(reloaded.quote, { enabled: true, text: 'Welcome' });
});

test('clearing when no rsvp section exists yet never persists null, and undefined still preserves stored keys', () => {
  const fromEmpty = prepareConfigWrite(
    {},
    detailConfigSchema.partial().parse({ rsvp: { enabled: true, deadline: null, maxGuestsPerRsvp: null } }),
  );
  assert.ok(fromEmpty.rsvp);
  assert.equal('deadline' in fromEmpty.rsvp, false);
  assert.equal('maxGuestsPerRsvp' in fromEmpty.rsvp, false);

  const stored = { rsvp: { enabled: true, deadline: '2026-07-01T23:59:00+07:00', maxGuestsPerRsvp: 3 } };
  const merged = mergeDetailConfig(stored, {
    rsvp: { enabled: true, deadline: undefined, maxGuestsPerRsvp: undefined },
  }) as typeof stored;
  assert.equal(merged.rsvp.deadline, '2026-07-01T23:59:00+07:00');
  assert.equal(merged.rsvp.maxGuestsPerRsvp, 3);
});

test('stripClearedOptionalFields removes null clear sentinels without mutating input', () => {
  const input = {
    quote: { enabled: true, text: 'Welcome' },
    rsvp: { enabled: true, deadline: null, maxGuestsPerRsvp: null },
  };
  const stripped = stripClearedOptionalFields(input);
  assert.deepEqual(stripped, {
    quote: { enabled: true, text: 'Welcome' },
    rsvp: { enabled: true },
  });
  assert.equal(input.rsvp.deadline, null, 'input is not mutated');

  const clean = { rsvp: { enabled: true, deadline: '2026-07-01T23:59:00+07:00', maxGuestsPerRsvp: 4 } };
  assert.equal(stripClearedOptionalFields(clean), clean, 'no copy when nothing is null');
});

test('both TS and Rust content writers strip cleared optional fields and the editor sends null when emptied', () => {
  assert.match(source('lib/invitation/content-next.ts'), /stripClearedOptionalFields\(input\.config\)/);
  assert.match(source('services/api/src/content/http.rs'), /strip_cleared_optional_fields\(&request\.config\)/);
  const editor = source('app/(customer)/dashboard/invitations/[id]/edit/editor.tsx');
  assert.match(editor, /deadline:x\?\?null/);
  assert.match(editor, /maxGuestsPerRsvp:x\?Number\(x\):null/);
});

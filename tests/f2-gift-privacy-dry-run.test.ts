import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const report = readFileSync('scripts/gift-privacy-dry-run.sql', 'utf8');

test('F.2 dry run separates missing consent, explicit flags, shape errors and history without exposing values', async () => {
  const db = new PGlite();
  try {
    await db.exec(`CREATE TABLE invitations (status text, deleted_at timestamp, config jsonb);
      CREATE TABLE invitation_versions (config jsonb);`);
    const details = { enabled: true, accounts: [{ name: 'fixture-marker' }] };
    for (const [status, gift, deleted] of [
      ['PUBLISHED', details, false], ['PUBLISHED', { ...details, enabled: false }, false],
      ['PUBLISHED', { ...details, personalOnly: false }, false], ['PUBLISHED', { ...details, personalOnly: true }, false],
      ['PUBLISHED', { ...details, personalOnly: 'false' }, false], ['PUBLISHED', { accounts: {} }, false],
      ['DRAFT', { qrisImageUrl: 'fixture-marker', enabled: true }, false], ['PUBLISHED', details, true],
      ['EXPIRED', { accounts: [], enabled: false }, false], ['fixture-marker', undefined, false],
    ] as const) {
      await db.query('INSERT INTO invitations VALUES ($1, $2, $3)', [status, deleted ? '2026-01-01' : null, JSON.stringify({ gift })]);
    }
    await db.query('INSERT INTO invitation_versions VALUES ($1)', [JSON.stringify({ gift: details })]);
    await db.exec('BEGIN READ ONLY');
    const { rows } = await db.query<{ source: string; visibility: string; rows: number; enabled_rows: number }>(report);
    assert.doesNotMatch(JSON.stringify(rows), /fixture-marker/);
    assert.deepEqual(rows.map(({ source, visibility, rows, enabled_rows }) => [source, visibility, Number(rows), Number(enabled_rows)]), [
      ['deleted', 'unset', 1, 1], ['draft', 'unset', 1, 1], ['expired', 'no_details', 1, 0], ['other', 'no_details', 1, 0],
      ['published', 'personal_only', 1, 1], ['published', 'review_shape', 2, 1], ['published', 'stored_false', 1, 1],
      ['published', 'unset', 2, 1], ['version', 'unset', 1, 1],
    ]);
    assert.deepEqual((await db.query(report)).rows, rows);
    await db.exec('ROLLBACK');

    await db.exec(`INSERT INTO invitation_versions (config) VALUES
      ('null'), ('[]'), ('{"gift":null}'), ('{"gift":{"enabled":1}}'),
      ('{"gift":{"qrisImageUrl":false}}'), ('{"gift":{"personalOnly":null}}'),
      ('{"gift":{"qrisImageUrl":"   ","accounts":[],"enabled":true}}'),
      ('{"gift":{"qrisImageUrl":"fixture-marker","personalOnly":false}}'),
      ('{"gift":{"qrisImageUrl":"fixture-marker","personalOnly":true,"enabled":true}}');`);
    await db.exec('BEGIN READ ONLY');
    const second = await db.query<(typeof rows)[number]>(report);
    assert.deepEqual(second.rows.filter((row) => row.source !== 'version'), rows.filter((row) => row.source !== 'version'));
    const versions = second.rows.filter((row) => row.source === 'version');
    assert.deepEqual(versions.map((row) => [row.visibility, Number(row.rows), Number(row.enabled_rows)]), [
      ['no_details', 1, 1], ['personal_only', 1, 1], ['review_shape', 6, 0], ['stored_false', 1, 0], ['unset', 1, 1],
    ]);
    assert.deepEqual(second.fields.map(({ name }) => name), ['source', 'visibility', 'rows', 'enabled_rows']);
    assert.doesNotMatch(JSON.stringify(second.rows), /fixture-marker/);
    await db.exec('ROLLBACK');
  } finally {
    await db.close();
  }
});

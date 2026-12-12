import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { checkSnapshot, digest, mediaDigests, schemaDigest, type Snapshot } from '../scripts/dev/recovery-snapshot';
import { verifyGuestPage } from '../scripts/dev/recovery-links';

test('F.14: an issued link must show the correct live form or read-only state, not just a 200 shell', () => {
  const event = '<h2>Recovery reception</h2>';
  const closed = `${event}<p>This invitation has passed its active period.</p>`;
  verifyGuestPage(`${event}<form><button name="status"></button></form><form><textarea name="message"></textarea></form><script>${closed}</script>`, false, true);
  assert.throws(() => verifyGuestPage(`${event}<form></form><form></form>`, false, true));
  assert.throws(() => verifyGuestPage('', false, false));
  verifyGuestPage(`${closed}<script>"<form>"</script>`, true, true);
  for (const html of ['', `<script>${closed}</script>`, `${closed}<form action="/reply"></form>`]) {
    assert.throws(() => verifyGuestPage(html, true, false));
  }
  assert.throws(() => verifyGuestPage('<script>"<form>"</script>', false, true));
  assert.throws(() => verifyGuestPage(closed, false, false));
});

const snapshot: Snapshot = {
  schema: digest('fixture'), tables: { a: digest('first'), b: digest('second') },
  sequences: { s: '1,false' }, uploads: { 'private-sample': digest('before') },
};

test('F.13: check order-independent identities, not just counts, across the entire snapshot', () => {
  checkSnapshot(snapshot, { ...snapshot, tables: { b: digest('second'), a: digest('first') } });
  for (const change of [
    { schema: digest('other') }, { tables: { a: digest('second'), b: digest('first') } },
    { sequences: { s: '1,true' } }, { sequences: { s: '2,false' } },
    { uploads: {} }, { uploads: { extra: digest('before'), ...snapshot.uploads } },
    { uploads: { renamed: digest('before') } }, { uploads: { 'private-sample': digest('alter!') } },
  ] as Partial<Snapshot>[]) {
    assert.throws(() => checkSnapshot(snapshot, { ...snapshot, ...change }), (error: Error) => {
      assert.match(error.message, /Restored/);
      assert.doesNotMatch(error.message, /private-sample/);
      return true;
    });
  }
  const empty = { ...snapshot, uploads: {} };
  assert.throws(() => checkSnapshot(empty, empty), /Empty fixture/);
});

test('F.13: normalize only pg_dump control tokens and equivalent text-array checks', () => {
  const a = "CONSTRAINT rule CHECK (kind = ANY ((ARRAY['a'::character varying, 'b'::character varying])::text[]))";
  const b = "CONSTRAINT rule CHECK (kind = ANY (ARRAY[('a'::character varying)::text, ('b'::character varying)::text]))";
  assert.equal(schemaDigest(`\\restrict ABC123\n${a}\n\\unrestrict ABC123`), schemaDigest(b));
  for (const changed of [b.replace("'a'", "'other'"), b.replace('kind', 'type'), b.replace('::text', '::int'), `${b}\nALTER TABLE sample`]) {
    assert.notEqual(schemaDigest(a), schemaDigest(changed));
  }
});

test('F.13: public and protected uploads with the same leaf name are distinct; links are not followed', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'restore-media-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'protected'));
  writeFileSync(join(root, 'file'), 'public');
  writeFileSync(join(root, 'protected/file'), 'private');
  const files = mediaDigests(root);
  assert.equal(files.file, digest('public'));
  assert.equal(files[join('protected', 'file')], digest('private'));
  symlinkSync(join(root, 'file'), join(root, 'link'));
  assert.throws(() => mediaDigests(root), /Unexpected entry/);
});

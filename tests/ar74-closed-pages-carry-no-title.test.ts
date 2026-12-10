// AR-74: a page that answers not found on a flag names no title the same flag does not guard.
//
// A route's metadata is sent with its not-found page. With the creation wizard closed, its address answered 404 while
// the browser's tab read the wizard's title (2026-12-10). The wizard's page was corrected first
// (tests/ar74-closed-wizard-carries-no-title.test.ts); this file walks every page, so the rule holds for the other
// seventeen and for a page that is added later.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { metadataBehindFlag } from '../lib/flag-metadata';

const root = process.cwd();

function pagesUnder(dir: string): string[] {
  return readdirSync(join(root, dir)).flatMap((name) => {
    const path = `${dir}/${name}`;
    if (statSync(join(root, path)).isDirectory()) return pagesUnder(path);
    return name === 'page.tsx' ? [path] : [];
  });
}

// `if (!isFlagOn('X')) notFound();`, also beside another condition on the same line.
const NOT_FOUND_ON_A_FLAG = /if \([^\n]*?!isFlagOn\('([A-Z_]+)'\)[^\n]*?\) notFound\(\);/g;

const gated = pagesUnder('app').flatMap((file) => {
  const source = readFileSync(join(root, file), 'utf8');
  const flags = [...new Set([...source.matchAll(NOT_FOUND_ON_A_FLAG)].map((match) => match[1]))];
  return flags.length ? [{ file, source, flags }] : [];
});

test('AR-74: the walk finds the pages that answer not found on a flag', () => {
  assert.ok(gated.length >= 18, `eighteen pages answered not found on a flag when this was written; the walk found ${gated.length}`);
  const files = gated.map((page) => page.file);
  for (const known of ['app/create/[slug]/page.tsx', 'app/join/[token]/page.tsx', 'app/register/[token]/page.tsx', 'app/(customer)/dashboard/invitations/[id]/checkin/page.tsx']) {
    assert.ok(files.includes(known), `${known} is found`);
  }
});

test('AR-74: none of them exports fixed metadata, and a title one names sits behind the flag its page asks', () => {
  for (const { file, source, flags } of gated) {
    assert.doesNotMatch(source, /export const metadata\b/, `${file}: a fixed metadata export cannot ask a flag`);
    const start = source.search(/export (async )?function generateMetadata/);
    // No metadata of its own: the address has the layout's title whatever the flag says.
    if (start < 0) continue;
    const body = source.slice(start, source.indexOf('\n}\n', start));
    for (const flag of flags) {
      const throughTheHelper = body.includes(`metadataBehindFlag('${flag}',`);
      const earlyReturn = body.indexOf(`if (!isFlagOn('${flag}')) return {};`);
      const title = body.indexOf('title:');
      assert.ok(
        throughTheHelper || (earlyReturn > 0 && (title < 0 || earlyReturn < title)),
        `${file}: generateMetadata names a title that ${flag} does not guard`,
      );
    }
  }
});

test('AR-74: the helper answers nothing while the flag is off, and the metadata while it is on', () => {
  const metadata = { title: 'Check-in desk', robots: { index: false, follow: false } };
  assert.deepEqual(metadataBehindFlag('GUEST_PASS', metadata, { FLAG_GUEST_PASS: 'off' }), {});
  assert.deepEqual(metadataBehindFlag('GUEST_PASS', metadata, { FLAG_GUEST_PASS: 'on' }), metadata);
  // The default of a flag decides when nothing is set: closed for the check-in desk, open for the version history.
  assert.deepEqual(metadataBehindFlag('GUEST_PASS', metadata, {}), {});
  assert.deepEqual(metadataBehindFlag('VERSION_HISTORY', metadata, {}), metadata);
});

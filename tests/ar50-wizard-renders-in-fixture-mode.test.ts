// AR-50 (found in the fourteenth session, closed in the thirty-sixth): the creation wizard's page answered an error in
// the owner-review fixture mode.
//
// The page asked Clerk who is signed in (`auth()`), and in fixture mode no Clerk middleware runs, so Clerk refused the
// question and the page was an error screen: the wizard could not be reviewed in the preview at all. The one bridge to
// an identity is `lib/auth/clerk-user.ts`, which answers in both modes. This walks every file of `app/` so no page,
// action or route asks Clerk directly again. The rendered proof is the audit register's row.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const root = process.cwd();
const filesUnder = (folder: string): string[] =>
  readdirSync(join(root, folder), { withFileTypes: true }).flatMap((entry) => {
    const path = `${folder}/${entry.name}`;
    if (entry.isDirectory()) return filesUnder(path);
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
const read = (file: string) => readFileSync(join(root, file), 'utf8');
const asksClerk = /import\s*\{[^}]*\b(auth|currentUser)\b[^}]*\}\s*from\s*'@clerk\/nextjs\/server'/;

test('no file of app/ asks Clerk who is signed in; the bridge answers in both modes', () => {
  const files = filesUnder('app');
  assert.ok(files.length > 100, 'the walk reads the application');
  assert.deepEqual(files.filter((file) => asksClerk.test(read(file))), []);
});

test('the wizard asks the bridge, and the bridge answers from the fixture cookie in fixture mode', () => {
  const page = read('app/create/[slug]/page.tsx');
  assert.match(page, /import \{ hasSession \} from '@\/lib\/auth\/clerk-user';/);
  assert.match(page, /await Promise\.all\(\[readTrialState\(\), hasSession\(\)\]\)/);
  assert.match(page, /signedIn=\{signedIn\}/);

  const bridge = read('lib/auth/clerk-user.ts');
  const helper = bridge.slice(bridge.indexOf('export async function hasSession'));
  const body = helper.slice(0, helper.indexOf('\n}\n'));
  assert.match(body, /if \(isFixtureMode\(\)\) return parseFixtureRole\(\(await cookies\(\)\)\.get\(FIXTURE_ROLE_COOKIE\)\?\.value\) !== null;/);
  assert.match(body, /return Boolean\(\(await auth\(\)\)\.userId\);/);
  // The fixture branch comes first: with Clerk's question first, fixture mode would still fail.
  assert.ok(body.indexOf('isFixtureMode()') < body.indexOf('await auth()'));
});

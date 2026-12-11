// Step E.7 (docs/build/phases.md, E.7: "a new test pins that a trial writes no row"; D-149).
//
// A trial is everything a visitor does in the wizard before the save: choosing the occasion, the design, typing names
// and a date, and looking at the preview. Its typed content lives in the visitor's own cookie and nowhere else. This
// file pins that in three ways:
//   1. the trial's own modules reach no database module through any chain of imports (a walk of the import graph);
//   2. the pages before the save name no query and no writer, and the one question they ask about the visitor
//      (`hasSession`) is answered from the session, not from a row;
//   3. in the wizard's actions, an update writes the cookie and calls nothing else, and the one writer is called in
//      one place, after the account is known, so a signed-out save is sent to sign in before anything is written.
// The pages themselves import shared code that can reach the database (the guest renderer's own server actions, the
// sign-in bridge), so the walk is applied to the trial's modules and the pages are read in their own source.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { test } from 'node:test';

const root = process.cwd();
const source = (path: string) => readFileSync(join(root, path), 'utf8');

/** A static or dynamic import that runs code. `import type` and `export type` run nothing and are left out. */
const IMPORT = /(?:^|\n)\s*(?:import|export)\s+(?!type\s)(?:[^'"\n;]*?\sfrom\s*)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;

function resolveImport(from: string, specifier: string): string | null {
  const base = specifier.startsWith('@/') ? join(root, specifier.slice(2)) : specifier.startsWith('.') ? join(dirname(join(root, from)), specifier) : null;
  if (base === null) return null;
  for (const tail of ['', '.ts', '.tsx', '/index.ts', '/index.tsx']) {
    const path = base + tail;
    if (existsSync(path) && statSync(path).isFile()) return relative(root, path);
  }
  return null;
}

/** Every project file and every package the entries reach, through any chain of imports. */
function reach(entries: readonly string[]): { files: string[]; packages: string[] } {
  const files = new Set<string>();
  const packages = new Set<string>();
  const queue = [...entries];
  while (queue.length > 0) {
    const file = queue.shift()!;
    if (files.has(file)) continue;
    files.add(file);
    if (!/\.tsx?$/.test(file)) continue;
    for (const match of source(file).matchAll(IMPORT)) {
      const specifier = match[1] ?? match[2];
      const target = resolveImport(file, specifier);
      if (target) queue.push(target);
      else if (!specifier.startsWith('.') && !specifier.startsWith('@/')) packages.add(specifier);
    }
  }
  return { files: [...files], packages: [...packages] };
}

const DATABASE_FILE = /^lib\/db\//;
const DATABASE_PACKAGE = /^(drizzle-orm|postgres|pg)(\/|$)/;

/** The text of a top-level function of a file, from its name to its closing brace. */
function functionBody(text: string, name: string): string {
  const start = text.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `${name} exists`);
  const end = text.indexOf('\n}\n', start);
  assert.ok(end > start, `${name} ends`);
  return text.slice(start, end);
}

const TRIAL_MODULES = ['lib/invitation/trial.ts', 'lib/invitation/trial-preview.ts', 'lib/invitation/wizard-occasions.ts', 'app/create/trial-session.ts'];
const PAGES_BEFORE_THE_SAVE = ['app/create/page.tsx', 'app/create/[slug]/page.tsx', 'app/create/preview/page.tsx'];

test('E.7: the trial’s own modules reach no database module, through any chain of imports', () => {
  const { files, packages } = reach(TRIAL_MODULES);
  assert.ok(files.length > 20, `the walk follows imports (${files.length} files reached)`);
  assert.deepEqual(files.filter((file) => DATABASE_FILE.test(file)), []);
  assert.deepEqual(packages.filter((name) => DATABASE_PACKAGE.test(name)), []);
});

test('E.7: the walk does find the database where there is one, so the test above can fail', () => {
  const { files, packages } = reach(['app/create/actions.ts']);
  assert.ok(files.some((file) => DATABASE_FILE.test(file)), 'the save reaches lib/db, and the walk sees it');
  assert.ok(packages.some((name) => DATABASE_PACKAGE.test(name)), 'and the database packages behind it');
});

test('E.7: the pages before the save name no query and no writer', () => {
  for (const page of PAGES_BEFORE_THE_SAVE) {
    const text = source(page);
    assert.doesNotMatch(text, /from '@\/lib\/db\//, `${page} imports nothing of the database`);
    assert.doesNotMatch(text, /from '@\/lib\/invitation\/(creation|template-sync)'/, `${page} imports no writer`);
    assert.doesNotMatch(text, /\b(getUser|createDraftInvitation|getTemplateRowBySlug|writeTrialState|clearTrialState)\(/, `${page} calls none of them`);
  }
  // The one question the wizard's page asks about the visitor is answered from the session alone.
  const hasSession = functionBody(source('lib/auth/clerk-user.ts'), 'hasSession');
  assert.doesNotMatch(hasSession, /\bdb\b|select\(|insert\(|update\(|getUser/);
});

test('E.7: an update keeps the typed content in the visitor’s cookie and calls no reader and no writer', () => {
  const actions = source('app/create/actions.ts');
  for (const name of ['stateFrom', 'updateTrial']) {
    assert.doesNotMatch(functionBody(actions, name), /getUser|persistTrial|createDraftInvitation|getTemplateRowBySlug|resolveEventType/, name);
  }
  assert.match(functionBody(actions, 'updateTrial'), /await writeTrialState\(prepared\.state\);\n\s*return \{ ok: true \};/);

  const session = source('app/create/trial-session.ts');
  assert.match(session, /\(await cookies\(\)\)\.set\(TRIAL_COOKIE, encodeTrialState\(state\), \{/);
  assert.match(session, /httpOnly: true/);
});

test('E.7: the one writer is called in one place, after the account is known', () => {
  const actions = source('app/create/actions.ts');
  assert.equal(actions.split('createDraftInvitation(').length - 1, 1, 'the writer is called once');
  assert.equal(actions.split('persistTrial(').length - 1, 3, 'persistTrial: its definition and the two saves');
  assert.match(functionBody(actions, 'saveTrial'), /return persistTrial\(prepared\.state\);/);
  assert.match(functionBody(actions, 'confirmTrialSave'), /return persistTrial\(state\);/);

  const persist = functionBody(actions, 'persistTrial');
  const signIn = persist.indexOf('if (!user) redirect(SIGN_IN_TO_SAVE);');
  const firstRow = persist.indexOf('getTemplateRowBySlug(');
  const writer = persist.indexOf('createDraftInvitation(');
  assert.ok(signIn >= 0 && firstRow > signIn && writer > firstRow, 'a visitor with no account is sent to sign in before a row is read or written');
});

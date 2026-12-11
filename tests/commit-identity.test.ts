// D-140 (2026-12-11, the owner's word: a commit is Verified on GitHub). The hosting sandbox signs every commit with
// its own key, and GitHub accepts that signature only when the committer is the signer, `v0 <v0@vercel.com>`. Sessions
// 45 to 49 set the checkout's `user.email` to the project's author, which names the committer too, and GitHub marked
// each of their commits Unverified (`unknown_key`). This test holds the three places that name the two identities
// together, so the rule cannot drift back in one of them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

const AUTHOR = 'Whyme <nodexone@users.noreply.github.com>';
const COMMITTER_NAME = 'v0';
const COMMITTER_EMAIL = 'v0@vercel.com';

test('commit-identity.sh sets the author and the committer apart', () => {
  const script = source('scripts/dev/commit-identity.sh');
  assert.match(script, /AUTHOR_NAME='Whyme'/);
  assert.match(script, /AUTHOR_EMAIL='nodexone@users\.noreply\.github\.com'/);
  assert.match(script, new RegExp(`COMMITTER_NAME='${COMMITTER_NAME}'`));
  assert.match(script, new RegExp(`COMMITTER_EMAIL='${COMMITTER_EMAIL.replace('.', '\\.')}'`));
  for (const key of ['user.name', 'user.email', 'committer.name', 'committer.email']) {
    assert.ok(script.includes(`git config ${key} `), `the script sets ${key}`);
  }
});

test('commit-identity.sh --check reads the signature with the real ssh-keygen and refuses another committer', () => {
  const script = source('scripts/dev/commit-identity.sh');
  // The sandbox's signing program only signs; with it every commit reads as a bad signature.
  assert.ok(script.includes('-c gpg.ssh.program=ssh-keygen'));
  assert.ok(script.includes('[ "$verdict" != G ] || [ "$committer" != "$COMMITTER_EMAIL" ]'));
  // A range git does not know fails loudly; without this the loop would see no commit and the check would pass.
  assert.ok(script.includes('git rev-list "$range" > /dev/null'));
  // The check reports; it never rewrites a commit.
  assert.doesNotMatch(script, /git (commit|rebase|filter-branch|push|reset)\b/);
});

test('session-commit.sh commits as the same author and the same committer', () => {
  const script = source('scripts/dev/session-commit.sh');
  assert.ok(script.includes(`--author='${AUTHOR}'`));
  assert.ok(script.includes(`GIT_COMMITTER_NAME='${COMMITTER_NAME}' GIT_COMMITTER_EMAIL='${COMMITTER_EMAIL}'`));
});

test('the router and the handoff name the committer and the script', () => {
  for (const path of ['AGENTS.md', 'docs/build/engineer-handoff-prompt.md']) {
    const text = source(path);
    assert.ok(text.includes(`\`${COMMITTER_NAME} <${COMMITTER_EMAIL}>\``), `${path} names the committer`);
    assert.ok(text.includes('scripts/dev/commit-identity.sh'), `${path} names the script`);
    assert.ok(text.includes('D-140'), `${path} cites the decision`);
  }
});

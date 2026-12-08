// Step A.14 (AR-53): scripts/dev/transcript-replay.mjs finds the repository from its own place in it, not by asking
// git. Job `app` runs the unit suite in a copy that is not a git repository, and step A.12's test failed there
// (3 of its 4), on every tree since the script was added.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

test('A.14: the replay runs from a copy of the repository that is not a git repository', () => {
  const copy = mkdtempSync(join(tmpdir(), 'a14-copy-'));
  const script = join(copy, 'scripts/dev/transcript-replay.mjs');
  mkdirSync(join(copy, 'scripts/dev'), { recursive: true });
  cpSync(resolve('scripts/dev/transcript-replay.mjs'), script);

  const folder = mkdtempSync(join(tmpdir(), 'a14-transcript-'));
  const message = {
    role: 'assistant',
    content: [{ type: 'tool-call', toolName: 'Write', input: { file_path: join(copy, 'notes/first.md'), content: 'Budi & Sari\n' } }],
  };
  writeFileSync(join(folder, '1.json'), JSON.stringify(message, null, 2));

  // Called from outside the copy, and with git kept from finding any repository above the temporary folder: the
  // script may depend neither on the directory it is called from nor on git.
  const result = spawnSync(process.execPath, [script, 'apply', folder, '1'], {
    cwd: folder,
    encoding: 'utf8',
    env: { ...process.env, GIT_CEILING_DIRECTORIES: tmpdir() },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(readFileSync(join(copy, 'notes/first.md'), 'utf8'), 'Budi & Sari\n');
});

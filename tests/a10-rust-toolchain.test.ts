// Step A.10 (AR-26): the engine's toolchain is pinned. Before this step `services/api/Cargo.toml` named only the oldest
// compiler the crate accepts and no toolchain file was tracked, so a fresh machine built with that day's stable, and a
// lint or format change in a new stable could turn job `rust` red for no product reason.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const source = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const numbers = (release: string) => release.split('.').map(Number);

/** The one uncommented `key = "value"` line of a TOML file, or undefined. */
function tomlString(text: string, key: string): string | undefined {
  return new RegExp(`^${key} = "([^"]+)"$`, 'm').exec(text)?.[1];
}

test('the toolchain file pins one release, with the two components the job runs', () => {
  const file = source('services/api/rust-toolchain.toml');
  const channel = tomlString(file, 'channel');
  assert.ok(channel, 'the file names a channel');
  // A release number: `stable`, `beta` or `nightly` would be whatever that day ships, which is what the pin ends.
  assert.match(channel, /^\d+\.\d+\.\d+$/, `the channel is one release, not a moving name: ${channel}`);
  assert.match(file, /^components = \["rustfmt", "clippy"\]$/m, 'cargo fmt and cargo clippy are steps of the job');
});

test('the pinned release is not older than the oldest compiler the crate accepts', () => {
  const channel = tomlString(source('services/api/rust-toolchain.toml'), 'channel');
  const minimum = tomlString(source('services/api/Cargo.toml'), 'rust-version');
  assert.ok(channel && minimum, 'both files name a version');
  const [major, minor, patch = 0] = numbers(channel);
  const [minMajor, minMinor, minPatch = 0] = numbers(minimum);
  const atLeast = major > minMajor || (major === minMajor && (minor > minMinor || (minor === minMinor && patch >= minPatch)));
  assert.ok(atLeast, `${channel} is at least rust-version ${minimum}`);
});

test('job rust builds with the pinned release wherever it runs cargo from', () => {
  // rustup reads the toolchain file from the working directory only, and the job runs cargo from the repository root
  // with --manifest-path. So the job reads the channel itself, names it for every cargo call and checks the compiler.
  const job = source('scripts/ci/rust.sh');
  const read = String.raw`RUSTUP_TOOLCHAIN=$(sed -n 's/^channel = "\(.*\)"$/\1/p' "$SERVICE/rust-toolchain.toml" 2> /dev/null || true)`;
  assert.ok(job.includes(`\n${read}\nexport RUSTUP_TOOLCHAIN\n`), 'the job reads the channel from the file and exports it');
  assert.match(job, /^step "toolchain \(pinned, A\.10\)" pinned_toolchain$/m);
  assert.ok(job.includes('[[ $compiler == "rustc $RUSTUP_TOOLCHAIN "* ]]'), 'the step fails when another compiler is in use');
  const toolchainStep = job.indexOf('step "toolchain (pinned, A.10)" pinned_toolchain');
  for (const call of ['cargo fmt', 'cargo clippy', 'cargo test']) {
    assert.ok(job.indexOf(call, toolchainStep) > toolchainStep, `${call} runs after the toolchain is checked`);
  }
  // The job's sed expression and this test read the same line of the file.
  const file = source('services/api/rust-toolchain.toml');
  assert.equal(/^channel = "(.*)"$/m.exec(file)?.[1], tomlString(file, 'channel'));
  assert.equal(file.match(/^channel = /gm)?.length, 1, 'one channel line, so the job cannot read two');
});

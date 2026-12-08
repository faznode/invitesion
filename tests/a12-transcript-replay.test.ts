// Step A.12: scripts/dev/transcript-replay.mjs rebuilds the edits of a lost turn byte for byte, or writes nothing.
// The messages below are written the way the chat's history saves them: JSON whose long lines are split into
// blocks of JSON strings.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

const repository = resolve(".");
const script = join(repository, "scripts/dev/transcript-replay.mjs");
const recorded = (path: string) => join(repository, path);

type Call = { toolName: string; input: Record<string, unknown> };

function savedMessage(calls: Call[], limit = 60): string {
  const message = {
    role: "assistant",
    content: [{ type: "reasoning", text: "x".repeat(200) }, ...calls.map((call) => ({ type: "tool-call", ...call }))],
  };
  return JSON.stringify(message, null, 2)
    .split("\n")
    .map((line) => {
      if (line.length <= limit) return line;
      const parts: string[] = [];
      for (let at = 0; at < line.length; at += limit) parts.push(JSON.stringify(line.slice(at, at + limit)));
      return ['<continued-line encoding="json-string-parts">', ...parts, "</continued-line>"].join("\n");
    })
    .join("\n");
}

function workspace(messages: Record<string, Call[]>) {
  const base = mkdtempSync(join(tmpdir(), "a12-replay-"));
  const folder = join(base, "transcript");
  const into = join(base, "copy");
  mkdirSync(folder);
  mkdirSync(into);
  for (const [name, calls] of Object.entries(messages)) writeFileSync(join(folder, `${name}.json`), savedMessage(calls));
  const run = (mode: string, ...specs: string[]) =>
    spawnSync(process.execPath, [script, mode, folder, "--into", into, ...specs], { cwd: repository, encoding: "utf8" });
  return { into, run };
}

const original = 'export const greeting = "Selamat datang, Budi & Sari";\n// a long line: ' + "kata ".repeat(40) + "\n\tconst mark = `é — ✓`;\n";

test("a message saved in parts is restored, and its Write and Edit calls rebuild the file byte for byte", () => {
  const { into, run } = workspace({
    "118": [
      { toolName: "Write", input: { file_path: recorded("lib/sample/notes.ts"), content: original } },
      { toolName: "Bash", input: { command: "pnpm test" } },
      { toolName: "Edit", input: { file_path: recorded("lib/sample/notes.ts"), old_string: "Budi & Sari", new_string: "$& dan $1 keluarga" } },
    ],
    "122": [{ toolName: "Edit", input: { file_path: recorded("lib/sample/notes.ts"), old_string: "kata ", new_string: "k ", replace_all: true } }],
  });
  const result = run("apply", "118", "122");
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /skip {4}118\[1\] Bash/);
  assert.match(result.stdout, /written: 1 files/);
  // A replacement text is taken literally: `$&` and `$1` are not patterns.
  const expected = original.replace("Budi & Sari", () => "$& dan $1 keluarga").split("kata ").join("k ");
  assert.equal(readFileSync(join(into, "lib/sample/notes.ts"), "utf8"), expected);
});

test("calls are selected by position, and `check` writes nothing", () => {
  const { into, run } = workspace({
    "118": [
      { toolName: "Write", input: { file_path: recorded("docs/first.md"), content: "first\n" } },
      { toolName: "Write", input: { file_path: recorded("docs/second.md"), content: "second\n" } },
      { toolName: "Write", input: { file_path: recorded("docs/third.md"), content: "third\n" } },
    ],
  });
  const checked = run("check", "118");
  assert.equal(checked.status, 0, checked.stdout + checked.stderr);
  assert.match(checked.stdout, /3 files would be written/);
  assert.equal(existsSync(join(into, "docs/first.md")), false);

  assert.equal(run("apply", "118:1-2").status, 0);
  assert.equal(existsSync(join(into, "docs/first.md")), false);
  assert.equal(readFileSync(join(into, "docs/second.md"), "utf8"), "second\n");
  assert.equal(readFileSync(join(into, "docs/third.md"), "utf8"), "third\n");

  const listed = run("list", "118:0");
  assert.equal(listed.stdout.trim(), "118[0] Write docs/first.md (6 characters)");
});

test("one edit that cannot be applied refuses the whole replay: nothing is written", () => {
  const cases: Array<[string, Call, RegExp]> = [
    ["the old text is not there", { toolName: "Edit", input: { file_path: recorded("docs/a.md"), old_string: "absent", new_string: "x" } }, /occurs 0 times/],
    ["the old text occurs twice", { toolName: "Edit", input: { file_path: recorded("docs/a.md"), old_string: "twice", new_string: "x" } }, /occurs 2 times/],
    ["the file does not exist", { toolName: "Edit", input: { file_path: recorded("docs/none.md"), old_string: "a", new_string: "b" } }, /does not exist/],
    ["the path leaves the repository", { toolName: "Write", input: { file_path: resolve(repository, "../outside.md"), content: "x" } }, /outside the repository/],
    ["the path is the repository itself", { toolName: "Write", input: { file_path: repository, content: "x" } }, /outside the repository/],
  ];
  for (const [name, bad, reason] of cases) {
    const { into, run } = workspace({
      "118": [{ toolName: "Write", input: { file_path: recorded("docs/a.md"), content: "twice twice\n" } }, bad],
    });
    const result = run("apply", "118");
    assert.equal(result.status, 1, name);
    assert.match(result.stdout, reason, name);
    assert.match(result.stdout, /1 refused; nothing written/, name);
    assert.equal(existsSync(join(into, "docs/a.md")), false, name);
  }
});

test("without a mode, a folder and a message it prints its usage and changes nothing", () => {
  const result = spawnSync(process.execPath, [script, "apply"], { cwd: repository, encoding: "utf8" });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /^usage: transcript-replay\.mjs/);
});

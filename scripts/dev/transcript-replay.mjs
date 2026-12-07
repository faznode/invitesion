#!/usr/bin/env node
// Replay the file edits of a lost turn from the chat's saved transcript, byte for byte (step A.12).
//
// Why: the hosting sandbox has replaced the machine in the middle of a turn (2026-12-07; engineer-handoff-prompt.md §8,
// case 5). The working files then return to the turn's start and nothing outside the workspace survives. The chat's
// saved conversation history does: one file per message, and an assistant message holds the full input of every
// Write and Edit call it made. This script reads those inputs and applies them again, in order.
//
// How, in a new turn of the same chat:
//   1. In the saved history folder, the tool results named `NNN-tool-write-…` and `NNN-tool-edit-…` mark the
//      messages that changed files; the assistant message just before each one holds the calls.
//   2. Copy those assistant messages out of the read-only history into a folder OUTSIDE the repository, one file
//      per message, named `<number>.json` (the file tool's copy operation, then `mv`): e.g. $WORK/transcript/118.json.
//   3. node scripts/dev/transcript-replay.mjs list  $WORK/transcript 118 122 132     # what each call would write
//      node scripts/dev/transcript-replay.mjs show  $WORK/transcript 150:0-2         # the text of calls 0 to 2
//      node scripts/dev/transcript-replay.mjs check $WORK/transcript 118:1 122 132   # dry run: every edit must apply
//      node scripts/dev/transcript-replay.mjs apply $WORK/transcript 118:1 122 132   # writes the files
//
// `<message>` is the file's name without `.json`; `<message>:<from>-<to>` selects its tool calls by position (the
// first is 0) and `<message>:<i>` one of them. Give the messages in the order they were written. `--into <dir>`,
// straight after the folder, reads and writes under another directory instead of the repository (a proof copy).
//
// Rules: an edit applies only when its old text occurs exactly once, or when the call asked for every occurrence;
// when one call cannot be applied, nothing is written at all. A path outside the repository is refused. The script
// runs no command and never commits. Read the difference afterwards and run the step's checks again: a result
// from the lost machine proves nothing about files written after it.
//
// The saved format: JSON, except that a line longer than the saver's limit is stored as a block of JSON strings,
// one per line, between `<continued-line encoding="json-string-parts">` and `</continued-line>`; joined, the
// strings are the original line.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const usage = "usage: transcript-replay.mjs <list|show|check|apply> <folder> [--into <dir>] <message>[:<from>[-<to>]] ...";
const [mode, folder, ...rest] = process.argv.slice(2);
const into = rest[0] === "--into" ? rest[1] : null;
const specs = into === null ? rest : rest.slice(2);
if (!["list", "show", "check", "apply"].includes(mode) || !folder || specs.length === 0 || (rest[0] === "--into" && !into)) {
  console.error(usage);
  process.exit(2);
}

// The repository is where this file is, two folders up: asking git fails in a copy that is not a git repository,
// such as the one job `app` runs the unit suite in (step A.14).
const repository = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const target = into === null ? repository : resolve(into);

function loadMessage(name) {
  const lines = readFileSync(join(folder, `${name}.json`), "utf8").split("\n");
  const restored = [];
  for (let at = 0; at < lines.length; at++) {
    if (!lines[at].startsWith("<continued-line")) {
      restored.push(lines[at]);
      continue;
    }
    let line = "";
    for (at++; at < lines.length && !lines[at].startsWith("</continued-line>"); at++) line += JSON.parse(lines[at]);
    restored.push(line);
  }
  return JSON.parse(restored.join("\n"));
}

function callsOf(spec) {
  const [name, range] = spec.split(":");
  const message = loadMessage(name);
  const calls = (Array.isArray(message.content) ? message.content : [])
    .filter((part) => part.type === "tool-call")
    .map((part, index) => ({ label: `${name}[${index}]`, index, tool: part.toolName, input: part.input ?? part.args ?? {} }));
  if (range === undefined) return calls;
  const [from, to = from] = range.split("-").map(Number);
  return calls.filter((call) => call.index >= from && call.index <= to);
}

// The recorded path is absolute, inside the repository as it stood. Anything else is refused.
function insideRepository(recorded) {
  if (typeof recorded !== "string" || recorded === "") return null;
  const path = relative(repository, resolve(recorded));
  return path === "" || path.startsWith("..") || isAbsolute(path) ? null : path;
}

const selected = specs.flatMap(callsOf);

if (mode === "list" || mode === "show") {
  for (const { label, tool, input } of selected) {
    const path = insideRepository(input.file_path) ?? String(input.file_path ?? "");
    const isWrite = tool === "Write" && typeof input.content === "string";
    const isEdit = tool === "Edit" && typeof input.old_string === "string" && typeof input.new_string === "string";
    if (mode === "list") {
      const detail = isWrite
        ? `${input.content.length} characters`
        : isEdit
          ? `${input.old_string.length} -> ${input.new_string.length}${input.replace_all ? ", every occurrence" : ""}`
          : "not a file edit";
      console.log(`${label} ${tool} ${path} (${detail})`);
    } else if (isWrite) {
      console.log(`\n#### ${label} Write ${path}\n${input.content}`);
    } else if (isEdit) {
      console.log(`\n#### ${label} Edit ${path}\n---- old ----\n${input.old_string}\n---- new ----\n${input.new_string}`);
    }
  }
  process.exit(0);
}

const files = new Map();
const textOf = (file) => (files.has(file) ? files.get(file) : existsSync(file) ? readFileSync(file, "utf8") : null);
let refused = 0;
const refuse = (label, what, why) => {
  console.log(`REFUSED ${label} ${what}: ${why}`);
  refused++;
};

for (const { label, tool, input } of selected) {
  if (tool !== "Write" && tool !== "Edit") {
    console.log(`skip    ${label} ${tool}`);
    continue;
  }
  const path = insideRepository(input.file_path);
  if (path === null) {
    refuse(label, `${tool} ${String(input.file_path)}`, "outside the repository");
    continue;
  }
  const file = join(target, path);
  if (tool === "Write") {
    if (typeof input.content !== "string") refuse(label, `Write ${path}`, "the call holds no text");
    else {
      files.set(file, input.content);
      console.log(`ok      ${label} Write ${path}`);
    }
    continue;
  }
  if (typeof input.old_string !== "string" || input.old_string === "" || typeof input.new_string !== "string") {
    refuse(label, `Edit ${path}`, "the call holds no old or no new text");
    continue;
  }
  const before = textOf(file);
  if (before === null) {
    refuse(label, `Edit ${path}`, "the file does not exist");
    continue;
  }
  const occurrences = before.split(input.old_string).length - 1;
  if (occurrences === 0 || (occurrences > 1 && !input.replace_all)) {
    refuse(label, `Edit ${path}`, `the old text occurs ${occurrences} times`);
    continue;
  }
  files.set(
    file,
    input.replace_all ? before.split(input.old_string).join(input.new_string) : before.replace(input.old_string, () => input.new_string),
  );
  console.log(`ok      ${label} Edit  ${path}`);
}

if (refused > 0) {
  console.log(`${refused} refused; nothing written`);
  process.exit(1);
}
if (mode === "check") {
  console.log(`check: every call applies; ${files.size} files would be written`);
  process.exit(0);
}
for (const [file, text] of files) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}
console.log(`written: ${files.size} files`);

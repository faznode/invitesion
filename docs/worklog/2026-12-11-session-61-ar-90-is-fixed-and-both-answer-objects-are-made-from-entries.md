<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-11 — session 61: AR-90 is fixed, and both answer objects are made from entries
> WHAT: Worksheet of the sixty-first session. The owner's word: an own-property write and reads guarded with `Object.hasOwn`, for per-event answers and for the answers to a host's questions. AR-90 is closed and AR-89's mechanism is replaced by the same pattern (D-157). Seven shared cases run in both suites; the engine was run on them, with a control. A database scenario stores both ids through the TypeScript writer. Job `app` whole and job `database` ran on the fix. AR-88's second finding: the rows are measured and written as an engine test.
> STATUS: DONE (handed off; what is left is in "Not done" below and in `docs/build/progress.md` §4)
> OWNER: Operator (the engineer session)
> DEPS: docs/build/progress.md, docs/build/audit-register.md (AR-88, AR-89, AR-90), docs/build/decisions.md (D-156, D-157), docs/build/engineer-handoff-prompt.md (§1, §8), docs/build/verification-register.md (§2)
> GREP: worklog, session 61, AR-90, AR-89, __proto__, constructor, question id, event id, Object.fromEntries, Object.hasOwn, answerOf, eventAnswerOf, readStoredAnswers, z.record, shared vectors, rsvp-decisions.json, rsvp_vectors, verify-rsvp-capacity, D-157, AR-88, js_number, job app
> UPDATED: 2026-12-11

## Goal of the session
The owner's words: continue where the sixtieth session stopped and finish what is not done or not proven, B.17 and
AR-88's second finding among it. Four numbered points came with them:

1. **AR-89:** an own-property write in `readEventAnswers`, `parseEventAnswers` and `mergeEventAnswers`.
2. **AR-89, the reads:** guarded with `Object.hasOwn`, so an event named `constructor` reads as no answer.
3. **AR-90:** the same write in `lib/invitation/rsvp-questions.ts`, and its read guarded.
4. **AR-90, the read-back:** `readStoredAnswers` checks each value on its own, because zod 3.24.4 leaves a key named
   `__proto__` out of a `z.record`. Tests for both, the engine run on the same ids, and the record says whether the
   engine was run or only read.

The owner added: correct me if I am wrong, decide what is best, do not make it complicated; the application has to run
smoothly along its flow, and each step of Phase E follows the flows of `competitor-workflows.md` with Invitesion's own
taste (D-142, point 4, as before).

## Start state
- 17:30 UTC, 27 minutes after the sixtieth session's last message, on the same machine (up 55 minutes): the work
  folder, the toolchain, PostgreSQL and the preview were there.
- **Case 2 of the handoff's §8, no bundle.** One commit on `master` (`d11ed3e`, "Initial commit from v0"), no remote,
  the platform's own `.gitignore` (15 lines). The sixtieth session's 13 commits were gone as objects.
- `develop` fetched from GitHub at `8862b3d` (tree `c7c51cf`). Before any file was touched: the working files with the
  project's `.gitignore`, in an index of their own, give tree `b04464ca66ceadc2053daa1468df5c177b78fd8b`, **the tree
  id in the sixtieth session's last message. Nothing was lost.**
- One restore commit, `5b49cf5`, on `8862b3d` (17:31:48 UTC). It replaces that session's 13 commits, `afe6841`,
  `a8c7091`, `090fa63` and the records up to `202280b` among them. `bash scripts/dev/commit-identity.sh --check`: 1
  commit, 0 that GitHub would not mark Verified.

## The correction the owner asked for, and the decision (D-157)
- The list's line numbers (45, 84, 128 and 221 of `rsvp-events.ts`) are the file's as it stood two sessions ago. Its
  points 1 and 2 were closed in the sixtieth session with another mechanism: a map without a prototype.
- That mechanism had a cost the sixtieth session met: the database layer refuses such a map, so every exit needed a
  second, storable form, and the first fix could not store a reply. A Client Component refuses it too.
- The owner's pattern is already in the code since R-03: `rsvpSubmissionFromForm` builds in a `Map` and ends with
  `Object.fromEntries`; its reader asks `Object.hasOwn`.
- **Decided:** one pattern for both answer objects. A plain object, made with `Object.fromEntries`, read by id through
  `eventAnswerOf` or `answerOf`. Nothing assigns into it and nothing indexes it by an id. `emptyEventAnswers`,
  `storableEventAnswers` and `tests/support/plain.ts` are gone.
- Neither id pattern is tightened. Nothing a host may store changes.

## Progress log
- [x] **The shared cases first** (`contracts/vectors/rsvp-decisions.json`): one config (`inheritedQuestionNames`), one
  read case and six guest cases with questions named `__proto__` and `constructor`. Added as text at the end of three
  lists by a one-off script that refuses to write when an anchor is not found exactly once: 273 added lines, none
  removed. 21 configs, 46 read cases, 64 guest cases and 21 host cases now.
- [x] **Before the fix, on the old TypeScript rules:** `tests/rsvp-decisions.test.ts` failed 1 of 4, at "AR-90: the
  answer to the question named __proto__ is stored": no answers were stored (17:34:29 UTC).
- [x] **The engine, run.** Its sources are unchanged (tree of `services/api`: `215517c`).
  `cargo test --test rsvp_vectors`: 4 of 4 (17:34:29 to 17:34:30 UTC). One second is too fast to trust, so two
  controls followed (17:34:40 to 17:34:41 UTC), with wrong expectations in three of the new cases. The engine failed on
  each by name and printed what it computes: no answers stored when the question named `constructor` is unanswered and
  another question is conditioned on it; both answers stored for the question named `__proto__` and the question
  conditioned on it; the question named `__proto__` read as required. The file was put back byte for byte (the same
  checksum) and the engine passed again, 4 of 4 (17:34:43 to 17:34:44 UTC).
- [x] **The fix (commit `4b06d70`, tree `f1a239adbf70c6c63d2e844e14aae9241844de50`).**
  `lib/invitation/rsvp-questions.ts`: `answerOf`; `parseRsvpAnswers` makes both objects from entries;
  `questionApplies` reads through `answerOf`; `readStoredAnswers` checks each value on its own and makes the object
  from entries. A malformed column still reads as no answers, whole, as before.
  `lib/invitation/rsvp-events.ts`: `readEventAnswers`, `parseEventAnswers`, `mergeEventAnswers`,
  `singleAnswerEventAnswers` and `hostRsvpUpdate` (a `Map` while the answers change) make a plain object from entries.
  `lib/invitation/rsvp-waiting.ts` (`queuedReply`) and `lib/invitation/rsvp-decision.ts` follow.
- [x] **The readers, guarded.** Six places read an answer by id with a plain index: the seat count
  (`rsvp-event-seats.ts`), the host's summary and list (`answer-summary.ts`, three reads), the export
  (`guest-export.ts`, two), the guest's page (`components/invitation/guest-view.ts`, two) and the host's guests page
  (`event-access.tsx`). The event reads were safe only while the answers had no prototype; the question reads never
  were. All go through the two readers now.
- [x] **Tests.** `tests/ar90-a-question-id-is-an-entry-of-its-own.test.ts`, 10 tests: the owner's cases, the read-back
  of every kind of value, a malformed column, the host's summary, list and export, the guest's page rendered in every
  layout, and a pin on the source of the four rule files and the five readers. `tests/ar89-…` is rewritten for plain
  objects, 10 tests. Four older test files are GitHub's text again (they differed only by the removed helper).
- [x] **A mistake of mine in a test, caught by its first run:** the export quotes every cell, and the first
  expectation did not. The product was right.
- [x] **A control on the guards (17:39:00 UTC).** With the guards taken out of the guest's page, the export and the
  summary, three tests failed by name; the files were put back (the same checksum). **It measures what AR-90 had left
  unmeasured:** on the old reads an unanswered question named `constructor` printed the inherited function's text into
  the guest's form and counted as answered in the host's summary.
- [x] **After the fix:** the 28 test files that name these rules, the answers or the vectors: 271 of 271 (17:39:14 to
  17:39:32 UTC). The type check: exit 0. `node scripts/check-english-only.mjs`: OK at 5,024 lines in 197 files.
  `npx tsx scripts/api/rsvp-waiting-vectors.ts --check`: current.
- [x] **Job `database` before the commit** (the sixtieth session's lesson): PASS, 16 of 16 steps, 22 s (17:39:47 to
  17:40:09 UTC).
- [x] **A database proof of the ids, which the sixtieth session had left open.** Scenario (8) of
  `scripts/verify-rsvp-capacity.ts`: a reply to events named `__proto__` and `constructor` and to a question named
  `__proto__` is decided by the rules on the stored config and row, stored by `commitGuestRsvp`, and read with
  independent SQL (`jsonb_object_keys`) and through the readers; a second reply decided on the stored row replaces the
  answers and drops the one whose condition no longer holds. Alone on a migrated scratch database: all checks passed,
  the four new ones among them (17:40:58 to 17:41:02 UTC). **Job `database` again on commit `4b06d70`: PASS, 22 s**
  (17:41:40 to 17:42:02 UTC).
- [x] **AR-88's second finding, measured.** Twenty literals on Node 24.16.0 (`Number(s)`), beside a sum that rounds at
  every digit, which is what `js_number` does: three differ (`0x200000000000011`, `0x2000000000000100000001`, and `0b1`
  with 52 zeros and `11`). The rows are in the engine's test `a_literal_in_another_radix_is_rounded_once`
  (`services/api/src/rsvp/js.rs`), with V8's bits.

- [x] **Job `app` whole on tree `f1a239a` (commit `4b06d70`), the preview's server stopped: PASS, 8 of 8 steps, 333 s,
  17:42:24 to 17:47:57 UTC:** the type check, the unit suite on the real clock and on the skewed one (1502 of 1502
  each), both manifest checks, the production build with the proxy, free of warnings, the refused start without
  object storage, and the leak sweep. The preview was started again at 17:48 UTC (`pnpm run dev`) and answers 200.
- [x] **AR-88's second finding, on the engine.** As it was, with the new test: 3 of 20 rows differ from V8, the three
  the measurement named (17:48:19 to 17:48:24 UTC): run, not only read. The change (commit `1ffdafe`, tree
  `b703ebd`): `radix_literal` keeps the first 53 significant bits of a `0x` / `0o` / `0b` literal and lets the bits
  after them decide one rounding, a tie to the even double, and the exponent. After it: 20 of 20;
  `cargo test --lib` 51 of 51; `--test rsvp_vectors` 4 of 4 and `--test rsvp_capacity_vectors` 13 of 13;
  `cargo fmt --check` exit 0 after the formatter rewrapped one assertion of the new test;
  `cargo clippy --all-targets -- -D warnings` exit 0 (17:48:42 to 17:50:27 UTC). The one caller clamps the headcount,
  so no reply's result changes. **Job `rust` whole did not run on it and is owed.**

## Not done
- **Job `rust` whole on commit `1ffdafe`.** An engine file changed; only the checks named above ran.
- **B.17's remainder: 5,024 lines in 197 files. No slice in this session.**
- The content route called once with an event id or a question id such as `__proto__`.
- A rendered browser on an invitation with such ids. The guest's page is rendered to HTML in the test, every layout.
- Job `product-gates` and the fixture flows did not run. No screen's markup changed.
- AR-88's fix (b) is not to be built until the owner says so.

## Blocked
- Nothing new. The standing blockers are in the handoff's §5.

## Next
`docs/build/progress.md` §4, first item.

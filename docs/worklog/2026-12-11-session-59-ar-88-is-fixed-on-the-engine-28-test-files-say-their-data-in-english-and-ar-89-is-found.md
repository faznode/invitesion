<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-11 — session 59: AR-88 is fixed on the engine, 28 test files say their made-up data in English, and AR-89 is found
> WHAT: Worksheet of the fifty-ninth session. The owner's word "fix AR-88": the engine reads a long fraction of seconds as V8 does, proved on the engine before and after, with shared vectors; job `rust` whole passes on that tree. Step B.17's remainder: two slices of test files. The review's §5, item 1, continued: `rules.rs` lines 135 to 228 beside `rsvp-events.ts` lines 1 to 110, with AR-89 new and open.
> STATUS: DONE (handed off; what is left is in "Not done" below and in `docs/build/progress.md` §4)
> OWNER: Operator (the engineer session)
> DEPS: docs/build/progress.md, docs/build/audit-register.md (AR-88, AR-89), docs/build/decisions.md (D-155), docs/build/phases.md (B.17), docs/review/2026-12-11-review-of-sessions-44-to-48.md (§9), docs/build/engineer-handoff-prompt.md (§1)
> GREP: worklog, session 59, AR-88, fraction of seconds, v8_fraction_millis, Date.parse, shared vectors, job rust, B.17, English-only remainder, AR-89, __proto__, event id, rules.rs, rsvp-events.ts, D-155
> UPDATED: 2026-12-11

## Goal of the session
The owner's words: continue from where the fifty-eighth session stopped; finish what is not done and not proven; fix
AR-88; translate the English-only remainder; rewrite the feature and resource pages; leave the handoff and the progress
page so the next session can start from them; every commit Verified, with a title and a description that read clearly.

The feature and resource pages were rewritten in the fifty-eighth session (commit `3f49bbc`). Nothing was left of them
to do here.

## Start state
- 15:25 UTC. **A state no earlier session wrote down: nothing was lost, and the checkout was on another branch.** The
  checkout was on `master` at the platform's commit `ac5ac29` ("Update from v0", on `61c9ec6`). Its tree was `3afb574`,
  the tree the fifty-eighth session wrote into its last message. The local branch `develop` was still at `6435fcd`
  with that session's nine commits, each with a good signature.
- What it took: `git checkout develop` (no file changed, the two trees are the same), then
  `bash scripts/dev/commit-identity.sh`, then `bash scripts/dev/commit-identity.sh --check` (9 commits, 0 unverified).
- PostgreSQL was not running. `bash scripts/dev/local-stack.sh pg` started it in two seconds. The Rust toolchain and
  its warm build folder (`$WORK/rust/target`, 2.9 GB) were there.

## Progress log
- [x] **AR-88, run on the engine before anything changed** (the open check the fifty-eighth session left). A new test
  in `services/api/src/rsvp/js.rs`, `fraction_of_seconds_follows_v8`, holds 20 rows measured on Node 24.16.0 (V8 13.6)
  as `Date.parse` of `2026-11-06T18:00:00.<fraction>Z` minus the same instant without a fraction. On the unchanged
  engine it failed on 6 of the 20 (15:27:41 to 15:27:58 UTC):

  | Fraction | V8, ms | The engine before the fix, ms |
  |---|---|---|
  | `.0123456789` | 123 | 12 |
  | `.0012345678` | 12 | 1 |
  | `.0001234567` | 1 | 0 |
  | `.0999999999` | 999 | 99 |
  | `.09999999999` | 999 | 99 |
  | `.00000000012345678912` | 123 | 0 |

  The first five are what the fifty-eighth session read from the source. The sixth is new: after nine or more zeros
  V8 still reads the digits that follow.
- [x] **The same difference as a decision, on the engine** (15:28:12 to 15:28:40 UTC). Five new shared cases in
  `contracts/vectors/rsvp-rules.json`, list `closed`: an RSVP deadline of `2026-11-06T17:00:00.0999999999+07:00` and
  one of `…00.0123456789+07:00`, each asked just before and at the instant V8 reads. The TypeScript rule passed them
  (`tests/rsvp-vectors.test.ts`, 4 of 4). The unchanged engine failed the first: half a second after the full second
  it answered that the deadline had passed, and the TypeScript rule answered that it had not.
- [x] **The fix (commit `75d49ee`, tree `eedaada`; D-155).** `v8_fraction_millis` in `js.rs` reads the fraction as
  V8's date parser does: skip the leading zeros, keep at most nine digits after them, scale by the fraction's whole
  length (counted as nine when it is longer), round nothing. A fraction of up to nine digits reads as before. After
  it (15:28:50 to 15:29:05 UTC): `cargo test --lib rsvp::js::` 5 of 5, `cargo test --test rsvp_vectors` 4 of 4.
- [x] **Job `rust` whole on tree `eedaada`: PASS, 23 of 23 steps, 225 s, 15:29:48 to 15:33:33 UTC,** on a warm build
  folder: the migration, the pinned toolchain, fmt, clippy (10 s), the engine's suite (111 s), the contract check
  (27 s), the engine's binary, the end-to-end steps through both writers (views, RSVP, wishes, roster, guest passes,
  team access, workspaces, content, creation), the host replay isolation, the jobs binary, retention, payment,
  receipts, coupons, and the feasibility crate's tests. Every result line in the job's log passes: 190 tests, none
  failed. The job read a copy made before the first test file changed, and no engine file changed after it.
- [x] **B.17, first slice (commit `5da4922`, tree `1501ca2`).** Twelve test files: 16 exact replacements on 18 lines.
  The twelve files and the three test files that read the checker: 117 of 117. Remainder 5,074 lines in 207 files.
- [x] **B.17, second slice (commit `cce4885`, tree `22c035b`).** Sixteen more test files: 34 exact replacements in
  55 places, on 50 lines. **A correction: the commit's message says 38; 34 is the count.** The message stays as it is,
  because an agent does not rewrite history (AGENTS.md, Git). Those sixteen, the file put back and the checker's own test: 158 of 158. Remainder 5,024 lines in 197 files
  (the session started at 5,092 lines in 218 files).
- [x] **The unit suite whole on tree `22c035b`: 1482 of 1482, 15:33:38 to 15:35:22 UTC,** with job `app`'s
  placeholder environment, after job `rust` had ended. The type check and the suite on the skewed clock ran after it
  on the same tree; their results are in `docs/build/progress.md` §5, the newest line.
- [x] **The review's §5, item 1, continued (`docs/review/2026-12-11-review-of-sessions-44-to-48.md` §9).**
  `rules.rs` lines 135 to 228 beside `rsvp-events.ts` lines 1 to 110. Four things agree. **AR-89 is new and open:**
  an event may be named `__proto__`, and the TypeScript rules then lose that event's answer, while the engine, by its
  source, keeps it. Run on Node with the project's own functions; the engine's side is read, not run.
- [x] **Two shared cases for an event's start and end (commit `eb2548e`, tree `d0ce342`), after the first records.**
  The schedule rule reads the same parser. `scripts/api/content-vectors.ts` has two more cases, and
  `contracts/vectors/content-rules.json` is generated again from the TypeScript writer's answers (100 decisions). With
  `js.rs` as it was before the fix, the engine's `content_vectors` test failed on the first case: the engine stored a
  save whose end is before its start by V8's reading, which the TypeScript writer refuses (15:40:57 to 15:41:18 UTC;
  `js.rs` was put back with `git checkout`, and no engine file differs from commit `75d49ee`). With the fixed engine
  9 of 9; the three TypeScript test files that read the vector file 24 of 24; the type check clean on that tree.

## What the two B.17 slices changed, and what they left
Only values a test made up for itself: venue and event names, a family name, an opening line, a prayer, a quote, a
cover headline, a wish, a guest category, a host name of a made-up content network, and words that must not parse as a
date or a time zone. Where a test states a value and then looks for it, both changed together.

Left as they are, on purpose:
- Lines that pin product text or stored data: a merchant name inside a payment code, category labels, theme
  addresses, a stored fixture address, a status value.
- Lines that guard against an old screen text coming back (a test that says the old words must not be found).
- Comments that quote a label as a screen showed it at the time.
- `tests/b019-image-variants.test.ts`: tried and put back. Its fixture feeds a comparison that holds the rendered
  pages byte for byte against the renderer before B-019, so two of its tests failed on the new names. Its five lines
  stay on the list until that comparison is recorded again.

## What this session learned
1. **Look at the branch list before calling a session's commits gone.** `git branch -a -vv` showed `develop` whole
   beside the platform's `master`. The handoff's §8 knew a replaced repository and a reset branch; this is a third
   shape, and the cheapest: check out `develop`, set the identity, check the signatures.
2. **`git log --format=%G?` answers B for every commit in this sandbox, the verified ones too.** The sandbox's signing
   program only signs. `bash scripts/dev/commit-identity.sh --check` reads the signature with the real `ssh-keygen`
   and is the answer to trust.
3. **A test on a warm engine costs 17 seconds.** `cargo test --lib rsvp::js::` and `cargo test --test rsvp_vectors`
   with `RUSTUP_HOME`, `CARGO_HOME`, `PATH` and `CARGO_TARGET_DIR` set as `scripts/ci/local.sh` sets them, and
   `SQLX_OFFLINE=true`. So a doubt about the engine is run, not read: write the measured rows as a test first, watch
   them fail, then change the code. Job `rust` whole on the warm folder: 225 s.
4. **Collect every differing row in one failure.** The new test gathers the rows that differ and asserts the list is
   empty, so one run printed the engine's whole column.
5. **A replacement script that counts first.** Each replacement names how many times its text must occur; one count
   that differs stops the run before any file is written. It stopped once, on a headline that occurs four times, not
   five.
6. **A fixture can be held by a byte-for-byte comparison.** Run the changed test files before lowering the remainder
   list. To put one file back: `git checkout -- <file> scripts/english-only-baseline.json`, then
   `node scripts/check-english-only.mjs --write` again.
7. **A new document must carry no flagged word at all,** and a listed document no more than its entry. Describe a
   translated value; do not quote the old one.
8. **Four test files read the records** (`grep -lE "progress\.md|engineer-handoff-prompt|audit-register|docs/worklog"
   tests/*.test.ts`). Do not edit a record while the unit suite runs, and run those four after the records change.

## Not done
- **Job `app` whole on this session's tree.** Five of its eight steps ran here by hand: the type check, the unit suite
  on the real clock and on the skewed one, and both manifest checks (families PASS with 4 manifests, catalog PASS with
  64, none failing; 15:45:44 to 15:45:47 UTC on the files of commit `9c27422`). The production build, the refused start
  and the leak sweep did not run. No product file changed since the fifty-eighth session's PASS: this session changed
  one engine file, two vector files and one vector generator, 28 test files, the remainder list and records.
- **The review:** `rules.rs` lines 229 to 563 and `rsvp-events.ts` lines 111 to 248. One thing of lines 135 to 228
  was not traced: whether every caller of `per_event_rsvp_events` hands it events that went through
  `key_stored_events` (the TypeScript side gives every event an id first; the engine keeps the events that have one).
- **AR-88's second finding:** a hexadecimal, octal or binary literal above 2^53 in `js_number`. It reaches no
  decision. Open at P3.
- **AR-89:** open. The choice between its two fixes is the owner's or the architect's.
- **B.17's remainder: 5,024 lines in 197 files.** By area at the session's start: documents 3,853 lines in 79 files,
  tests 547 in 69 (now 479 in 48), scripts 464 in 30, contracts 53 in 8, the supervisor folder 53 in 3, the engine 42
  in 11, templates 33 in 5, `lib` 23 in 6.
- Nothing is pushed. The owner pushes.

## Next
1. Read `docs/build/progress.md` §4, its first item.
2. The review's remainder, by a session that wrote none of it.
3. AR-89 after the owner's or the architect's word.
4. B.17: the next slice of tests with the method above; then scripts that no job step reads; documents last.

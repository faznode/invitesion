<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-11 — session 60: AR-89 is fixed on the TypeScript side, and both writers are run on the same ids
> WHAT: Worksheet of the sixtieth session. The owner's two words: AR-88's reading stands and its fix (b) is not to be built now; AR-89 is fixed on the TypeScript side with a map without a prototype, the id pattern untouched (D-156). Shared cases with events named `__proto__` and `constructor` run in both suites; the engine was run on them, with a control. `rules.rs` is read whole beside the TypeScript it ports, and AR-90 is new and open.
> STATUS: DONE (handed off; what is left is in "Not done" below and in `docs/build/progress.md` §4)
> OWNER: Operator (the engineer session)
> DEPS: docs/build/progress.md, docs/build/audit-register.md (AR-88, AR-89, AR-90), docs/build/decisions.md (D-156), docs/review/2026-12-11-review-of-sessions-44-to-48.md (§10), docs/build/engineer-handoff-prompt.md (§1), docs/build/verification-register.md (§2)
> GREP: worklog, session 60, AR-89, __proto__, constructor, event id, prototype, EventAnswers, emptyEventAnswers, eventAnswerOf, shared vectors, rsvp-decisions.json, rsvp_vectors, D-156, AR-88, AR-90, question id, rules.rs, rsvp-events.ts, job app
> UPDATED: 2026-12-11

## Goal of the session
The owner's words: read the brief and the last sessions' logs, find where the fifty-ninth session stopped, and continue
from there without redoing what is finished. Two decisions came with them:

1. **AR-88.** The fifty-ninth session's reading stands. Fix (a), the engine follows V8, was the right one and stays.
   Fix (b), refusing a fraction of seconds longer than nine digits on both sides, stays open and is not to be built
   now: it changes what a host may store, so it needs its own word.
2. **AR-89.** Fix the TypeScript side so it keeps the answer; do not refuse the name. Use a map without a prototype in
   `readEventAnswers`, `parseEventAnswers` and `mergeEventAnswers`. Do not tighten `EVENT_ID_PATTERN`. Pin it with
   tests, run the engine's own test for the same ids, say whether the engine was run or only read, and record the
   decision as D-156 with its reason: it changes nothing a host may store.

## Start state
- 16:36 UTC. A stock scaffold with no repository (case 3 of the handoff's §8) on a machine one minute old.
- `git init`, then `develop` fetched from GitHub at `8862b3d0d5eb8e61510d3679ee5abe29a63d938e`, tree
  `c7c51cf5e16d93ac79010f0ea203de3583d907e5`: the merge "Merge session 57-59 from invitesion-sr into develop". Its tree
  is the tree the fifty-ninth session wrote into its last message (commit `22c2969`), so nothing needed recovering.
- Branch `develop`; `git status --short` printed nothing after the scaffold's ten untracked leftovers were removed; the
  project's `.gitignore` (77 lines) was in place. `bash scripts/dev/commit-identity.sh`: author Whyme, committer v0.
- The installs ran side by side while the documents were read: the dependencies by 16:37:45 UTC, the pinned toolchain
  (1.100.1) by 16:37:44, PostgreSQL by 16:38:33, and the engine's test build in the jobs' target folder by 16:41:05
  (201 s).

## What was read of the brief and of the logs
- The brief, as the page gave it: every section, with its longest bullets cut short by the tool that fetched it. The
  repository's own copy (`docs/build/engineer-handoff-prompt.md`) is the same text and is whole.
- The logs hold three sessions (57, 58 and 59), 638,647 characters. **They were not read word by word.** Read: the map
  of the three panels, the fifty-ninth session's last part and its last message, and the repository's own records of
  those sessions (`progress.md` §1, §2, §4 and §5, the audit register's rows AR-88 and AR-89, D-155, the review's §9,
  the fifty-ninth session's worksheet's head). Where the two could disagree, the repository's records were used.

## Progress log
- [x] **The shared cases first.** `contracts/vectors/rsvp-decisions.json`: two configs (`inheritedNames`,
  `inheritedNamesInviteOnly`), four guest cases and four host cases with events named `__proto__` and `constructor`.
  The file is kept by hand and is not what `JSON.stringify` writes, so the cases went in as text at the end of each
  list; the diff is 257 added lines and no removed one. Every new value was written as JSON text: an object literal
  with the key `__proto__` sets a prototype and writes nothing.
- [x] **Before the fix, on the old TypeScript rules:** `tests/rsvp-decisions.test.ts` failed 2 of 4, at the first new
  guest case and at the first new host case (16:41 UTC).
- [x] **The engine, run.** Its sources are unchanged. `cargo test --test rsvp_vectors`: 4 of 4 on the new cases
  (16:41:22 to 16:41:24 UTC). Two seconds is too fast to trust, so a control followed (16:42:20 to 16:42:22 UTC): one
  wrong expectation in a guest case and one in a host case. The engine failed on both, by name, and printed what it
  computes: attending with 2 people with both entries stored, and no overall answer yet after the host declines one of
  two events. The file was put back byte for byte (the same checksum) and the engine passed again, 4 of 4.
- [x] **The fix (commit `afe6841`, tree `a28965a626e48d5eb507f526b6bb09de341d9f8c`; D-156).**
  `lib/invitation/rsvp-events.ts`: `emptyEventAnswers()` and `eventAnswerOf()`; the three functions the owner named
  build a map without a prototype. The same map in `hostRsvpUpdate` and in `queuedReply`
  (`lib/invitation/rsvp-waiting.ts`): the owner did not name them, they had the same root cause, and without them the
  host's override and the waiting list would still lose the entry (D-156, point 2; the owner's to overrule).
- [x] **After the fix:** the new test file 8 of 8; with every test file that names the two rule files, the answers or
  the vectors, 116 of 116 (16:43 UTC, and again at 16:44 after the correction below); the type check exit 0;
  `node scripts/check-english-only.mjs` OK at 5,024 lines in 197 files.
- [x] **Older tests, changed in the open.** A strict comparison also compares prototypes. Eleven comparisons in three
  test files go through `tests/support/plain.ts`; one in `tests/e4-rsvp-waiting.test.ts` goes through that file's own
  helper. No expectation changed.
- [x] **A mistake, caught by the type check before the commit:** the first version imported `plain` into
  `tests/e4-rsvp-waiting.test.ts`, which already declares a helper of that name. The test runner had run the file
  without a word; `tsc` refused it. The import was removed.
- [x] **The review** (`docs/review/2026-12-11-review-of-sessions-44-to-48.md` §10): `rules.rs` lines 229 to 563 beside
  `rsvp-events.ts` lines 111 to 248. The pairs agree; the two differences were AR-89's. Then lines 273 to 442 beside
  `lib/invitation/rsvp-questions.ts` lines 46 to 155, while job `app` ran: they agree except in what holds the answers
  (AR-90). `rules.rs` is read whole beside the TypeScript it ports. The question the review's §9 left open is traced:
  every caller of `per_event_rsvp_events` gets events that went through `key_stored_events`.
- [x] **AR-90, new and open.** The same root cause in the answers to a host's questions
  (`lib/invitation/rsvp-questions.ts`). Run at 16:45 UTC on Node 24.16.0: the content schema accepts a question whose
  id is `__proto__`, and `parseRsvpAnswers` with an answer to it answers `{ ok: true, answers: null }`. The engine's
  side was read first (a `BTreeMap`) and then run at 16:52 UTC with two temporary shared cases, taken out again: the
  engine stores the answer and the answer of a question that depends on it; the TypeScript rules store neither. A
  control with a wrong expectation failed by name. Not fixed: the owner's word named event answers.
- [x] **Job `app` whole on tree `a28965a` (commit `afe6841`), the preview's server stopped: PASS, 8 of 8 steps, 329 s, 16:44:32 to 16:50:01 UTC: the type check, the unit suite on the real clock and on the skewed one (1490 of 1490 each), both manifest checks, the production build with the proxy, free of warnings, the refused start without object storage, and the leak sweep (the five counted classes 0).** After that tree only two shared waiting cases, their generator and records changed.
- [x] **The waiting list, run on the engine too (commit `a8c7091`, tree `9864f2eba05f290d3e18d0dd7e1e15c6444d2fb6`).** Two cases for
  the list `queued` of `contracts/vectors/rsvp-capacity.json`, added in `scripts/api/rsvp-waiting-vectors.ts` and computed
  from the TypeScript rule: the answer under `__proto__` is kept while the party waits for the other event, and a party
  waits for the event named `__proto__` with the seats it asked for there. TypeScript: 78 of 78 in the test files that
  name the list, its generator or the rule; the generator's `--check` says current. The engine, unchanged:
  `cargo test --test rsvp_capacity_vectors` 13 of 13 (16:50:17 to 16:50:25 UTC); a control with one wrong expectation
  failed by name; the file was put back byte for byte.
- [x] **The whole unit suite on the session's last files** (tree `b4e3926caf70efbb71f4ddfa6d2c9e1d9a90078e`, commit
  `94c623c`): 1490 of 1490, exit 0, 16:54:40 to 16:56:15 UTC, with the preview running.
- [x] **A risk of the fix, checked by reading.** React refuses to hand an object without a prototype to a Client
  Component. The only components that name the per-event answers or their readers are two server files, the guests
  page and its `event-access.tsx`, which that page alone imports. Checked in the sources, not in a rendered browser.
- [x] **The first fix broke the TypeScript reply writer; job `database` found it and the second fix corrects it.** At
  16:58 UTC job `database` failed at `verify-rsvp-capacity` on tree `56cea26`: drizzle's `set()` asks every value for
  its prototype's constructor and threw on the answers map without a prototype, so a reply with an answer per event
  could not be stored. The unit suite and job `app` write to no database and had passed. Commit `090fa63` (tree
  `77d6089bb66dd6808b00d78334d836d6e19c3284`): `storableEventAnswers()` hands writers a plain object with the same
  entries; the three functions the owner named still build a map without a prototype. After it: the type check exit 0,
  the related tests 150 of 150, job `database` PASS, 16 of 16 steps, 17:00:49 to 17:01:11 UTC. **The mistake: the fix
  was called done before a job that writes to a database had run.**
- [x] **The end-to-end half of job `rust` on the code of commit `090fa63`.** (`CI_ONLY='migrate|toolchain|api binary|end to end|replay isolation|jobs binary'`, so the job reports PARTIAL by design): 18 of 18 selected steps ok, none failed, 70 s, 17:01:50 to 17:03:00 UTC, "rsvp end to end (BACKEND_RSVP, both writers)" among them.

## Not done
- Job `app` whole and the whole unit suite on commit `090fa63`: they ran on the first fix, not on the second.
- AR-90: it waits for the owner's word.
- The content route called once with such an id. The schema was run in the fifty-ninth session; the route was not.
- B.17's remainder: 5,024 lines in 197 files. No slice in this session.
- AR-88's second finding (a literal above 2^53 in `js_number`), open at P3. AR-88's fix (b) is not to be built.
- Job `rust` whole, the fixture flows and a browser reading did not run. No engine file, migration,
  end-to-end script or screen changed.

## Blocked
- Nothing new. The standing blockers are in the handoff's §5.

## Next
`docs/build/progress.md` §4, first item.

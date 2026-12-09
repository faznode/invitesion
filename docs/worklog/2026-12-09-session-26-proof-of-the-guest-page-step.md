<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-09 — Session 26: the proof of the guest page's step, then the next files of B.17 surface 2
> WHAT: Worksheet of the thirteenth engineer session. Restores `develop` in a fresh sandbox at the owner's merge of sessions 24 and 25, reads the brief and that session's three transcripts in full, runs the jobs the guest page's step never had, reads every negative assertion that step touched, repairs the docs link check, and continues surface 2 of step B.17.
> STATUS: HANDED OFF after the first turn. The guest page's step is proven by the jobs; three checks that no unit test runs were found stale and are corrected; the wishes book is English. Nothing is in flight; the live state is `docs/build/progress.md` §2.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/phases.md, docs/build/verification-register.md, docs/build/engineer-handoff-prompt.md, AGENTS.md
> GREP: worklog, session 26, B.17, surface 2, guest page, English, ADR-O25, jobs, negative assertions, docs link check, wishes book, case 3
> UPDATED: 2026-12-09

## Session goal
The owner's instruction: read the brief and the previous session's transcripts in full, verify where that session stopped, continue the unfinished work, and write progress into the repository the moment a task starts and the moment it ends. Everything stays in the repository, each thing in its place; no bundle and no artifact is made. A failed memory write is a platform fault, not a blocker. **Phase C stays on hold until the owner's server exists; the Mayar sandbox steps stay parked until the account is verified.** No push, no deploy, nothing sent to Mayar. Fictional data only. English in everything written into the repository (ADR-O25).

## Start state (recorded before any change)
- Sandbox: a stock scaffold with no repository (handoff §8, **case 3**), on a machine booted 10:34 UTC. `git init -b develop`, a fetch of `origin/develop`, `git checkout -f -B develop origin/develop`; the ten untracked scaffold leftovers the handoff names were removed, each only after it was confirmed untracked.
- `git rev-parse --abbrev-ref HEAD`: `develop`
- `git rev-parse HEAD`: `ff0dc4a90e1872afe1d11a1d59ba5004233ebb3b`, the owner's merge of the twenty-fourth and twenty-fifth sessions.
- `git rev-parse 'HEAD^{tree}'`: `8947bb9d7f9ad4e3168b31889a951327d23c622d`
- `git status --short` after the leftovers were removed: nothing.
- **The remote holds sessions 24 and 25 in full.** The merge carries the platform's own commits of each turn's end; the last of them is the working files the twenty-fifth session's second turn ended on (its commit `cde0335` plus the one sentence it wrote afterwards).
- Tooling: `CI=true pnpm install --frozen-lockfile` exit 0 on pnpm 10.34.3 (12 s); PostgreSQL 16 on `127.0.0.1:5433`; the Rust toolchain under the session's work folder.

## What the brief and the transcripts say, checked against the tree
- The pasted brief is the handoff prompt; `docs/build/progress.md` in the repository is the live state and wins, as the brief itself says. The two agree.
- Sessions 24 and 25, read in full: the comments and host texts of `lib/invitation` in English (session 24); the owner's answer that every text becomes English, the guest page's step tried and prepared (session 25, first turn); that step done on the unit suite alone, after a machine replaced in the middle of the turn (session 25, second turn).
- **What that last turn left unproven, by its own record:** no job, no production build, no database check and no browser reading ran on the guest page's step. Its "Left to do" starts there, and so does this session.

## Progress log
- [x] 10:36 to 10:38 UTC: `develop` restored at `ff0dc4a`; installs started in the background; the brief, the ledger, the rules, the three newest worklogs and the three transcripts read in full.
- [x] 10:38:38 UTC: jobs started on one export of the merged tree `8947bb9`, with no server on port 3000: `database`, then `app`; beside them, in its own copy and database, the end-to-end half of job `rust`; behind `app`, the gift-privacy check of job `product-gates`.
- [x] 10:38:57 UTC: **job `database` PASS** (19 s, 15 of 15 steps; the wishes book's check and the workspaces check among them).
- [x] 10:39 to 10:42 UTC: every negative assertion on a line the guest page's step added was read (28 lines). Two had a dead half and were repaired; four fixture lines that the step's command had left half translated are written in English whole.
- [x] 10:41 UTC: the docs link check FAILS on the merged tree: eight citations of the one-off command the last turn deleted. Each citation now says the file is absent.
- [x] 10:43 UTC: the task written into `docs/build/progress.md` §2 as in flight.
- [x] 10:43 UTC: found by reading: the editor's language panel (`app/(customer)/dashboard/invitations/[id]/edit/editor-language.tsx`) said the classic layout is always shown in Indonesian and named Indonesian the default of every invitation. Rewritten to what guests see today; an unset choice shows English selected; the pin in `tests/g018-guest-language.test.ts` follows.
- [x] 10:43:56 UTC: **job `app` PASS on the merged tree `8947bb9`** (299 s beside the engine's build: 7 of 7 steps, the unit suite 1230 of 1230 on both clocks, 101 static pages, a production build free of warnings).
- [x] 10:44:03 UTC: **the end-to-end half of job `rust` FAILED at one step on the merged tree** (260 s; sixteen steps ok): `wishes end to end`, `scripts/verify-wishes-api.ts` 42 of 44. The check renders the guest book and expected four texts of the removed set; one of them was a negative assertion that had been passing on a text that no longer exists.
- [x] 10:44:01 UTC: the gift-privacy check of job `product-gates` did not start: the job's script asks for Chrome before its first step. It runs with `CHROME_PATH` and `LH_BIN` naming a program that does nothing.
- [x] 10:45:12 to 10:46:50 UTC: **the wishes book in English**, as one command of exact replacements in a separate checkout (53 replacements in 48 entries, every entry matched): `tests/i22-wishes-book.test.ts` 13 of 13; the type check exit 0; the whole suite 1229 of 1230 there, the one case being the recorded remainder. Copied into the project at 10:47 UTC; the remainder lowered.
- [x] 10:47 UTC: the four expectations of `scripts/verify-wishes-api.ts` follow the one set of words.
- [x] 10:48 to 10:49 UTC: two guest pages read in a browser on the preview's server (the fixture's published wedding and its anniversary invitation). The product's words are English. The opening text and the guest book's heading are the mock design's preset, in the other language.
- [x] 10:48:29 to 10:49:48 UTC: `pnpm typecheck` exit 0; `pnpm test` whole, 1230 of 1230; the English-only check OK at 5940 lines in 306 files, 3 names; the docs link check 0 unresolved. **Commit `840ee6d`, tree `6c82cbe`.**
- [x] 10:49:52 UTC: the jobs started on one export of tree `6c82cbe`, with the preview's server stopped: `database`, then the gift-privacy check; the corrected step of job `rust`, then `app`.
- [x] 10:50:15 UTC: **job `database` PASS on tree `6c82cbe`** (23 s). 10:50:18 UTC: **`wishes end to end` ok on tree `6c82cbe`: `verify-wishes-api`, all 44 checks passed** (26 s with the engine's binary already built).
- [x] 10:51:33 UTC: **the gift-privacy check of job `product-gates` FAILED 10 of 57 on a served build of tree `6c82cbe`**, its first run since the guest page's step. One cause: the check's constant held the notice of the removed set. No gift detail was exposed (the leak list is empty in each failure). Three negative checks on the same constant had been passing on a text that no longer exists.
- [x] 10:53:43 UTC: the constant names the English notice; the type check exit 0, the document tests and pins 154 of 154, both document checks clean. **Commit `28f0f47`, tree `4f48aab`**, with the turn's records. The check runs again behind job `app`.
- [x] 10:53:54 UTC: **job `app` PASS on tree `6c82cbe`** (216 s, the preview's server stopped: 7 of 7 steps, the unit suite 1230 of 1230 on both clocks, 101 static pages, a production build free of warnings).
- [x] 10:54:45 UTC: **the gift-privacy check PASSES on tree `4f48aab`: all 57 checks** (49 s, on a served build).
- [x] 10:54 UTC: a search of `scripts/` and of the harness gates for the 183 texts of the removed set that are twelve characters or longer: fifteen lines in eight scripts, each a fixture's own content in a step that passed; none in the harness gates. Not a run of those gates: they need the browser tools.
- [x] 10:55 UTC: the preview's server started again.
- [x] 10:55:44 UTC: commit `b93390e` (tree `e4c0e60`) holds the jobs' results; both document checks clean, the document tests 111 of 111.
- [x] 10:56 UTC: the language panel read on the editor's screen as the fixture host (invitation 1, Theme & cover): the two notes and the sentence that guests see English for now; the document says `lang="en"`.
- [x] 10:58 UTC: the book's download route answers not found on the preview. Read against its source: by design, because `FLAG_WISHES_BOOK` is off by default; the route did not change in this turn. The book is read by the unit test and by `verify-wishes-book`, which turns the flag on.
- [x] 10:59 UTC: a personal link read in a browser (the first guest of the fixture's wedding): the greeting, the reply form and the wish form in English, `lang="en"`. **It showed a wording defect of the English set, NOT corrected in this turn: with one seat the form says "Up to 1 people for this invitation."** A change of the guest page's words needs the unit suite, the stored hashes and job `app` again, and the turn's minutes did not hold that. It is item 0 of the ledger's "Left to do".
- [x] 10:58 UTC: the one-seat sentence read ahead and not built: it is the pair `rsvp.countNote`, with one reader; a third part for one seat keeps every page with two seats or more byte for byte the same. The ledger's "Left to do", item 0, has the design.
- [x] 11:00 UTC: two more guest pages read in a browser (the fixture's company launch and its baby shower): English product words on both, `lang="en"`; the preset's opening text, and on the second its guest book heading, in the other language.
- [x] 11:00 UTC: the 85 flagged lines of `lib/invitation/templates.ts` sorted, nothing built: 17 preset opening texts, 13 preset guest book headings, 55 catalog taglines in two languages. The 30 preset lines are what a guest reads; no test or script quotes the openings that were searched. Each of those presets also stores the other language as the invitation's choice. The ledger's "Left to do", item 1, has it.
- A memory write was tried once, at 10:58 UTC, and failed with the platform's error. It left nothing in the repository, and nothing depends on it.
- The turn's last line is in `docs/build/progress.md` §5.

## Readings taken as the engineer (each is one place to change)
- **The language panel keeps both choices and promises neither.** It says guests see English until a translation is added. An unset choice shows English selected, because the page reads an unset choice as the source language.
- **The wishes book** writes a time with a colon and its counts with a comma, as the guest import does; a wish's status is named Shown, the wishes page's word; the file is `wishes-book-<slug>.pdf`; the reply's label is "Reply from the host"; the document's language is `en-GB`. A guest's own words are printed as written.
- **A citation of a file that was deleted on purpose says the file is absent**, in the sentence that cites it; the history of the step stays readable.
- **The gift-privacy check may run without Chrome**: the steps it needs use neither Chrome nor Lighthouse, so both settings name a program that does nothing.

## Files changed
- Code: `lib/invitation/wishes-book.ts`, `lib/invitation/wishes-book-pdf.ts`, `app/(customer)/dashboard/invitations/[id]/edit/editor-language.tsx`.
- Tests: `tests/g018-guest-language.test.ts`, `tests/i22-wishes-book.test.ts`, `tests/b029-ceremony.test.ts`, `tests/b029-mark.test.ts`, `tests/b029-programme.test.ts`, `tests/i21-post-event.test.ts`.
- Database checks: `scripts/verify-wishes-api.ts`, `scripts/verify-wishes-book.ts`. The recorded remainder: `scripts/english-only-baseline.json`.
- Documents: `docs/build/progress.md`, `docs/build/verification-register.md`, `docs/build/phases.md`, `docs/build/engineer-handoff-prompt.md`, `docs/build/reference/06-backlog.md`, `docs/systems/template-catalog.md`, `docs/systems/guest-management.md` (the book's file name), `docs/INDEX.md`, this worklog.

## Blockers and notes
- **What a guest still reads in the other language on a new invitation:** the opening text and the guest book's heading of the mock design's preset (`lib/invitation/templates.ts`). They are stored with the invitation as the host's words, so an invitation that exists keeps them; the presets are the next step.
- **Job `product-gates` as a whole did not run**: it needs Chrome and Lighthouse, and is red on three page-weight budgets by step A.7, which is the owner's frontend track.
- **The first half of job `rust` did not run** (fmt, clippy, the engine's suite, the contract check): no file under `services/api` changed since the tree it last passed on.
- **Phase C is on hold** until the owner's server exists (ADR-O28). **The Mayar sandbox steps stay parked** until the owner says the account is verified. Nothing of either was touched.
- **No bundle was made**, as the owner asked. The commits are local on `develop`; what carries the work is the working files as they stand when the turn ends.

## Next action (for the next session)
1. Read `docs/build/progress.md` §2: nothing is in flight, and "Left to do" is the order.
2. The mock designs' preset texts in `lib/invitation/templates.ts`, as one command in a separate checkout; then jobs `app`, `database` and the end-to-end half of `rust` on its tree.
3. The rest of B.17, surface 2; then surfaces 4 to 7; then B.9.
4. When the owner's server exists: `docs/build/phase-c-readiness.md` §7. When the Mayar account is verified: the sandbox steps M3 to M7.

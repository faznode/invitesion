<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-07 — Session 16: the live progress ledger; B.7, B.3 and A.10 verified and recorded; A.9 closed
> WHAT: Worksheet of the third engineer session. Restores `develop` in a fresh sandbox at the owner's merge of session 15, creates `docs/build/progress.md` (the live ledger a next session starts from, written when a task starts and when it ends), verifies on the merged tree and records the three steps whose code session 15 left without a record (B.7, B.3, A.10), and closes A.9. The next session starts at `docs/build/progress.md` §4: step B.1.
> STATUS: HANDED OFF (nothing in flight; next step B.1)
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/engineer-handoff-prompt.md, docs/build/phases.md, docs/build/verification-register.md, docs/build/audit-register.md, docs/build/leak-register.md, AGENTS.md, docs/worklog/2026-12-07-session-15-b6-design-lock.md
> GREP: worklog, session 16, progress ledger, progress.md, B.7, AR-13, LK-14, object storage, refused start, B.3, AR-03, LK-03, excluded-template, A.10, AR-26, rust-toolchain, A.9, AR-36, check-docs-links, case 3, bundle
> UPDATED: 2026-12-07

## Session goal
The owner's instruction for this session: pick up where session 15 stopped, and from now on **write progress into the repository the moment a task starts and the moment it ends**, so that the next session starts from a page and not from a transcript. Then continue the masterplan in the owner's order (D-093). No push, no deploy, no live payment. Fictional data only. English in everything written into the repository.

## Start state (recorded before any change)
- Sandbox: a stock scaffold with no repository (handoff §8, **case 3**). `git init -b develop`, `git fetch origin develop`, `git checkout -f -B develop origin/develop`; the ten untracked scaffold leftovers the handoff names were removed. No bundle was handed over, and none was needed.
- `git rev-parse --abbrev-ref HEAD`: `develop`
- `git rev-parse HEAD`: `582ae22c171b97d4c428e7464f6bedb4ed09957d`
- `git rev-parse 'HEAD^{tree}'`: `ef378a15603e2540f9a014f533e64866dabdb349`
- `git status --short` after the leftovers were removed: nothing.
- **The remote holds session 15 as one commit.** `origin/develop` is `582ae22`, the owner's merge "merge Invitesion build session 15 (steps B.6, B.13, B.10; code for B.7, B.3, A.10)", whose parent is `f4a6ade` (the merge of session 14). The commits session 15 names in its records are not in this history: they lived in that session's sandbox and bundles. Their trees are named in the registers as the trees the jobs ran on.
- `097aa89`, `51706b3`, `e60a6ca`, `4e41dc2` and `f4a6ade` are ancestors of `HEAD`. The two identity proofs of the handoff no longer print nothing, as expected since step B.11; the proof that replaces them is the tree id above and the jobs recorded for it.
- Tooling: `CI=true pnpm install --frozen-lockfile` exit 0 on pnpm 10.34.3 (13 s); rustc 1.100.1 (`stable`) with clippy and rustfmt under the session's work folder; PostgreSQL 16.16 on `127.0.0.1:5433` (`scripts/dev/local-stack.sh pg`).

## What session 15 left, read from its transcript and from the merged tree
- Closed and recorded: B.6 (tree `1a7662a`), B.13 (tree `e399ad2`), B.10 (tree `ff06d27`).
- **Code merged, record unfinished: B.7, B.3, A.10.** `phases.md` still said OPEN for all three. `audit-register.md` closed AR-13 on tree `67f7627`, a first draft that was never committed and did not end the process (it answered every page with 500). `leak-register.md` closed LK-14 on a literal placeholder. `verification-register.md` had no section for any of the three. The last form of B.7 (the Node-only part of the start hook in `instrumentation-node.ts`, and job `app` failing on a build warning) had gone through no job; job `rust` had never run with A.10's pin.

## Progress log
- [x] Restore (case 3), tooling, start state recorded (16:42 to 16:45 UTC).
- [x] The brief and the whole transcript of session 15 read; the state above reconstructed from them and checked against the merged tree.
- [x] `docs/build/progress.md` created and committed first (`5ffacfb`); linked from the handoff prompt (§1, §2 item 0, §7), `docs/build/README.md`, `docs/INDEX.md` and `AGENTS.md`.
- [x] Job `app` on tree `ef378a1`: PASS in 217 s, 7 of 7 steps; 1007 of 1007 on the real clock and on the skewed one; the production build printed no warning; the real `next start` without object storage ended with code 1 and named the reason.
- [x] Job `database` on tree `ef378a1`: PASS in 21 s, 15 of 15; B.3's three checks on a real database.
- [x] Job `rust` on tree `ef378a1`, unfiltered and cold: PASS in 426 s, 22 of 22; its pinned step installed 1.100.1 on a machine that held `stable` only; the engine's suite 153 of 153; `verify-content-api` 110 of 110 with B.3 refused through both writers.
- [x] A.9 beside the jobs: the rule narrowed to the path's own cell or sentence, in prose only; the new test red against the checkpoint's script (4 of 7) and green with the rule (7 of 7); 9 citations of 4 absent or planned files marked; `pnpm typecheck` exit 0, `pnpm test` 1014 of 1014; committed as `99a587c` (tree `4689a54`).
- [x] Records of B.7, B.3, A.10 and A.9: `phases.md`, `audit-register.md` (AR-13's tree corrected; AR-03, AR-26 and AR-36 closed; counts), `leak-register.md` (the placeholder replaced; LK-03's tree), `contracts.md` §9 (the tree), `verification-register.md` (§1, two sections in §2, AUD-06, AUD-09, AUD-14, AUD-30), `README.md`, the handoff prompt (§1, §4), `progress.md`.
- [x] B.1 read ahead, not started: what was read is in `progress.md` §4.
- [x] **Second turn (from 17:07 UTC).** Between the turns the platform had replaced `.git` with its one-commit snapshot and `.gitignore` with its template (handoff §8, case 2). `develop` restored from the bundle at `d9f61df` beside the platform's branch, `.gitignore` restored from it, and the working files proven equal to tree `44738bd`. B.1 was written into `progress.md` §2 before its first change.
- [x] B.1, the test first: `tests/b1-occasion-registry.test.ts` with the registry written and the four lists still kept by hand: 3 of 6 green (the registry equals the lists as they stood, value for value and in order), 3 red (the two defects of AR-49, an alias still built as a page, the lists not computed).
- [x] B.1, the derivations, the page table and the redirects: the step's test 7 of 7; the six suites that read the lists 44 of 44; `pnpm typecheck` exit 0; the creation vectors current. Committed as `993ff05` (tree `ef40ca4`), bundle `s16-b1-impl`.
- [x] Found beside it: `tests/b019-image-variants.test.ts` fails while the preview runs, because the sandbox exports the preview's database address and the test support only stands in its own when none is set. 12 of 12 with `env -u POSTGRES_URL`. Recorded as `AR-52`, not fixed in this step.
- [x] The preview answered 404 for an alias address although the configuration held the redirects: it had restarted on the first of three edits to `next.config.ts`. Next's own loader returned the 17 redirects in both phases; the served answer was to be checked after a restart, and the machine went first (the third turn's lines below hold it).
- [x] **The machine was replaced at 17:23 UTC**, three minutes into job `app` (handoff §8, case 5). Everything of the turn went with it: the working files returned to the turn's start, and `/vercel/share/work` with commit `993ff05` was gone. The four lines above are that turn's account; nothing they report ran on a machine that still exists. Before the turn ended: the restored files proven to be tree `44738bd`, `develop` given a parent again (`3e75761`), and `lib/occasions/registry.ts` written again (`b36161b`, tree `d74ff69`).
- [x] **Third turn (from 17:32 UTC), on the machine that booted at 17:23.** `.git` was intact this time: the platform had committed the working files on its own branch (`fba15f9`, the same tree as `develop`). PostgreSQL 16 and Rust 1.100.1 installed again (30 s and 10 s).
- [x] B.1 back from the transcript: the saved messages 118, 122 and 132 copied out of the history, decoded and replayed: 24 calls, 8 files. `pnpm typecheck` exit 0; the step's three test files 21 of 21; the creation vectors current. Committed as `6d00387` (tree `a716498`).
- [x] The jobs on one export of that tree, beside the running preview: `database` PASS (24 s, 15 of 15); `app` PASS (213 s, 7 of 7; the unit suite 1021 of 1021 on both clocks; 99 static pages); `rust`: its result is in `verification-register.md` §2.
- [x] Served by the preview: five alias addresses answer 308 to their occasion's page.
- [x] The records of B.1 written in the second turn replayed too (messages 150, 152 and 154), naming the new tree.
- [x] A.12: the replay as a script of the repository with its test (4 of 4), proven on the real case: replayed into a copy of `b36161b`, the 8 files equal commit `6d00387`. Committed with the records as `e297d6d` (tree `bf764b1`).
- [x] The owner stated that a bundle or an artifact cannot be read or downloaded from the chat. Handoff §8 and `progress.md` §1 now say what follows from it: the working files at the end of a turn are the only handover, and everything of a step lives in the repository, in its place.
- [x] A.13 (AR-52): the failure reproduced on this machine (11 of 12 with the preview's address in the shell), the five files that kept an address from the environment changed, and a new test pinning it (red on the files before the change). `pnpm test` 1027 of 1027 with the address in the shell; `pnpm typecheck` exit 0. Committed as `0f4c4d2` (tree `34a702a`).
- [x] Job `rust` on tree `a716498`: PASS, 566 s cold, 22 of 22, the engine's suite 153 of 153, creation 56 of 56. It ended 34 s before the sandbox's ten-minute limit on a background command, because a unit-suite run shared the two processors with it for two minutes: on a cold toolchain, run nothing beside it. **B.1 is DONE: the three jobs passed on one tree.**

## Files changed
- New `docs/build/progress.md`: the live ledger. `docs/build/engineer-handoff-prompt.md`, `docs/build/README.md`, `docs/INDEX.md`, `AGENTS.md`: pointers to it; the loop of the handoff (§7) writes a task into it before the first change and after the last.
- A.9 (commit `99a587c`): `scripts/check-docs-links.mjs` (`scopeOf`: the cell in a table row, the sentence elsewhere; code spans end nothing and mark nothing); new `tests/a9-docs-link-scope.test.ts` (7); the nine marked citations in `docs/build/audit-register.md`, `docs/build/verification-register.md`, `docs/build/comparison-matrix.md`, `docs/build/competitor-workflows.md`, `docs/build/navigation-map.md`.
- No product code changed in this session: B.7, B.3 and A.10 are as session 15 wrote them and the owner merged them.

## Tests run
- Tree `ef378a1` (an export of `582ae22`), one after the other, in a copy without `invitation-research/`, no dev server: job `app` PASS (217 s), job `database` PASS (21 s), job `rust` PASS (426 s, cold).
- A.9: `tests/a9-docs-link-scope.test.ts` 4 of 7 red against the checkpoint's script, 7 of 7 with the rule; `node scripts/check-docs-links.mjs` 9 unresolved before the marking, 0 after; `pnpm typecheck` exit 0; `pnpm test` 1014 of 1014.

## Small decisions the owner can undo in one line
- **The ledger is a page of its own, not a section of the handoff prompt.** The prompt is pasted and ages with its paste; the page lives in the repository and the prompt points to it first.
- **B.7, B.3 and A.10 are recorded on the merged tree `ef378a1`, not on session 15's own trees.** Those trees' commits are not in the history the owner holds; the merged tree is, and the jobs ran on it.
- **A.9: only prose marks a path as planned.** A path whose own name holds "new" or "missing", or a command with "add" in it beside the path, marks nothing. The fixture of the first test run showed the need: its paths were named "missing-…" and excused themselves.
- **A.9 ran `pnpm typecheck` and `pnpm test`, not job `app`.** The step's row names exactly those; the tree differs from `ef378a1` in documents, a script no job calls and one test file.

## Blockers / notes
- The notes of the worklogs of sessions 14 and 15 still apply (memory, one job per call, `.git` can be replaced, the file reader, run the engine's whole suite before committing an engine rule, one tree for every check).
- A turn in this sandbox ends near 27 minutes. The three turns of session 15 ended at 30, 27 and 26 minutes, each in the middle of a record. Hence the ledger: the state is written before the work, not after it.
- Timings on a fresh machine, for planning a turn: restore and install under 2 minutes; PostgreSQL about 2 minutes (a package install); job `app` about 3.5 minutes; job `database` 20 seconds; job `rust` 7 minutes cold (the pinned toolchain 12 s, lints 144 s, tests 194 s), about 2.5 minutes warm. The three jobs fit one turn only when they start in its first five minutes.

## Next action (for the next engineer)
- `docs/build/progress.md` §4: step B.5, `robots.txt` and the sitemap from the registry, with what step B.1 leaves ready for it.

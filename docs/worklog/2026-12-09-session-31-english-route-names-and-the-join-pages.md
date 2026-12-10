<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-09 — Session 31: the routes carry English names, and the join pages are English
> WHAT: Worksheet of the eighteenth engineer session. Runs the job the last turn owed, renames the routes that still carried Indonesian names on the owner's word (ADR-O35, D-114), and puts the join pages and the role copy into English (B.17).
> STATUS: HANDED OFF after the first turn. The routes are renamed and proven by the unit suite and the jobs named below; step B.17 stays open. The live state is `docs/build/progress.md` §2; its "Left to do" is where the next session starts.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/decisions.md, docs/build/phases.md, docs/build/verification-register.md, docs/build/engineer-handoff-prompt.md, AGENTS.md
> GREP: worklog, session 31, ADR-O35, D-114, route names, rename, create, register, join, memories, join pages, role copy, G-044, G-052, B.17, English only
> UPDATED: 2026-12-09

## Session goal
The owner's instruction: read the brief and the last agent's logs in full, verify where that agent stopped, and continue. Two things were new in it:
- **The route names.** The names still in Indonesian, and any other slug, file or code like them, become English. A mock design that uses Indonesian may be left: the real templates replace the mocks soon.
- **B.17 and the rest.** Continue the translation step and what the brief lists as not done.

## Start state (recorded before any change, 21:41 UTC)
- A machine booted at 21:40 UTC with a stock scaffold and no repository (handoff §8, case 3).
- `develop` restored from the remote: `git rev-parse --abbrev-ref HEAD` is `develop`; `git rev-parse HEAD 'HEAD^{tree}'` is `7a5e41a9e0aca6c007b2ee3a91052a7617d74460` and `d100db6dafc1e511fd7db10e66fbaff62722d15c`; `git status --short` printed nothing once ten untracked scaffold leftovers were removed.
- That tree is the one the thirtieth session's second turn ended at (its commit `957149e`), so the owner's merge holds that session whole.
- Installed in the first two minutes: the dependencies, PostgreSQL 16 on `127.0.0.1:5433`, the Rust toolchain, and the browser tool with its system libraries.

## What was done
1. **The job the last turn owed.** Job `app` whole, in one run, on one export of the merged tree `d100db6`: PASS in 260 s, 8 of 8 steps, the leak sweep clean. Started in the session's second minute, while the preview's server was still down.
2. **The routes renamed** (commit `ba6e0f0`, tree `384db5b`): 24 files moved with git and 92 files following. Written as one command of exact patterns by zone; the documents about competitors, the evidence files, the research tools and the archive were left alone. `docs/build/progress.md` §4 holds each old name once, beside its new one; `docs/build/decisions.md` has the owner's word as ADR-O35 and the engineer's readings as D-114.
3. **What the command could not see**, found by reading its leftovers and by the checks: two pins with a route inside a regular expression; the test that pinned the last Indonesian route name as still open; one sorted list whose order follows the new name; and, found by job `database` only, a check that read the acceptance page's old heading.
4. **The join pages and the role copy in English** (B.17; G-044, G-052): six files under the join pages and `lib/invitation/members.ts`. The workspace roles hold one copy. The dashboard's team page and its shared-invitations list read the same copy, so two role names that were Indonesian on English screens are English now.
5. **Two small things after the jobs** (the commit after `6d84d85`): six page titles under the renamed routes no longer name the product twice, and the help centre's own copy file holds one English copy. The English-only remainder ends the turn at 4,941 lines in 244 files and 0 names (5,292 in 283 and 3 names at its start).
6. **Records:** `progress.md` (status, §1, §2, §3, §4, §5), `decisions.md` (ADR-O35, D-114), `phases.md` (B.17), `verification-register.md` (a section for this turn), the handoff prompt (the newest stop point, the owner's rule, the sentence that forbade the rename), `docs/INDEX.md`, and this page.

## Checks (what ran, on what)
`docs/build/verification-register.md` §2 holds the rows and `docs/build/progress.md` §5 holds the times. In short: job `app` whole on the merged tree `d100db6` and again on the renamed tree `384db5b`; the type check and the whole unit suite on the renamed tree; job `database` on the renamed tree, failed once at one stale pin and passed after the correction; the English-only check and the docs link check on the final records.

## What the checks do not show
- Nothing ran on a server of the owner's. Every result is from this sandbox, on fixture data.
- **The engine's contract check gave no result at first, then passed.** Two doc comments of the engine name a route, and the generated API description and its types carry the same text; all three were changed by the same replacement. The first run used a filter that left out the migration the engine's typed queries are checked against, so it failed to compile for that reason alone. With the migration in the filter the contract step is ok.
- The engine's own suite and the end-to-end half of job `rust` did not run: the join pages and the registration page are exercised through the engine's writer there, and through the web application's writer in job `database`, which passed after one correction.
- **The wizard is still unread in a browser.** With its flag on it answers 500 in the fixture preview (finding AR-50: Clerk's `auth()` where the fixture has no Clerk middleware); the route itself resolves. A browser read the two join pages' refusals and the dashboard's team page.
- The help articles, the marketing copy's voice and the words the English-only check does not know are untouched.
- **The memory note was not saved.** One attempt at 22:04 UTC failed with the platform's error, as in the three sessions before; it left nothing in the project. The owner said this is no blocker. What the note would have held is in the handoff prompt's newest paragraph.

## Where the turn ends
`develop` four commits and then this note ahead of `origin/develop` (`7a5e41a`): `ba6e0f0` (the rename and the join pages), `6d84d85` (one database check and the records), `3aa8f41` (six titles and the help centre's copy), `bd2fc2c` (the final numbers). Nothing is pushed, and no bundle or artifact is made. The preview's server runs without flags and answers 200.

## Left to do
`docs/build/progress.md` §2, "Left to do", the thirty-first session's block: the help articles first, then the words the English-only check does not know, then the voice of the marketing copy (ADR-O34).

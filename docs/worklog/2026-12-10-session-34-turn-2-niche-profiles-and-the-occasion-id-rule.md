<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-10 — Session 34, second turn: the five niche profiles (E.1) and the occasion id a creation stores (E.2, its rule)
> WHAT: Worksheet of the second turn of the twenty-first engineer session. Begins Phase E on the owner's word. Builds step E.1: every active occasion names one of five niche profiles, whose fields and module defaults are data, behind the new `FLAG_OCCASION_PROFILES` (off). Builds the rule of step E.2 in both languages with shared vectors: the occasion id a creation stores, and how a stored invitation finds its occasion. Records the owner's word on payment (D-120).
> STATUS: HANDED OFF after the second turn. E.1 is done on tree `f99c9a9` (job `app` passes whole); E.2 is in flight (no column, no migration, no writer yet). The live state is `docs/build/progress.md` §2; its "Left to do" is where the next turn starts.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/phases.md, docs/build/verification-register.md, docs/build/engineer-handoff-prompt.md, docs/build/decisions.md, docs/build/reference/08-template-system-and-harness.md, AGENTS.md
> GREP: worklog, session 34, turn 2, Phase E, E.1, E.2, niche profiles, nicheProfile, FLAG_OCCASION_PROFILES, occasion id, creationOccasionId, creation_occasion_id, module defaults, ADR-O18, AR-38, AR-70, D-120, card rail, payment on hold
> UPDATED: 2026-12-10

## Session goal
The owner's instruction for the turn: finish what is not done or not proven; speed up Phase E until the plan is nearly complete; Phases C and D are the owner's pending work; and, written under the heading AR-70, "the payment card will be issued once my account has been approved, so please hold off on the payment part for now".

## Start state (07:38 UTC, the same machine as the first turn)
- The local history was gone: `git log` held one commit, "Initial commit from v0" (`b9a27da`), on a branch `master` with no remote. The first turn's five commits on `develop` no longer exist as objects.
- The working files were whole. With the remote added again and `develop` fetched (`ccf7851`, tree `8f1efcd`, unchanged since the first turn), the files differed from it in 18 files, 280 lines added and 138 removed: the first turn's work and nothing else.
- The tree of the platform's commit (`8f22b1c`) is not the tree the first turn reported (`31faf43`). The two could not be compared file by file, because the first turn's objects are gone.
- PostgreSQL on port 5433, the Rust toolchain and the preview's server were still running.

## Progress log
- [x] Read the last report, `progress.md` §3 and §4, Phase E in `phases.md`, the plan's page on profiles (`reference/08-template-system-and-harness.md` §3 and §4) and the crosswalk's target profile for each of the 23 active occasions.
- [x] **Step E.1, built.** The registry names a niche profile for every active occasion and none for an excluded one. `lib/occasions/profiles.ts` holds the five profiles: who is honoured, what the page leads with, the fields the editor asks for, and the state of thirteen modules. `FLAG_OCCASION_PROFILES` is new and off.
- [x] **Step E.2, its rule only.** `creationOccasionId` and the engine's `creation_occasion_id`, 32 shared cases, and `occasionOfInvitation` for the read side.
- [x] The owner's word on payment recorded as D-120, reading 9, and under AR-70.
- [x] The flag count in the plan corrected: 32, not 30.
- [ ] Not done: the rest of E.2 (the column, its migration, both writers, job `database`, the creation check through both writers); E.3 to E.7; the voice of the marketing registry (B.17); the other public sentences read against the flags.

## What step E.1 holds
- **Which occasion is on which profile** is the plan's table: Couple 3, Celebrant 3, Family arrival 2, Organisation 12, Community 3. Eight occasions are on a profile other than the form they borrow today, and change form once E.3 reads this: an anniversary goes to Couple; a graduation and a retirement to Celebrant; a baby shower and a gender reveal to Family arrival; a community event, a reunion and shows to Community.
- **The module table is read from the plan's page by the test**, cell by cell, with its two limits ("sessions", "gallery"). The page and the data cannot differ.
- **A flag only ever closes a module.** Community's self-registration is "On" in the plan and stays closed while its flag is off; the same holds for the guest pass, the day-of logs and the team roles.
- **A field names a stored path only where the content contract holds the fact today.** The test checks each path against `RENDER_CAPABILITIES`. Family arrival names no stored path, and three facts of other profiles name none.
- **Nothing a host or a guest sees changed.** No page, writer or editor reads a profile yet, and with the flag off `activeProfileFor` answers nothing.

## What was found about the rest of E.2
- The engine's creation statement is a compile-time-checked query (`services/api/src/content/create.rs`). Its offline query data is kept under `services/api` (99 files) and is regenerated with `bash scripts/api/contract.sh generate` against a database that drizzle-kit has migrated. Postgres runs in the sandbox on port 5433, so the step can be built here.
- The column was not started in this turn: the migration, both writers, the regenerated query data and the three jobs that prove them did not fit in what was left of it, and a column one writer fills and the other does not would be a difference between the writers.
- A first note of this turn said the regenerating tool was missing from the sandbox. That was wrong and is corrected here, in `docs/build/progress.md` and in the handoff: the project's own script does it.

## A pin that had to follow
Job `app` failed on the first code commit (tree `942b67c`), 1283 of 1284 in the unit suite: `tests/w11-guest-write-limits.test.ts` pins the number of flags in `lib/flags.ts`, and step E.1 added one. The pin holds 32 now. The plan's pages said 30 and were already one behind since B.8; they say 32.

## A sentence of mine that was wrong
The first commit's comment on a field's `required` said it marks a fact an invitation cannot be published without. The publish rule (`lib/invitation/publish-rules.ts`) asks an organiser for the event's name or its own, either one, so the sentence was wrong for Organisation and Community. The comment now says what the data means: the names a profile leads with. No value changed (commit `5c275e1`; D-120, reading 10). The second run of job `app` was stopped by hand for it, after its type check and unit suite had passed, and the job ran whole on the last code.

## Files changed
- `lib/occasions/registry.ts`, `lib/occasions/profiles.ts` (new), `lib/flags.ts`, `.env.example`, `tests/e1-niche-profiles.test.ts` (new).
- `lib/invitation/creation-rules.ts`, `services/api/src/content/creation.rs`, `services/api/tests/creation_vectors.rs`, `scripts/api/creation-vectors.ts`, `contracts/vectors/creation-rules.json`, `tests/e2-creation-occasion-id.test.ts` (new).
- Documents: `docs/build/progress.md`, `docs/build/phases.md`, `docs/build/decisions.md`, `docs/build/audit-register.md`, `docs/build/verification-register.md`, `docs/build/engineer-handoff-prompt.md`, `docs/build/production-runbook.md`, `docs/build/reference/08-template-system-and-harness.md`, `docs/INDEX.md`, this file.

## Checks run
`docs/build/verification-register.md` §2 has each check with its tree and result, and `docs/build/progress.md` §5 has the minute.

## Notes
- The preview's server was stopped for job `app` at 07:45 UTC; `docs/build/progress.md` §5 says when it answered again.
- Commits carry the project's author, on the branch the platform left.

## Next action
`docs/build/progress.md` §2, "Left to do".

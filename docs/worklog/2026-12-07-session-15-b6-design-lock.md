<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-07 — Session 15: the design lock in the shared write path (B.6 onward)
> WHAT: Worksheet of the second engineer session. Restores `develop` in a fresh sandbox (handoff §8, case 3) at the owner's merge of session 14, then continues the masterplan in the owner's order, starting at step B.6 (a changed locked design path is refused below the editor's route, through every caller and both writers). If this session stops, the next one continues from "Next action".
> STATUS: IN PROGRESS
> OWNER: Operator (engineer)
> DEPS: docs/build/engineer-handoff-prompt.md, docs/build/phases.md, docs/build/contracts.md, docs/build/audit-register.md, docs/build/verification-register.md, docs/build/leak-register.md, AGENTS.md, docs/worklog/2026-12-06-session-14-b11-category-enforcement.md
> GREP: worklog, session 15, B.6, AR-11, LK-20, design lock, DESIGN_LOCKED, design-locked, designLockIssues, design_lock_issues, content.design_locked, content-rules.json, B.13, AR-40, active period, activePeriodOver, active_period_over, active-period.json, B.10, AR-02, authorization coverage, PUBLIC_BY_DESIGN, case 2, case 3, bundle
> UPDATED: 2026-12-07

## Session goal
Continue the masterplan where session 14 stopped, one verified step at a time, in the owner's order (D-093): B.6, then B.13, B.10, B.7, B.3, B.1, B.5, B.14, B.15, B.16, B.9, with A.9 and A.10 beside them. No push, no deploy, no live payment. Fictional data only. English in everything written into the repository (the owner's instruction of 2026-12-07).

## Start state (recorded before any change)
- Sandbox: a stock scaffold with no repository (handoff §8, **case 3**). `git init -b develop`, `git fetch origin develop`, `git checkout -f -B develop origin/develop`; no bundle was handed over, and none was needed.
- `git rev-parse --abbrev-ref HEAD`: `develop`
- `git rev-parse HEAD`: `f4a6ade21632f1b491d41cf517de80bb5ab039ac`
- `git rev-parse 'HEAD^{tree}'`: `88c7d6dbae5ea5e29fc38a9c9a924c720888261a`
- `git status --short` right after the checkout: the ten untracked scaffold leftovers the handoff names. Removed; `git status --short` then printed nothing.
- **The remote holds session 14.** `origin/develop` is `f4a6ade`, the owner's merge "merge Invitesion build session 14 (steps B.11, A.11, B.12)": first parent `4e41dc2` (the Session 13 review), second parent `fa0845f` (the platform's export of the session's working files). Its tree, `88c7d6d`, is exactly the tree of session 14's last commit `e8aa98a` as that session's report names it, so nothing of session 14 is missing and no bundle has to be applied. `097aa89`, `51706b3`, `e60a6ca` and `4e41dc2` are ancestors of `HEAD`.
- **The two identity proofs of the handoff no longer print nothing, as expected:** steps B.11, A.11 and B.12 changed product code. The proof that replaces them for this session is the tree id above.
- Tooling: `CI=true pnpm install --frozen-lockfile` exit 0 on pnpm 10.34.3 (16.5 s); PostgreSQL 16.16 on `127.0.0.1:5433` (`scripts/dev/local-stack.sh pg`); rustc 1.100.1 with clippy and rustfmt under `/vercel/share/work/rust`.

## Phase / task
Phase B of `docs/build/phases.md`: **B.6** → B.13 → B.10 → B.7 → B.3 → B.1 → B.5 → B.14 → B.15 → B.16 → B.9, with A.9 and A.10 beside them.

## Plan
1. B.6: one rule on the two whole configs (`designLockIssues`, `design_lock_issues`), lock cases in the shared vectors (both suites red on the baseline first), the facade's refusal before a writer is chosen, each writer's refusal under the row lock, one answer for every caller, and the two `LK-20` report lines turned into checks.
2. Then the next eligible steps, each with its own verification, register row and two commits (the implementation, then the record of its verification on the committed tree).
3. A bundle after every commit, kept outside the workspace and handed to the owner.

## Progress log
- [x] Restore (case 3), tooling, start state recorded.
- [x] Engine baseline on this machine, before any change: `CI_ONLY='migrate|toolchain|^test '` of job `rust`, from an export of `f4a6ade` (tree `88c7d6d`), exit 0.
- [x] B.6, red first: the new vectors (71 decisions, 24 of them design refusals) against the unchanged code of tree `88c7d6d`. TypeScript suite `tests/b035-content-rules.test.ts`: 4 pass, 1 fail, on "locked: a Premium palette sent alone is refused by the design lock, before the entitlement". Engine suite `content_vectors`: 5 pass, 1 fail on the same case (the engine answered `theme` / `premium-palette`, the vectors say `design` / `design-locked`).
- [x] B.6, implementation: see "Files changed". `pnpm typecheck` exit 0; the engine's `content_vectors` and `creation_vectors` pass; `cargo fmt --check` exit 0; `scripts/api/content-vectors.ts --check` and `creation-vectors.ts --check` print "current".
- [x] B.6, the step's own command before the commit, on the working files: `CI_ONLY='migrate|toolchain|api binary|content end to end|creation end to end'` of job `rust`, exit 0. The two lines read `CLOSED  next: LK-20 …` and `CLOSED  rust: LK-20 …` (the shared write path answered `design`, the writer itself `design`, nothing stored) and each is a check; `verify-content-api` 108 of 108, `verify-creation-api` 56 of 56. Job `database` on the same files: PASS, 15 of 15, `verify-theme-entitlement` with its palette checks rewritten for the lock.
- [x] B.6 committed as `8b133b8` (tree `97d7edb`): `pnpm typecheck` exit 0, `pnpm test` 973 of 973. Bundle written and verified.
- [x] Jobs on tree `97d7edb`, from one export, one after the other: `app` PASS in 200 s (6 of 6 steps; 973 of 973 on the real clock and on the skewed one; 105 static pages); `database` PASS in 18 s (15 of 15); **`rust` FAIL at `test (services/api)`**: the database-backed test `references_and_the_theme_are_judged_on_the_locked_row` (`services/api/tests/content_database.rs`) still expected the answers from before the lock (a palette sent alone judged by the entitlement). The engine's answer was the new, intended one (`content.design_locked`).
- [x] The test follows the rule: commit `08dd227` (tree `1a7662a`), one test file, no product code. Bundle written and verified.
- [x] Job `rust`, unfiltered, on tree `1a7662a`: PASS in 163 s, 22 of 22 steps, the engine's suite 148 of 148. Step B.6 recorded: `verification-register.md` §1 and §2, `phases.md` (B.6 DONE), `audit-register.md` (AR-11 closed, counts), `leak-register.md` (LK-20 closed), `README.md`, the handoff prompt §4, `design-system.md`.
- [x] **A turn ended at 12:16 UTC and the platform replaced `.git` with its one-commit snapshot** (`master` at `16f956d`; handoff §8, case 2). `develop` was restored beside it at `c032e46` from `origin/develop` and the last bundle, without touching a file; the project's `.gitignore` was put back; the 20 files of B.13, in progress, were intact. From here on the platform's branch stays checked out and commits go to `develop` through a separate index (`scripts/dev/session-commit.sh`).
- [x] B.13, implementation (see "Files changed"). The engine's guest writes were read first: `check_open` (a reply, a wish) and `register` (a registration link) compared `expires_at < now`, the TypeScript rule. `pnpm typecheck` exit 0 after one fix it would have caught: `publish.ts` still re-exported `addMonths` and `ACTIVE_PERIOD_MONTHS` from an import that had moved.
- [x] B.13, one tree for every check: the working files were written to tree `e399ad2` (`git write-tree`) and exported before any job. Job `rust`, unfiltered: PASS in 158 s, 22 of 22, the engine's suite 152 of 152; `roster end to end` 19 of 19 with the new registration check. Then the tree was committed unchanged as `5718a00` and bundled. Job `database`: PASS in 22 s. Job `app`: PASS in 182 s, 980 of 980 on the real clock and on the skewed one.
- [x] B.13, the vectors bite: with one comparison changed on either side the boundary cases fail (TypeScript 3 of 7 red, the engine's `the_boundary_is_strict` red). Fixture check over HTTP one second past `expires_at`: both guest links answer 200 with the read-only notice and no form; the host's list shows the last active day; every row is kept.
- [x] B.13 recorded: `verification-register.md` §1 and §2, `phases.md` (B.13 DONE with its result), `audit-register.md` (AR-40 closed for its rule, counts, the two summary rows), `contracts.md` §11, `README.md`, the handoff prompt §4 and §5, `docs/systems/guest-management.md`.
- [x] B.10: `tests/b10-authorization-coverage.test.ts`. The 49 files of AUD-07 were read again, this time by a parser: 90 entry points (6 administrator, 62 host, 14 guest, 1 by signature, 7 public by design). The application passed unchanged. `pnpm typecheck` exit 0, `pnpm test` 986 of 986. Planted in the job's disposable copy, a handler without a guard, a session without a scope, an action stripped of its scope and a guest route with a host's guard each turned the test red. Tree `ff06d27` written first, job `app` PASS in 184 s, committed unchanged as `286824d`, bundled.
- [x] B.10 recorded: `contracts.md` §4 (the pin, the public list, `/media`), `verification-register.md` §2 and AUD-07, `phases.md`, `audit-register.md` (AR-02 closed, counts), `README.md`, the handoff prompt §4, `docs/systems/auth.md`.
- [ ] B.7: production refuses to start without object storage (AR-13, LK-14).

## Files changed
B.6 (implementation):
- `lib/invitation/design-lock.ts`: `designLockIssues(stored, next)` on the two whole configs, `DESIGN_LOCK_REASON`, `DesignLockIssue`, `DesignLockError`; the route's patch rule `designLockViolations` is unchanged.
- `lib/invitation/content-rules.ts`: refusal kind `design`; order conflict, design lock, references, theme; `referenceAndThemeRefusal` (the part a creation shares).
- `lib/invitation/creation-rules.ts`, `services/api/src/content/creation.rs`: a creation calls the reference and theme checks only (it has no stored design to lock).
- `lib/invitation/content.ts`: `saveInvitationContent` refuses before a writer is chosen.
- `lib/invitation/content-api.ts`: `content.design_locked` maps to the refusal.
- `app/api/invitations/[id]/detail/route.ts`, `app/api/invitations/[id]/versions/[versionNo]/restore/route.ts`: `case 'design'` answers `422 DESIGN_LOCKED` with the paths; `lib/invitation/service.ts` throws `DesignLockError`.
- `services/api/src/content/rules.rs`: `LOCKED_DESIGN_PATHS`, `DESIGN_FAMILIES`, `TEMPLATE_PALETTES`, `design_lock_issues`, `ContentDecision::Design`, `reference_and_theme_refusal`; `services/api/src/content/http.rs`: `422 content.design_locked`; `services/api/openapi.json` and `lib/api/schema.d.ts` regenerated (one description line each).
- `scripts/api/content-vectors.ts`, `contracts/vectors/content-rules.json`: 71 decisions (58 before), with `lockedDesignPaths`, `designLockReason`, `designFamilies`, `templatePalettes`.
- `scripts/verify-content-api.ts`: the two `LK-20` report lines are checks, through the facade and through each writer asked directly. `scripts/verify-theme-entitlement.ts`: a palette sent alone is refused by the lock; the entitlement is checked on switches.
- Tests: new `tests/b6-design-lock-write-path.test.ts`; `tests/b035-content-rules.test.ts`, `tests/b035-content-writer.test.ts`, `tests/g041-theme-choices.test.ts`, `services/api/tests/content_vectors.rs`.
- Documents: `docs/build/contracts.md` (§2, §5, §10.5), this worklog, `docs/INDEX.md`.

B.13 (commit `5718a00`, tree `e399ad2`; no behaviour change):
- New `lib/invitation/active-period.ts`: `activePeriodOver`, `activePeriodFor`, `addMonths`, `ACTIVE_PERIOD_MONTHS`; `publish-rules.ts` and `publish.ts` re-export the last two.
- The six readers call `activePeriodOver`: `lib/invitation/public.ts`, `invite-share.ts`, `post-event.ts`, `print-card.ts`, `roster-rules.ts`, `app/i/[slug]/actions.ts`. The two writers of the period's start call `activePeriodFor`: `lib/invitation/publish.ts`, `lib/payment/settlement-decision.ts`.
- The engine: `active_period_over` and `active_period_for` beside `add_months` in `services/api/src/payment/decision.rs`; `guest_link.rs` (`check_open`) and `roster/http.rs` (`register`) call the first, `decide_activation` the second.
- New `contracts/vectors/active-period.json` (7 boundary instants, 8 starts, 8 month sums) and its generator `scripts/api/active-period-vectors.ts` (`--check`).
- Tests: new `tests/b13-active-period.test.ts` (7) and `services/api/tests/active_period_vectors.rs` (4).
- End to end: `scripts/verify-rsvp-api.ts` and `scripts/verify-wishes-api.ts` (the "expired by date" case at one second past), `scripts/verify-roster-api.ts` (5b, a registration past the period through both writers).
- Documents, in the record commit: `docs/build/contracts.md` §11, the registers, `docs/systems/guest-management.md`.

B.10 (commit `286824d`, tree `ff06d27`; a test only):
- New `tests/b10-authorization-coverage.test.ts`: the listing, the guards and their home modules, the surfaces, the public list `PUBLIC_BY_DESIGN`, and the reading proven on written examples. `B10_LIST=1` prints every entry point with its guard.
- Documents, in the record commit: `docs/build/contracts.md` §4, the registers, `docs/systems/auth.md`.

## Tests run
- Baseline (tree `88c7d6d`, before any change): job `rust` filtered to `migrate|toolchain|^test `, exit 0.
- B.6, working files: `pnpm typecheck` exit 0; targeted suites green; `cargo test --test content_vectors --test creation_vectors` exit 0.

## Small decisions the owner can undo in one line
- **B.6: the lock compares every locked path on every save, whatever sections the save sent.** A writer stores the whole config it is handed, so a lock that looked only at the sections a caller names would hold only for callers that name them truthfully.
- **B.6: clearing a locked field is a change.** An empty palette renders the fallback palette, which is another look; the route already refused it.
- **B.6: a stored design is read as the content contract reads it.** A value that is not text reads as unset, and so does a design family the contract no longer knows (the strict schema drops it on every save), so a save of another section is never refused for a value the host did not touch. Text is compared as stored, without trimming.
- **B.6: a palette changes only with its template, in every tier.** Before this step the shared path accepted a palette sent alone and judged it by the entitlement (B-041); the route already refused it. The entitlement still judges a switch and the palette it brings. G-041's layout choices are locked design paths in the same way; the contract's own check of an option is still reached by a creation.
- **B.6: a creation is not judged by the lock.** It stores the template's design for the first time; it keeps the reference and theme checks.
- **B.10: a session alone is not a guard.** A host entry point must also show a scope: `accessFor`, `requireOwnedInvitation`, or the signed-in user's id in use. Every existing handler already did; the rule makes the next one do it too. To accept a new form of scope, add it to `guardOf` in the test.
- **B.10: each surface must use its own guard** (the administrator console, the host dashboard and the editor's API, the guest surface, the payment webhook). Nothing on those four surfaces may be public by design; a public entry point lives elsewhere, as all seven do today.
- **B.10: the listing does not pin a count.** A new handler with its surface's guard passes without touching the test; one without a guard has to be written onto the public list with a reason, which is the review.
- **B.13: the engine's helpers sit beside `add_months` in `payment/decision.rs`**, as the step names it, and the guest writes import them from there. Moving the three functions to a module of their own is a rename.
- **B.13: AR-40 is closed for its rule.** Its owner's part (what the host's screens show after expiry, renewal) is not closed by the step and lives on as DS-04 and Q-O22.
- **B.13: inside the one millisecond of `expires_at` the two writers can differ by less than a millisecond**: TypeScript compares milliseconds, the engine its clock's finer value. The vectors use millisecond instants. Making the engine truncate to milliseconds would be a behaviour change and was not made.
- **B.6: the entitlement is still judged only on the theme a save sent** (unchanged). A caller that hands a writer a changed theme without naming it is refused by the lock unless the change is a switch that brings the target's own palette; that remaining trust in the facade is recorded for C4.

## Blockers / notes
- The sandbox notes of session 14's worklog still apply (file reader, memory, jobs alone, `.git` can be replaced). This session's `.git` is the one made by the restore, with `develop` checked out, so commits are plain commits; `scripts/dev/session-commit.sh` is for the case where the platform's branch is checked out.

- **Run the engine's whole suite before committing a change to an engine rule** (`CI_ONLY='migrate|toolchain|^test ' bash scripts/ci/local.sh rust`), not only the vector suites and the end-to-end step. B.6's commit passed its vectors, the content and creation checks and the unit suite, and still broke one database-backed engine test that pinned the old answers; it cost a second commit and a second run of the jobs.

- **One tree for every check, without a second commit:** stage the working files into a separate index and write the tree first (`GIT_INDEX_FILE=$WORK/session.index git read-tree develop && GIT_INDEX_FILE=$WORK/session.index git add -A . && GIT_INDEX_FILE=$WORK/session.index git write-tree`), export that tree with `git archive <tree>`, run the jobs from the export, and commit the same tree when they pass. A failure is then fixed before any commit exists.
- **The fixture database can be asked directly.** In fixture mode the dev server's in-memory database listens on the address `POSTGRES_URL` names in `.env.development.local`; `psql` reads and changes a fixture row there (put it back afterwards). The fixture identity is the cookie `ivs-fixture-role` with the value `customer` or `admin`; any other value is nobody.

## Next action (for the next engineer)
- Continue at the first unchecked line of the progress log.
- Then B.7 → B.3 → B.1 → B.5 → B.14 → B.15 → B.16 → B.9, with A.9 and A.10 beside them.

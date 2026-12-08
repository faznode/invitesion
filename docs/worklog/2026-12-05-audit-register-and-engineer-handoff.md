<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-05 — audit register, masterplan reconciled, engineer handoff (fourth session)
> WHAT: Backend audit of `develop` at `097aa89`: the four known gaps reconciled against the tree, one audit register written, the build sequence completed through production, the engineer's prompt written. Documents only; no product code changed.
> STATUS: HANDED OFF
> OWNER: Architect (v0 session)
> DEPS: docs/build/README.md, docs/build/phases.md, docs/build/audit-register.md, docs/build/verification-register.md, docs/build/engineer-handoff-prompt.md
> GREP: worklog, audit register, handoff, 097aa89, 18b53af, rust job, design lock, page weight, fixture flows, research folder
> UPDATED: 2026-12-05

## Goal
Audit the checkout, reconcile the previous sessions' findings with the tree, finish the masterplan in `docs/build/` and write the prompt for the engineer who executes it.

## Baseline recorded before any edit
- Workspace: the platform's stock scaffold, no repository (the sandbox had been reset again). Restored at the root from `origin/develop`; ten untracked scaffold leftovers removed after comparing each with a backup byte for byte.
- Branch `develop`, commit `097aa89e66553bff08d6e8c8b3b92070f451ea59`, tree `18b53af0ea3c67455ce01ef7e456be928fa352f6`, status clean, 157 commits, contains `1e7db07`.
- Against `7f7dbec`: 68 files changed, none under `app/`, `lib/`, `components/`, `services/`, `contracts/`, `templates/`, `proxy.ts`, `next.config.ts`.

## How the previous transcript was read
741 KB, three turns. Read word for word: the owner's messages, each turn's final report, the last turn's end (it stopped on "Agent Timeout" with no report), and the passages on recovery, tooling, the Rust job and the page-weight measurements. The rest was searched by keyword, not read line by line. Lessons taken: keep a time budget, export a bundle, avoid `rm -rf` in a command, a background command ends after ten minutes.

## Skills
`https://skill-issue.in/?domain=backend` lists general skills (API design, authorization patterns, PostgreSQL table design, error handling, Stripe). None was used: `AGENTS.md` puts its own rules above third-party skills and `SKILLS-LOCK.md` requires vetting before one is added. The audit was done directly.

## The four known gaps
1. **Rust job against the register.** The register recorded a failure at `content end to end`. The check had been rewritten in the merged tree. Run here on `18b53af`, without the research folder: all 18 end-to-end steps `ok`, the content step 106 of 106; then the whole job unfiltered: PASS, 22 of 22 steps, 146 of 146 engine tests. The two `OPEN … LK-20` lines reproduce the real defect through both writers. Register, phases and README corrected; LK-20 kept apart as AR-11, step B.6.
2. **Page weight.** Not re-measured (browser tools not rebuilt). Product code is identical to the measured tree, so the three checks still fail. The cause and the scratch-copy remedy were recovered from the transcript and labelled HISTORICAL. New step A.7 with the frontend track as owner and a measurable exit; D-087 takes it off the backend's path.
3. **Fixture results.** The cited section and `tools/research/fixture-flows.json` never existed. Not rerun. Documents corrected; new step A.8.
4. **`invitation-research/`.** No script, job, runtime import or test reads it. Checked in a copy without it. `archive/` and `supervisor/` recorded as further candidates with no caller.

## New findings
- AR-04: every creation path and both writers accept a hidden-occasion template reached by its direct address. Owner question Q-O21, step B.11.
- AR-28 to AR-30: no backup and restore step, no walk of existing data, no acceptance of scheduled jobs. New steps F.13, F.14, F.15.
- AR-36: the docs link check exempts a whole table row on one word. New step A.9.
- AR-35: four ids that other files cited did not exist (A.7, LK-36, LK-37, the scratch-copy rows). Written.

## Files changed
- new: `docs/build/audit-register.md`, `docs/build/engineer-handoff-prompt.md`, this worklog
- `docs/build/phases.md`: status, two tracks, the five stages, the blocked-by table, A.5 rewritten, A.7 to A.10, B.11, M10 to M12 with the sandbox confirmation list, F.13 to F.15
- `docs/build/README.md`, `verification-register.md`, `acceptance-gates.md`, `production-runbook.md`, `contracts.md`, `decisions.md` (D-087 to D-089), `open-questions.md` (Q-O21), `leak-register.md` (LK-36, LK-37), `competitor-workflows.md`
- `docs/INDEX.md`, root `README.md`: links to the two new files

## Checks run (tree `18b53af`, commit `097aa89`)
- `CI=true pnpm install --frozen-lockfile`: exit 0, 9.9 s, pnpm 10.34.3
- `CI_WITHOUT_RESEARCH=1 bash scripts/ci/local.sh database`: PASS, 15 of 15
- `CI_WITHOUT_RESEARCH=1 CI_KEEP_GOING=1 CI_ONLY='migrate|toolchain|api binary|end to end|replay isolation|jobs binary' bash scripts/ci/local.sh rust`: PARTIAL by design, 18 of 18 steps `ok`, 155 s
- `cargo clippy --locked --all-targets -- -D warnings` and `cargo test --locked --no-run` in `services/api`: exit 0
- The other half, `CI_ONLY='migrate|toolchain|fmt|clippy|^test |contract'`: PARTIAL by design, 6 of 6 steps `ok`, 97 s, suite 146 of 146
- `CI_WITHOUT_RESEARCH=1 bash scripts/ci/local.sh rust`, unfiltered: PASS in 135 s, 22 of 22 steps (non-document files equal tree `18b53af`; the copy held this session's document edits)
- `node scripts/check-docs-links.mjs`: exit 0, 0 unresolved, before and after the edits
- Preview from this checkout, fixture mode: `/`, `/templates`, `/pricing`, `/rsvp` answer 200
- Not run: job `app` (verified on this commit by the owner's merge check), job `product-gates` (browser tools not rebuilt)
- The cross-session memory note could not be saved (the tool answered with an error twice); the sandbox lessons are in `docs/build/engineer-handoff-prompt.md` sections 3 and 8

## Next
Step **A.5** (one unfiltered backend baseline), then **B.6**, the first implementation step. Paste `docs/build/engineer-handoff-prompt.md` into the engineer's session.

## Blockers
Q-O14 (Mayar sandbox keys), Q-O15 (where the engine runs), Q-O19 (page weight), Q-O16, Q-O13, Q-O21, Q-O17.

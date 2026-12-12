<!-- SUMMARY (first 7 lines — greppable) -->
# Session 68 — Independent review and local recovery
> WHAT: Review session 67, correct verified gaps, exercise release checks without real accounts or staging.
> STATUS: IN PROGRESS
> OWNER: Reviewer of session 67; operator for new changes
> DEPS: docs/build/progress.md, docs/build/phases.md, docs/build/production-runbook.md, docs/build/verification-register.md
> GREP: session 68, F.5, F.13, review, recovery, receipts
> UPDATED: 2026-12-12 UTC

## Session goal
Continue from `23595c9` / `fcec30f6586e65904421708c2de3ea11622c3587`, clean on local `develop` at 01:06 UTC. The ten local commits survived; no checkout restore was needed. No remote write.

## Phase and task
Independent review of AR-94/95, the F.5 check, frozen and live reference contexts and the retained job verdicts. Rehearse what can be proved on disposable data without claiming release acceptance.

## Plan and progress
- [x] Read the handoff and confirm the local tree and identity. The 29 inherited focused tests passed.
- [x] Independent review of `d5f30b5`, `b00a145`, `33941cf`, `2ef356a` and `8ca25d6`. The follow-ups below are new work, not self-approved.

## Review of session 67 — CHANGES NEEDED

- Maintainability, minor: the engine template census read `config.rs` and the jobs binary, not `src/content/create.rs`. The latter reads `FLAG_OCCASION_PROFILES` independently. The setting was absent from both deploy examples and the engine reference.
- Code quality and domain correctness, major for sign-off: an in-memory sheet applying the card decision to all 30 pending defaults reported no issues. An indented second row was ignored. C4 preflight did not compare the two profile settings. The reviewed register now binds only the two already decided values, the sheet rejects unrelated or ambiguous decisions, and preflight flags a mismatch before content moves and refuses it when moved. Default values and the 30 pending entries are untouched.
- Evidence reliability, major: a synthetic failed database preparation (exit 8) still reached the job and saved PASS. Refusing a build left an earlier success in the log. Excluding the archive recorded PASS for a job that did not run. Six new controls failed first; after correction the 49 flag, kit and related checks and nine runner checks passed. The local runner can take the exact committed tree as its input. Use a new scratch name under `invitesion_ci_`.
- Data handling, no new finding: 1,440 independent printed-number assertions across 12 separators, two fixture values, every split point and separate channels. All 133 fingerprint occurrences matched the pre-change `293f1e6` files including multiplicity. No new exception or change of compatibility values. The AR-94/95 fixes stand.
- Performance and research: no product rendering changed. The frozen tree at `097aa89` and HEAD was identical (`4855a5b`); the live and historical checks were separate. All 11 research steps passed on `9cdc0c0`. No external site or provider was contacted for this review.

## Local exercises
- [ ] Exercise recovery locally and run required jobs. Keep local and staging evidence separate.
- [ ] Record changed files, results, open decisions and the next action.

## Blockers and next action
Q-O30, launch settings, real accounts, designs, staging and payment access remain outside this session. Follow `docs/build/progress.md` §4, not a historical queue.

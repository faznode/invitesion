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
- [x] Pinned `da30b35` / `e0005521d62c9c30a18aa7bcf718ad7770321881`. Each job used a separate disposable folder, and database jobs used separate local databases. `CI_WITHOUT_RESEARCH=1`, no step filter. App PASS 8/8 in 362 s: typecheck, 1,537/1,537 on both clocks, manifests, production build with proxy, refused start and clean leak sweep. Database PASS 16/16 in 34 s, including payment and view deduplication. Rust PASS 23/23 in 261 s, including 175 engine tests. Compared all 2,152 tracked regular input files outside the archive to each of the three copies; no difference. The status records are in the job logs, not inferred from step count.
- [x] Fixture-only recovery, PostgreSQL 16.16. The historical migrations and config are from `097aa89` (0031, 32 migrations). The input is synthetic, not a customer export. Ten old published records cover an active and expired case in each of five categories, including all four excluded categories. There are old versions, old gift settings, pending and paid fixture orders, public and protected upload files and two forms of personal links. Nothing is offered for sale. The exercise never takes an application database URL. Both generated databases are local and temporary.
- [x] The second run, with valid generated PNGs and exact row text, measured 69 ms for a local in-memory backup, 149 ms for restore into an empty database and a separate directory, 1,096 ms to apply 0032–0035. Before migration: 36 tables with 177 rows, 30 sequence states and 20 files. Schema comparisons ignore only the randomized dump guards and equivalent literal array casts in CHECK clauses. All preexisting application values and sequence states matched; new nullable fields were null. Running the migrations again changed nothing: 37 tables, 181 rows, 31 sequences. Payment and view checks exited 0 on the restored copy. No off-host copy or staging system was involved.
- [ ] Record changed files, results, open decisions and the next action.

## Blockers and next action
Q-O30, launch settings, real accounts, designs, staging and payment access remain outside this session. Follow `docs/build/progress.md` §4, not a historical queue.

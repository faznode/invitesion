<!-- SUMMARY (first 7 lines — greppable) -->
# Session 68 — Independent review and local recovery
> WHAT: Review session 67, correct verified gaps, exercise release checks without real accounts or staging.
> STATUS: HANDED OFF. AR-101 needs one complete run with the corrected harness. Release holds unchanged.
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
- [x] `2a6183d` / `1ca973e` adds explicit input coverage, the release receipt comparator and the handoff guard. Fresh HTTP run on the same measurement build: profiles on and off each passed 30 issued links (general, name and opaque), 10 missing links and 10 public file byte comparisons. Expired records remained readable with the notice and no forms; active personal records had both controls. This does not test protected routes, submits, old-version restoration or actual staging. The restored copy passed the payment and view checks. No scratch restore databases remained. Fifteen targeted flag, recovery, handoff and receipt tests passed. Optional research job again 11/11 in 8 s with exit 0.
- [x] Product job **18/19, 615 s, exit 1**. The receipt comparator rejected the real four-log set, as it should. The last step had 12 missing axe-core checks (229/241). `4de6fd6` / `8a23995` changes `tools/template-harness/gallery-gate.ts` and `tests/gallery-gate.test.ts` to resolve from the real Lighthouse package location. Five unit cases passed. Restarted the unchanged measurement build, then the updated gallery checker with the original 13 pages and no explicit axe path passed **253/253** (axe-core 4.14.1). The focused result in `ci68-product/ci-out/recheck/gallery` does not replace the full receipt. AR-101 remains open for a full run.
- [x] Updated the handoff, progress, system documentation and release evidence; no transfer or deployment.

## Reproducing the local evidence

The job logs are disposable and may survive only on this machine. In `scripts/ci/verify-receipts.ts` argument order, under `/vercel/share/work` they are `ci68-app/logs/ci-app.log`, `ci68-db/logs/ci-database.log`, `logs/ci-rust.log`, `ci68-product/logs/ci-product-gates.log`. The first line of each must name the full `e000552` tree. A later invocation may replace a file, especially the default Rust log. Never infer success from a location, a step count alone or a partial log.

The browser job used `APP_PORT=3188`, Chrome for Testing 160.0.8195.19 and Lighthouse 12.8.2, installed outside the checkout. The production application job kept its proxy. The measurement job set its own proxy aside as usual. The 2,152 tracked regular inputs in the measurement copy matched too, counting the proxy at that temporary name. The capture does not include signed-in traffic. The browser preview before the jobs showed the home heading at 836 × 835, dark preference.

## Files changed

- `9399a19`: `lib/flags.ts`, `lib/deploy/preflight.ts`, `scripts/verify-launch-flags.ts`, deploy templates and documentation, the engine reference, decision register and F.5 and deployment tests. No runtime default changed.
- `da30b35`: `scripts/ci/local.sh`, `tests/a15-preview-guard.test.ts`, `tests/ci-preview-env.test.ts` and this log. A bare run still uses the working files. Set `CI_TREE` to use the exact committed input. When using a custom database name, choose a new one prefixed `invitesion_ci_`.
- `1aad2cf`: `scripts/verify-existing-data.ts`, `scripts/dev/recovery-fixtures.sql`, `scripts/dev/recovery-snapshot.ts`, `scripts/dev/recovery-links.ts`, `tests/f13-recovery.test.ts`. The SQL file contains synthetic rows only and is not a migration. The CLI starts from the audited migrations, not a copied live dataset. See `docs/build/production-runbook.md` §2.
- Additional tooling: `scripts/ci/verify-receipts.ts`, `scripts/dev/check-handoff.mjs`, `tests/f10-receipts.test.ts` and `tests/lk41-handoff.test.ts`. Keep the exact four logs outside the repository. No log parser proves who ran a check.
- Records: updated the overview, entry point, release gates, register, progress, phases, questions, runbook and handoff. AR-06, AR-08, AR-10 and LK-31 still had pre-fix descriptions, despite earlier decisions, the derived registry, coverage of all 16 audience pages and the automated sweep. Checked the relevant assertions in the pinned app results on both clocks before correcting their status. No new category decision. AR-24, AR-27–31 are still open. LK-41 needs the owner's history decision even after a clean checkout check.

## Blockers and next action

First run the entire product job for AR-101. If this machine survives, under `/vercel/share/work/checks68` the `CHROME_PATH` suffix is `browsers/chromium-1259/chrome-linux64/chrome` and the `LH_BIN` suffix is `node_modules/.bin/lighthouse`. Stop the preview before the build. Use the committed tree, a fresh work folder and a new `invitesion_ci_` scratch name. Restore the preview afterwards. A different session should review this session's corrections and the new proof tools. Q-O30, 30 launch settings, designs and prices, server and account access, provider acceptance, counsel and actual release evidence remain outside this session. See `docs/build/audit-register.md` §1 for the P1 index. Follow `docs/build/progress.md` §4, not a historical queue. No pushes, history rewrites, artifacts or bundles.

<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-11 — session 64: rollback and asset policy
> WHAT: Complete outstanding product checks, review E.3, configure future asset choices and advance B.17.
> STATUS: HANDED OFF to session 65 (the last four translations were committed without a baseline update)
> OWNER: Operator
> DEPS: docs/build/progress.md, docs/build/phases.md, docs/build/decisions.md, docs/build/verification-register.md
> GREP: worklog, session 64, rollback, legacy, profile, asset bank, product gates, B.17
> UPDATED: 2026-12-11

## Start state
21:23 UTC. GitHub develop still at `9d3796a`. The snapshot with the repository ignore file is exactly session 63's final `78c7afa95323d44003fe4fa944d7789f8d78b76d`; local signed restore `213b1e0`. No new designs, no provider calls, no staging substitute. Phase C and D holds stand.

## Recovery note added by session 65
`6cfbb87` (tree `b668c86`) contains the rollback, AR-91, asset policy, cross-writer vectors and translated fixtures. `f665084` (tree `db7a389`) covers the guest and payment references. `67b7239` (tree `6901c52`) contains the four final system translations. `fa27655` fixes their stale language count. The check went from 3,315 lines in 93 files to 3,046 in 89. No app source was missing at resumption.

The separate `gates64-out` job subsequently logged all 19 steps as `ok`, but its measurement copy predates the final edits to `guest-blocks.tsx`, `guest-copy.ts` and `portraits.ts`. Do not attribute it to `b668c86`. The earlier worksheet below describes the initial filtered run. Session 65 owns the fresh verification and updates to the ledger, engineer prompt and register.

## Work and evidence
- [x] At 21:23 UTC on the recovered product code, `CI_ONLY='^migrate|^seed|^fixture|^build|^serve on|^rendered contrast|^cover gate|^gallery:'` with `CI_WITHOUT_RESEARCH=1 bash scripts/ci/local.sh product-gates` in a separate copy and disposable database. 391 s, 11 selected steps including setup. Layout contrast 9/9, new invitation contrast 6/6, zero incomplete on either; music and covers 69/69 across 9 pages; gallery 253/253 across 13. This is not a single 19-step PASS with the prior session's results.
- [x] Reviewed session 63's profile selection, trial, panel, public read and rendering. Rollback hid three facts specific to the new storage types; a nickname-only legacy wizard could leave a profile field blank; a partial partner edit could overwrite a combined name; a family message could be overwritten by the parents' names. Corrected those paths, including the editor's template fallback for unstamped legacy community pages. No backfill. A legacy wizard nickname alone is intentionally not a publish-ready full name. `tests/e3-profile-rollback.test.ts`: 3/3 including on/off/on, all 23 active occasions, original and new forms. New code still needs another reviewer.
- [x] ADR-O46: package schema, draft resolution, one discounted line per selected premium asset and the preview-only mark. Four targeted tests, including rejected choices. Configuration only; selection persistence, real assets, editor pickers, order binding, ownership and publication checks are not live.

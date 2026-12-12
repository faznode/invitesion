<!-- SUMMARY (first 7 lines — greppable) -->
# Session 76 — independent review and master plan coverage
> WHAT: Reconcile the local handoff, verify AR-126–128, compare actual host and guest workflows to the maintained plan and repair confirmed gaps.
> STATUS: IN PROGRESS
> OWNER: Engineering, separate session from the session 75 implementation
> DEPS: ../build/progress.md, ../build/phases.md, ../build/comparison-matrix.md, ../build/design-system.md
> GREP: AR-126, AR-127, AR-128, coverage, international, blockers
> UPDATED: 2026-12-12 UTC

## Session goal and phase
Answer whether everything except C and D is built. Separate implementation from acceptance, availability and unplanned work. Keep both phases on explicit owner hold. Do not incur costs, activate providers, change live data, push, deploy, create designs or ship an archive.

## Plan and progress log
- [x] Compare the snapshot, prior final tree and GitHub. `develop` was `8ab6c85`; the initial snapshot `ab6ee37` contained newer work but the platform ignore file. Replacing just that file with the project version in a temporary index produced the exact last tree `ef16a3ee8f786e04a3ef3e1feb69c4703041db04` of `9f3a842`. Recovered that tree locally as `d6f7c35` on `develop`, not the original seven commit objects. The snapshot remains on `master`.
- [x] Review explicit table rows, repinned raster checksums and decoded script literals with both positive and negative controls.
- [x] Check adopted workflows and design states and implement local fixes. See the evidence below.
- [x] Ran the initial application and database checks and reconciled all 75 plan IDs. The second, independent comparison of actual offsets below found a further reporting discrepancy.
- [ ] Verify the reporting correction separately and record remaining release work.

## Independent review — PASS on ef16a3e

The 26 tests across `f5-launch-flags`, `theme-derivatives`, `theme-register` and `theme-client-output` passed. No change to the three reviewed implementations. No new major findings in their stated scope. This review concerns build evidence, not a deployed service.

| Finding | Separate control and result |
|---|---|
| AR-126 · approval integrity | Inserted an incomplete conflicting decision after each of 49 real owner rows with four different delimiter defects under LF and CRLF. All 392 rejected. The real 32-row matrix reports 30 pending and zero discrepancies (expected blocked exit 1). This is not owner approval. |
| AR-127 · media quality | Checked the unmodified study bank and six masters against the checkout. In a scratch copy independently checked each chunk using Node zlib, flipped a CRC bit and updated both fingerprints. All 22 cases were rejected specifically for checksum at both entry points (44 refusals). All ten choices passed files and library before and after. No rights or budget claim. |
| AR-128 · browser output | Compiled without executing. All 384 pairs across 64 catalog records with ordinary escapes or five line continuations and ten escaped asset references refused. All 768 split or nested controls accepted. An initial invalid Unicode spelling in the scratch generator was discarded before scoring. This is literal inspection, not runtime analysis. |

## Files changed and local checks

- `lib/invitation/{datetime-local,event-time,trial,host-analytics,host-analytics-query}.ts`, `app/create/`, editor time inputs, Manage Center settings and the two shared controls. New York 02:30 on 14 March 2027 used to come back as 01:30. A Los Angeles UTC event crossed the date boundary, and Tokyo read as WIT. Corrected for named venues, retaining local defaults and original instants. Trials, the cookie and confirmation use the same conversion. Added an expired-state explanation, not new rights. No writer switch, migration or new dependency.
- Focused scheduling and profile run 162/162; subsequent panel and scheduling set 60/60 and typecheck. January and July round trips for 422 selectable zone names (419 resolved identifiers including UTC); local PostgreSQL recognized all the resolved names. Tests cover non-hour transitions, a skipped day, invalid inputs, date tiles, reporting days, calendar UTC and the two occurrences of a repeated time.
- Browser, local fixture only, wizard and profiles on in one process. Dark OS preference, 848 × 835 then 360 × 800. Native input events reproduced the spring gap; browser fill alone did not change the segmented fields. In November, chose the second 01:30 in New York. Preview changed from UTC-04:00 to UTC-05:00, reload kept the choice, save reached the editor. Local aggregate check: one matching draft, correct zone and offset. Rejected an impossible edit without changing the saved time. Changed settings to Tokyo, saved, reloaded and checked the Insights label. No horizontal overflow on the tested mobile screens. No real accounts or payments.
- `scripts/gift-privacy-dry-run.sql` and `tests/f2-gift-privacy-dry-run.test.ts`: read-only staging inventory, not a backfill. The fixture test runs the query twice under a read-only transaction and verifies counts without exporting gift details, identifiers or arbitrary status values. Combined gift and wizard tests 28/28. No user data was read.

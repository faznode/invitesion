<!-- SUMMARY (first 7 lines — greppable) -->
# Session 76 — independent review and master plan coverage
> WHAT: Reconcile the local handoff, verify AR-126–128, compare actual host and guest workflows to the maintained plan and repair confirmed gaps.
> STATUS: DONE locally. Session 77 verified the retained final receipts. Release acceptance is outstanding.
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
- [x] Verified the reporting correction against the local server and embedded database. Release work stays open as documented in the [coverage map](../build/coverage.md) and runbook.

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
- `scripts/gift-privacy-dry-run.sql` and `tests/f2-gift-privacy-dry-run.test.ts`: read-only staging inventory, not a backfill. The fixture test runs the query twice under a read-only transaction and verifies counts without exporting gift details, identifiers or arbitrary status values. Combined gift and wizard tests 28/28. Also ran the SELECT under a read-only PostgreSQL role setting against the disposable CI database: three fictional published rows, two with no details and one with an unset preference. No user data was read.

## Follow-up and checks by tree

`5c39a87` / `758d9b9e99fe35a68b8e17c692d2c23102f1fa11`: separate, unfiltered local CI jobs with the archive excluded. Both receipts accepted. Application 8/8 in 384 s, typecheck, 1,594 tests passed per clock, both manifests, production build with proxy, 102 static pages and 85 browser scripts checked, storage refusal and discovery sweep. Database 16/16 in 38 s with payment and view-deduplication verification. SHA-256 of the original logs: application `1f3ba6d17c67a830785ffe1ac17d58b7b1473c42d3e7810aa48d5f0442e5963b`; database `2d1e85e82e5e6a25c9819fe7941ca24257d7802533e1aa8eae478d0b3899aac5`.

A zone name existing in both runtimes is not sufficient. For each offered value compare the instant of local noon on 16 January and 16 July 2027 using the trial converter and the resolved zone in database `AT TIME ZONE`. Eight of 844 disagreed: Casablanca and El Aaiun on both dates, Edmonton, Havana, Inuvik and Winnipeg in January. The web runtime reported 2026b; system data was 2026f. No conclusion about which rules should govern a particular market solely from this comparison. Keep runtime data current and independently verify staging calendars.

`317565a` / `40eb97b09e6b4c8f6cb01d98e4bca40c3e46d260` keeps the database aggregate and distinct guest count but uses UTC boundaries determined by the web runtime. Half-open days use the actual local start, including dates without midnight. Tests: 13/13 host analytics, including 23, 25, 24.5 and zero hour days. Across 419 resolved zone IDs on four dates, all 6,704 checks immediately before and on the edges agreed with the application day. The revised `scripts/verify-host-analytics.ts` passed on disposable PostgreSQL including the winter boundary, the intended owner and a different host who gets no record. No new information is made available to the browser.

The coverage guard accepted the map and rejected nine scratch mutations (missing or duplicate steps, hold drift, incorrect state counts or label, duplicate journey, missing competitor reference, unknown or duplicated launch setting). It does not decide whether a requirement was actually implemented. The [coverage map](../build/coverage.md) includes all 75 step IDs, 16 workflows, 36 competitor findings, design debt, the setting test plan and gaps in global scope. F.1 and F.7 now have review checklists, not legal or operator approval.

Additional checks on the reporting input:
- A synthetic read-only SQL series of 100,000 observations across 5,000 synthetic identifiers and 14 dates spanning the New York autumn clock change had zero daily bucket disagreements against direct conversion. Embedded PostgreSQL also assigned half-hour samples correctly for 23, 25, 24.5 and zero-hour transition dates. These are correctness controls, not a load or availability guarantee.
- All 954 combinations in [the profile inventory](../build/coverage.md#does-each-audience-actually-have-a-choice) passed in memory. Fourteen occasions have just one sample; ten of them are Organisation profiles. Five occasions have no Standard sample. No design or tier changes. This is the owner's input queue, not a blocker on existing code.

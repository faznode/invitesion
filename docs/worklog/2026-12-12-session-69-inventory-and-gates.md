<!-- SUMMARY (first 7 lines — greppable) -->
# Session 69 — English inventory, product gates and release evidence
> WHAT: Apply Q-O30, finish the AR-101 check and independently review the session 68 changes.
> STATUS: HANDED OFF. B.17 and AR-101 closed. Independent review of session 69's changes and external release evidence still required.
> OWNER: Reviewer for session 68; operator for new changes
> DEPS: docs/build/progress.md, docs/build/phases.md, docs/build/verification-register.md, docs/build/production-runbook.md
> GREP: session 69, B.17, Q-O30, AR-101, launch, recovery, receipts
> UPDATED: 2026-12-12 UTC

## Session goal

Continue from the actual GitHub merge. At 14:45 UTC `git rev-parse --abbrev-ref HEAD` returned `develop`; `git rev-parse HEAD 'HEAD^{tree}'` returned `edb7f9cd242e5806ce40e2f950403b5ddc4c308f` and `d9ad49ef561a6e4bf3559f159b2d1f64a75ef948`. `git status --short` was empty after setting aside only ten untracked starter files. The 77-line project ignore file is intact. The merge has exactly the tree of `9e7437e`, even though its subject mentions only session 66. The brief matches the repository handoff word for word. The captured log covers sessions 66–68 and ends at the tool limit, not a green full browser job.

## Phase and task

The owner chose the exact reviewed inventory, not a literal zero target. Preserve the original evidence, compatibility values, negative checks and names. No folder exclusions or new exemptions. No instruction to change a launch setting or authorize deployment.

## Plan and progress

- [x] Reconcile both handoffs with the current branch and check the original inventory. The product run started at 14:47:03 UTC on `82df47b` / `7276835889ee309a945da02b932f76ffe1386c97` (the merge plus this worksheet and the in-flight record only).

### B.17 — Q-O30 / ADR-O47

The detector found the same 133 occurrences, 35 files, zero names as the session 66 [inventory by purpose](2026-12-11-session-66-research-english.md#residual-inventory-by-purpose). A separate count of SHA-256 matches in the original files reproduced every multiplicity, not just the total. The canonical fingerprint object hashes to `d2530ae996853632420d87670133270431918f447d46ab2e68eacf6514029e19`. No baseline entry needs a translation or a rename. In an isolated, deliberately incomplete copy, the former `--write` reduced this approved inventory to zero. This was a separate failing control. For the approved fingerprint set `--write` must now verify, not rewrite. The project baseline was never regenerated.

Three new tests failed before correction: the success message called these lines untranslated, a historical override admitted growth, and new text in the public folder passed unseen. The checker now walks the former source exclusions, including the public folder and nested folders named like build output. Previously excluded non-product evidence is checked separately against its original per-file occurrences. The four historical roots (archive, external research tools, recorded captures and optional frozen research) had 165, 139, 788 and 3,695 matching occurrences respectively. Existing tool data and examples had 13. These are not new baseline entries. The nine existing marker lines are checked by exact identity too. No new marker, changed dictionary, extra baseline or edited archive. The optional archive may still be absent. Dependency, private and generated output paths are not repository prose.

### Independent review of session 68 — CHANGES NEEDED

- **Domain and maintainability, F.5 (major for sign-off).** C4 compares both effective profile settings; the tested on, off, invalid and unset inputs match the creation parser. The 30 pending choices are unchanged. The register reader did not handle a compact duplicate owner row and accepted a draft-prefixed binding and malformed follow-up. A new test failed first. After requiring complete declarations in the status cell, 31 deployment and flag checks passed. Running the real checker correctly exited 1 with 32 rows, 30 pending, zero issues. Neither active decision nor any runtime setting changed.
- **Evidence quality, F.10 (major for sign-off).** The local runner does stop on setup failure and distinguishes refusal, retirement and filtering. Its receipt checker, however, accepted both app summaries after all steps and an absent Rust archive notice. Two test cases failed first. After correction all 13 receipt, runner and preview-guard tests passed. The verifier checks internal consistency, not authorship or approval.
- **Recovery, F.13–14 (major for evidence).** The isolated fixture uses generated databases on loopback, separate roots and an in-memory backup. Snapshot comparisons cover row contents and file bytes. Two empty forms with unrelated names elsewhere on a page could pass. The new personal control test failed first. Require distinct enabled controls with the actual invitation and guest values. Do not submit a response. The parser is a development-only dependency. A second negative control showed that a file change during the first migration was not compared to the original; repeating the migration would only compare with the changed file. The same file comparison now runs across the initial upgrade.
- **Transfer, LK-41.** The inherited path checks passed, including the stale ignore template and a tracked private path. A new path-only test failed for the runtime environment filenames used by the deployment kit. Extend the guard to these, other runtime environment suffixes and non-ignored untracked paths a snapshot could include. Both unit checks then passed. A disposable Git checkout with the project ignore file passed empty and refused a synthetic, zero-byte deployment file in all three states: untracked, staged, and committed-only. No filename in the failure message. The first scratch commit needed a local fictional identity. No history authorization is inferred. A clean transfer still needs the owner's history choice.
- **Performance.** No product component, API, invitation, default, design or writer changed. AR-101 needs the whole product run; the earlier gallery retry alone is not a receipt.

### Changes and reproducibility

- `a08ac6e`: English checks, inventory tests and owner records. `f02f6bb`: flag review and matrix instructions. `becbd9e`: ordered release receipts. `aa12497`: recovery checks and tests, plus the test-only DOM parser. `e8223dc`: LK-41 guard and tests.
- `CI_WITHOUT_RESEARCH=1`, `CI_TREE=7276835889ee309a945da02b932f76ffe1386c97`, `WORK=/vercel/share/work/ci69-product`, `CI_DB=invitesion_ci_s69_product`, `APP_PORT=3188`. Chrome for Testing 160.0.8195.19 and Lighthouse 12.8.2 in their own temporary install. No `CI_ONLY` or preview override. A fresh machine had no older log files. The session 68 failure remains in the verification register.
- The measurement build's 2,162 tracked regular files outside the optional archive all matched their Git blob IDs, accounting for the temporary proxy filename. The guard, fixtures and byte checks ran without changes to the budgets. **Full receipt: `product-gates` PASS 19/19, 707 s, exit 0.** All four weight checks, design 198/198, cover fold 90/90, both contrast sets 9/9 and 6/6, cover and music 69/69 and gallery 253/253. Counted all 24 axe checks in the report. The retained log at `ci69-product/logs/ci-product-gates.log` passed `verifyReceipt` using the measured definition. It was refused for tree `390f5e7` as expected. The session 68 failed job is a different run.

### Verification and delivery checklist
- [x] Record Q-O30, reconcile the B.17 exit and verify the retained entries and rejection rules. `pnpm exec tsx --test tests/english-only.test.ts`: 8/8, then 9/9 after `feadcd3`. `scripts/english-only-baseline.json` remains byte-identical to the merge.
- [x] Run the whole AR-101 job on a committed input with the real browser tools. The old job and early gallery retry were not reused.
- [x] Run the stronger link checks from the measurement copy with the verifier at `feadcd3`. Product code is identical on the two trees. The local 0031 restore matched 36 tables, 177 rows, 30 sequence states and 20 uploads. Backup 90 ms, restore 192 ms, upgrade 1,524 ms. The second migration left 37 tables, 181 rows, 31 sequences. Each profile setting verified 30 issued links, 10 missing links and 10 public file responses. The background output reached payment exit 0 but ended before the view result. A fresh non-HTTP exercise with a retained log (`ci69-restore.log`) confirmed both payment and view deduplication exited 0. That second backup, restore and migration took 135, 297 and 2,529 ms respectively. The database listing confirmed no disposable restore databases remained.
- [x] `CI_TREE=390f5e79d96c041d66be62f1190232c669ae0adb CI_WITHOUT_RESEARCH=1`, `bash scripts/ci/local.sh database` with a fresh `invitesion_ci_s69_database` scratch database and separate copy, PASS 16/16 in 58 s, exit 0. The 2,162 regular inputs matched. The updated comparator accepted `ci69-database/logs/ci-database.log` and rejected it with the view check removed in memory. No application migration was added.
- [x] The dated index now links sessions 58 through 69 exactly once in order. `AGENTS.md` rule 7 reflects the owner's decision, not the old baseline reduction procedure. Seven project pin and commit guide assertions passed.
- [x] Application job: **8/8 PASS, 446 s, exit 0**, `bash scripts/ci/local.sh app` with `CI_WITHOUT_RESEARCH=1` and pinned `CI_TREE`. Production build with proxy, refusal without storage and discovery sweep all passed. The five counted classes were zero and all word matches were reviewed. The real `ci69-app/logs/ci-app.log` passed the comparator. Moving one suite's summary into the other test step in memory failed, despite identical totals. Started at 14:59:35 UTC, full input `feadcd3` / `390f5e79d96c041d66be62f1190232c669ae0adb`. All 2,162 regular files in the archive-free copy matched, with the proxy in place. This run includes the expanded tests for which the last transcript lacked an exit. Typecheck passed in 36 s. Normal clock: 1,554 passed in the 136 s step. Skewed clock: 1,554 passed in the 122 s step. Compared the ordered list of successful test names, dropping only runner timing suffixes: 1,554/1,554 identical. Both manifest checks passed.
- [x] Review the changes in `9399a19`, `da30b35`, `1aad2cf`, `2a6183d` and `4de6fd6`. The corrections in AR-102–106 are for a different session to review.
- [x] Restore the default fixture preview after both heavy jobs ended. `/`, `/templates`, `/pricing` and `/rsvp` each returned HTTP 200. The browser at `http://localhost:3000/` showed the Invitesion title, the heading “Invitations with a sense of occasion.” and the link to browse 53 designs. Following Templates in the navigation reached “Every design, in one place” with no browser error. The preview environment remains ignored.
- [x] The offline research job (`bash scripts/ci/local.sh research`) on `0532ea8` / `c671635` passed all 11 steps in 9 s, exit 0, including the archive guard. Live links had zero unresolved references. The path check found all eight rules active. The ten commits through `0532ea8` had good local signatures. Confirm the final records commit separately at transfer.

### Receipt identities

The retained logs live in disposable job directories, not in source control. These SHA-256 values identify the original, unedited receipts if the directory survives. They neither replace the logs nor establish release approval.

| Job | Source tree | SHA-256 of job log |
|---|---|---|
| `product-gates` | `7276835` | `b5fd199a5006aedad9ea6000a21fe629901c6aadcde21ebbd9f64001b6f36f41` |
| `app` | `390f5e7` | `327d9b98986f07bf45c069377cc443672bc6a08146cea9a5abc81760a260a179` |
| `database` | `390f5e7` | `82d0ee3edee04c31f91c9017f2afc5996c35e93320856dcb3112e18c37c80344` |

## Next eligible work and holds

Start with `docs/build/progress.md` §4. A different session reviews AR-102–106, including the incomplete-copy protection in `feadcd3`. The original reviews, the translations and the full AR-101 browser run are complete. Look for a new owner answer before making any other decision. No change to the accepted RSVP writer window or the deferred items in AR-88. The test-only DOM parser is not part of the invitation runtime.

No release decision was made. F.5 has 30 pending settings. C0–C7 need the owner's server and cutover decisions; D is held pending the provider and the owner. E.7 and F.4 need real sign-up on staging. The owner supplies real designs, licenses and prices. Legal and privacy decisions, staging rollback, off-host custody and operator drills remain external. LK-41 is still an owner history choice. The F.10 runbook still has 11 unchecked items; the P1 index lists 14 distinct external findings, some sharing gates. F.10 needs all four receipts on one candidate plus all staging and provider evidence. Different source trees do not combine. The engine did not change: the 23/23 Rust receipt from session 68 remains on `e000552`, not the current tree. No push, bundle, artifact, live payment, deployment or history rewrite.

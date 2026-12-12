<!-- SUMMARY (first 7 lines — greppable) -->
# Worklog — 2026-12-12 — Session 72, configuration review
> WHAT: Complete interrupted application verification and independently review the session 71 changes.
> STATUS: IN PROGRESS
> OWNER: Session 72
> DEPS: ../build/progress.md, ../build/verification-register.md, ../systems/template-catalog.md
> GREP: worklog, AR-110, AR-111, AR-112, ADR-O49, theme adapter
> UPDATED: 2026-12-12 UTC

## Session goal
Finish the unfinished verification, check the three evidence controls and the dynamic package and editor boundaries. Keep the owner’s artwork, commercial decisions and production rollout separate.

## Phase and task
F.5, F.10, F.14 evidence only; §10 template contract, ADR-O48/49. No new release decisions.

## Plan
1. Compare develop with the prior transfer. Recover missing evidence without promoting an incomplete run.
2. Check the decision, clock and guest-form rules. Follow the owner configuration from registration to preview and back, plus both directions of the customer switch.
3. Prove corrections with focused checks and the applicable jobs; restore the preview and transfer the exact tree.

## Progress log
- [x] 17:09 UTC: fresh scaffold, no Git history or prior work directory. Fetched GitHub `develop` into the workspace. After moving only ten untracked starter leftovers out of the checkout: `git rev-parse --abbrev-ref HEAD` → `develop`; `git rev-parse HEAD 'HEAD^{tree}'` → `45daa714a4c84493553386a7973218549e8b564e` / `39f60ba8af0aa5f8a140e7b27a4c3c7fc31bbc13`; `git status --short` empty. The reflog contains the fetch checkout, not a newer branch. The merge has the tree of `ec8d516` and differs from `e099628` only in docs and `AGENTS.md`. Project ignore rules unchanged since `babaf19`. Restored identity with the repository helper.
- [x] Compared all 30,985 words of the pasted handoff with the repository text. Three captured sessions, two owner messages. The later message requests configuration, not new artwork. The last captured reply, §2 of the ledger and the verification register agree: the corrected full application verdict was missing. No retained session 71 log on this machine.
- [x] Read `fb2ff7f`, the three scripts and the adjacent cases. The unmodified F.5/F.10/F.13–14 tests passed 16/16. `a16f277` / `0023b445b183bff87352067d9622edc884c50798` fixes AR-113 after reproducing an approval credited from discarded notes. 7/7 F.5 tests. The live matrix still blocks with 32 flags, 30 decisions pending and zero discrepancies. No defaults or approvals changed.
- [x] Read the projection and reverse mapping, `e099628` and both customer entry points. Initial theme, B.3, B.10 and B-036 tests 35/35. The four source assertions check actual presentation, not removal of design locks or versioning. The database and both-writer receipts in session 71 are separate, not a full Rust job.
- [x] AR-114: reproduced a code permutation accepted in isolation and an unused active entry retired without notice. New register and existing adapter checks passed 8/8, including explicit retirement and preservation of a withdrawn mapping. The sample CLI comparison passed with a separate copy of the original register; pointing both inputs at the same file was refused. This is not a commercial baseline.
- [x] AR-114 commit `2a0d038` / `2dbde67aee5455b484020f8c598df5c876bc68a3`. AR-115 `2b937a3` / `ff8d69551d1ab4bbb8f0b1f2d56c7a49b6a61256` pins the ten existing files. A disposable copy without the preview directory passed the old checker and failed the new one. No media, ID or existing field changed. One negative test initially passed the same object’s PNG as its preview; that reached the earlier digest refusal, so the format test now uses a different PNG. Derivative controls 3/3, mood and B.10 14/14, including real handler and action calls in three environments and a substituted master. `pnpm harness moods` checked all ten previews and masters with ffprobe for both video pairs.
- [x] AR-116: on `39f60ba`, 1/85 client scripts (`33pft677-rcrf.js`) embedded 64 numeric ID and slug pairs despite the correct page projections. The five interactive scenes import `WORLD_DNA`; that module had runtime catalog imports. After separation on `66d24f1`, the comparison found zero pairs in 84 scripts. Aggregate emitted JS was 3,046,650 vs 3,014,217 bytes. This is the set of all compiled scripts, not the transfer size of any one page.
- [x] Verified the complete `app` and `database` checks on `66d24f1`. Compared the two clock sequences with each other and their test inventory against the owner merge: nine additional names, zero removed.
- [ ] Finish the focused production measurement, synthetic restore and development preview handoff.

## Files changed
- Approval table scope: `scripts/verify-launch-flags.ts`, `tests/f5-launch-flags.test.ts`, `docs/build/production-runbook.md`.
- Register and derivative contracts: `lib/invitation/{asset-mood,asset-bank,mood-catalog,theme-adapter}.ts`, `tools/template-harness/{cli,gates,mood-files,mood-library}.ts`, the study's `bank.json` (ten hashes only), `app/theme-studio/[asset]/route.ts`, `tests/{theme-register,theme-derivatives,mood-assets}.test.ts`.
- Browser boundary: `lib/catalog/dna.ts`, `lib/catalog/occasion-index.ts`, three server callers, `scripts/ci/app.sh`, `scripts/ci/check-client-catalog.ts`, `tests/{category-dna,theme-client-output}.test.ts`.
- Current build guide and handoff, template catalog system notes and the link from the interrupted worksheet.

## Tests run
- Product jobs use `CI_TREE=<full tree> CI_WITHOUT_RESEARCH=1 WORK=<isolated work directory> bash scripts/ci/local.sh <job>`. No filter unless explicitly stated. Job logs are not committed. The measurements and limitations below survive a new sandbox.
- `45daa71` / `39f60ba8af0aa5f8a140e7b27a4c3c7fc31bbc13`: `app` (`s72-merged`) 8/8 in 547 s, exit 0. Each ordered list of 1,568 passing names joined by LF without a trailing LF hashed to `3d8dc8c223bdcbf35fa8466bd720954e529ff8e179f1fcf5b7a01c9510064784` (SHA-256). `verifyReceipt` used the merge's own job definition. AR-116’s new check separately refused the actual old output. The old job never ran that check.
- `9824052` / `66d24f1d6d8739d99e1a7398d93c9b04d2fd0412`: 41/41 focused checks (client output, category DNA, B.7, B.9, F.10 and catalog admin). Compared 2,213 ordinary source files per application and database copy with the Git blobs on this tree: no differences.
- On `66d24f1`, `app` (`s72-final`) passed 8/8 in 507 s, exit 0. Typecheck 41 s, ordinary tests 152 s and skewed tests 130 s, family and catalog checks 1 s each, production build with the client script guard 82 s, storage refusal 1 s, full discovery sweep 93 s. Receipt checked. Both lists of 1,577 unique names had SHA-256 `eeea1bc450ec8c12fa657f1c5a9847231ad264bdb51cec0e7b15d7bacbd19e78` with the convention above.
- On `66d24f1`, `database` (`s72-database`, `CI_DB=invitesion_ci_s72_database`, PostgreSQL 16.16) passed all 16 steps in 60 s, exit 0. `verifyReceipt` accepted the real log, refused both cross-tree substitutions and rejected replacing the second successful name on both clocks of the merged app log with the first name. Original receipts unchanged.
- In-memory editor walk on this code: project the saved choice to JSON, use `editorThemePatch`, apply strict validation and `prepareConfigWrite`, then `contentDecision` and project again. All 64 designs and one missing prior design retained their palette on unchanged edits. Across 375 offered switches, the stored cover remained intact. Standard allowed 152 and refused 223; Premium allowed 375. All 375 stale versions conflicted. This checks the TypeScript rules, not 375 database writes or a new Rust run.
- Existing three harness samples passed 16/16 gates apiece. In a disposable negative control only, a copy of the basic harness manifest with the study's declarations passed the technical file gate, not the overall package: its 357.7 KiB premium background exceeds the 200 KiB Basic image budget. Substituting a master for the premium video preview then failed **both** file checks. No sample template, artwork, license or budget was changed and no package was enrolled.
- Historical compatibility compared across real checkpoints: session 70's bank at `babaf19`, session 71's adapter from the `39f60ba` copy, and the new code. All 32 session 70 placement combinations upgraded to the corresponding session 71 public selection. Opening those selections on the new code recovered identical placements. The public model was unchanged.
- Verified both WebM previews with the alternative Lottie-source descriptor in memory. All six wrong-rate, wrong-duration and wrong-size cases failed. Reversing the layer order changed stacking without changing selection identities. No Lottie file was authored, executed or approved.
- `66d24f1`: `product-gates` (`s72-measure`, `CI_ONLY='migrate|seed|fixture|build|serve|wrong links|site bytes: home'`) PARTIAL, 100 s, exit 0; 10 selected steps. All 2,213 file blobs matched, counting `proxy.ts` at the measurement job's temporary path. Chrome for Testing 160.0.8195.19, 360 × 800 mobile, empty cache. Site home passed 1,478.5 KiB decoded / 1,536 and 697.3 KiB transfer / 736. Wrong links and gift privacy checks passed. This job runs without the proxy: the signed-out checks require refusal and do not prove an authenticated journey. No claim for the other nine browser steps.
- Current working documents with code `9824052`: `WORK=/vercel/share/work/s72-handoff bash scripts/ci/local.sh research` 11/11, exit 0 in 20 s, including live links, the transfer guard and the unchanged historical references. This optional job reads the working tree, not a pinned product export. The reviewed historical English inventory and archive remain intact.

## Blockers and notes
No deployment, writer cutover, real data, mock enrollment, provider actions, additional artwork or commercial authorization. No push or bundle. The application and database checks do not establish F.10. No Rust, writer, redirect, guest copy, database schema, price or public URL change. Do not combine session 71’s targeted Rust result or an older product run with this tree.

## Next action for the next engineer
1. Compare `develop`, the reflog, the most recent worksheet and the final tree in the owner's conversation. Avoid replacing newer work. Restore the local commit identity after any checkout recovery.
2. Review only AR-113–116: the single F.5 decision table, active snapshot and `--previous` comparison, file pinning from the two preflights to the GET handler, and the compiled client regression check. The author of those changes has not signed them off independently.
3. The next real design needs owner-supplied, licensed masters, reduced files, approved code assignments and prices. Check the full package and its register separately. No other fixture is requested. Keep live asset sales, saved customer selections and clean delivery closed.
4. E.7/F.4 need real Clerk journeys in staging. C0–C7 need the host and cutover choices (Q-O15/17/26). D waits for the owner and Mayar (Q-O14/20). F.1, F.2 and F.5 need legal, retention and 30 launch decisions. Preserve Q-O29 and the separate repository transfer decision. [Release order and dependencies](../build/README.md#what-still-prevents-launch) still apply.

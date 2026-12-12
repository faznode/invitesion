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
- [ ] Check emitted production scripts after separating scene palettes from catalog discovery (AR-116). On `39f60ba`, 1/85 client scripts (`33pft677-rcrf.js`) embedded 64 numeric ID and slug pairs despite the correct page projections. The five interactive scenes import `WORLD_DNA`; that module had runtime catalog imports.
- [ ] Complete the unfiltered check on the merge and verify the resulting code.

## Blockers and notes
No deployment, writer cutover, real data, mock enrollment, provider actions, additional artwork or commercial authorization. No push or bundle.

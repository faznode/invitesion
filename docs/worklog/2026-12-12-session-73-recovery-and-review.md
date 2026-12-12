<!-- SUMMARY (first 7 lines — greppable) -->
# Worklog — 2026-12-12 — Session 73, recovery and review
> WHAT: Finish the session 72 transfer, confirm the isolated rehearsal, review AR-113–116 independently.
> STATUS: DONE. Session 74 confirmed the last interaction reports on `66d24f1`: contrast 9/9 and 6/6, cover and music 69/69 and gallery 253/253. Filtered measurements only. See `../build/verification-register.md` §2.
> OWNER: Session 73
> DEPS: ../build/progress.md, ../build/verification-register.md, ../systems/template-catalog.md
> GREP: worklog, recovery, approval register, compiled scripts, derivatives, ADR-O49
> UPDATED: 2026-12-12 UTC

## Session goal
Recover the latest implementation without replacing it with the older integration branch. Close only the checks with actual evidence.

## Phase and task
F.5, F.8, F.10, F.13–14 local evidence and ADR-O49; no new owner decisions.

## Plan
1. Match the prior trees and finish the two outstanding handoff checks.
2. Review the owner decision table, proposed and prior register, derivative checks and browser output separately.
3. Run the applicable jobs on the corrected input and leave the preview running.

## Progress log
- [x] The new Git repository contained only `c8decc1` on `master`. The fetched GitHub `develop` still pointed to `45daa71` / `39f60ba`. The platform had replaced `.gitignore`. With the upstream ignore file, all non-documentation inputs matched the retained application copy. Reconstructed exactly `66d24f1d6d8739d99e1a7398d93c9b04d2fd0412` using its 15 document versions. New signed local commits `d6cd199` (that tree) and `6b54493` (all later documentation, `b6cc7623d03f43137ba60d9410852e55fce92e63`) on `develop`. Only the ignore file changed relative to the platform snapshot. Original snapshot retained on `master`.
- [x] Reconstructed the tree `f89dada11d4b1a70c877de3f534420b8a337fc7e` of the reported `fb30f72` in a temporary index. `git diff --stat f89dada 6b54493` shows two added lines: the site measurement in the worksheet and the verification register. This recovers the files, not the old commit objects.
- [x] Original task output stopped after the payment validator. Confirmed all 2,213 regular source blobs of `s72-measure/ci-app` against `d6cd199`, then ran `pnpm exec tsx "$SOURCE/scripts/verify-existing-data.ts" --local-fixtures --http` from that directory. Both modes passed 30 issued, 10 missing and 10 media checks. Both validators exited 0. The database count chained with `&&` returned 0, confirming successful script exit and cleanup even though the background status label lagged. No staging claim.
- [x] Confirmed the working development preview at `localhost:3000/theme-studio` in dark mode at 912 × 745. The premium background selected, the reset control enabled, pause changed the button to “Play motion” (not “Resume motion” as initially expected). Nine public-code resources returned 200 and the active stills had nonzero widths.
- [x] Reviewed AR-113–116. The original five test files passed 22/22. Additional controls accepted an invisible or indented launch table, a hard link as an independent baseline, a header-only preview and separated ID and slug fields. The first four expanded test files failed 4 of 17 cases before correction. A retained app log also passed with its script-proof line deleted.
- [x] `5c5d755` requires visible plain tables (AR-117). `90b310f` checks file identity and duplicate keys, including escaped key spellings (AR-118). `dfaa443` checks WebP structure and decoded WebP/WebM output in the harness (AR-119). `d8aa2a6` detects nonadjacent properties on one object and requires the script result within the correct job step (AR-120). The two original app receipts still pass against their own definitions. The old production chunk `33pft677-rcrf.js` is rejected, and all 84 scripts in the corrected output pass.
- [x] Both test clocks on `83824b39e643efda9d4bb708b1ed4971fc294750` passed 1,581/1,581. Compared the first clock inventory against session 72: four new test names, zero missing.
- [x] Unfiltered `app` passed 8/8 in 542 s, exit 0. Typecheck 56 s, unit clocks 157 s and 131 s, family and catalog manifests 2 s each, production build 86 s including the 84-script gate, storage refusal 1 s and leak sweep 101 s. Five counted classes zero. The receipt was checked before measuring the retained copy. Both lists of passing names joined by LF without a trailing newline had SHA-256 `93d49c7def8f12e7d19d1cbfe05b7c0efe10d81ddee3f8d815a5748e4ae2b57f`.
- [x] `6375b44` reconciled the owner workflow, `b525d9b` saved the completed application result and `2092358` recorded the layout checks. The retained `s72-measure` build is a separate input on `66d24f1`; it has 65 seeded review invitations and its own proxy-free production output. Nothing in the served application, template catalog, service, product gate definitions or their measurement scripts changed between these two code trees.

## Files changed
- F.5: `scripts/verify-launch-flags.ts` and `tests/f5-launch-flags.test.ts`.
- Library and preview preflight: `tools/template-harness/mood-library.ts`, `mood-files.ts`, `tests/theme-register.test.ts` and `tests/theme-derivatives.test.ts`.
- Compiled script and receipt checks: `scripts/ci/check-client-catalog.ts`, `verify-receipts.ts`, `tests/theme-client-output.test.ts` and `tests/f10-receipts.test.ts`.
- Review records in `docs/build/`, `docs/systems/template-catalog.md`, the index and both session worksheets. No app component, fixture data or design changed relative to session 72.

## Tests run
- `pnpm exec tsx --test` in focused groups: flags, register and adapter 17/17; derivative, media and B.10 17/17, followed by 4/4 derivatives after adding the frame-count case; client output and F.10 7/7. The full-source `pnpm typecheck` passed. `pnpm exec tsx scripts/verify-launch-flags.ts` returned the expected exit 1: BLOCKED, 32 rows, 30 pending, 0 discrepancies. No defaults changed. Two in-memory fully decided matrices matched; flipping each of 32 effective settings individually produced the expected 64 discrepancies across those two controls. Rechecked the updated live overview against all eight F.5 tests.
- `pnpm harness moods` with `--previous` pointing at the independent retained study register: all ten masters and renditions passed, review only. Each real reduced clip passed under WebM and Lottie-source metadata; all four repinned half-length copies failed. A six-second 24 fps partial preview still advertised six seconds but decoded 67 instead of 144 frames.
- Full-manifest control under `/tmp` only, using the unmodified study files and sample Basic manifest structure. The file gate and whole-library check accepted the ten pairs. Both refused a 30-byte canvas and a half-length WebM even when the copied metadata was updated to match the damaged bytes. The full Basic template still failed the unchanged budget gate: 357.7 KiB premium background exceeds 200 KiB and motion level 2 exceeds 1. Nothing was enrolled.
- Reversing register order retained the public model. All 45 distinct pairs of swapped public codes were refused, as were ten deletions, reactivations and attempts to use withdrawn rows. Direct calls to the real studio handler in three environments: all 10 development responses matched preview hash, length and MIME type, not the master. All 20 public-code requests outside development and 30 private-ID requests returned 404.
- In-memory coverage of all 64 designs: 448 correctly refused literal ID/slug pairs (seven representations each) and 320 accepted public, unpaired or unrelated controls. No guest page or catalog record changed. Repeated the temporary-index procedure on the original sandbox snapshot, changing only `.gitignore` in that index; its tree exactly matched `6b54493`.
- Product commands: `CI_TREE=83824b39e643efda9d4bb708b1ed4971fc294750 CI_WITHOUT_RESEARCH=1 WORK=<isolated directory> bash scripts/ci/local.sh <job>`. Confirmed 2,214 regular source blobs in each of `s73-app` and `s73-db`, zero differences. `database` (`invitesion_ci_s73_checks`) passed 16/16 in 54 s, exit 0, receipt verified. See [verification register](../build/verification-register.md#2-checks-since-2026-12-05-newest-first).

### Remaining browser coverage on `66d24f1`
- Used the retained disposable `s72-measure/ci-app` production build after checking its original sources. Ran `bash scripts/ci/product-gates.sh` there with `CI=true`, port 3100, scratch `invitesion_ci_s72_measure`, the same Chrome and Lighthouse tools, no preview override. Did not rebuild, migrate, reseed, edit the harness or change the budgets. The scripts and application routes match the later implementation; the measured build remains session 72's, not a new production job on `83824b3`.
- `CI_ONLY='^serve on|^product bytes|^design acceptance|^cover fold'`: three weight reports with five layouts each all passed. Maximum decoded page 701.2 KiB, maximum served 240.7 KiB, shared shell 627 KiB decoded. Independently read the JSON: design checks 198/198 on 33 unique pages; 90 distinct page/guest/viewport tuples passed at 360 × 800, 412 × 915 and 1280 × 800. No failed or incomplete cases.

- Interaction group: `CI_ONLY='^serve on|^rendered contrast|^cover gate|^gallery:'`, only after the layout group exited its server. The temporary logs are `s72-measure/logs/s73-layout.log` and `s72-measure/logs/s73-interactions.log`. Never combine them or the pre-existing filtered homepage run into an F.10 receipt.

### Retained log fingerprints
These are SHA-256 digests of local logs, not signatures or release receipts. No raw logs committed.

| Job | Input | SHA-256 |
|---|---|---|
| Application | `83824b3` | `8e3485843b58728adfbd4176344a6ec3ae696b586b271a90e2e07b34034b23b2` |
| Database | `83824b3` | `93a6b9ff74b4a0c4efdea0394a1a8bbcd8c6484b334a87372aca21aab8a69760` |
| Research | Working records, before the owner grouping | `24efe2d1d0b609de1184f143de5bd7f339ca49327f19a92bb64368a1f7932c8e` |

## Blockers and notes
The local exercise uses no user data. No launch, push, bundle, deployment or provider approval. No Rust, route, message, writer or production setting changed. The `research` working-directory job passed 11/11 in 13 s and the live path guard verified eight rules. The owner review is grouped by workflow in `open-questions.md` without approving any settings. Compared every listed key to the pending set from `reviewLaunchFlags`: seven group counts match, all 30 choices occur once, neither decided flag is included. The actual candidate still needs its own four full jobs, real staging journeys, licensed materials and a named go/no-go decision.

## Next action for the next engineer
Compare the latest owner-reported tree with the actual checkout first. Use [the current recovery procedure](../build/engineer-handoff-prompt.md#8-resume-after-a-sandbox-reset) if Git metadata was replaced. Independently review only AR-117–120 against their controls and the [live queue](../build/progress.md#4-next-eligible-steps-in-order). Do not reopen B.17, AR-101, AR-113–116 or the missing session 72 process. No local work here signs off a release.

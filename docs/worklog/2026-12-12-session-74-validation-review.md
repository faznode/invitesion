<!-- SUMMARY (first 7 lines — greppable) -->
# Worklog — 2026-12-12 — Session 74, validation review
> WHAT: Reconcile session 73's last browser evidence and independently review AR-117–120.
> STATUS: DONE. AR-117–120 independently reviewed. Five follow-up corrections, including the stale creation verification. Local work only.
> OWNER: Session 74
> DEPS: ../build/progress.md, ../build/verification-register.md, ../systems/template-catalog.md
> GREP: worklog, launch matrix, register comparison, media, compiled scripts, interaction reports
> UPDATED: 2026-12-12 UTC

## Session goal
Complete the open verification work without reopening decided policy or promoting any study into the catalog.

## Phase and task
F.5, ADR-O49, F.10. Local evidence only.

## Plan
1. Check prior reports against their retained inputs and the running preview.
2. Review the four session 73 changes against the documented contracts and actual callers. Reproduce any discrepancy with a test before fixing it.
3. Check the committed input and leave a precise resume point, including the limits of each check.

## Progress log
- [x] At 18:10 UTC local `develop` was clean at `e7d7f99` / `f204a147a2da449d230f21e4be956d2938e043ae`. GitHub `develop` is still its ancestor `45daa71`. No named remote in this checkout; checked the documented repository directly. The last four commits affect documents only. The path guard passed and all eleven local signatures checked out. No restore needed.
- [x] On the retained `66d24f1` build, checked all 15 mobile Lighthouse reports against the two summary files (9 + 6), including the measured URL and contrast score. Checked 69 cover and music assertions and 253 gallery assertions and the distinct page counts in the two interaction reports. Closed the session 73 worksheet. The three filtered runs remain separate. No rerun was needed.
- [x] Review of `5c5d755`, `90b310f`, `dfaa443`, `d8aa2a6`: 22/22 baseline checks passed. Five added regressions failed before correction: escaped status delimiter and plain-ID conflict; duplicate fields in package data; repinned image headers; missing decoded master check; grouped or escaped literals. Preserved the production receipt format.
- [x] Application and database passed. `3769416` preserved those records. Engine job `s74-rust` on `c03c126` failed step 16 in 406 s, exit 1. The creation verifier still sent the previous numeric picker field, so the named-design category refusal was never exercised. Two failures in 62 checks, wizard on and off. Log SHA-256 `103b038565a8a28defdff86f1c64f7d88af8d15a756f5fdacfe52ed81940c77b`. The receipt checker correctly refused that log.
- [x] `144b18d` retains the previous numeric submission as a separate negative control alongside duplicate names. Targeted B.11 and B-037 unit files: 13/13. `pnpm typecheck` passed. The corrected job ran the same 175 distinct Rust source/test pairs. `d36b5e4` preserved the failure and corrected scenario.
- [x] `1066b53` passed all 64 creation checks, including the four explicit picker results, and all 125 content checks. After restarting the development preview, `/`, `/templates`, `/pricing`, `/rsvp` and `/theme-studio` each returned 200 with a main element.

## Review of session 73
**CHANGES NEEDED on the previous implementation, not a release block added to the product.** The examples in AR-117–120 remain covered. The full engine job also identified a stale wizard assertion outside those four checks. Review the five changes below in another session, not as a continuation of this verdict.

| Lens | Evidence and assessment |
|---|---|
| Maintainability | Minor, AR-122: one original-key check was isolated to register parsing. Reuse it for the full manifest and bank rather than writing another parser. |
| Code quality | Major for preflight, AR-123: the scanner decoded the derivative but read only the original image header. A valid preview could accompany a broken original. |
| Privacy | Major for the build check, AR-124: semantically identical literal catalog records could be missed. This is a test limitation. The 84 retained production scripts did not contain a matching record. |
| Performance | Raster decoding runs only in the offline check. No new runtime import, delivery subprocess, request or application dependency. |
| Evidence quality | Major for preflight, AR-121: a Markdown delimiter could be part of the preceding field, and a second owner row in older notation could be ignored. Do not infer consent from a default. |
| Domain | No changes to prices, paid access, tiers, invitation content, registered codes, flags or owner decisions. A successful bank comparison is not an approval of rights. |

## Files changed
- `c9c8632` — `scripts/verify-launch-flags.ts` and `tests/f5-launch-flags.test.ts`.
- `ceeefa3` — `tools/template-harness/package-json.ts`, `gates.ts`, `mood-library.ts` and `tests/theme-register.test.ts`.
- `ea7ccd3` — `tools/template-harness/mood-files.ts` and `tests/theme-derivatives.test.ts`.
- `d7c9114` — `scripts/ci/check-client-catalog.ts` and `tests/theme-client-output.test.ts`; tree `c03c126253a3c839c05f414e76010f5b99871a70`.
- `144b18d` — `scripts/verify-creation-api.ts`, the only non-documentation change after `d7c9114`. Corrected input `1066b53418232912f14d06d07d47692b64c71757` in `s74-corrected` with a new `invitesion_ci_s74_corrected` database and the prior compiler cache. All 2,216 regular source blobs matched.
- Session 73 closure and session 74 worksheet, overview, index, catalog contract, build guide, registers, runbook and handoff records. No generated inputs or raw reports added to the repository.

## Tests run
- Development `/theme-studio`, dark mode at 950 × 776: selected the premium background, all eleven image elements had decoded widths and the video had a 240 px frame, ready state 4. Pause switched the button to Play motion.

### Focused checks on the implementation
- `pnpm exec tsx --test` in three groups: `tests/f5-launch-flags.test.ts` 9/9; `tests/theme-register.test.ts`, `tests/theme-client-output.test.ts` and `tests/f10-receipts.test.ts` 12/12; `tests/theme-derivatives.test.ts`, `tests/mood-assets.test.ts` and `tests/template-harness.test.ts` 23/23. The live wording update also passed all nine decision tests.
- `scripts/verify-launch-flags.ts`: expected BLOCKED, exit 1, 32 rows, 30 pending, zero discrepancies. The seven workflow groups match the pending set exactly. In memory only: two fully decided matrices matched, then changing one setting at a time reported exactly that disagreement in all 64 cases.
- `pnpm harness moods` with the original study and a separate register from the prior app copy passed, 10 choices, review only. Repeated the full-manifest exercise on a temporary copy of the existing Basic sample and the study. On each pass the individual file gate and whole-library check accepted the original ten pairs. The Basic budget still failed: 357.7 KiB premium background against 200 KiB; motion 2 against 1. No changes to those criteria.
- On that copy, adjusted bytes and hashes in the manifest and the candidate register together, omitting the history check for these negative cases so a changed digest alone could not explain a refusal. Two WebP headers, six partial PNGs, six PNGs with unreadable pixel data but intact dimensions and end chunks, and two partial WebM streams failed both paths. Both readers refused 15 duplicate fields with escaped spelling. The original copy passed both file checks again. No study or catalog file changed in the checkout.
- Direct client check: for every catalog entry, five grouped or escaped ID/slug variants rejected and five separate or public controls accepted. The ten permanent references in escaped strings and templates were refused, and their ten public codes accepted, with both hexadecimal and Unicode escapes. Total 360 negative and 340 positive controls. Prior build: all 84 real scripts passed. The session 73 app receipt on `83824b3` passed with the proof in place. Missing proof, five malformed counts and moving it to each of the other seven steps failed.

### Application test inventory
- The primary suite passed 1,586/1,586 in 169 seconds; the skewed suite passed the same 1,586 in 133 seconds. No skipped, failed, cancelled or future cases. Relative to session 73, all 1,581 previous case names remain in order and five were added. The SHA-256 of each ordered name list (LF separator, no trailing newline) is `5e3dc9dca41e313f005d4985da45b4fd9af04ac3e1c547fedaf8372b5347f445`.
- Compared `66d24f1` and `c03c126` over `app`, `lib`, `components`, `services/api`, `templates`, `contracts` and the four product job definitions. No changes. This comparison explains the scope, not a reason to assign a receipt to another tree.

### Local jobs
Pinned input `CI_TREE=c03c126253a3c839c05f414e76010f5b99871a70 CI_WITHOUT_RESEARCH=1 WORK=<separate directory> bash scripts/ci/local.sh <job>`. No filter or preview override. Verified each of the 2,216 regular blobs in the application and database exports against the Git tree. Paths below are disposable, outside the project; only the summaries belong here.

| Job | Evidence | SHA-256 of retained log (not a signature) |
|---|---|---|
| `app` | `s74-app`, unfiltered 8/8 in 542 s, exit 0. Typecheck 46 s, two suites 169 and 133 s, manifests 3 and 1 s, production build 83 s, storage refusal 1 s, discovery sweep 100 s. Verified receipt and 84-script count against disk. | `b6225d487543ad0a2b90b2c251cd32ba2b54108463d579d626403b79e3e97048` |
| `database` | `s74-db`, PostgreSQL fixture `invitesion_ci_s74_checks`, 16/16, 81 s, exit 0. Payment and view dedupe included; receipt verified. | `cd40ba0a84576a97da5232d7e21fe064a6d96a42026225df38e5bfe5ce8bc41f` |

**Corrected input `1066b53`, not the two jobs above:** the complete `rust` job passed 23/23 in 216 seconds, exit 0, including 98 profile checks through both writers. The receipt matched its definition and removing each step individually caused rejection in all 23 cases. SHA-256 `28a932dc9982223b5a25e5bd6e6074a47b09c6ebf76c69e8ecca935af0687d31`.

- The separate live `research` job on `3769416` / `76e3898` passed 11/11 in 29 s, exit 0. It checked frozen references against their audited revision, current links, reproducible outputs, the commit guard and the archive test sets. Log SHA-256 `cfa05e87cf16a86814e3fa23a33f5d27eb657c28ab2e52bda17119e30f15df0e`. It is not one of the four F.10 jobs.
- All 175 Rust tests passed across 32 summaries including empty targets. The two tests named `the_shared_vectors_hold_in_rust` belong to different executables: `invitation_purge` and `media_variants`. No skipped, ignored or filtered tests. All 106 generated contract and SQL metadata files matched the application input after the engine contract check.
- The build output had 84 nonempty JavaScript files under `.next/static/chunks`, exactly the printed count. This is not an assertion of identical builds: 72 of the 84 files had matching SHA-256 digests in the previous output. Discovery sweep: all five counted classes zero; other word matches on the reviewed list. Removing each result in turn invalidated the relevant receipt in all 24 cases across the app and database logs.
- Engine job: the earlier session 71 writer exercise was filtered. To check the full chain on the current input, installed the pinned Rust 1.100.1 toolchain outside the checkout, including Clippy and rustfmt, and confirmed the local locked dependency metadata. `WORK=/vercel/share/work/s74-rust`, `CI_DB=invitesion_ci_s74_engine`, `CARGO_PROFILE_DEV_DEBUG=0`, `CARGO_PROFILE_TEST_DEBUG=0`, `CARGO_BUILD_JOBS=2`. All 2,216 engine export blobs matched. The preview remained stopped during the heavy jobs.

- `verify-content-api` passed all 125 checks. Confirmed the actual results for both writers: the standard catalog switch preserves purchased design and content, the excluded choice writes nothing, a Standard invitation cannot take the premium upgrade, and a paid theme switch still enforces its own palette.

## Blockers and notes
Owner settings, rights review, deployment prerequisites, provider access and real staging remain separate. No push, bundle, live data or flag changes. No new `product-gates` receipt on `c03c126`: the recovered browser assertions are from the earlier `66d24f1` build. A full run on the real release candidate is still required. Do not combine the reports into F.10.

## Next action for the next engineer
Start with [the live queue](../build/progress.md#4-next-eligible-steps-in-order) and [verification register](../build/verification-register.md#2-checks-since-2026-12-05-newest-first). Preserve `144b18d` and all record commits. AR-117–120 and session 73's browser transfer are finished. Independently review only AR-121–125. For the picker, compare the actual hidden name field in `app/(customer)/dashboard/templates/page.tsx`, `actions.ts` and `scripts/verify-creation-api.ts`; do not change the application to accept an ID. If the five controls hold, close the review. Release still depends on the owner, staging, the provider and complete same-tree evidence.

<!-- SUMMARY (first 7 lines — greppable) -->
# Worklog — 2026-12-12 — Session 75, independent validation review
> WHAT: Check the session 74 transfer and the five corrections AR-121–125 against their stated behavior.
> STATUS: DONE. AR-121–125 reviewed; three local preflight fixes need separate review. No release approval.
> OWNER: Session 75
> DEPS: ../build/progress.md, ../build/audit-register.md, ../build/verification-register.md, ../systems/template-catalog.md
> GREP: worklog, owner table, package inputs, master and preview, compiled catalog, picker
> UPDATED: 2026-12-12 UTC

## Session goal
Verify the five controls on the owner's merged files. Do not repeat the completed session 72 restore or the session 73 browser subsets. Keep the actual launch decisions, existing artwork and paid options unchanged.

## Phase and task
Independent review of AR-121–125: F.5, ADR-O49 and the B.11 verification input. This is not a new launch step.

## Plan
1. Compare the merged tree with the reported final session 74 tree and read the current queue and receipts.
2. Check the five corrections, their callers and focused examples. For a confirmed disagreement, capture a failing regression before correcting it. Otherwise close the review.
3. Record checks by input, all remaining dependencies and the next eligible action.

## Progress log
- [x] 20:34 UTC. Stock scaffold, no Git repository or retained work folder. Moved only starter files aside. Fetched `faznode/invitesion` and checked out `develop` tracking `origin/develop`. `git rev-parse --abbrev-ref HEAD`: `develop`; `git rev-parse HEAD 'HEAD^{tree}'`: `8ab6c851ff7f92773794ec2434f25197e45b96d0` / `991d7ea05c03dce84285e43ecffcec3bca9764fc`. `git status --short`: empty. No other local branches or earlier reflog. The tree exactly equals `3cf6384`, including the later documents. No non-document changes since `144b18d`. The handoff path check passed all eight rules.
- [x] 20:35 UTC. Compared the linked handoff text with the repository copy from its heading through §10 (32,123 words match). Reconciled the three captured sessions (18 groups, 411 + 298 + 263 captured detail rows) with the worklogs, later evidence and merge. The text preserves the previous UI's truncation, not raw job logs. Session 73 accounted for the restore; session 74 confirmed the interaction reports. No new owner decisions supplied.
- [x] Reviewed the five changes from session 74. No product change between the `develop` merge and these local checks. Three new regression tests failed on the prior implementations, then passed after the corrections below. AR-122 and AR-125 need no implementation changes.
- [x] `03457cd` is the pinned job input. `3f73a9e` records the application and database results. Checked the fixture picker on that code with both settings. Restored a clean preview with `pnpm run dev` at defaults: the first-run host has no drafts again. `/`, `/templates` and `/pricing` all returned HTTP 200 with a main element and route-specific title.
- [x] `bash scripts/ci/local.sh research` passed 11/11 in 12 s, exit 0, on the working files over `3f73a9e` during the final documentation update. This live archive check is not a pinned product receipt. The live queue now points to the three outstanding independent checks.

## Review verdict
**CHANGES NEEDED** for the original evidence checks only. The three corrections below are not independently approved by this session.

| Lens | Earlier finding | Review and disposition |
|---|---|---|
| Maintainability | AR-122 | PASS. Both gates use the same duplicate-key reader for the full manifest. The bank and both register files also pass through that reader. Decoded keys are scoped to their own object. |
| Quality | AR-123 | Major for preflight: the default decoder accepted a PNG with a damaged checksum. Corrected in AR-127. No change to preview delivery. |
| Privacy | AR-124 | Major for build evidence: escaped and continued literals could be skipped before parsing. Corrected in AR-128. This is not evidence of a private record in the product build. |
| Performance | AR-123–124 | The chunk walk and syntax inspection run offline. No new dependency, application import or request. |
| Evidence | AR-121 | Major for approvals: the Markdown reader and verifier did not always agree where the owner table stopped. Corrected in AR-126. No real approval changed. |
| Domain | AR-125 | PASS on source and fixture evidence. The dashboard form sends one `design` equal to the displayed name. The action checks cardinality and value before lookup and category before wizard or writer. The corrected scenario tests `error=category` for named excluded rows and `error=invalid` for number-only or repeated-field data, with the wizard on and off. Its before/after counts prove no extra invitation or template rows, not a general transaction audit. |

## Files changed
- `deeacf3` (AR-126): launch verifier, F.5 test and runbook.
- `36c6794` (AR-127): shared PNG checksum helper, master inspection, derivative test and contract notes.
- `48161d9` (AR-128): compiled script check, client-output test and catalog notes.
- Review records, worksheet index and owner-table instructions. No changes to the launch matrix, the owner register, the 64 catalog templates, the study or either writer.

## Tests run
- `pnpm exec tsx --test` on the seven original files for F.5, register, client output, derivatives, B.11, B-037 rules and writer: 40/40. All three new regression cases failed on the old logic. After correction: 10/10 flag tests, 37/37 across the register, client output, derivatives, mood assets, template harness and F.10 receipt files.
- AR-126: rendered the actual 49-row owner table with one extra synthetic, contradictory row using GFM (`marked` 16.4.2, outside the checkout). It showed both values. A bare ID also rendered as a row. In memory, both complete matrices matched, 64 single effective-value changes were identified, and 512 conflicting row variants were rejected. The seven question groups list exactly the 30 options still pending. Live `pnpm exec tsx scripts/verify-launch-flags.ts`: expected BLOCKED, exit 1, 32 rows, 30 pending, 0 discrepancies.
- AR-122: 14 decoded-name duplicate/sibling pairs, including escaped names and non-BMP characters. Six duplicate cases across the prior register, candidate and bank refused; ten more in the manifest refused by both preflights before schema acceptance.
- AR-127: strict decoding rejected six repinned PNGs with altered IDAT checksums while the originals decoded. On temporary copies of the Basic sample and the existing study, changed one CRC at a time in **all 22 chunks of the six PNGs**, updating the matching fingerprints in both manifest and candidate register. No prior-register comparison for those cases, to isolate the checksum. Both the files gate and the library rejected every case specifically for the checksum. Both accepted all ten intact pairs again. `pnpm harness moods` with a separate earlier register passed. `pnpm harness check` on the mixed copy passed schema and files and still failed the Basic budgets as expected (357.7 KiB vs 200 KiB, motion 2 vs 1). This is neither a new design nor licensing evidence.
- AR-123 after AR-127: isolated actual decoding from the checksum and size checks. The first proposed WebP negative (zeroed payload) was **not** a broken frame: both ffprobe and libwebp decoded it at 800 × 1,200. Discarded that assumption. Verified ten shortened VP8 payloads with corrected container lengths and both decoders, including all eight reduced WebP files. The original dimensions were still readable. Both harness paths refused all ten after updating the fingerprints and sizes. Both also refused all six PNGs with damaged pixel data and recomputed, correct chunk CRCs. After restoration, all 22 original study files matched the checkout byte for byte. These checks establish readability, not visual quality.
- AR-128: compiled 1,800 synthetic snippets for syntax without executing them. For all 64 templates and ten asset references, rejected 740 same-object pairs or permanent IDs and accepted 1,060 nested, separate or public controls. Included LF, CRLF and both JavaScript Unicode line separators.

## Verification on the committed input
`03457cde3c50c438b6158b2717a60d5184ff3b30` / `7b5bd772152015d1d01b82f1bbd1fbc93690d418`. Separate jobs use `CI_TREE` set to that full tree ID and `CI_WITHOUT_RESEARCH=1` with no filter, preview override or keep-going option. The preview was stopped for the build. The disposable application export matched the pinned Git blobs, including 2,217 regular files and 21 symbolic links. The 763 frozen research entries were absent from the copy as requested.

- Typecheck passed in 38 seconds. The two complete suites passed the same **1,589 distinct tests** in identical order (145 s and 127 s). Ordered name SHA-256, LF between names and no trailing newline: `858a0fa41d4a57a5ae739b2ca6a99dbcc861dd651b03703ac34b674b9cc8ca4e` on each clock. Removing only the three new names gave exactly session 74's ordered digest `5e3dc9dca41e313f005d4985da45b4fd9af04ac3e1c547fedaf8372b5347f445` both times. Both manifest checks passed.
- Production build with proxy: 102 static pages. The checker inspected 84 nonempty emitted scripts, matching the 84 distinct files on disk (3,014,217 bytes). All 84 get a direct text check. On this output, **43** also required syntax inspection, compared with **19** under the old fast filter. The 24 additional parser inputs total 1,534,447 bytes. On in-memory copies of all 24 additional inputs plus the shortest and longest scripts (25 distinct inputs), the checker rejected 50 appended literal pairs or permanent IDs and allowed 50 separate-object or public controls. No build files were changed. This is build-time work only; it adds nothing to browser delivery. The production build completed in 79 s and the start without storage was refused as required.
- `git diff` from `144b18d` to `03457cd`: seven non-document paths, all offline checks or tests. No change to the engine, picker, creation scenario, product contracts, customer-facing code or application dependencies. No full `rust` or `product-gates` result is attributed to this input.

Both complete jobs below used `bash scripts/ci/local.sh` with the job name as its only argument. Their exported files matched the same Git input. Retained log SHA-256 values identify these runs, not signatures or substitutes for the original logs.

| Job | Result | Log SHA-256 |
|---|---|---|
| `app` | PASS, 8/8, exit 0 in 484 s. Discovery sweep 86 s, five counted classes zero and two reviewed word matches. | `bd196bb9c2124361e4e778e658b63723ff50a41f1c70ebf09dea682cb9ee03fa` |
| `database` | PASS, 16/16, exit 0 in 36 s on local PostgreSQL 16.16. Fresh `invitesion_ci_s75_checks`, including the payment and view-deduplication scenarios. | `fa28145f1f6ffc05082c4face936066d75651643ba9e3e238f92056c7688d948` |

`verifyReceipt` accepted both logs, refused a different input tree and rejected all 24 single-step omissions. A missing, zero or duplicated script count also invalidated the application receipt. The application receipt passed before the database job started. No production or external account was used.

## Fixture picker checks (AR-125)
`3f73a9e` / `d3d6ed73c63b282cc37cb4e783b805ffb29c04ba` adds only records to the job input. Use a fresh in-memory preview and the existing new-host choice on `/preview-access`. This is not a Clerk sign-up or a production writer run. The excluded-category scenarios remain in session 74's engine receipt. Here the browser controls use an **active** design so that a mistaken acceptance would be observable.

- With `FLAG_CREATION_WIZARD=on` only in the first server process, a fresh host at 1280 × 633 saw the first-run screen. Following **Choose a theme** gave 53 forms. Each had exactly one `design` field matching its visible name, no `templateId` and an enabled submit button. The sorted names matched the workspace list's 53 active themes in 23 categories. Clicking **Use theme** on Sage Garden opened `/create/sage-garden`, with a preview and **Save as a draft**. Without saving, the host had zero invitations before and after.
- Negative controls used temporary DOM changes to that form, not changes to the application: duplicate the same valid selection, then on a freshly loaded picker emulate the retired number-only field. Each real click gave `error=invalid` and an alert. Checked the local counts after each: zero invitations for this host, still 64 templates. Closed that browser and stopped the flagged server.

- Default server, 390 × 844: same 53 distinct names and fields, no horizontal page overflow. The two malformed controls again showed the alert and `error=invalid` with zero host invitations and 64 templates. A fresh, unmodified Sage Garden form then led to **Edit your invitation**. The initial wait for the theme name on the section list timed out: it appears inside **Theme & cover**, verified after opening that section. A local read confirmed exactly one draft for the host with the chosen theme and matching occasion, still 64 templates. No payment or publication. Stopped the disposable test process after the browser check.
- For both viewport checks, the SHA-256 of sorted names joined by LF without a trailing newline matched `workspaceThemeList`: `3f3cd14cf187a187a7ce21c70eed4b7b2aa80bb694eb346edd1c4421f62ab1a4`.

## Blockers and notes
No real credentials, provider access, deployment, new design, persistent flag changes, blanket staging or history changes. No bundle. The owner still decides the remaining F.5 settings and supplies the licensed materials.

## Next action for the next engineer
Read [the current queue](../build/progress.md#4-next-eligible-steps-in-order). Review only AR-126–128 independently. No more work is due on AR-121–125. Other progress needs explicit owner decisions, licensed designs or staging and provider access. Keep the actual candidate separate from this local proof.

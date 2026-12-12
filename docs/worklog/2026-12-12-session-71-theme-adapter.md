<!-- SUMMARY (first 7 lines — greppable) -->
# Worklog — 2026-12-12 — Session 71, dynamic theme adapter
> WHAT: Independent review of session 70 and an owner package adapter with a public projection.
> STATUS: IN PROGRESS
> OWNER: Session 71
> DEPS: ../build/progress.md, ../build/contracts.md, ../systems/template-catalog.md
> GREP: worklog, AR-107, AR-108, AR-109, public code, theme adapter, motion
> UPDATED: 2026-12-12 UTC

## Session goal
Keep the permanent register and template internals on the server. Prepare future moving designs without manufacturing assets or activating offers.

## Phase and task
F.5, F.10, F.14 evidence review; template contract §10, ADR-O46/48.

## Plan
1. Check the prior fixes and retained logs independently.
2. Adapt scoped configuration to a minimal public model and constrain the return path. Reuse the development fixture only.
3. Verify the package and browser boundaries, record evidence and update the queue.

## Progress log
- [x] At 16:07 UTC the clean platform branch pointed at `ad5e7f3` (session 69 with replaced ignore rules). Reflog retained `babaf19` / `d78ee7b805aa11184d5922362f59a06a2999ba4b`, exactly the last handoff. Switched to a new local branch `session-71-theme-config` from that commit and restored signing identities. No remote configured; the local origin/develop ref is not proof of remote state.
- [x] Reviewed AR-107–109 independently. `4e5328c` app 8/8, database 16/16. Both ordered 1,561-name digests matched the prior worksheet; each name occurs once per clock. F.5 correctly blocked, 32 rows, 30 pending, zero discrepancies.
- [x] Reproduced and fixed AR-110–112: comment-wrapped decision, repeated successful names on both clocks, read-only wishes without a submit. 16/16 targeted tests. Rechecked the real app receipt. Recovery using the retained session 69 disposable guest build (not a session 71 build): both profile modes, 60 issued links, 20 unknown, 20 file responses in total. Local restored payment and view checks exit 0. No real data or writes to a guest page.
- [x] Added scene validation, public display codes, `createThemeAdapter`, version-bound choice files, guarded compatibility action, client-safe projection and decorative motion. The 10 existing review assets are unchanged. All 32 combinations round trip with matching quotes. Focused adapter, mood and B.10 checks 19/19, harness moods PASS, typecheck passed after counting parsed register rows instead of raw JSON.
- [x] Chromium, `/theme-studio` at 1297×802 and 390×844, 2026-12-12: original selection playing, one CSS effect, no private identifiers in the document, all media paths public codes. A paid background and motion gave a 187,000 IDR sample total with a watermark. Pause removed both animations. Download contained only public selections, compatibility check, note and copy. Reopening locked the correct five choices. A modified file was refused without losing the selection. Reduced motion: zero effects, no video request, no horizontal overflow.
- [x] Narrowed public template previews, the workspace chooser, editor props and successful detail and restore responses. Existing public URL slugs stay valid; the public picker uses a unique displayed name. Normal writer validation and entitlements remain authoritative. Updated the writer comparison scenario and customer-facing tests. Targeted tests 51/51 and typecheck passed. The development public preview, fictional dashboard and editor showed no raw template ID in the document. A signed-out workspace request redirected to sign-in.

## Files changed
See the current branch relative to `babaf19`.

## Tests run
Pending.

## Blockers and notes
No change to authorization for sales, owner artwork, staging or deployment.

## Next action for the next engineer
Check §2 of the live ledger if interrupted.

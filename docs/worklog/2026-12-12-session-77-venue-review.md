<!-- SUMMARY (first 7 lines — greppable) -->
# Session 77 — venue time and release evidence review
> WHAT: Finish the interrupted session 76 verification record and independently check its local changes.
> STATUS: IN PROGRESS
> OWNER: Engineering, separate session from the session 76 implementation
> DEPS: ../build/progress.md, ../build/coverage.md, ../build/verification-register.md, ../systems/guest-management.md
> GREP: AR-129, scheduling, expiry, F.2, coverage, recovery
> UPDATED: 2026-12-12 UTC

## Session goal and phase
Close the outstanding local checks, not the release gates. E.7, host reporting, F.2 and crosswalk accuracy. No real user data, provider access, activation, migration of existing data, payment, push or deployment. C and D remain on owner hold.

## Plan and progress log
- [x] Start at clean `866f009` / `f055554a2d07cf157bfd37b7fd426c2067be9428`. Four local commits intact above `8ab6c85`, also the remote branch. `866f009` is documentation only; all four local signatures verified. No restoration or branch switch needed.
- [x] Confirmed the preview already present at `/` (200, browser title and heading, 848 × 835 dark preference). Started the local fixture PostgreSQL service on 5433. Verified the retained logs instead of rerunning old jobs.

### Retained receipts

`317565a` / `40eb97b09e6b4c8f6cb01d98e4bca40c3e46d260`, committed input with research excluded. `verifyReceipt` using each job definition from that tree accepted both original logs. Application: 8/8 in 404 s; typecheck, both clocks 1,595/1,595 each, both manifest checks, production build with 85 client scripts checked, storage refusal and discovery sweep. SHA-256 `b6f433bd45dd989ababf441cb71772f43b2499bb4bffbd3805f0631a2c6cebd3`. Database: 16/16 in 38 s, including payment, view deduplication and host reporting. SHA-256 `1d8512fc4056264592da71d6f318d1afafdc6fb294122b52515dbc459097d8eb`. This closes the interrupted local record, not F.10.

### Independent work
- [x] AR-129 international regression set passed. Independent legacy control required changes (AR-130): `2027-04-10T15:30:00Z` and `WIT` produced 00:30 on Sunday in the editor but 22:30 on Saturday on the guest page, and the Jakarta report day. Mixed-case IANA names and local aliases also diverged. The shared reader now recognizes the three domestic labels and named aliases; Pontianak is WIB and plain +07:00 still infers Jakarta. No storage change. Files: `lib/invitation/{datetime-local,event-time}.ts`, `tests/b15-datetime-local.test.ts`, `docs/systems/guest-management.md`.
- [x] Focused tests: 56/56 on prior code and 46/46 on the changed time path. All 3,376 combinations of 422 offered names, four dates including leap day and year end, 00:02 and 23:57 agreed across trial instant, editor, guest clock, UTC tile, host day, report interval and calendar UTC formatting. App and browser samples agreed for the six locations with known database differences. No staging inference.
- [x] Rendered all three lifecycle controls. Only expired displays the guest restriction, only draft offers checkout. No renewal claim. The current header actions use 40 px and the back link has no defined target size (DS-03). The settings update does not clear its pending state when the request rejects. Address the shared Manage Center controls and save feedback without changing the underlying permissions or writers.
- [x] F.2 scope PASS. Added nine historical-version controls in `tests/f2-gift-privacy-dry-run.test.ts`. The same read-only SELECT returns only four allowed columns. JSON null, malformed roots, invalid booleans and image types go to review. Blank images and empty lists are not details. Adding versions cannot change current counts. No SQL or policy change. A stored boolean is not consent.
- [x] AR-131: the old coverage checker accepted four incorrect scratch copies: E.4 and E.7 states swapped, hidden step ledger, extra column, whitespace-only evidence. `scripts/check-build-coverage.mjs` now checks the named tables and reviewed exits, not just counts. `tests/build-coverage.test.ts` runs the real command in a temporary guide. The guard and inventory tests passed together.
- [ ] Add tests and corrections for confirmed issues, run the required checks and refresh the handoff.

## Files changed and tests run
AR-130 follow-up after `276d91a`: a negative control found that the picker still let the runtime guess a city for `CST` and use `-07:00` as a venue, even though guest and host reporting ignored both. The picker now falls back to Jakarta for unsupported venue names, just as it does for invalid names. An offset in the event timestamp itself is unaffected. This changes neither the list of trial options nor any stored value.

### Host controls and save recovery

AR-132. On the expired overview with browser forced colors active, 11 targets fit at 412 px and no checkout link appeared. No axe violations on that overview in ordinary mode. The live check-in settings at 390 px had 16 targets, all at least 44 px. This isolated interaction exercise did not use Clerk, user records or a live server. No generated harness or screenshot is part of the checkout.

`app/(customer)/dashboard/invitations/[id]/manage/{manage-center,module-config-panel}.tsx`, `lib/invitation/manage-panel.ts` and the two B.15 Manage Center test files. The destination list, role checks, version-checked PATCH and scanner full navigation are unchanged. The selected inline panel has one current link. Header actions, text, links, chosen state, contact inputs, toggle targets, save notices and focus treatment use the workspace roles. Replaced the misleading scanner roadmap copy with the action actually available to the host. No guest artwork changed.

The old controls in a rendered isolated fixture measured 17 px for the back link and 40 px for the other three header actions. A local Chrome component exercise used the real React component, project styles and fictional props. For all 21 settings targets, including the checkbox label, minimum height was 44 px at 360, 390, 412, 848 and 1280 px wide. No target crossed the viewport with a long unbroken slug. At 390 px with doubled root text size the minimum was 88 px. This is text scaling, not native device zoom. The first axe run flagged nine title-only accessible link names. Removed the overriding labels; the settings rerun had zero violations on the selected WCAG A/AA rules. Keyboard Tab reached the back link with a visible outline.

Isolated response controls, not live writes: network refusal, empty and invalid JSON, 409, 422, 403 and accelerated timeout retained the chosen zone and released Save. A delayed valid reply disabled editing while pending. A new edit removed the success notice. Eight requests sent the original version 13, the ninth alone sent 14 after confirmation. Typecheck passed. The six-file panel set passed 66/66 and the subsequent navigation and evidence subset 54/54. The tests also check the expired notice and absence of a renewal promise.

## Blockers and next action
If interrupted, check progress §2 and read the last local commit before resuming. Do not turn local results into owner approval or repeat the completed review through AR-128.

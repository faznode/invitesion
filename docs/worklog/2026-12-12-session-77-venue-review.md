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
See the running evidence below and the verification register for the input trees.

## Blockers and next action
If interrupted, check progress §2 and read the last local commit before resuming. Do not turn local results into owner approval or repeat the completed review through AR-128.

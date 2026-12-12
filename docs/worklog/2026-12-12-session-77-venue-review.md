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
- [x] F.2 scope PASS. Added nine historical-version controls in `tests/f2-gift-privacy-dry-run.test.ts`. The same read-only SELECT returns only four allowed columns. JSON null, malformed roots, invalid booleans and image types go to review. Blank images and empty lists are not details. Adding versions did not change current counts. Replayed the unmodified SQL in one explicitly read-only transaction on the disposable database. The two aggregate groups reconciled to all three fictional published rows, with two empty and one unset, no archived rows. No SQL or policy change. A stored boolean is not consent.
- [x] AR-131: the old coverage checker accepted four incorrect scratch copies: E.4 and E.7 states swapped, hidden step ledger, extra column, whitespace-only evidence. `scripts/check-build-coverage.mjs` now checks the named tables and reviewed exits, not just counts. `tests/build-coverage.test.ts` runs the real command in a temporary guide. The guard and inventory tests passed together.
- [ ] Add tests and corrections for confirmed issues, run the required checks and refresh the handoff.

## Files changed and tests run
AR-130 follow-up after `276d91a`: a negative control found that the picker still let the runtime guess a city for `CST` and use `-07:00` as a venue, even though guest and host reporting ignored both. The picker now falls back to Jakarta for unsupported venue names, just as it does for invalid names. An offset in the event timestamp itself is unaffected. This changes neither the list of trial options nor any stored value.

On `4aeb082`, the 46 scheduling checks passed again. An independent 2027 sweep sampled every offered zone daily, bisected each detected offset change to the minute, then tried each wall minute against both neighboring offsets using a direct formatter. Across the offered names (including aliases), found 260 changes, four not one hour, 7,830 repeated and 7,830 nonexistent wall minutes. All candidate sets matched. Both trial occurrences, guest clock and day, and 1,040 report boundary probes agreed. This confirms behavior for this runtime, not time-zone rule freshness worldwide. An additional 1,692 synthetic calendar events (all names on four dates at 23:59 plus both New York and Lord Howe repeated-time choices, with 45-minute durations) produced matching UTC starts and ends in the ICS file and generated calendar link. No external site was opened.

### Host controls and save recovery

AR-132. On the expired overview with browser forced colors active, 11 targets fit at 412 px and no checkout link appeared. No axe violations on that overview in ordinary mode. The live check-in settings at 390 px had 16 targets, all at least 44 px. This isolated interaction exercise did not use Clerk, user records or a live server. No generated harness or screenshot is part of the checkout.

`app/(customer)/dashboard/invitations/[id]/manage/{manage-center,module-config-panel}.tsx`, `lib/invitation/manage-panel.ts` and the two B.15 Manage Center test files. The destination list, role checks, version-checked PATCH and scanner full navigation are unchanged. The selected inline panel has one current link. Header actions, text, links, chosen state, contact inputs, toggle targets, save notices and focus treatment use the workspace roles. Replaced the misleading scanner roadmap copy with the action actually available to the host. No guest artwork changed.

The old controls in a rendered isolated fixture measured 17 px for the back link and 40 px for the other three header actions. A local Chrome component exercise used the real React component, project styles and fictional props. For all 21 settings targets, including the checkbox label, minimum height was 44 px at 360, 390, 412, 848 and 1280 px wide. No target crossed the viewport with a long unbroken slug. At 390 px with doubled root text size the minimum was 88 px. This is text scaling, not native device zoom. The first axe run flagged nine title-only accessible link names. Removed the overriding labels; the settings rerun had zero violations on the selected WCAG A/AA rules. Keyboard Tab reached the back link with a visible outline.

Isolated response controls, not live writes: network refusal, empty and invalid JSON, 409, 422, 403 and accelerated timeout retained the chosen zone and released Save. A delayed valid reply disabled editing while pending. A new edit removed the success notice. Eight requests sent the original version 13, the ninth alone sent 14 after confirmation. Typecheck passed. The six-file panel set passed 66/66 and the subsequent navigation and evidence subset 54/54. The tests also check the expired notice and absence of a renewal promise.

### Integrated preview

After the app job ended, restarted `pnpm run dev` with fixture defaults. A signed-out request for the draft manager redirected (307). Used the normal preview host button, opened the draft manager, followed its Settings link and checked the active panel. At 848 × 835 with dark system preference the four lifecycle groups and draft checkout were present. At 360 × 800, selected Pontianak (WIB), saved, observed the success status, then reloaded and confirmed that the selected zone persisted. No horizontal overflow; all four manager header targets measured 44 px. The separate mobile shell measured 40 px for the menu and 36 px for profile. Those are the next DS-03 targets, not silently included in the manager result. Returned to `/` at 848 × 835 and confirmed the home heading. This is not a real Clerk flow.

### Clock preflight

An independent full-year comparison on the local machine found an additional release risk. The preview browser sample and the installed Chrome for Testing are different builds. Chrome for Testing 160.0.8195.19 agreed with PostgreSQL 16.16 and differed from the Node 24.16.0 runtime (2026b) on **36 out of 5,064** comparisons across Africa/Casablanca, Africa/El_Aaiun, America/Edmonton, America/Havana, America/Inuvik and America/Winnipeg. These are the 16th of each month at 12:00 UTC in 2027, not all possible dates. For example January in Casablanca was +60 minutes on the web and zero in the other two. Do not infer which system is current from a majority vote.

Added the standalone operator check `scripts/dev/check-venue-clocks.ts` and `tests/venue-clocks.test.ts` after the application input was frozen. Not in the shipped web app or a new dependency. This reproduces the independently measured 36 mismatches (intentional exit 1). Both comparator tests passed, including a positive fixture, truncated evidence, missing clocks, fractional and extreme values, and all three drift directions. Typecheck passed. [Runbook procedure](../build/production-runbook.md). Do not waive international acceptance on that basis.

The missing year, malformed year, extra argument and unavailable synthetic database all produced exit 2 without echoing the connection marker. A second runtime installed only in the temporary work area, Node 24.24.0 with data 2026e, passed the same 46 scheduling tests plus both diagnostic tests. It narrowed the differences to **two**: America/Havana on 16 January and 16 February 2027. The web clock was UTC-05:00, Chrome and PostgreSQL UTC-04:00. Exit 1 still applies. Do not pin a city offset by hand, treat a patch version alone as sufficient, or infer a platform update. No project or deployment dependency was changed. See AR-133 for follow-up.

### Pinned local job evidence

Checked tracked regular file contents against each Git tree before relying on the work folders. Excluding the archive and accounting for the measurement job's temporary proxy filename, 2,225/2,225 matched for the browser input and 2,226/2,226 each for the application and database inputs.

- `b6ae70e` / `84bfcc54123cf9854a008eba11ceab199ce6f684`: `product-gates` PASS 19/19, 659 s, SHA-256 `6a1b1bd49ef3eaadb6b877c0d62bd0e5493919d5ed0aaf04bb639c1bebd51d09`. Chrome 160.0.8195.19 and Lighthouse 12.8.2 in scratch folders. The first Chrome startup lacked the native libraries; installing the documented libraries resolved that before the job. No change to budgets or to submitted designs. This job predates the dashboard and final picker fallback.
- `4aeb082` / `28410d5c0b6d98d5f2b60923914ef243c69672e7`: `database` PASS 16/16, 37 s, SHA-256 `530070a789c0e45366f51baed38a2eacc9c7c266cb31b83779ccc490c5789db5`. Isolated PostgreSQL 16.16 including payment and view-deduplication verifiers, foreign venue and cross-host controls. Both receipts checked against their own committed definitions. Research excluded. No new engine job or F.10 assertion.

- `4aeb082` / `28410d5c0b6d98d5f2b60923914ef243c69672e7`: `app` PASS 8/8, 474 s, verified using the committed definition, SHA-256 `1308fbde667827a9da766e6f6a5c3053e8aaab802894071096a478cfd56496b4`. Both clocks 1,599/1,599. Typecheck, family and catalog checks, production build with proxy and 102 static pages, 85 client scripts, refusal without storage and served discovery sweep passed. Only documentation, the operator clock check and its two targeted tests followed this input.

The offline archive job passed 11/11 in 15 seconds against the working directory, including frozen and live references, guard, matrix, research disposition and tooling checks. The web launch matrix command returned the expected blocked exit 1, 32 rows, 30 pending and zero discrepancies. The local flag defaults do not represent owner approvals. The clock and coverage tests passed 3/3 with the CI clock skew after the standalone diagnostic addition.

## Blockers and next action

[Queue](../build/progress.md#4-next-eligible-steps-in-order). Review AR-130–132 and the operational diagnostic in `9e5d6a0` independently. Do not repeat the session 76 verification or reinterpret fixture evidence as sign-off. AR-133 needs refreshed runtime data and independent device and staging comparisons. DS-02/03 remain open on the nested question editor and shell: inspect the question and option labels, mobile profile and close controls and the sign-out target. DS-07: only invitation detail and console activity have dedicated loading files; start with authenticated boundaries and preserve real not-found responses. No authority to change host expiry policy, F.1/2 decisions, flags, pricing, designs, providers or deployment. Keep C and D held.

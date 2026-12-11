<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-11 — session 56: every start leads to the wizard, the engine's header corrected, and both reply writers read side by side
> WHAT: Worksheet of the fifty-sixth session. What was left of step E.7 (every control that starts a draft, and the home page's quick start; D-153), AR-86 (c) with job `rust`'s offline half, item 2 of the review's §5 (both reply writers' transactions; AR-87, new and open), and job `app` on the session's code.
> STATUS: DONE (handed off; what is left is in "Not done" below and in `docs/build/progress.md` §4)
> OWNER: Operator (the engineer session); the review part as Guardian of sessions 44 to 48
> DEPS: docs/build/progress.md, docs/build/decisions.md (D-153), docs/build/audit-register.md (AR-86, AR-87), docs/review/2026-12-11-review-of-sessions-44-to-48.md (§6)
> GREP: worklog, session 56, E.7, startDraftHref, quick start, names, wizard's flag, AR-86, AR-87, job rust, job app, review, reply writers
> UPDATED: 2026-12-11

## Goal of the session
The owner's words: continue where the last session stopped and finish what is not done or not proven: E.7, the
wizard's flag, the rest of the review, B.17. A failed memory write is the platform's and stops nothing. Work the whole
turn, update the handoff and the progress page before the end, and make commits GitHub marks Verified, with titles and
descriptions that are clear.

## Start state
12:37 UTC, on the fifty-fifth session's machine (up 1 h 53 min; PostgreSQL on 5433 and the preview both running).
The platform had reset `develop` to its own commit `242524c` at 11:51:28 UTC, 33 seconds after that session's last
commit, and the working files were the fifty-fourth session's. `git reflog` named the last commit, `df7b04f`;
`git reset --hard df7b04f` on the clean tree restored its tree `ca2a0aa` whole (the rule the fifty-third session wrote
into the handoff). `bash scripts/dev/commit-identity.sh` was run before the first commit. Nothing was read with the
file tools before the restore. GitHub's `develop` is still `acbe4b2`; nothing is pushed (this turn had no GitHub
credentials for a push).

## Progress log
- [x] **AR-86 (c), closed (commit `4ad3429`).** The header of `services/api/src/rsvp/capacity.rs` said "No endpoint calls the rule yet". It now names who calls the rule today: `content.rs`, `seats.rs` for the reply writer (`http.rs`, `guest_rsvp`, D-135) and for `promotion.rs`, and `waiting.rs`; the editor offers the setting since D-136. Only the comment changed.
- [x] **Job `rust`, the offline half, on that file: every step that ran passed (12:41:36 to 12:47:59 UTC, 383 s).** migrate, toolchain, fmt, clippy (86 s), the engine's suite (249 s; 172 passed, 0 failed, in 32 test binaries), the contract check (24 s). The 16 end-to-end steps were left out with `CI_ONLY`, so the script's own verdict is PARTIAL, as it is for every filtered run. The first try failed at the toolchain step in 0 s: this machine had no compiler (`$WORK/rust` was empty). The pinned release (1.100.1) installed in 10 seconds with the command of the handoff's §3.
- [x] **Step E.7, what was left (D-153; commit `30eeb36`, tree `db53a0c`).** Every control that starts a draft asks `startDraftHref`: the header's two, the footer's, the home hero's and the home price list's. The header and the hero run in the browser, where no flag exists, so the shell and the home page hand them the address. The home quick start leads into the wizard: a wedding or a birthday opens that occasion's wizard, "something else" opens the occasion step, and the typed line travels as `?names=` and fills the wizard's empty name fields. `lib/invitation/quick-start.ts` imports nothing, so the browser form does not carry the catalog.
- [x] **Type check clean and the unit suite 1475 of 1475 on that code**, run by hand before the commit. One existing pin in `tests/e7-occasion-before-the-design.test.ts` named the occasion step's old link and was changed to the new one; `tests/e7-every-start-leads-through-one-address.test.ts` is new (8 tests).
- [x] **Read by request at the default flags (the preview, 12:47 UTC):** the home page holds 4 links to `/sign-up` and none to `/create`, the quick start is in its sign-up form, `/create` answers 404.
- [x] **Read on one server with `FLAG_CREATION_WIZARD=on`, the preview stopped (12:48 to 12:51 UTC).** By request: the home page holds 4 links to `/create` and none to `/sign-up`; the pricing page 4 to `/create`; `/create?names=Sari%20%26%20Raka` passes the line on to every occasion's link. In a browser at 1297 by 802: the quick start's default (a wedding, "Sari & Raka") opens `/create/eternal-ivory?names=…` with "Sari" and "Raka" in the two name fields and the preview frame reading "THE WEDDING OF Sari & Raka"; with "Birthday" pressed it opens `/create/confetti-pop?names=…` with "Sari & Raka" whole in the one name field. No page error.
- [x] **Job `app` whole on tree `db53a0c` (commit `30eeb36`), the preview stopped: PASS, 8 of 8 steps, 267 s, 12:51:01 to 12:55:28 UTC.** Type check; the unit suite on the real clock and on the skewed one, 1475 of 1475 each; both manifest checks; the production build with the proxy, free of warnings; the refused start without object storage; the leak sweep (the five counted classes 0).
- [x] **Fixture flows FX-01 to FX-04 on this session's code, the preview at default flags, after the records were first committed (12:58 to 13:00 UTC):** FX-01 15 of 15, FX-02 9 of 9, FX-03 13 of 13, FX-04 17 of 18 (the count the fifty-fifth session recorded).
- [x] **Item 2 of the review's §5: both reply writers' transactions read whole, side by side** (`commitGuestRsvp` with `submitRsvp`, and `guest_rsvp`). Five points agree; one finding, **AR-87 (new, open)**: the engine decides a reply on the rows it has locked, the TypeScript writer on rows read before its transaction. Nothing was changed. The review's §6 says what was read and what was not.

## What this session learned
1. **Read the clock, not your sense of it.** Four minutes into the turn the engineer believed ten had passed.
2. **A machine that kept its files may still lack the compiler.** `ls $WORK/rust/cargo/bin` before job `rust`; the install is 10 seconds.
3. **On the home page, bring a control into view yourself before the browser tool clicks it.** The site scrolls smoothly, and a click sent while the page still moved landed on the button below (the form's submit). Wait for hydration, set `scrollBehavior` to `auto`, scroll, wait until `elementFromPoint` at the control's centre is the control, then click. Set before hydration, that style shows as "1 Issue" in the development overlay: a hydration mismatch on `<html>` made by the check, not by the page (the page alone hydrates with no issue; read at 13:01 UTC).
4. **A name is not a target.** "Birthday" is also a button of the hero; a click by role and name pressed that one. Use the form's own selector (`form[data-quick-start] [role=group] button`).
5. **A browser component must not import `wizard-occasions.ts`:** it reaches the catalog and the registry. What the browser needs is in `quick-start.ts`.

## Not done
- **Of step B.17: nothing this session.** The event-type pages written before ADR-O34 are still correct and stiff; the remainder in tests, scripts and documents is unchanged.
- **Of the review:** `js.rs` and `rules.rs` (item 1 of §5), `seat_waiting_in`, `decide_seats`, `queued_reply`, `host_rsvp_override`, the screens and the tests are not read. AR-87 is open.
- **Of step E.7:** "after sign-up the draft holds the chosen design and the typed fields" is not read in a browser: fixture mode has no sign-up (staging, F.4). The launch value of `FLAG_CREATION_WIZARD` waits for C4 and F.5; it stays off.
- **FX-05 and FX-06 were not run on this session's code** (they need one server with their three flags on). FX-06 starts from the pricing page, so its steps do not touch what changed, but that is a reading of the plan and not a run. No flow presses the home quick start yet.
- **Job `rust`'s end-to-end half, job `database` and job `product-gates` were not run.** No engine code, no migration and no guest-page design changed; the home page's weight was not measured after the quick start's change.
- **Nothing is pushed.** GitHub's `develop` is `acbe4b2`; the session's commits are local, each with a good signature and the committer GitHub accepts (`bash scripts/dev/commit-identity.sh --check`).
- **The memory file** was not written (the owner's word: the platform's, not a blocker).

## Next
`docs/build/progress.md` §4, first item.

<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-11 — session 47: a seated party keeps its size, and the seats field keeps the host's choice
> WHAT: Worksheet of the forty-seventh session. Step E.4, slice 4: the host's "attending" seats a waiting party with the seats it asked for (both writers, shared vectors); the editor's seats field keeps the full-event choice through an emptied number; a capacity edit is proven never to touch a stored waiting list. D-137.
> STATUS: DONE for what it names; step E.4 stays IN PROGRESS (the promotion as an outbox event, the waiting list of an event whose limit was lifted, the notices through the engine in a browser).
> OWNER: Operator
> DEPS: docs/build/progress.md, docs/build/decisions.md (D-137), docs/systems/guest-management.md, contracts/vectors/rsvp-capacity.json, scripts/api/rsvp-waiting-vectors.ts
> GREP: worklog, session 47, E.4, slice 4, waiting list, party size, hostSeats, whenFull, capacity edit, rsvp_waiting, reflog, restore
> UPDATED: 2026-12-11

## Where the session started (04:47 UTC)
- The platform had moved `develop` to its own commit again: `23acc28` "Initial commit from v0" (tree `f45ca82`, the forty-fifth session's files), by `git reset` at 04:17:03 UTC, 23 seconds after the forty-sixth session's last commit. The working files were therefore the forty-fifth session's: no seats field, no D-136.
- Nothing was lost. The forty-sixth session's commits were still in the object store (`git reflog` named them), so `git reset --hard 6edaf1a` put `develop` back on the real history (GitHub's `b26fa78` plus five commits; tree `1dc8b79`). `master` still points at the platform's commit.
- PostgreSQL was started again from `$WORK/pgdata` (port 5433); the Rust toolchain and the warm target folder under `$WORK/rust` were there.

## Goal
The owner's two instructions, in the owner's words:
1. Seating a waiting party loses its size: carry the party's size from the waiting-list column into `attending_count` when the host promotes it, in both writers, with the case in the capacity vectors.
2. The capacity editor resets the full-event choice: keep `whenFull` across edits and an emptied number field, never show a choice that no longer applies, and confirm that a capacity edit never touches the stored waiting list.

## What was built
1. **The rule (D-137, points 1 and 2).** `hostRsvpUpdate` (`lib/invitation/rsvp-events.ts`) takes `waiting`, the entries of the guest's `rsvp_waiting`. One answer for the invitation: "attending" stores the largest size the party asked for. An answer per event: each event answered "attending" stores the size the party waits with there, and the overall count follows from the events as before. A count the guest gave earlier wins. "Maybe", "no answer yet" and a decline carry no size. `decideHostRsvp` reads the column (`readWaiting`) and passes the entries.
2. **The engine's port.** `host_rsvp_update` (`services/api/src/rsvp/rules.rs`) takes `HostPrevious` (the overall answer, its count and the waiting entries; one struct, because an eighth argument fails clippy). `HostGuestState` holds `rsvp_waiting`, and the override passes the column it already selected `for update`. No SQL changed, so the offline query data is the same.
3. **The TypeScript action decides under the lock.** `updateGuestStatus` (`app/(customer)/dashboard/invitations/[id]/guests/actions.ts`) selects the whole guest row `for update` inside the transaction and decides from it, as the engine does. The first decision, from the unlocked read, only refuses early. Before this the party's size would have been read outside the lock that ends its wait.
4. **The shared vectors.** A fourth generated list, `hostSeats` (14 cases), in `contracts/vectors/rsvp-capacity.json`, written by `scripts/api/rsvp-waiting-vectors.ts` through `decideHostRsvp`; run by `tests/e4-rsvp-waiting.test.ts` and by `services/api/tests/rsvp_capacity_vectors.rs` through `decide_host_rsvp`. The first case is the owner's: a waiting party of three, confirmed, is stored as `CONFIRMED` with 3.
5. **The seats field (D-137, points 3 and 4).** `eventWithSeats` takes the rule to store with the number; `ruleToRemember` and `ruleShown` are new (`lib/invitation/event-seats-field.ts`). The component (`editor-event-seats.tsx`) remembers the choice in its own state, keyed with the event's card, and is always mounted now (`offered` prop), so on a profile that is not offered the field it no longer vanishes when a stored number is emptied.
6. **The proof that a capacity edit leaves the waiting list alone (D-137, point 5).** A new check in `scripts/verify-content-api.ts`, through the editor's real save and each content writer.

## Checks
- Code commits `7fa6a98` and `9e09e7f` (tree `cd251bc`). The second narrows one guard of this session's own.
- The whole unit suite on `9e09e7f`: 1407 of 1407 (04:58:07 to 04:59:34 UTC). `tsc --noEmit` exit 0. Two earlier runs were red on one test each, both of this session's making (a fixture guest named in Indonesian; the new guard matching the word "guests" in the field's copy).
- Job `rust` whole: PASS, 23 of 23 steps, 272 s (04:55:45 to 05:00:17 UTC), on the working files of that minute (the code of `7fa6a98` less one sentence of help text). A first start was red at clippy (an eighth argument). In it, through each writer: a waiting party of three confirmed is stored with 3; a capacity edit leaves both waiting rows as they were over six saves.
- Job `database` whole: PASS, 16 of 16 steps, 34 s, on `9e09e7f`.
- Job `app` whole, from the files of `f732874` (code tree `cd251bc`), the preview's server stopped: PASS, 8 of 8 steps, 257 s (05:01:03 to 05:05:20 UTC).
- After the jobs: commit `4706eff` (tree `b76f172`), one standing guard in `tests/e4-rsvp-waiting.test.ts` (who may set `rsvp_waiting`; what a content save writes). It ran alone, 13 of 13, with `tsc --noEmit` exit 0; job `app` did not run again on it.
- The whole unit suite on `4706eff`: 1408 of 1408 (05:05:44 to 05:06:56 UTC).
- The field on a profile that is not offered it, in the preview's browser (the wedding `sari-and-raka`, a limit of 30 with a waiting list written by SQL and removed afterwards): the field stays when the number is emptied, and 12 brings the waiting list back.
- In the preview's browser, with real keystrokes: the select survives Backspace to an empty field and back; an emptied save and a retyped save left a waiting party's row byte for byte the same (`progress.md` §5 has each step).
- The seated party in the preview's browser (the TypeScript override): the seats panel went from 14 to 17 seats taken on the host's "Confirmed" of a waiting party of three, "Nobody is waiting.", and the row reads `CONFIRMED`, 3, no waiting list.
- The whole unit suite on `44f3360`: 1408 of 1408 (05:08:48 to 05:09:56 UTC).

## Found, not fixed
- **The waiting list of an event whose limit was lifted is out of sight.** `eventStandings` skips an event without a capacity, so its waiting parties are not listed on the guests page. They are still stored, still counted under "Waiting for a seat" on both dashboards, and still left out of "No reply yet". The host can seat each from the guest's own row. The editor now says so beside the number. Whether lifting a limit should seat the list, or the page should list it, is the owner's (D-137, point 6).
- **Raising a limit seats nobody.** By design so far (the override is the promotion); named so the owner can decide.

## Not done
- The promotion as an outbox event: nothing consumes one yet, and automatic sending is the owner's open question Q-O18.
- The two guest notices in a rendered browser through the engine.
- Job `product-gates`, and a review by a second session (hard rule 3).

## Next action
1. The owner's word on D-137, point 6, then the list of an unlimited event on the guests page if the owner wants it.
2. The promotion's outbox event, once it has a consumer.
3. The notices through the engine in a browser.

## Recovering the repository at the start of the next session
The platform resets `develop` to its own commit after each turn. First `git reflog | head`: the session's last commit is named there; `git reset --hard <it>` restores the tree. If the object store was replaced too, `$WORK/develop-s47.bundle` holds `develop` (`git fetch $WORK/develop-s47.bundle develop && git reset --hard FETCH_HEAD`). Then compare `git rev-parse HEAD^{tree}` with the tree `progress.md` §1 records.

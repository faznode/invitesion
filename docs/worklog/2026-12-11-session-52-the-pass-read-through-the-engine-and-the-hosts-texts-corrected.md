<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-11 — session 52: the pass read in a browser through the engine, the owner's word on its guard, and the host's texts corrected
> WHAT: Worksheet of the fifty-second session. The owner confirmed D-141's point 2 on one condition (D-142). The three proofs the fifty-first session left open were run: the seating pass after a content save read in a rendered browser through the engine, with its control; job `product-gates`; and a reading of the host's screens by a session that did not write them, which found AR-82 and AR-83, both closed.
> STATUS: DONE for what it names. Step E.5's slice 1 is built (D-143). Open: the line-by-line review of sessions 44 to 48 by another session, the rest of step E.5 (notes in `progress.md` §2), E.6, the remainder of E.7 and of B.17, and the owner's Q-O29.
> OWNER: The engineer of the fifty-second session
> DEPS: docs/build/progress.md, docs/build/decisions.md (D-139, D-141, D-142), docs/build/audit-register.md (AR-82, AR-83), docs/systems/guest-management.md, docs/build/competitor-workflows.md
> GREP: worklog, session 52, waiting list, seating pass, engine in a browser, BACKEND_RSVP, service signature, D-142, AR-82, AR-83, product-gates, host copy, guests page, self-registration, E.5
> UPDATED: 2026-12-11

## Goal
The owner's words: continue from where the fifty-first session stopped and finish what is not done or not proven, then the other tasks of the phases. On D-141, point 2: yes, the internal signature is enough, as long as the route takes no guest id, no status and no seat count from the caller and only applies the stored rule. For the steps ahead: follow the flows of `docs/build/competitor-workflows.md` where they suit the product, with our own taste; the same goal, not a copy.

## Start state
- 09:24 UTC, the fifty-first session's machine (up 44 minutes). The platform had replaced the repository: one commit on `master` (`b66b616`, "Initial commit from v0"), no remote, its own `.gitignore`. The fifty-first session's six commits (`409e2fd` to `e0c6635`) were no longer objects.
- Nothing was lost. With the project's `.gitignore` put back, the working files give tree `37e4ca7`, the tree that session ended on. `develop` is GitHub's `12c096d` plus the restore commit `60271c1` (tree `37e4ca7`), made after `bash scripts/dev/commit-identity.sh`; its `--check` answers ok for every commit of the session.
- Kept on the machine: the work folder, PostgreSQL's data folder (the server was not running; `bash scripts/dev/local-stack.sh pg` started it), the Rust toolchain and the engine's binary of the fifty-first session's last tree. Installed again: the tools of job `product-gates` (`bash scripts/dev/bootstrap-sandbox.sh tools`, 43 s: Node 24.22.2, REA 6.8.0, Lighthouse 12.8.2, Chrome for Testing 160.0.8195.19).

## The pass read in a rendered browser through the engine (09:26 to 09:29 UTC)
The recipe of the handoff's §8 (the forty-eighth session's paragraph): a scratch database on the real PostgreSQL, migrated and seeded with the preview's fixtures (64 templates, 7 users, 8 invitations, 71 guests, 6 orders); the engine's binary on port 8090 against it; the development server with `BACKEND_RSVP=rust`, the engine's address and secret. Set by SQL: the draft `raka-and-friends-reunion` (Organisation profile, so the editor offers seats) given to the fixture host, one event "Gala night" with 2 seats and a waiting list, a confirmed party of 2, a waiting party of 3 (joined 08:00) and a waiting single guest (joined 08:05). All fictional. Every save is a real click on Save in the editor, 1280 by 900, signed in as the fixture host.

1. **A raised limit.** Event agenda, "Seats at this event": 2 to 3, Save; the editor reads "Saved at 09:27". The single guest is `CONFIRMED` with 1 and waits no more; the party of three keeps its row whole, its joining time included. One analytics row with the source `waiting-list`.
2. **The control: the engine stopped.** The engine's process ended by its number; 3 to 6, Save; the editor reads "Saved at 09:28" and the event stores 6. Nobody is seated. The guests page reads "3 of 6 seats taken · 3 seats left" and lists the party of three as waiting. So the save went to the engine for its pass and to nothing else: the TypeScript pass did not run beside it, and a pass that fails does not fail the save.
3. **The last limit lifted, the engine running again.** The number cleared, Save; "Saved at 09:29". The event stores no capacity; the party of three is `CONFIRMED` with 3, whole. Two analytics rows with the source `waiting-list`, the single guest's and then the party's. The guests page shows three confirmed guests, no seats panel and no "Still waiting" box.

**For the next reading:** the browser tool's `fill` with an empty text does not reach React on a number field (the field looks empty and the event keeps its number). Type a digit and press Backspace.

## Found by reading the screens (hard rule 3: a session that did not write them)
- **AR-82 (P2, closed).** While the save seated a party, the note beside the seats said "nobody is seated by itself", and the guests page said "Nobody moves up by itself". Both texts were written before D-139 and were not changed with it; no test read them. Rewritten to the rule, in the words of the guest's standing line: free seats go to the list by themselves, in the order it was joined, and a party is seated together once it fits; a larger number seats the parties that now fit, a cleared number the whole list, a smaller number unseats nobody. `docs/systems/guest-management.md` no longer lists the question as the owner's.
- **AR-83 (P3, closed).** In the screenshot of the guests page at 1280 by 900 a guest's name was squeezed to about 75 px and its details ran under the answer's badge: the row becomes one line from 1280 px, where the list is still a narrow column. The name's block keeps a minimum width, so the actions wrap.
- **The fifty-first session's route, read line by line** (`seat_waiting_pass`, `services/api/src/rsvp/http.rs`): three inputs (the state, the path's id, the body); the body's type and the type of its flags refuse unknown fields; the only uses of the request are its two flags; the schedule is read in the statement that takes the lock. Nothing to change.

## The owner's word on the pass's guard (D-142)
The service signature alone, on the owner's condition. Held in three places by `tests/e4-waiting-pass-takes-no-guest-value.test.ts` (the contract, the handler's text, the one caller) and sent to the running engine by `scripts/verify-content-api.ts`: a signed body that names a guest id, a status, a seat count, seats, an event, a guest inside the flags, or no flags at all is answered 400 and seats nobody; an unsigned call 401; the two flags alone seat the waiting party from the stored schedule. The two flags are the deployment's switches and no value of a guest (D-142, point 2, the engineer's reading).

## What ran
| Check | Tree | Result |
|---|---|---|
| Job `product-gates`, whole | `37e4ca7` | [[GATES]] |
| Content end to end, both writers, with the new check | `f00aec4` (commit `bd6847f`) | [[RUST]] |
| The whole unit suite and `tsc --noEmit` | `f00aec4` | [[UNIT]] |
| The corrected texts and the guest's row, in a rendered browser on the preview | `f00aec4` | [[BROWSER]] |

## Step E.5, slice 1 (commit `80ba126`, tree `142abca`; D-143)
The feature existed (B-033, behind `SELF_REGISTRATION`), and the registry of step E.1 already named it "on" for the Community profile; nothing read that row. `selfRegistrationEntry` (`lib/occasions/profiles.ts`) reads it through `moduleStateFor`, so a flag only closes. Where it answers `lead`, the guests page draws the registration panel first, under the heading "How guests arrive: self-registration"; every other case keeps the page as it was. Nothing is opened for the host: an open link is a public form, so it stays the host's act, and each request still waits for the host's approval. The chain followed is Luma's guest record (`docs/build/competitor-workflows.md` §7.2: `pending_approval` until the host approves; a waiting-list state on a full event); where it differs is in D-143, point 4. `tests/e5-self-registration-entry.test.ts`, 4 of 4.

## Decisions and findings
D-142 (the owner's word on D-141, point 2; how the instruction on competitor flows is read). D-143 (step E.5, slice 1). AR-82 and AR-83, found and closed.

## Not done
- The line-by-line review of sessions 44 to 48 by another session. Read in this session: the host's two screens of sessions 46 to 48 and the fifty-first session's route. Not read: the rest.
- The rest of step E.5: the flow of its Verify column in `tools/research/fixture-flows.json` (a visitor registers, the host accepts, the personal link opens) and a Community draft's first-run steps naming the link. `progress.md` §2 has the notes.
- One sentence of `docs/systems/guest-management.md` ("That answer stores no party size", D-136) reads older than D-137 and was not checked against the code.
- Nothing is pushed by the agent.

## Next
The rest of E.5 from its notes, then E.6 and the remainder of E.7 and of B.17. The owner's: Q-O29; E.3 (a) stays on hold; Phases C and D wait for the owner's account.

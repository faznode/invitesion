<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-10 — session 45: the engine counts seats, and both writers are held equal
> WHAT: Step E.4, slice 3, part 2, the engine's half (D-135): the count under the invitation's lock in `guest_rsvp`, the waiting list in the engine, the problem `rsvp.event_full`, the override, three shared vector lists and the proofs through both writers.
> STATUS: HANDED OFF. Part 2 is built for both writers. `docs/build/progress.md` §2 has what is left.
> OWNER: The engineer of the forty-fifth session
> DEPS: ../build/progress.md, ../build/decisions.md (D-133, D-134, D-135), ../build/phases.md (E.4), ../systems/guest-management.md
> GREP: worklog, session 45, E.4, capacity, waiting list, rsvp_waiting, guest_rsvp, rsvp.event_full, for no key update, shared vectors
> UPDATED: 2026-12-10

## Where the session started
Branch `develop`, restored from GitHub: commit `b26fa78b421678835132906aaca2920660413c24`, tree `3e76d18580236077d3f3e14cea413399f6ef8d0f`; `git status --short` printed nothing after the scaffold's ten leftover files were removed. The workspace was a stock scaffold with no repository (handoff §8, case 3), on a machine less than a minute old, at 21:36 UTC.

## What was asked
The owner: read the brief and the last session's log, verify what is finished, and continue where it stopped. The forty-fourth session stopped with part 2 of slice 3 built for the TypeScript writer and not for the engine.

## What was built
- `services/api/src/rsvp/waiting.rs`: the engine's port of the waiting rules (`read_waiting`, `queued_reply`, `waiting_after_host_answer`).
- `services/api/src/rsvp/http.rs`: `guest_rsvp` locks the invitation's row `for no key update`, counts the seats and stores a queued party; `host_rsvp_override` takes the same lock and ends a wait.
- `services/api/src/problem.rs`: the refusal `rsvp.event_full` with `eventId` and `seatsAvailable`. The three generated artifacts follow.
- Next.js: the client reads the new member, `writeGuestRsvpThroughApi` answers `full`, and the action reads the notice from the row after either writer.
- `scripts/api/rsvp-waiting-vectors.ts` and three lists in `contracts/vectors/rsvp-capacity.json`, run by `tests/e4-rsvp-waiting.test.ts` and `services/api/tests/rsvp_capacity_vectors.rs`.
- `scripts/verify-rsvp-api.ts`: eleven seat scenarios through both writers, the last seats under replies at the same time (each writer, and both on one invitation), and the promotion through each writer.

## What it teaches
1. The engine's build is warm in three minutes when it is started in the turn's second minute, in the jobs' target folder (`CARGO_TARGET_DIR=$WORK/rust/target`).
2. Compile a changed query against a migrated scratch database before anything else; `scripts/api/contract.sh generate` then writes the three artifacts in one command.
3. `readWaiting` was looser than any port of it could be. A rule that two languages share is written to what both can read, and the vectors hold a case for the difference (a date that is no ISO instant).

## Checks
**The whole unit suite on the working files of the code commit: 1394 of 1394, exit 0 (21:45:39 to 21:47:45 UTC); `tsc --noEmit` exit 0.** **Job `rust`, second half, on tree `8439a51` (the code commit), filtered with `CI_ONLY`: 18 of 18 steps ok, none failed (21:47:45 to 21:48:54 UTC); its RSVP step, `scripts/verify-rsvp-api.ts`, 45 of 45 checks, the four new ones among them.** **Job `rust`, first half, on tree `148a78b` (the code commit with four corrected comments, commit `ee65633`): 6 of 6 steps ok (format, clippy with warnings denied on the offline query data, the engine's suite 169 of 169, the contract check of the three generated artifacts), 21:49:39 to 21:52:29 UTC. The second half was not run again on that tree; the two trees differ in comments and one description. Job `database` on tree `148a78b`: PASS, 16 of 16 steps, 70 s, `verify-rsvp-capacity` among them.** **Job `app` whole on tree `148a78b`, with the preview's server stopped: PASS, 8 of 8 steps, exit 0 (21:52:46 to 22:00:20 UTC): the type check, the unit suite on both clocks (1394 of 1394 each time), both manifest checks, the production build free of warnings, the refused start without object storage, and the leak sweep.** **Not done: the two notices read in a rendered browser through the engine (the end-to-end script reads the engine's redirects, and the forty-fourth session read the rendered pages through the TypeScript writer); job `product-gates`, which nothing of this step touches.**

## Next
`docs/build/progress.md` §2, items 5 to 7 of the forty-fifth block: what item 7 names as not run, then the editor's field (part 3), then slice 4.

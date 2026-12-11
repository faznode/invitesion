<!-- SUMMARY (first 7 lines — greppable) -->
# Review of sessions 44 to 48: the capacity rule, the seat count and the waiting list in both writers
> WHAT: A review by a session that wrote none of it (the fifty-fifth, 2026-12-11) of the rule files sessions 44 to 48 added for step E.4: what was read line by line, what was not, what agrees between the TypeScript rule and the engine's port, and what was found.
> STATUS: PARTIAL. Four pairs of rule files are read line by line and agree; the writers that call them, the screens and the tests are not read. Three findings, all stale header comments (AR-86): two corrected, one open.
> OWNER: Guardian (the reviewing session); the author sessions are 44 to 49
> DEPS: ../build/decisions.md (D-133 to D-139), ../build/audit-register.md (AR-86), ../../contracts/vectors/rsvp-capacity.json
> GREP: review, sessions 44 to 48, capacity, seats, waiting list, promotion, parity, engine, TypeScript, AR-86
> UPDATED: 2026-12-11 (fifty-fifth session: written)

## 1. Why this exists
`AGENTS.md`, hard rule 3: the author of a change is never its reviewer. Sessions 44 to 48 built step E.4's capacity
(D-133 to D-138) and each left "the line-by-line review by another session" open. This is that review, as far as one
session's time reached. It is a reading of source, side by side. It ran no job of its own: the proof that the two sides
answer alike stays the shared vectors (`contracts/vectors/rsvp-capacity.json`) in the unit suite and in job `rust`.

## 2. What was read line by line
Each row is one TypeScript file and the engine file that ports it, read whole and compared function by function.

| TypeScript | Engine | Result |
|---|---|---|
| `lib/invitation/rsvp-capacity.ts` | `services/api/src/rsvp/capacity.rs` | Agree. `readCapacity`, `readWhenFull`, `seatsTaken`, `decideCapacity` and `capacityStanding` answer alike for every stored value. The engine reads a JSON number through `as_f64` and refuses a fraction, which is `Number.isInteger` for every number JSON can carry |
| `lib/invitation/rsvp-waiting.ts` | `services/api/src/rsvp/waiting.rs` | Agree. `readWaiting` skips the same damaged entries in the same order (not an object, no id, a repeated id, a party outside 1 to `CAPACITY_MAX`); `queuedReply` stores the same row for one answer and for an answer per event; `waitingAfterHostAnswer` is the same. `waitingListOf` (the host's list for one event) has no port in this file |
| `lib/invitation/rsvp-event-seats.ts` | `services/api/src/rsvp/seats.rs` | Agree. `seatsHeldAt` and `decideSeats` are the same. The engine skips an event that has no id; the TypeScript count never meets one, because `eventsWithIds` leaves it out and the read path keys every event first. The engine keys them the same way (`content.rs`, `ev-<position>`), so neither side counts an event the other skips |
| `lib/invitation/rsvp-promotion.ts` | `services/api/src/rsvp/promotion.rs` | Agree (session 49's file, read because the pass rests on the three above). Both sort the parties by the parsed instant and then by guest id, never by the stored text, so an instant written with another offset keeps its place. Both ask the events one by one when each event is answered on its own, carry a seated party's seats forward to the parties behind it, and keep an unseated party's row untouched |

The locks, read by search and not by a whole read of each writer: the invitation's row is taken `for no key update`
in the TypeScript reply writer (`lib/invitation/rsvp-commit.ts`, line 71), in the host's override
(`app/(customer)/dashboard/invitations/[id]/guests/actions.ts`, line 96) and in the engine at its three places
(`services/api/src/rsvp/http.rs`, lines 163, 479 and 638). No `for update` on an invitation's row was found. The
guest's row is `for update` in the engine (lines 173 and 494), which is its own row and blocks no insert.

## 3. What was not read
Said plainly, so nobody takes this review for more than it is.

- The writers that call the rules: `lib/invitation/rsvp-commit.ts`, `rsvp-writer.ts`, `rsvp-seat-waiting.ts`, `rsvp-decision.ts`, `rsvp-events.ts`, and the engine's `http.rs` (659 lines), `rules.rs` (563), `decision.rs`, `content.rs` and `js.rs`. Of these only the lock statements were looked up.
- `js.rs` in particular: `is_zod_datetime` and `date_parse_ms` are the engine's reading of two JavaScript behaviours. `readWaiting` agrees with its port only as far as those two do. The vectors' list `waitingRead` is what holds them.
- The screens of sessions 46 to 48: the seats field (`event-seats-field.ts`), the waiting lists on the guests page, the two guest notices.
- Migration 0035 and the roster's reading of the column (`services/api/src/roster/`).
- The tests and the vectors themselves.

## 4. Findings
| Id | What | Where | State |
|---|---|---|---|
| AR-86 (a) | The header says the engine's writer does not follow the rule yet, "so no screen offers the setting". Both are untrue since sessions 45 (D-135) and 46 (D-136) | `lib/invitation/rsvp-capacity.ts`, lines 4 to 5 | Corrected in this session |
| AR-86 (b) | The header says "the engine's writer does not yet" call the count. Untrue since session 45 (D-135) | `lib/invitation/rsvp-event-seats.ts`, lines 4 to 5 | Corrected in this session |
| AR-86 (c) | The header says "No endpoint calls the rule yet". Untrue since session 45: `guest_rsvp` asks it under the lock, and the seating pass since sessions 49 and 51 | `services/api/src/rsvp/capacity.rs`, lines 4 to 5 | OPEN. A comment only, left as it is because an engine file changes together with job `rust`, which this session did not run |

No difference in behaviour between the two sides was found in the files read.

## 5. What a next reviewer should do first
1. Read `services/api/src/rsvp/js.rs` beside what it ports, then `rules.rs` beside `rsvp-events.ts` and `rsvp-rules.ts`.
2. Read both reply writers' transactions whole (`rsvp-commit.ts` and `http.rs`, `guest_rsvp`): the order of the lock, the read of the other guests' rows, the decision and the write.
3. Correct AR-86 (c) and run job `rust`'s first half on that tree.

## 6. Second reading (fifty-sixth session, 2026-12-11)
Read by a session that wrote none of it. **Read whole, side by side:** `commitGuestRsvp` (`lib/invitation/rsvp-commit.ts`, lines 63 to 137) with its caller `submitRsvp` (`app/i/[slug]/actions.ts`, lines 160 to 221), and `guest_rsvp` (`services/api/src/rsvp/http.rs`, lines 134 to 342). This is item 2 of §5.

**What agrees in both writers.**
1. The lock order: the invitation's live row `for no key update`, then the guest's row `for update`, then the idempotency key.
2. The other guests' rows are read after the first lock, and only when an event that has an id has a capacity (`eventsWithIds` keeps the events with an id; the engine asks `event.id.is_some()`).
3. A refusal (`full`) writes nothing, not the key either, so the same form sent again is asked again.
4. A queued reply stores what `queuedReply` stores, and every stored reply that does not queue ends a wait (`rsvp_waiting` is null).
5. The answer, the waiting list and the analytics row are written in one transaction, and the waiting list is seated in that same transaction (D-139).

**Finding: AR-87 (open).** The writers decide the reply on different reads. The engine runs the decision inside its transaction, on the rows it has just locked, and checks there that the invitation is still open. The TypeScript writer runs `decideGuestRsvp` on the rows `openInvitationFor` read before the transaction; `commitGuestRsvp` uses the locked config for the seat count only. A host's change committed in between reaches that one reply through the engine and not through the TypeScript writer. Nothing was changed: a change to a reply writer needs job `rust` whole.

**Observation, not a finding.** After its write the TypeScript writer seats the waiting list only when another party was waiting before the write (`someoneWaits`); the engine calls `seat_waiting_in` whenever an event has a capacity. The engine does one read more. No difference in the result was found by reading these two functions; `seat_waiting_in` itself was not read.

**Not read in this reading:** `js.rs` and `rules.rs` (item 1 of §5), `seat_waiting_in`, `decide_seats`, `queued_reply`, `host_rsvp_override`, the screens and the tests. Item 1 stays first for the next reviewer.

**Item 3 is done.** AR-86 (c) is corrected (commit `4ad3429`) and job `rust`'s offline half passed on that file: toolchain, fmt, clippy, the engine's suite 172 of 172, the contract check. The end-to-end half was not run.

**AR-87 after the owner's word (fifty-seventh session, 2026-12-11; D-154).** The owner accepted the window: the TypeScript writer is not fixed, and the window ends when the engine is the only reply writer. `tests/ar87-the-reply-window-is-pinned.test.ts` and scenario (7) of `scripts/verify-rsvp-capacity.ts` hold it to the size this section describes. Item 1 of §5 is still the first thing for the next reviewer.

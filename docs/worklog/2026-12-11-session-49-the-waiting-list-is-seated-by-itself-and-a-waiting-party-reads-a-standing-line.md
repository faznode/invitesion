<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-11 — session 49: the waiting list is seated by itself, and a waiting party reads a standing line
> WHAT: Worksheet of the forty-ninth session. Step E.4, slice 5, on the owner's three answers (D-139): seats that free up go to the waiting list, oldest first and only whole parties, inside the reply's and the override's transaction in both writers, and in a pass of its own after a content save for the TypeScript writer; a waiting party reads a standing line from its stored row; the promotion's outbox event is not built.
> STATUS: DONE for what it names; step E.4 stays IN PROGRESS (the engine's pass after a content save is not built).
> OWNER: Operator
> DEPS: docs/build/progress.md, docs/build/decisions.md (D-139), docs/build/open-questions.md (Q-O28), docs/systems/guest-management.md, lib/invitation/rsvp-promotion.ts, lib/invitation/rsvp-seat-waiting.ts, services/api/src/rsvp/promotion.rs
> GREP: worklog, session 49, E.4, slice 5, D-139, Q-O28, waiting list, promotion, seatWaitingList, seat_waiting_in, standing line, stillWaiting, oldest first, never split, repository replaced
> UPDATED: 2026-12-11

## Where the session started (07:08 UTC)
- The platform had replaced the repository: one commit on `master` (`5b63e94`) with its own `.gitignore`; the forty-eighth session's commits were no longer objects. The machine was the same one: the work folder, PostgreSQL on port 5433, the Rust toolchain with a warm target folder, the preview's server.
- `develop` fetched from GitHub at `f99fe8c`; the working files staged with the project's `.gitignore` gave tree `7b618ea`, exactly the forty-eighth session's last tree. Restore commit `1d9d94b`. The recipe is in `progress.md` §1.

## The owner's words (this session's goal)
1. Q-O28: seats that free up are filled automatically by the waiting list, oldest first, through both writers. A decline seats the next party in the same transaction. Raising or lifting a limit seats them in a separate pass after the save commits, never inside the content writer. A party that does not fit keeps its place and is never split. Add the vector cases and a database proof.
2. The returning guest's notice: a standing line whenever the stored row says the party waits, hidden once the wait ends. Test a page opened without the query.
3. Do not build the promotion outbox event.

## Progress log
- [x] The rule, pure: `lib/invitation/rsvp-promotion.ts`; 23 vector cases written by it (`promotion`).
- [x] The statements: `lib/invitation/rsvp-seat-waiting.ts`; called by the reply, the override and the content facade.
- [x] The proof on a database: `scripts/verify-rsvp-capacity.ts`, section 6.
- [x] The standing line: `components/invitation/guest-blocks.tsx`, `lib/invitation/guest-copy.ts`; `tests/e4-waiting-standing-line.test.ts`.
- [x] The engine's port inside both transactions: `services/api/src/rsvp/promotion.rs`, `seat_waiting_in` in `http.rs`; one new offline query.
- [x] End to end through each writer: one check in `scripts/verify-rsvp-api.ts`.
- [ ] The engine's pass after a content save. Not started.
- [ ] A screen read in a browser. Not done this session.

## What the engineer decided, and the owner may change (D-139, points 5 to 8)
- A party that does not fit does not hold up the parties behind it. The other reading stops the list at that party.
- One answer for the invitation: the party is seated only when it fits at every event with a limit, with the largest size it asked for.
- An event that left the schedule: one answer, the party is seated at what remains; an answer per event, it stays listed.
- The pass runs after every content save and restore while somebody waits.

## What went wrong on the way
- Eight unit tests pin the reply writer's source text (one update, one insert, the facade's one catch, the callers of the seat count). The seating statements were first written into `rsvp-commit.ts` and the facade; they moved to a file of their own, and three pins were changed in the open (`tests/e4-rsvp-waiting.test.ts`, `tests/e4-event-seats.test.ts`, `tests/b027-per-event.test.ts`).
- The pass first named the seated parties in the order the rows were read; the database returned updated rows last, so "oldest first" failed on a real database and not in the unit test. It now names them in the order they were seated.
- The new end-to-end check called the host's override without the owner's session; it failed through both writers alike and was corrected in the check.
- One command that started two jobs in the background held its shell for two minutes.

## Tests run
- `progress.md` §5, the 07:27 line, has every command with its result and its tree.

## Next action
- `progress.md` §2, the forty-ninth block, item 5: the engine's pass after a content save, then item 9.

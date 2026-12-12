<!-- SUMMARY (first 7 lines — greppable) -->
# Review of sessions 44 to 48: the capacity rule, the seat count and the waiting list in both writers
> WHAT: A review by a session that wrote none of it (the fifty-fifth, 2026-12-11) of the rule files sessions 44 to 48 added for step E.4: what was read line by line, what was not, what agrees between the TypeScript rule and the engine's port, and what was found.
> STATUS: The listed source review is complete through session 66. §3 records the remaining writers, promotion assertions and rollback control. This is not release acceptance or independent approval of the reviewing session’s changes.
> OWNER: Guardian (the reviewing session); the author sessions are 44 to 49
> DEPS: ../build/decisions.md (D-133 to D-139), ../build/audit-register.md (AR-86), ../../contracts/vectors/rsvp-capacity.json
> GREP: review, sessions 44 to 48, capacity, seats, waiting list, promotion, parity, engine, TypeScript, AR-86
> UPDATED: 2026-12-11 (session 66: upstream writers and transaction rollback, after session 65’s independent capacity calculations, host decisions, AR-91 and promotion. Originally written in session 55.)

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

## 3. Original scope left to review

**Session 64 (2026-12-11), follow-up to §11.** Read `event-seats-field.ts`, `rsvp-standing.ts`, the guests page's standing inputs and `event-seats.tsx`, and the guest notices in `guest-blocks.tsx` beside the standing-line and per-event tests. Emptying the field removes both keys and remembers the rule for re-entry. The host passes all rows of the invitation, not just the filtered guests. Seats and waits are separate, and removed or unlimited events with waits have a separate list. D-139 had one mismatch: a URL for Lunch could name it in the waiting reply when only Gala was stored. Reproduced with the renderer and corrected as AR-91. The title now comes only from events both visible and stored as waiting. A missing title falls back to generic wording. This does not claim independent review of the correction or a line-by-line review of every vector and caller.

**Session 65 (2026-12-11), independent reading of session 64.** In `components/invitation/guest-blocks.tsx`, the AR-91 change takes the intersection of the visible RSVP schedule and `readWaiting(guest.rsvpWaiting).events` before using the redirect ID. The URL cannot restore a removed event or a cleared wait. With two valid waits it may choose either one; otherwise the first visible wait in schedule order wins, not the first stored ID. `tests/e4-waiting-standing-line.test.ts` now covers that distinction. This is not a claim that every event in a damaged column is still offered.

Compared `lib/invitation/rsvp-waiting.ts` with `services/api/src/rsvp/waiting.rs` and the two readers of `contracts/vectors/rsvp-capacity.json` (`tests/e4-rsvp-waiting.test.ts`, `services/api/tests/rsvp_capacity_vectors.rs`). Both read 18 `waitingRead`, 17 `queued` and 6 `hostAnswer` entries. Both skip an invalid entry without dropping later valid ones, reject empty lists, retain the original join time, distinguish a missing answers column from a clear operation, remove queued per-event answers and clear only the overridden event for an event-specific host response. Code references traced to `rsvp-commit.ts`, `rsvp-decision.ts`, `rsvp-standing.ts`, `rsvp-promotion.ts`, guest and host actions and `rsvp/{http,decision,promotion}.rs`. This pass checks these functions and call locations, not every line of each upstream writer. Compared the promotion results separately: `rsvp-promotion.ts` and `rsvp/promotion.rs` both sort by timestamp then guest ID, consider whole parties, and apply each acceptance to the working rows before considering the next party. Read the schedules, allocations, waiting entries and expected seat changes for all 30 `promotion` cases: order, fit and invalid data (1–13), a shared response (14–18), independent events (19–23), and invitation restrictions (24–30). Cases 17 and 30 are easy to misread: `eventIds` are waits removed, not permissions granted. In case 30 the second promotion does not grant access to the restricted event. `tests/e4-rsvp-waiting.test.ts` now also checks reversed row order, one change per party, preservation of join times, cleared wait IDs, no input mutation and no further promotions on a second pass over the applied result.

**Additional independent check, 22:19 UTC.** The capacity file contains 194 records in 13 groups. A separate in-memory calculation, importing only the JSON and Node assertions, matched 89 expected outputs: `capacity` 13, `whenFull` 7, `seats` 5, `decisions` 19, `standing` 5, `eventSeats` 21 and `writes` 19. For a finite limit, the cross-check accepted any party no larger than its existing allocation or fitting alongside everyone else; otherwise it allowed queuing only with no existing allocation. Ineligible events counted zero, per-event answers were counted independently and a refusal took precedence over a queue. This recalculation was a review check, not a second implementation shipped in the product.

Read the 20 stored-setting cases (including rejecting partial schedules with an invalid setting), then the 14 `hostSeats` cases beside `decideHostRsvp` and `decide_host_rsvp`. For one overall answer a valid wait supplies the largest party, while a damaged list supplies no size. Per-event answers only inherit a wait for that event, and an existing confirmed count wins. A manual host confirmation and automatic capacity-limited promotion are deliberately different. These 34 are reviewed, not part of the 89 independent calculations. Together with 30 promotion and 41 waiting cases above this accounts for all 194 records. The remaining work is independent review of the new regression code and any upstream writers not yet read in full. No claim of a line-by-line review of the entire API.

**Session 66 (2026-12-11): remaining writer and assertion review on `8f50d82`.** The product files below have not changed in this session. This closes the outstanding source reading in this section, not release acceptance or independent review of the new session 66 checks. The original list and the open items at the end of §11 describe earlier checkpoints.

- Read the complete TypeScript `rsvp-decision.ts`, `rsvp-events.ts`, `rsvp-commit.ts`, `rsvp-writer.ts` and `rsvp-seat-waiting.ts` in `lib/invitation/` and `services/api/src/rsvp/{content,decision,http}.rs`. Traced `submitRsvp`, `updateGuestOperation` and `writeContent` at their calls. §§7–10 already cover the engine's JavaScript and rules ports. The registration form falls back to readable questions while an invalid event can drop the schedule as a unit. In both decisions, per-event answers are scoped to the events asked, and keeping an answer column is different from explicitly clearing it.
- The guest action selects one writer. An ambiguous engine reply is retried once with the same key, not through the other writer. The engine rechecks publication and expiry on the locked invitation using request time. The TypeScript decision precedes its transaction; the commit still checks live row existence and capacity with the schedule under lock. This is the accepted AR-87 distinction, not a proposed expansion or fix. With capacity, the TypeScript writer checks whether other parties wait before invoking promotion. The engine checks the queue inside its pass. With no limit, neither guest reply scans all rows to seat a stale wait.
- Guest and host updates lock the invitation before the guest. Keys where used, answer changes, analytics and promotion share the write transaction. The host override repeats the decision on the locked rows and can deliberately confirm above capacity. A targeted override clears only that wait. A successful content save or restore is different: the content commit precedes a separate pass, chosen by the RSVP backend, not by the content backend. The pass takes the invitation ID and two flags; it rereads the live schedule under lock if anyone may be waiting. It never accepts party selection or headcounts from the caller. An error in that second transaction does not undo the content save. An empty pass and a second pass over unchanged results are no-ops. No new notification or scheduled retry was introduced.
- Read the session 65 test in `tests/e4-rsvp-waiting.test.ts` against both implementations of promotion. Reversing rows exercises input order, the clone checks mutation, the guest map checks uniqueness, and applying changes preserves absent versus null answers. Removed wait IDs are not necessarily newly granted permissions. A remaining wait keeps its original time. The second pass is a fixed-point check for the recorded inputs, not a proof for all possible configurations. The multiple-wait renderer test uses a different order for the schedule and waiting entries; a stale link must fall back to the first visible current wait. The focused E.4, AR-87 and RSVP writer suite passed 83/83. As a further independent check, enumerated all 148 input orderings of the 30 recorded promotion cases, not just forward and reverse. For each, the TypeScript result matched the checked JSON in order, the inputs matched a deep copy, and applying the changed columns then running the pass again returned an empty list.
- **Rollback control on PostgreSQL 16.16:** with the TypeScript writer on the disposable database of `82d8d21`, start with two seats occupied by one party, then waits for two and one. Inside a savepoint, decline the seated party, observe the first waiting party confirmed, the second still pending, five total analytics entries and the new key, then deliberately throw before commit. The complete guest rows, analytics and key query matched the pre-decline snapshot. Retrying that same key succeeded once. Its twin changed nothing. After removing the limit the pass seated the last party, and repeating it changed nothing. The enclosing transaction rolled back the fixture and a final read confirmed it was gone. This one-off database experiment was not an engine run or a change to the database schema.

### Original list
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

## 7. Third reading (fifty-eighth session, 2026-12-11)
Read by a session that wrote none of it. **Read whole:** `services/api/src/rsvp/js.rs` (307 lines) beside the ECMAScript rules and zod 3.24.4's pattern it ports. Each doubt was run on Node 24.16.0 (V8 13.6), the engine the TypeScript writer runs on. This is the first half of item 1 of §5. Of the second half, §8 below has `rules.rs` lines 1 to 111 beside `rsvp-rules.ts`. **Not read: `rules.rs` lines 135 to 563, and `rsvp-events.ts`.** They are still the first thing for the next reviewer.

**What agrees.**
1. `is_js_whitespace` is the set `trim()` removes: tab, vertical tab, form feed, U+FEFF, the space separators (U+0020, U+00A0, U+1680, U+2000 to U+200A, U+202F, U+205F, U+3000) and the four line terminators (U+000A, U+000D, U+2028, U+2029). U+0085 and U+200B are outside it, as in ECMAScript.
2. `utf16_len` counts UTF-16 code units, which is what `string.length` and zod's `.max(n)` count.
3. `js_number` on every decimal form: an empty or whitespace-only string is 0; a sign is allowed before a decimal literal and before `Infinity` and nowhere else (`-0x10`, `+-3` and `+` are NaN); `3.`, `.5`, `5.e3` and `1e400` read as V8 reads them; `-0` keeps its sign; a digit that is not ASCII is NaN. Rust's `f64` parser only sees strings `is_decimal_literal` let through, so its own `inf` and `nan` spellings are never reached.
4. `json_integer` judges the value, as `Number.isInteger` does: `7.0` is an integer, a string and a boolean are not.
5. `datetime_parts` is zod's pattern: four digits of year, real calendar days, the leap rule (zod's five alternatives for 29 February are the Gregorian rule for the years 0000 to 9999, which is `is_leap_year`), an upper-case `T`, hours to 23, minutes and seconds to 59, seconds optional, a fraction only after seconds and of one digit or more, then `Z` or a signed offset of two and two digits with an optional colon, and nothing after it. No index passes the end of the input.
6. `days_from_civil` is Hinnant's algorithm unchanged. `date_parse_ms` subtracts the offset with the right sign and answers None for an offset hour above 23 or a minute above 59, where V8 answers NaN.

**What differs: AR-88, new and open.**
1. **A fraction of seconds of ten digits or more that begins with a zero.** `datetime_parts` keeps the first three digits of the fraction (line 158; the comment above it says V8 does the same). V8 does not. Measured on Node 24.16.0 as `Date.parse('2026-11-06T18:00:00.<fraction>Z')` minus the same instant without a fraction:

| Fraction | Digits | V8, ms | `js.rs`, ms |
|---|---|---|---|
| `.0123456` | 7 | 12 | 12 |
| `.012345678` | 9 | 12 | 12 |
| `.0123456789` | 10 | 123 | 12 |
| `.0012345678` | 10 | 12 | 1 |
| `.0001234567` | 10 | 1 | 0 |
| `.09999999999` | 11 | 999 | 99 |
| `.1234567891` | 10 | 123 | 123 |
| `.000000000001` | 12 | 0 | 0 |

   zod 3.24.4 accepts each of these strings (checked for `.0123456789`). **The engine's column is read from the source, not run:** the engine's own test table has `.000000000001` and `.123456`, and no row that tells the two rules apart. Every measured row fits this rule for V8, which is stated from knowledge of its date parser and was not read in its source in this session: drop the fraction's leading zeros, keep nine digits of what is left, and divide by ten to the power of the fraction's length minus three, the length capped at nine. Up to nine digits the two rules give the same value.
   **Where it can matter.** `date_parse_ms` reads a waiting party's `joinedAt` (`promotion.rs` line 76, `waiting.rs` line 37), which orders the waiting list. Both writers keep a stored `joinedAt` as it is. The TypeScript writer stores `now.toISOString()`, three digits. The engine stores `iso_millis(now)`, three digits as well (`rsvp/http.rs` line 271; traced later in the same session). So for `joinedAt` a fraction of ten digits is in a row only when something other than the TypeScript writer put it there.
   **Corrected in the same session: `date_parse_ms` has four callers, not two, and the other two read what a host writes.** The first version of this paragraph ended "no reply written through that writer reaches the difference". That was wrong. The search for callers had looked for `date_parse_ms(`, and two places pass the function without a bracket: `rsvp_deadline_passed` (`rsvp/rules.rs` line 94), the RSVP deadline, and the content rule on an event's start and end (`content/rules.rs` line 514). The schema accepts a fraction of any length for both (`z.string().datetime({ offset: true })`), so a host can store such a value with a hand-made request. The editor's own pickers cannot: `fromDateTimeLocal` (`lib/invitation/datetime-local.ts` line 115) writes seconds and an offset and no fraction. Run on Node 24.16.0: zod accepts the deadline `2026-11-06T18:00:00.0999999999+07:00`, and V8 reads it 900 ms later than its first three digits give. For those 900 ms the TypeScript writer still takes a reply that the engine, by its rule, refuses as past the deadline. The window is under one second and needs a value no picker writes; it is a difference between the two writers all the same.
2. **`Number()` of a hexadecimal, octal or binary literal above 2^53.** `js_number` adds digit after digit in an `f64` (lines 75 to 82), which rounds at each step; V8 rounds the whole literal once. `Number('0x200000000000011')` is 2^57 + 32 in V8 and 2^57 by the engine's arithmetic (the same additions run in JavaScript, not the engine itself). The only caller is `requested_headcount`, and `rsvp_attendance` clamps the result to 1…allowance, so both values store the same headcount. No decision differs.

Neither was changed in this session. An engine change ends with job `rust`, and which side moves is not an engineer's to choose: `js.rs` follows V8's arithmetic, with shared vectors for the rows above, or both suites refuse a fraction longer than nine digits, which changes what both accept.

## 8. Third reading, continued: `rules.rs` lines 1 to 111 beside `rsvp-rules.ts` (fifty-eighth session, 2026-12-11)
**Read whole, side by side:** `lib/invitation/rsvp-rules.ts` (94 lines) and `services/api/src/rsvp/rules.rs` lines 1 to 111. Added later in the same session: `rules.rs` lines 113 to 134 beside `lib/invitation/event-eligibility.ts` lines 18 to 49 (item 6 below). **Not read:** `rules.rs` lines 135 to 563 (everything ported from `rsvp-events.ts` and `rsvp-questions.ts`), `rsvp-events.ts`, and `event-eligibility.ts` from line 50 on.

**What agrees.**
1. `isRsvpStatus` and `parse_rsvp_status`: the three stored words, compared exactly, and `MAYBE` only while the caller says its flag is on.
2. `requestedHeadcount` and `requested_headcount`: a missing field and an empty one are 1; any other string goes through `Number` (`js_number`), so a string of spaces is 0 and `0` is 0 in both.
3. `rsvpAttendance` and `rsvp_attendance`: 0 on a decline, nothing for "maybe", otherwise the request truncated and held to 1…allowance; a request that is not finite is 1; an allowance of 0 or less is 1. The TypeScript also treats an allowance that is not an integer as 1; the engine's allowance is an `i64`, so it cannot be one.
4. `rsvpClosedReason`, `rsvp_closed_reason` and `section_closed_reason`: "disabled" only when `enabled` is false, then the deadline. The engine's section holds a plain `bool`; `content.rs` line 232 reads a missing `enabled` as true, which is what `enabled === false` asks.
5. `rsvpDeadlinePassed` and `rsvp_deadline_passed`: an empty or missing deadline never closes; closed from the deadline's instant on; a deadline V8 reads as NaN never closes. **They differ where AR-88 says** (a fraction of ten digits or more that begins with a zero), and nowhere else that this reading found.
6. The invited events (`rules.rs` lines 113 to 134, `event-eligibility.ts` lines 18 to 49). `readInvitedEventIds` and `read_invited_event_ids` keep the stored strings that are usable event ids and nothing else; anything that is not an array gives none. `is_event_id` (`content.rs` lines 185 to 187) is `EVENT_ID_PATTERN` (`/^[a-zA-Z0-9_-]{1,80}$/`, no flag): every character it allows is ASCII, so the engine's count of bytes is the pattern's count of characters. `eventVisibleTo` and `event_visible_to`: open when the flag is off, when the event is not invite-only, and to the owner; otherwise only to a guest whose stored ids hold the event's id. An event without an id is hidden from a guest in both.

**Not ported, and no engine caller found by a search for their names:** `rsvpCounts`, `rsvpSummary`, `rsvpDefaultCount`, `RSVP_ANSWER_TEXT`. They serve the host's dashboards and the form.

**What this reading changed.** It found the two callers of `date_parse_ms` that §7's first version had missed, and with them AR-88's reach (§7, the corrected paragraph).

## 9. Fourth reading (fifty-ninth session, 2026-12-11)
Read by a session that wrote none of it. Two things: AR-88 run on the engine itself, which §7 left open, and the next part of item 1 of §5: `services/api/src/rsvp/rules.rs` lines 135 to 228 beside `lib/invitation/rsvp-events.ts` lines 1 to 110. **Not read: `rules.rs` lines 229 to 563 and `rsvp-events.ts` lines 111 to 248.** They are the first thing for the next reviewer.

**AR-88, run, then fixed.** §7 gave the engine's column from its source. A test with 20 rows measured on Node 24.16.0 (`fraction_of_seconds_follows_v8` in `js.rs`) ran on the unchanged engine and failed on six:

| Fraction | Digits | V8, ms | The engine before the fix, ms |
|---|---|---|---|
| `.0123456789` | 10 | 123 | 12 |
| `.0012345678` | 10 | 12 | 1 |
| `.0001234567` | 10 | 1 | 0 |
| `.0999999999` | 10 | 999 | 99 |
| `.09999999999` | 11 | 999 | 99 |
| `.00000000012345678912` | 20 | 123 | 0 |

The first five are §7's rows, now run. The sixth is new: after nine or more zeros V8 still reads the digits that follow, which the rule of §7 already said. The other fourteen rows agreed, among them every fraction of up to nine digits. Five shared cases on an RSVP deadline (`contracts/vectors/rsvp-rules.json`, list `closed`) showed the same as a decision: the TypeScript rule passed them, and the unchanged engine answered "deadline" half a second early on the first. The owner's word was to fix it (D-155). `v8_fraction_millis` now reads the fraction as V8 does (commit `75d49ee`, tree `eedaada`); the 20 rows and the shared cases pass, and job `rust` whole passes on that tree. Two shared cases for the schedule rule followed (commit `eb2548e`): by V8's reading an end at 500 ms is not after a start of `.0999999999`, and the engine as it was before the fix stored that save, which the TypeScript writer refuses. AR-88's second finding, a non-decimal literal above 2^53, is as §7 left it.

**What agrees in `rules.rs` lines 135 to 228.**
1. `per_event_rsvp_events` and `perEventRsvpEvents`: nothing is asked one by one unless the flag is on, the host's switch is exactly `true`, and at least two events carry an id.
2. `read_event_answers` and `readEventAnswers`: anything that is not an object reads as no answers; an entry counts only when its key fits the id pattern (1 to 80 of `a-z`, `A-Z`, `0-9`, `_`, `-`; the engine counts bytes, which for these characters are the characters) and its value has exactly the two keys `status` and `attending`, a status of the three stored words, and an attendance that is null or an integer from 0 to 100,000 judged by value (`7.0` counts, `"7"` does not). A malformed entry costs only itself on both sides.
3. `overall_from_events` and `overallFromEvents`: attending if any event is, with the largest count and 1 where a count is missing; else maybe with no count; else declined with 0. No answers at all is declined with 0 on both sides.
4. `parse_event_answers` and `parseEventAnswers`: every asked event needs a valid status, the refusal names the first that has none, attendance follows the single RSVP's rule, and the overall answer is taken from all of them. `merge_event_answers` and `mergeEventAnswers`: fresh answers over stored ones, and answers to events no longer listed stay.

**What differs: AR-89, new and open.** The id pattern accepts `__proto__`. The TypeScript rules keep answers in a plain object and assign under the event's id (`rsvp-events.ts` lines 45 and 84), and an assignment to that name changes the object's prototype; it stores nothing. Run on Node 24.16.0 with the project's own functions:

| Asked | The TypeScript rules answer |
|---|---|
| `eventsWithIds` and `perEventRsvpEvents` for two events named `__proto__` and `b` | both are kept and both are asked |
| `parseEventAnswers`: attending with 2 people for `__proto__`, declined for `b`, allowance 4 | ok; the answers hold `b` alone; overall declined, 0 people |
| `readEventAnswers` of a stored object with both entries | `b` alone |
| the answer of an unanswered event named `constructor`, read from an empty result | a function, not nothing |

The engine keeps answers in a `BTreeMap` (`rules.rs` line 160) and inserts under the id (line 217), so by its source it keeps both answers and gives attending with 2 people. **The engine's side is read, not run.** Where it can matter: the editor mints `ev-` plus ten characters and never writes such an id; `assignIds` keeps the first holder of any id the pattern accepts, so a host's hand-made save could name an event of that host's own invitation so. The content schema accepts the id and keeps it (`detailConfigSchema.safeParse`, run on Node 24.16.0); the save route itself was not called. Then that one event's answers are lost under the TypeScript writer, and the two writers store different overall answers. No other invitation is touched, and the assignment changes one local object's prototype, never `Object`'s. Nothing was changed: which side moves is not an engineer's to choose (the row AR-89 names the two fixes).

**One pair further, not counted in the bounds above.** `single_answer_event_answers` (`rules.rs` lines 250 to 271) beside `singleAnswerEventAnswers` (`rsvp-events.ts` lines 105 to 117). The outcomes agree: with the flag off the column is left alone; with nothing listed it is cleared; with exactly one asked event that event's answer is merged over the stored ones; in every other case it is left alone. The engine also leaves it alone when the one asked event has no id, which the TypeScript type rules out. For AR-89 this path behaves differently from the per-event path, run on Node: with the one asked event named `__proto__` the function returns `{"__proto__":{"status":"CONFIRMED","attending":2}}` (a computed key defines the name instead of assigning to it), so the TypeScript writer stores the entry, and `readEventAnswers` of that stored text gives `{}`. The lines between and after (229 to 249, and from 272) are not read.

**Not traced.** The engine keeps the events that have an id; the TypeScript side gives every event an id first (`eventsWithIds`). They agree when every caller of `per_event_rsvp_events` hands it events that went through `key_stored_events`. The callers were not read.

## 10. Fifth reading (sixtieth session, 2026-12-11)
Read by a session that wrote none of it: `services/api/src/rsvp/rules.rs` lines 229 to 563 and `lib/invitation/rsvp-events.ts` lines 111 to 248, the rest of item 1 of §5. AR-89 was fixed in the same session on the owner's word (D-156), and the reading found the two places the fix had to reach beyond the three functions the owner named.

**Read side by side, and they agree.**

| TypeScript (`rsvp-events.ts`) | Engine (`rules.rs`) | What was compared |
|---|---|---|
| `singleAnswerEventAnswers` | `single_answer_event_answers`, lines 250 to 271 | The three outcomes: the flag off leaves the column, no listed event clears it, exactly one asked event merges that one answer over the stored ones. The engine also leaves the column when the one asked event has no id; `per_event_rsvp_events` returns only events with an id (line 149), so the decision cannot reach that arm. |
| `overallFromAskedAnswers` | `overall_from_asked`, lines 471 to 488 | The order of the rules, and that the people are known only when every attending answer has a count. The TypeScript read an answer through the prototype chain, by truthiness: AR-89, fixed (an own entry now). |
| `hostRsvpUpdate` | `host_rsvp_update`, lines 500 to 563 | Branch by branch: the refusal of an event id that is not asked; without answers per event, the refusal of any event id, the kept count, the waiting party's largest size for attending only, 0 for a decline, the column cleared only when the flag is on and nothing is listed; with answers per event, no answer yet removes the entry, attending keeps a count the guest gave for that event, else the seats the party waits for there, else unknown, and the overall answer follows. The TypeScript built the next answers in a plain object: AR-89, fixed. |
| undefined, null, a value | `Column::Keep`, `Clear`, `Set`, lines 230 to 248 | A cleared column is SQL NULL on both sides. |

**Read, with no counterpart in `rules.rs`:** `eventRsvpSummary`, `exportedEvents` and `eventAnswerCells` (lines 208 to 248 before the fix). They serve the host's page and the export, which the engine does not render. The summary reads an answer as an own entry since the fix.

**`rules.rs` lines 273 to 442 beside `lib/invitation/rsvp-questions.ts` lines 46 to 155, read side by side after the fix was committed.** `parse_one` and `parseOne`: line breaks read as LF, values trimmed and blanks dropped; a multiple choice de-duplicated in order with every value an option; more than one value for a single answer refused; a number of one to six ASCII digits up to 100,000; a text measured in UTF-16 units against 500 or 2,000. `condition_values` and `conditionValues`. `question_applies` and `questionApplies`: a missing source or a cycle never holds, and a number is compared as its decimal text. `parse_rsvp_answers` and `parseRsvpAnswers`: a decline stores none; the questions are walked in the host's order; an answer whose condition does not hold is dropped before it is judged; "required" holds for attending only. **They agree, except in what holds the answers:** the TypeScript keys two plain objects by question id, the engine a `BTreeMap`. Run, and a finding: **AR-90**, the root cause of AR-89 in the answers to a host's questions. Run on both sides later in the session: a question that depends on one named `__proto__` loses its answer on the TypeScript side, and the engine stores both.

**With no counterpart on the engine:** `readStoredAnswers`. The engine never reads what that column holds: its sources name the stored question answers in nine lines, which build the value, write it (`http.rs` lines 291 and 297) and ask in one roster query whether it is null (`roster/http.rs` line 738). The TypeScript reads it for the host's summary and the export alone. `canEverApply`, `askableQuestions`, `conditionText` and `answerCell` serve the page and the export too.

**Traced (left open by §9): every caller of `per_event_rsvp_events` hands it events that went through `key_stored_events`.** It has four callers in the engine's sources (`decision.rs` lines 101 and 165, `http.rs` line 202, `promotion.rs` line 60), and each passes the events of an `RsvpConfig`. An `RsvpConfig` is built in one place, `read_rsvp_config` (`content.rs` line 398), which keys the events (line 400), or it is the empty default; no line of the engine's RSVP or roster sources sets its events afterwards. The field is public, so this holds by today's callers and not by the type.

**Traced too.** A waiting party's size is bounded on both sides when the column is read: a whole number from 1 to 100,000 (`readWaiting`, `rsvp-waiting.ts` line 43; `read_waiting`, `waiting.rs` lines 47 and 48), and `decide_host_rsvp` gets the waiting events through `read_waiting` alone, so `i64::try_from` in `host_rsvp_update` cannot fail. The host's status is the same four words on both sides, matched exactly: `HOST_RSVP_STATUSES` (`rsvp-decision.ts` line 161), and `HostStatus::parse` with the stored statuses (`rules.rs` lines 32 to 39 and 452 to 454); neither side reads the "maybe" flag for the host.

**What is left of `rules.rs`:** nothing. With this reading it is read whole beside the TypeScript it ports.

## 11. Session 63, 2026-12-11: reconcile §5 and follow the waiting column

**§5 has no outstanding item.** The reading of `js.rs` is §7 and the comparison of `rules.rs` is §§8–10. §6 records the transaction reading and the correction of AR-86 (c) on `4ad3429`. The engine job passed whole on `96fb0fe` this session. The older OPEN cell in §4 states the finding at the time, not a request to repeat it.

**Migration and roster, from §3.** Migration `0035_guest_rsvp_waiting.sql` is one nullable JSONB column, no default. Confirmed on the scratch database migrated by job `database` through `information_schema.columns`. The roster's undo predicates (`lib/invitation/roster-next.ts`, `undoImportNext`; `services/api/src/roster/http.rs`, `undo_rows`) agree: neither directly reads `rsvp_waiting`. Both count an analytics row for that guest as activity. A guest reply that queues inserts the RSVP analytics row in the same transaction (`lib/invitation/rsvp-commit.ts` and `services/api/src/rsvp/http.rs`). This is a source comparison, not a test of undo after analytics retention.

**Seat input.** `lib/invitation/event-seats-field.ts` removes capacity and the full-event rule together when emptied. The component can keep the choice while typing; it is not a saved rule without a limit. The field never writes a guest. A separate pass after commit can seat waiting guests (`lib/invitation/content.ts`, D-141). The field's older comment that saving events never touches the waiting list describes the content write alone, not the result after that pass.

Still to review independently: the two waiting notices, the host's lists, remaining callers and the tests and vectors listed in §3. This is not an independent review of the profile code written in session 63.

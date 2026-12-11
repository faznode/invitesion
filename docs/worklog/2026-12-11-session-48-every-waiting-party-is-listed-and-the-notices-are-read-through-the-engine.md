<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-11 — session 48: every waiting party is listed, and both guest notices are read in a browser through the engine
> WHAT: Worksheet of the forty-eighth session. Step E.4, slice 4: the guests page lists every waiting party, also for an event without a limit or no longer on the schedule, and names free seats beside a waiting list (D-138); the two guest notices were read in a rendered browser through the engine, with a control that stops the engine; a seeder puts the preview's fixtures into a real PostgreSQL database so that reading can be repeated.
> STATUS: DONE for what it names; step E.4 stays IN PROGRESS (the promotion as an outbox event waits for a consumer and Q-O18; whether lifting or raising a limit seats the list is the owner's).
> OWNER: Operator
> DEPS: docs/build/progress.md, docs/build/decisions.md (D-138), docs/systems/guest-management.md, lib/invitation/rsvp-standing.ts, scripts/dev/seed-fixtures.ts
> GREP: worklog, session 48, E.4, slice 4, waiting list, no limit, removed event, waitingWithoutStanding, engine in a browser, seed-fixtures, BACKEND_RSVP, scaffold, case 3
> UPDATED: 2026-12-11

## Where the session started (06:26 UTC)
- A stock scaffold with no repository (the handoff's case 3), on a machine seconds old: no `.git`, no work folder, the platform's starter files.
- `git init`, then `develop` fetched from GitHub: `f99fe8c` (tree `73ef98b`). **GitHub's `develop` holds the forty-seventh session whole**, so nothing had to be recovered from a reflog or a bundle. The checkout was clean after ten untracked starter files were removed; `.gitignore` is the project's (77 lines).
- Recorded before any change: branch `develop`, commit `f99fe8cfb6db5b137e5b205a3176e140924a7246`, tree `73ef98b626b03322220b4c14de19f8e0cdb77318`, `git status --short` empty.
- Installed side by side in the background while the previous session's log was read: the dependencies (done 06:27:40), the pinned Rust toolchain (06:28:23), PostgreSQL 16 on port 5433, and the engine's test build in the jobs' target folder.

## Goal
The owner's word: verify where the previous session stopped and continue with what is unfinished. `progress.md` §4 item 000 named it: the waiting list of an event whose limit was lifted (D-137, point 6), the promotion's outbox event once it has a consumer, and the two guest notices through the engine in a browser.

## What was built
1. **Every waiting party is listed (D-138).** `waitingWithoutStanding` (`lib/invitation/rsvp-standing.ts`) returns each event that somebody waits for and that has no standing: an event that stores no capacity any more, and an event the schedule no longer has. The schedule's events come first in its order, then the removed ones by id; a damaged waiting value is nobody's wait. `eventStandings` is unchanged.
2. **The panel.** `SeatsPanel` (`app/(customer)/dashboard/invitations/[id]/guests/event-seats.tsx`) takes `unlisted` and draws "Still waiting, with no seat limit to wait for" with one card per such event ("No seat limit" or "Removed from the schedule") and its parties in the order they joined. It is drawn when only unlisted parties exist too. An event's card names free seats beside a waiting list: "22 seats free and 1 party waits. Nobody moves up by itself: record a party's answer below to seat it."
3. **The editor's note is true again.** The seats field said the Guests page lists who waits only for an event with a limit; it now says the page keeps listing them and nobody is seated by itself (`editor-event-seats.tsx`).
4. **Nothing is seated automatically.** No writer and no engine code changed: lifting a limit, raising one and removing an event still leave every guest's row as it was (D-137, point 5). Whether any of them should seat the list stays the owner's.
5. **A seeder for the engine's browser reading.** `scripts/dev/seed-fixtures.ts` puts the preview's fictional fixtures into a freshly migrated PostgreSQL database. It refuses a database that is not on this machine and one that already holds a user.

6. **AR-79: the TypeScript override reads the schedule under the lock.** `updateGuestStatus` (`app/(customer)/dashboard/invitations/[id]/guests/actions.ts`) took the invitation's lock with a statement that selects the id, and decided from the schedule its page had loaded before the transaction. The engine's override reads `config` in the locking statement. The TypeScript one now does the same, so a schedule saved in between cannot make the two writers ask different events of one guest. Found by reading the forty-seventh session's change beside the engine's.

## Tests
- `tests/e4-rsvp-waiting.test.ts`: one new test for AR-79 (the invitation's lock, the schedule read from it, the guest's row, the decision, in that order; the engine's statement).
- `tests/e4-seats-field-and-standing.test.ts`: two new tests. The rule over seven rows (a lifted limit, two removed events, a party that waits for two events, a damaged value), and that every waiting entry is listed exactly once across the standings and the unlisted events; the page and the panel in their sources (the panel has no form, no action and no writer).

## Checks
- Code commit `b9cfb0c` (tree `d965578`); the seeder is `0bf6ad6` (tree `5d24189`).
- `tsc --noEmit` exit 0 (06:30:32 UTC). The five test files of the seats and the waiting list: 45 of 45. The whole unit suite on the files of `b9cfb0c`: 1410 of 1410, exit 0. `node scripts/check-english-only.mjs` OK.
- Job `app` whole, from the working files of `0bf6ad6` (tree `5d24189`), no server on port 3000: PASS, 8 of 8 steps, 251 s (06:35:14 to 06:39:25 UTC).
- After it: commit `07a1193` (tree `fda9af6`), AR-79. On its files: `tsc --noEmit` exit 0; job `database` whole PASS, 16 of 16 steps, 31 s (06:39:39 to 06:40:10 UTC); the whole unit suite 1411 of 1411 (06:40:11 to 06:42:06 UTC); job `rust` whole PASS, 23 of 23 steps, 272 s (06:40:10 to 06:44:42 UTC), whose RSVP step drives the real TypeScript action and the engine's override and compares the rows.
- The changed override in the preview's browser: a waiting party of 2 on an event with 1 seat, the host's "Confirmed": "Nobody is waiting.", the row `CONFIRMED` with 2 and no waiting list.

## Read in a rendered browser through the engine (06:32 to 06:35 UTC)
The setup: a scratch database on the real PostgreSQL (migrated by drizzle-kit, 36 migrations; seeded by the new seeder: 64 templates, 7 users, 8 invitations, 71 guests, 6 orders); the engine's binary on port 8090 against it; the development server on port 3000 with `BACKEND_RSVP=rust`, the engine's address and secret, and `POSTGRES_URL` naming the scratch database. Fixture mode stayed on; its in-process database could not bind the port PostgreSQL holds and said so, and the application read the real database. The event's seats were written by SQL into the scratch database; every reply was a real click on "Yes, I'll be there" on a guest's personal link at 430 by 900.
- **The waiting notice.** One event with 1 seat and a waiting list, 18 seats already taken. The reply of a party of 2 answered `?rsvp=waiting&rsvpe=ev-s48` and the page read: "This event is full, so you are on the waiting list. You do not have a seat yet. The host decides who gets a seat that becomes free." The row: `PENDING`, no count, `rsvp_waiting` with the event and a party of 2.
- **The full notice.** The same event without a waiting list. Another guest's reply answered `?rsvp=full&rsvpe=ev-s48&rsvps=0` and the page read: "Your reply was not saved because this event is full." The row was unchanged.
- **The control.** With the engine stopped, a third guest's reply answered `?rsvp=retry` with "We could not confirm that your reply was saved because of a connection problem. Please send it once more; the same answer will not be counted twice." and its row was unchanged. So the replies above were written by the engine.
- **The new panel, as the fixture host, on the same server.** Seats raised to 40: "18 of 40 seats taken, 22 seats left", the waiting party, and the line about free seats. The limit lifted: "Still waiting, with no seat limit to wait for", "Reception, No seat limit", the party of 2. The event replaced by another one with 30 seats: that event's own card, and "An event no longer on the schedule, Removed from the schedule" with the party of 2.
- Not read this way: the host's override through the engine. It asks an owner token, and fixture mode signs none; job `rust` holds that path.

## Seen on the preview afterwards (fixture mode)
- An invitation that stores no event, with one waiting entry for an event the schedule does not have: the guest chooser counted "Waiting for a seat 1", and the guests page, which drew no seats panel before D-138, listed the party under "An event no longer on the schedule". Before this session that count led to a page that showed nobody.

- Two facts for Q-O28: a waiting guest who opens its link again reads no notice that it still waits (the notice is shown only in the answer to the reply that queued it); and its own next "Yes" is saved and ends the wait once the event has no limit (`CONFIRMED` with 2, no waiting list).

## Found while reading the forty-seventh session's work
- AR-79 (above): found, fixed and pinned.
- `progress.md` said the capacity check compares "`rsvp_waiting` and `updated_at` too". The `guests` table has no such column. The check itself is right (it compares the whole row as JSON); the sentence is corrected.
- This is not the review hard rule 3 asks for. A second session read the forty-seventh session's log and records, ran its tests, and read the engine's path in a browser; it did not review the diff of sessions 44 to 47 line by line.

## Said plainly
- The block in `progress.md` §2 was written after the first code, not before it as the loop asks: the turn's first minutes went to the restore, the installs and the previous session's log.
- AR-79's statement reads `config` as the driver returns it and parses it when it arrives as text. A stored config that is a bare JSON string would make that parse throw instead of refusing; no writer can store one (the strict schema), so it is named here and not built around.
- The whole unit suite on the last tree (`4e00d3f`): 1411 of 1411 (06:46:54 to 06:48:06 UTC).

## Not done
- The promotion as an outbox event: nothing consumes one, and automatic sending is Q-O18.
- Job `product-gates` on this session's tree: no guest page changed, and it needs the browser tools of `scripts/dev/bootstrap-sandbox.sh`. It last ran whole in the forty-first session.
- Job `app` did not run again after AR-79's fix; the type check, the unit suite and jobs `database` and `rust` did.
- The line-by-line review by a second session.

## Next action
- The owner's word on what a lifted or raised limit does to the waiting list (Q-O28; D-138, point 2), and on Q-O18 before the outbox event.
- A new session on a stock scaffold: fetch `develop` from GitHub first; if it is at or past this session's last commit, nothing else is needed.

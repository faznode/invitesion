<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-10 — session 44: the TypeScript writer counts seats, and a waiting party is a column
> WHAT: Step E.4, slice 3, part 2 for the TypeScript reply writer (D-134): the count under the invitation's lock, the waiting list as `guests.rsvp_waiting`, the follow-up lists, the host's override; the deadlock the first build made and its fix.
> STATUS: HANDED OFF. The engine's half of part 2 is not started; `docs/build/progress.md` §2 names every place.
> OWNER: The engineer of the forty-fourth session
> DEPS: ../build/progress.md, ../build/decisions.md (D-133, D-134), ../build/phases.md (E.4), ../systems/guest-management.md
> GREP: worklog, session 44, E.4, capacity, waiting list, rsvp_waiting, commitGuestRsvp, for no key update, deadlock
> UPDATED: 2026-12-10

## What was asked
The owner: build part 2 of step E.4's slice 3 and slice 4. A waiting party is stored in a separate column, with no fifth status, and the "unanswered" list and the reminders take that column into account. The home page's fonts wait for the owner's rebuild of that page.

## What was built
- `guests.rsvp_waiting` (migration `0035_guest_rsvp_waiting`) and its pure rules, `lib/invitation/rsvp-waiting.ts`.
- `commitGuestRsvp` (`lib/invitation/rsvp-commit.ts`), the TypeScript writer's one transaction, called by `submitRsvp`. Lock order: the invitation's live row `for no key update`, the guest's row, the key.
- Two notices on the guest page (`rsvp=full`, `rsvp=waiting`), `followUpKind` leaves a waiting party out, and the host's override takes the lock and ends a wait.
- `scripts/verify-rsvp-capacity.ts`, the proof on a database, and `tests/e4-rsvp-waiting.test.ts`.

## What went wrong, and what it teaches
1. **The first commit (`349ce09`) was made before the whole unit suite ran. Twelve tests failed on it.** They pin the source text of the reply writers. Run the whole suite before the first commit of a change to a writer; the step's own test files are not enough.
2. **The first build locked the invitation's row `for update` and deadlocked against the engine's writer** (job `rust`, step "rsvp end to end", tree `bf3e932`, PostgreSQL 40P01). An insert that names the invitation takes `for key share` on its row. The lock is `for no key update`. D-133 point 7 had told the engine `for update`; D-134 point 5 corrects it.
3. The new database proof did not catch the deadlock, because it runs the TypeScript writer alone. Only the end-to-end step with both writers did.

## Checks
`scripts/verify-rsvp-capacity.ts` 21 of 21. Job `database` PASS on tree `bf3e932`. `tsc --noEmit` exit 0 on tree `b95a747`. **The second half of job `rust`, from an export of commit `6d055d5` (tree `b95a747`), filtered with `CI_ONLY`: 18 of 18 steps ok, none failed, 93 s (20:38:49 to 20:40:22 UTC), every end-to-end step through both writers, among them "one form in flight on both writers at once, no deadlock", the check that had failed on tree `bf3e932`.** **The whole unit suite on that tree: 1389 of 1389, exit 0 (20:40:22 to 20:41:43 UTC).** **On the preview's server, in a browser, through the real page and the real action (20:44 to 20:45 UTC; an event with a capacity was written by hand into the fixture invitation and the rows were restored afterwards): with 18 of 18 seats taken and the list on, a reply ended at `?rsvp=waiting&rsvpe=ev-gala` and the row read `PENDING` with `rsvp_waiting` set; with 1 seat left and no list, a party of two ended at `?rsvp=full&rsvpe=ev-gala&rsvps=1` and nothing was stored; with room, a reply ended at `?rsvp=saved`.** The two sentences were read in the page's HTML and are rendered in every layout by a unit test (`tests/b027-per-event.test.ts`); The waiting sentence was then looked at in a screenshot of the preview (20:48 UTC): it stands above the form in the page's green notice, the one "saved" uses. The "full" sentence was looked at the same way (20:48 UTC): the page's red notice above the form, "Only 1 seat is left for you". **The last code commit is `480118b` (tree `ed31bef`: one more test and two comments): `tsc --noEmit` exit 0 and the whole unit suite 1390 of 1390, exit 0 (20:46:08 to 20:47:31 UTC).** Not run: job `app`, the first half of job `rust`.

4. **The preview's database is in memory.** **The preview's database is in memory and is migrated when its server starts** (`lib/dev/fixture-db.ts`), so the running preview lacked the new column and every page that reads a guest would have failed: the column was added to the running one by hand, the one statement of migration 0035 and its row in `drizzle.__drizzle_migrations`. Whoever adds a migration does the same or restarts the preview's server.

## Next
`docs/build/progress.md` §2, item 4 of the forty-fourth block: the engine's half, with the statements to change. Then job `rust` and job `app` whole, part 3, slice 4.

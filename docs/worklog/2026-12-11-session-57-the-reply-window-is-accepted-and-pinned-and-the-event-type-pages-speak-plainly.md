<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-11 — session 57: the reply window is accepted and pinned, the button reads "See My Invitesion", the flagged flows run, and the event-type pages speak plainly
> WHAT: Worksheet of the fifty-seventh session. The owner's word on AR-87 (accepted, not fixed, held to its size by a test and a database scenario; D-154) and on D-153 (one change: the quick start's button), fixture flows FX-05, FX-06 and the new FX-07 on this code, and step B.17's event-type pages in the voice of ADR-O34.
> STATUS: DONE (handed off; what is left is in "Not done" below and in `docs/build/progress.md` §4)
> OWNER: Operator (the engineer session)
> DEPS: docs/build/progress.md, docs/build/decisions.md (D-153, D-154), docs/build/audit-register.md (AR-87), docs/build/phases.md (B.17, E.7), docs/review/2026-12-11-review-of-sessions-44-to-48.md (§6)
> GREP: worklog, session 57, AR-87, accepted, reply window, commitGuestRsvp, D-154, See My Invitesion, FX-05, FX-06, FX-07, quick start, B.17, event-type pages, ADR-O34, job app
> UPDATED: 2026-12-11

## Goal of the session
The owner's words, in the order they were given:

1. **AR-87:** accept the window for now. Do not fix the TypeScript writer. Record it as known and accepted, on the
   condition that it ends when the engine becomes the only reply writer. Add a test that locks today's behaviour, so
   that a later change which widens the window fails instead of passing unannounced. If the fix turns out to be a
   single reread under the lock, make it and close AR-87.
2. **D-153:** the readings stand as recorded, with one change: the button reads "See My Invitesion", not "See my
   invitation".
3. Then FX-05 and FX-06 in this session, then B.17.

Everything goes into the repository, each thing in its place; no bundle and no artifact is made.

## Start state
- 13:54:40 UTC, a machine two minutes old: a stock scaffold with no repository (case 3 of the handoff's §8).
- `develop` fetched from GitHub at `7bc85d1` (tree `ba649ba`): "Merge session 54-56 from invitesion-ey into develop".
  Its tree is the fifty-sixth session's last tree (commit `effc7fb`), so that session is on GitHub whole.
  Seen and left as it is, because it is the owner's: that merge commit is unsigned and names "Kimmy" with a local
  address as author and committer, where the merge before it (`acbe4b2`) named Whyme; GitHub shows an unsigned commit
  without a "Verified" mark. The session commits beneath it are the signed ones.
- `git status --short` printed nothing after the scaffold's ten untracked leftovers were removed; `.gitignore` is the
  project's (77 lines). `bash scripts/dev/commit-identity.sh` set the author and the committer before the first commit.
- Installed side by side while the documents were read: the dependencies (13:55:59), the pinned Rust toolchain
  (13:55:58; not used, no engine file changed), PostgreSQL (13:56:43), the research tools (13:57:45), the browser
  (13:58:13).
- Read: the brief, the fifty-sixth session's panel of the owner's log, `progress.md` §2 and §4. The panels of
  sessions 54 and 55 were not read word by word; their state was taken from the repository's records.

## Progress log
- **AR-87, read first to decide between the two things the owner allowed.** `commitGuestRsvp` already rereads the
  invitation's config and the guest's row under its lock. What the engine does and the TypeScript writer does not is
  decide again on those rows. Making it do so takes the submission handed into the commit, the status, the expiry and
  the guest's headcount added to the locked reads, a new outcome for a reply the second decision refuses, the action
  answering it, the capacity script calling the commit another way, the unit tests that pin both files (19 test files
  name them) and job `rust` whole. That is more than a single reread, so the window was accepted as told (D-154,
  point 2; the reading is the owner's to overrule).
- **The window is pinned (commit `34744b9`, tree `850f969`).** `tests/ar87-the-reply-window-is-pinned.test.ts`, 7
  tests: where the window opens and closes; the three calls awaited inside it; the one decision, made on the first
  read; the commit's input (the decision and no row); what the commit reads under its lock and in which order; the
  engine's lock, check and decision inside its transaction; the register's row. `scripts/verify-rsvp-capacity.ts`
  got scenario (7): a capacity lowered before the lock refuses the reply, a deletion before the lock stores nothing,
  and an invitation unpublished after the decision still stores the reply. Run alone on a migrated scratch database
  (`s57_window`), 13:59:20 to 13:59:34 UTC: all checks passed. `audit-register.md` reads ACCEPTED; no writer changed.
- **The button (commit `82dd0c9`, tree `eaf9c54`).** `components/site/home/create-cta.tsx`: "See My Invitesion" while
  the wizard is open; "Create a free draft" otherwise, as before. The E.7 test pins both labels.
- **FX-07, the home quick start's own flow (same commit).** A visitor reads the label on the page, presses the form as
  it opens and lands in the wedding's wizard with "Sari" and "Raka" in the two fields and the preview updated; a second
  visitor presses the form's own "Birthday" and lands in the birthday's wizard with "Sari & Raka" whole in its one
  field. `tests/ar84-fixture-flow-base.test.ts` holds seven flows.
- **FX-05, FX-06 and FX-07 on this code:** one server with `FLAG_OCCASION_PROFILES`, `FLAG_SELF_REGISTRATION` and
  `FLAG_CREATION_WIZARD` on, nothing else running, 14:02:14 to 14:03:57 UTC, on the files of tree `503dc67`:
  **17 of 17, 22 of 22, 19 of 19.** The runner's record is `docs/build/evidence/fixture-flows-2026-12-11-s57.json`.
- **B.17, the event-type pages (commit `3342b20`, tree `503dc67`).** The 16 hand-written pages from before ADR-O34
  (weddings, wedding anniversaries, bridal showers, birthdays, baby showers, gender reveals, reunions, graduations,
  product launches, conferences, workshops and classes, networking events, galas and benefit dinners, retirement
  parties, client and VIP events, team building and offsites): 64 lines of `app/marketing-registry.ts`. A command
  replaced `summary` and each highlight's `title` and `text` and nothing else; the diff was read for any other change
  (none). The sentences on where money goes and on what "not listed by search engines" means are word for word as they
  were. The seven test files that read the registry: 49 of 49. The English-only check passes (remainder unchanged:
  5,092 lines in 218 files).
- **Before the job:** the type check, exit 0 (13:59:20 to 14:00:20 UTC, on the files before the copy change); the unit
  suite once, 1480 of 1482. The two failures were the new AR-87 test's own first version: it searched the whole action
  file, where the wish action opens an invitation with the same line. Corrected before the commit; 7 of 7.
- **Job `app`, first run, on tree `503dc67` (14:04 to 14:07 UTC): stopped at the unit suite, 1481 of 1482.** The one
  failure: `tests/b9-leak-sweep.test.ts` recognised the anniversary page's summary by its first words, which B.17 had
  rewritten. The engineer had run seven of the ten test files that read the marketing copy. The pin follows the new
  words (commit `11ce112`, tree `40364c0`); the ten files pass, 86 of 86.
- **Job `app` whole, second run, on the code of commit `11ce112` (tree `40364c0`), the preview stopped: PASS, 8 of 8 steps, 14:07:50 to 14:14:40 UTC (405 s of steps): the type check, the unit suite on the real clock and on the skewed one (1482 of 1482 each), both manifest checks, the production build with the proxy, free of warnings, the refused start without object storage, and the leak sweep (the five counted classes 0).**
- **Job `database` whole on the same code: PASS, 16 of 16 steps, 14:14:45 to 14:15:31 UTC, `verify-rsvp-capacity` with the three checks of scenario (7) among them.**
  Read on the preview at default flags afterwards: `/event-types/weddings` shows the new summary, the home form's button reads "Create a free draft", `/create` answers 404.
- **FX-01 to FX-04 on the same code, the preview at default flags, 14:16:07 to 14:18:07 UTC: FX-01 15 of 15, FX-02 9 of 9, FX-03 13 of 13, FX-04 17 of 18** (FX-04's count is the one the two sessions before recorded: one optional step is absent); the runner's record is `docs/build/evidence/fixture-flows-2026-12-11-s57-default.json`.

## What this session learned
0. **After a change to copy, run every test file a search for the copy's file prints, all of them.** Seven of ten
   were run; job `app` found the pin in the eighth four minutes later.
1. **AR-87 is accepted, not open.** Nobody fixes the TypeScript reply writer. The test and scenario (7) fail when the
   window grows and when it closes; either failure is a change to announce in the register, not a test to loosen.
2. **A source pin on a line two actions share is scoped to its function first.** `app/i/[slug]/actions.ts` holds the
   reply action and the wish action, and both open the invitation with the same line.
3. **One database scenario runs alone in 15 seconds:** create a database on the local PostgreSQL, `drizzle-kit
   migrate` it, run the script with `POSTGRES_URL` naming it and `INVITESION_FIXTURE_MODE` unset.
4. **The flow runner presses a control far down the home page without help.** Its click brings the control into view
   and waits until it stands still. It needs the four-second wait for hydration and the form's own selector. An actor
   keeps its cookies for the whole flow: `guest` is a second visitor with no account.
5. **Registry copy is rewritten by a command that touches three fields.** Find the page's block, replace `summary`,
   `title` and `text`, leave `needs`, then read the diff for anything else before the tests run.
6. **Read the clock.** Eight minutes of this turn felt like twenty; `date -u` in every command kept the plan whole.

## Not done
- **The review's §5, item 1** (`js.rs`, then `rules.rs` beside `rsvp-events.ts` and `rsvp-rules.ts`): not read.
- **B.17's other remainder:** the hand-written feature and resource pages of `app/marketing-registry.ts` were not
  read in this session; the English-only remainder in tests, scripts and documents stands at 5,092 lines in 218 files.
- **Jobs `rust` and `product-gates`: not run.** No engine file and no migration changed, and no end-to-end script
  reads the changed label. **Job `rust` whole is still owed:** the fifty-sixth session's list
  asked for it whichever way AR-87 went, and its end-to-end half last ran before the E.7 code.
- **"After sign-up the draft holds the design and the typed fields"** needs a real sign-up (staging, F.4).
- Nothing is pushed: the owner pushes.

## Next
`docs/build/progress.md` §4, first item.

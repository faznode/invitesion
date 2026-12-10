<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-09 — Session 25: the guest page's words in English, tried and prepared; the version history's time
> WHAT: Worksheet of the twelfth engineer session. Restores `develop` beside the platform's snapshot, records the owner's answer about the guest page's second language, tries the whole step, measures what it leaves, takes it back out of the tree and writes its mechanical part as one command. Writes the version history's time the English way and runs job `app`.
> STATUS: HANDED OFF after the first turn. The guest page's step is NOT done: it is prepared (`scripts/dev/guest-copy-english.mjs`) and is item 1 of `docs/build/progress.md` §2. Nothing is in flight.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/phases.md, docs/build/verification-register.md, docs/build/engineer-handoff-prompt.md, AGENTS.md
> GREP: worklog, session 25, B.17, surface 2, guest-copy, guest page, English, ADR-O25, trial, pins, version history, job app, case 2
> UPDATED: 2026-12-09

## Session goal
The owner's instruction: the question about `lib/invitation/guest-copy.ts` is answered (anything on the website or in the codebase that is still in another language is translated into English; a translator will be available), and the open work of `docs/build/phases.md` continues from where the last session stopped. Everything stays in the repository; no bundle and no artifact is made. **Phase C stays on hold until the owner's server exists; the Mayar sandbox steps stay parked until the account is verified.** No push, no deploy. Fictional data only. English in everything written into the repository (ADR-O25).

## Start state (recorded before any change)
- Sandbox: the platform's snapshot (handoff §8, **case 2**), on a machine booted 08:58 UTC: branch `master`, one commit, no remote; the project's files as the twenty-fourth session left them; `/vercel/share/work` still on the disk with the toolchains; the preview's server up; PostgreSQL not running.
- `origin/develop`: `7dab362b9fab6295bcd2f02b8792042881412afb` (tree `fef771e`), unchanged: the owner has not merged the twenty-fourth session yet.
- The twenty-fourth session's three commits (`2a8f718`, `c672e09`, `f49b03e`) were lost as objects with the old `.git`. Its working files differed from `origin/develop` in 43 files plus the platform's `.gitignore` template. The project's `.gitignore` was put back first; the 43 files were then committed again as one commit on `develop`: `a1c923f`, tree `8b92ac1`. `HEAD` stays on the platform's branch.
- Tooling: the dependencies were still installed; PostgreSQL 16 started on `127.0.0.1:5433` on the kept data folder.

## The owner's answer, and the design it leads to
- **One set of words.** `lib/invitation/guest-copy.ts` keeps the English set only; it becomes the typed source, with the doc comments and casts the removed set carried.
- **One place for a translation.** `GUEST_COPY` is where the owner's translation system registers a language it produced. `guestCopy(language)` reads the source for a language with no entry.
- **A page speaks the language its words exist in.** `guestLanguageOf` answers the stored `settings.language` only where an entry exists and the flag is on, English otherwise; the document language, the dates, the link preview, the calendar entry and the guest pass follow it, so no page mixes two languages. `settings.language` stays stored and the editor keeps its choice: it takes effect the day a translation is registered. `FLAG_GUEST_LANGUAGE=off` means every page in the source language.
- **The classic layout follows the same rule.** Its design stays frozen (D-041); the owner's word decides its language, so its own eleven lines are translated with the step and its special case in `guestPageLanguage` goes.

## Progress log
- [x] 09:05 to 09:08 UTC: the sandbox restored as above; the ledger, the rules, the last worklog and the dictionary read.
- [x] 09:09 UTC: the task written into `docs/build/progress.md` §2 as in flight, before the first change.
- [x] 09:09 to 09:15 UTC: **the trial.** The second set removed (604 lines to 350; 20 doc comments and 11 casts carried over), the language rule written, English made the default copy of four helpers, 34 lines of eight guest components translated on the lines the English-only check flags, the pins followed in 30 test files. `pnpm typecheck`: 27 errors, then 3. The unit suite: 153 failing, then 62, then **57 of 1228 in 22 files**.
- [x] 09:15 UTC: the decision to stop. The 57 cases are stored hashes, texts a function builds, short labels and the cases that describe the old rule: work by hand that the turn's remaining minutes could not do well. The trial was kept under `refs/trial/guest-copy-english` (a local safety net only) and the code went back to `develop`'s.
- [x] 09:16 UTC: the version history's time written by `en-GB`, still in Western Indonesia Time (`lib/invitation/version-history.ts`), with the first test that holds it (`tests/g046-version-history.test.ts`, 10 of 10).
- [x] 09:16:17 UTC: job `app` started on one export of the working files, tree `f10581c`, with no server on port 3000.
- [x] 09:17 UTC: **`scripts/dev/guest-copy-english.mjs` proven.** Run on the working files, it gives the trial's tree under `lib`, `components` and `tests` except the two files changed after the trial; `--check` exits 1 before and 0 after. The working files were restored to tree `5022d88` and compared.
- [x] 09:19:21 UTC: **job `app` PASS on that export of tree `f10581c`** (7 of 7 steps: typecheck, the unit suite 1229 of 1229 on both clocks, both manifest checks, 101 static pages, a production build free of warnings, the refused start without object storage). It covers the roster's answer words and the digest's date, which the twenty-fourth session wrote after its last job, and the version history's time.
- [x] 09:20 UTC: the preview's server started again (`/`, `/templates` and `/pricing` answer 200); the records written; commit `89cc2af` on `develop` (tree `4f513d6`).
- [x] 09:22 to 09:25 UTC: **the host's screens write their dates and times the English way.** Six formatters in five files, each `en-GB` in the time zone it had; `tests/b17-host-dates.test.ts` (new) holds every host screen by its source; one pin followed in `tests/b034-host-analytics.test.ts`. `pnpm typecheck` exit 0; the whole unit suite 1230 of 1230. No job ran after them and none was read on a screen.
- A memory write was tried once, at 09:21 UTC, and failed with the platform's error. It left nothing in the repository, and nothing depends on it.
- The turn's last line is in `docs/build/progress.md` §5.

## Readings taken as the engineer (each is one place to change)
- **A stored language with no words yet is not spoken.** The other choice, printing English words under a document language of another name, fails the reader of a screen reader and writes dates in one language beside words in another.
- **The classic layout's hashes are pins of bytes, not of design.** They change with the words; each new value is written with the reason.
- **A pin against HTML needs the apostrophe as React writes it.** One negative assertion read an English text with a plain apostrophe and would have passed whatever the code did (`tests/b027-per-event.test.ts`); the command writes it the right way.
- **A text under ten letters is not followed by the command.** A host may type the same word, so those pins are followed by hand.

## Files changed
- Code: `lib/invitation/version-history.ts`, `components/dashboard/host-insights.tsx`, and the wishes, team, memory and check-in screens under `app/(customer)/dashboard/invitations/[id]/`. Tests: `tests/g046-version-history.test.ts`, `tests/b17-host-dates.test.ts` (new), `tests/b034-host-analytics.test.ts`.
- Developer script (new, a one-off): `scripts/dev/guest-copy-english.mjs`.
- Documents: `docs/build/progress.md`, `docs/build/verification-register.md`, `docs/build/phases.md`, `docs/build/engineer-handoff-prompt.md`, `docs/INDEX.md`, this worklog.

## Blockers and notes
- **The guest page's step needs one whole turn**, started in its first minutes: the unit suite is red between the command and the end of the work by hand.
- **Outside the unit suite**, six database checks, two harness gates and the fixture seed quote a guest text; only jobs `database` and `product-gates` run them. Read each quote before the step is called done.
- **The command changes words inside host content of some fixtures** (a thank-you note, a conference title): write those fixture lines in English whole.
- **Phase C is on hold** until the owner's server exists (ADR-O28). **The Mayar sandbox steps stay parked** until the owner says the account is verified. Nothing of either was touched.
- **No bundle was made**, as the owner asked. The commits are local on `develop`; what carries the work is the working files as they stand when the turn ends.

## Next action (for the next session)
1. Read `docs/build/progress.md` §2: nothing is in flight, and "Left to do" is the order.
2. In the turn's first minutes: `node scripts/dev/guest-copy-english.mjs`, then the work by hand in the order §2 gives, then `pnpm typecheck && pnpm test`, `node scripts/check-english-only.mjs --write`, jobs `app` and `database`, and a reading of a guest page in a browser. Delete the command in the commit that closes the step.
3. The rest of B.17, surface 2: no file of it waits for the owner any more.
4. When the owner's server exists: `docs/build/phase-c-readiness.md` §7. When the Mayar account is verified: the sandbox steps M3 to M7.

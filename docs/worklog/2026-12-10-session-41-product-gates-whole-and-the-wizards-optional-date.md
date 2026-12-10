<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-10 — Session 41: job product-gates passes whole, and the wizard's date may wait
> WHAT: Worksheet of the forty-first session. The history was restored from the working files (handoff §8, case 2), job `product-gates` ran whole and passed on the restored tree, which closes step A.7; the wordmark's face was read on a production build; step E.7 gained "Skip for now" and the attendance mode (D-130). Two new findings: AR-76 and AR-77.
> STATUS: HANDED OFF. `develop` is local on GitHub's `4232753`: the restore commit `122d8af` (tree `5a838fb`, the tree job `product-gates` passed on), one code commit `5bf607a` (tree `e4a2920`) and the record commits; not pushed, no bundle. The live state is `docs/build/progress.md` §2; its "Left to do" is where the next turn starts.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/decisions.md, docs/build/phases.md, docs/build/audit-register.md, docs/build/verification-register.md, docs/build/engineer-handoff-prompt.md
> GREP: worklog, session 41, A.7, product-gates, PASS, 18 of 18, 620 s, 5a838fb, restore, case 2, E.7, Skip for now, optional date, trialSaveIssues, attendance mode, deliveryMode, How guests attend, D-130, AR-76, AR-77, wordmark, Manrope, production build, prefetch, Fraunces, Bricolage Grotesque, Fredoka
> UPDATED: 2026-12-10

## Start state
- 15:01 UTC, on the fortieth session's machine, 31 minutes old. Handoff §8, case 2 with no bundle: at 14:54 UTC the platform had replaced `.git` with one commit, `Initial commit from v0`, on `master`, with no remote and its own `.gitignore`. The fortieth session's nine commits were gone as objects.
- The working files held that session whole. With the project's `.gitignore` back (77 lines) they give tree `5a838fb`, which differs from GitHub's `develop` (`4232753`, read from GitHub at 15:02 UTC) in the 17 paths that session changed and in nothing else. That tree is one commit, `122d8af`, on `origin/develop`; `develop` is checked out directly and `git status --short` printed nothing.
- PostgreSQL, the Rust toolchain, Chrome for Testing 159.0.8154.6, Lighthouse 12.8.2 and the preview's server were still up. The restore took two minutes.

## The owner's word
- Continue from where the work stopped and finish what is open, not done or not proven in `phases.md` and `progress.md`.
- The memory note is a platform issue and no blocker.
- Speed the work up.

## What was done
1. **Job `product-gates`, whole, on tree `5a838fb`: PASS** (15:04:04 to 15:14:24 UTC, 620 s; unfiltered; a copy without `invitation-research/`; the preview's server stopped). 18 of 18 steps ok, none skipped: the migration, the seeds and the build; wrong links answer a real 404 (B-011); gift privacy (B-026); the three `product bytes` steps (shell 625.7 KiB decoded against 640, 212 KiB as served, 14 resources); design acceptance at 360 × 800 (174 s); cover fold; rendered contrast (174 s); rendered contrast of new invitations (F-02, 115 s); cover gate and music (B-009, 32 s); the gallery (B-025, 23 s). This is step A.7's exit, and it closes the fortieth session's item 6.
2. **The wordmark's face on a production build** (the fortieth session's item 10). The job's own build, served on port 3000, `/pricing` at 1280 × 800 in a rendered browser (15:11 UTC): one Manrope file is requested, 23.9 KiB, the preloaded one, and the wordmark is drawn in it. The two declarations of the face give rules in two stylesheets and one fetched file. Closed.
3. **AR-76, found by that reading.** The same page fetches three display faces none of its text is drawn in: Bricolage Grotesque 128.2 KiB, Fraunces 117.8 KiB and Fredoka 29 KiB, 275 KiB together. The server's HTML names Fredoka; the other two are requested after load, and the page links to the three pages that draw them. The cause is not proven; nothing was changed. An invitation's page is not affected.
4. **Step E.7, "Skip for now" and the attendance mode** (commit `5bf607a`, tree `e4a2920`; D-130). `trialSaveIssues` asks for the names alone. The wizard marks the date optional, says under it that it can be added in the editor before publishing, and "Clear the date" empties a typed date. Once a date is typed, "How guests attend" offers In person, Online, In person and online, in the editor's words; the choice is stored on the wizard's event, and in person stores no field. The visitor's cookie gains one optional key, `mode`. The engine is not touched.
5. **The wizard read in a rendered browser** on a server started with `FLAG_CREATION_WIZARD=on` (836 px, 15:15 to 15:17 UTC). Signed out: "Date (optional)", the hint, no attendance control and no "Clear the date" while the date is empty; the button reads "Sign in & save the draft" and the note under it "You will be asked to sign in or sign up. What you typed stays on this device for 6 hours." With the names and a date: the control appears with its three choices; with Online chosen, the preview, which is the real guest page, shows the row "Online event" and the typed names. "Clear the date" empties the field, returns the focus to it, and the control and the preview's row leave with the date. As the fixture host who has no invitation: the names and the empty date were carried, the button reads "Save as a draft", and pressing it opened the editor of invitation 9. Read through the preview database's socket: a draft, `sari-budi`, a wedding, both names stored, no event. The invitations page then says "There is no event schedule yet."
6. **AR-77, found by that reading.** The same page also says "The names on the invitation are not filled in yet." of a draft whose two names were just typed: the wizard asks for nicknames and stores them, and publishing asks for the full names. It was so before this session; nothing was changed.

## Mistakes of this session, and what was done about them
- **Three small things ran beside the job, against the fortieth session's "nothing beside it":** the three test files of the wizard (2 s), `tsc --noEmit` (12 s) and a second server of the job's build with one page read from it, all while the two contrast steps ran, which measure colours and no timing. The cover gate, which does measure timing, ran with the machine to itself. The job passed; the next engineer should still keep the machine free, because a red timing step beside other work would prove nothing either way.
- **The date was not typed through the browser's picker.** Its value was set through the input's own setter with an `input` event, as the thirty-fourth session did for the editor's pickers. "Clear the date" and the select were operated as a visitor would.

## Tests run
- Job `product-gates`, whole, tree `5a838fb`: PASS, 18 of 18 steps, 620 s (above).
- `tests/e7-skip-the-date-for-now.test.ts` (6 tests), `tests/b037-trial-wizard.test.ts` and `tests/b032-memorial.test.ts`: 32 of 32 (15:10 UTC, the working files that became `5bf607a`).
- `tsc --noEmit`: exit 0 (15:10 UTC, the same files). `node scripts/check-english-only.mjs`: OK.
- The wizard in a rendered browser, flag on (above).
- Job `app` on tree `951b34a` (the code of `e4a2920` and the records): PASS whole, 8 of 8 steps, 264 s (15:17:39 to 15:22:03 UTC); the unit suite 1359 of 1359 on both clocks; the production build with the proxy free of warnings, 101 static pages; the leak sweep clean. The copy also held this worklog, written while the copy was made.
- The stylesheets of that production build against those of the build of tree `5a838fb`: the same six files by name and size, 355,558 bytes. The wizard's new controls added no byte to the shared stylesheet. The three `product bytes` steps were not run again on the new code.
- `node scripts/check-docs-links.mjs`: 0 unresolved (15:19 UTC).

## Not done, not proven
- Step E.3 (a): on hold on the owner's word (ADR-O45). AR-75 is the owner's at the design reset.
- Step E.4, capacity and a waiting list: not started. `docs/build/progress.md` §2 has its starting notes.
- The rest of step E.7's row: the occasion chosen before the design, the wizard reached before sign-in from the home page, the catalog and the pricing page (it waits for C4 and F.5), fixture flow FX-01.
- AR-76 and AR-77: recorded, not fixed.
- Jobs `rust` and `database` were not run on the new code. It changes no statement, no migration and nothing the engine reads; both last passed on tree `ea44037`.
- The wizard at a phone's width: not read in a browser this session.
- The memory note: not attempted; the owner called it a platform issue.

## Next action
`docs/build/progress.md` §2, "Left to do".

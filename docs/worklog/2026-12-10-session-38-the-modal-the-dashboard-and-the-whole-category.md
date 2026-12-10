<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-10 — Session 38: the pop-up is a modal, the dashboard shows the announcements, every wizard reaches its whole category, and a programme is read on a public page
> WHAT: Worksheet of the thirty-eighth session. The owner answered the two questions of D-126: the pop-up is a modal popup, and a promotion is seen in the dashboard too, where the user closes it (ADR-O40, D-127). Step E.7's second slice makes the whole category reachable from every wizard (ADR-O39). Step E.3 (c): an agenda and a speaker are read on a public page (AR-44). Job `product-gates` ran.
> STATUS: HANDED OFF. One code commit, `208f3a4` (tree `837ca33`), on `develop`, local and not pushed. Step E.3's items (a), (b) and (d) were not started. The live state is `docs/build/progress.md` §2; its "Left to do" is where the next turn starts.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/decisions.md, docs/build/verification-register.md, docs/build/engineer-handoff-prompt.md, docs/build/audit-register.md, docs/build/design-system.md, docs/systems/announcements.md
> GREP: worklog, session 38, announcement, modal, dialog, pop-up, dashboard, strip, wizard, category, whole category, anniversary, agenda, speaker, programme, AR-44, ADR-O39, ADR-O40, D-127, E.3, E.7, product-gates, case 2, Initial commit from v0
> UPDATED: 2026-12-10

## Start state
- The same machine as the thirty-seventh session (33 minutes old at 12:40 UTC), with `/vercel/share/work`, PostgreSQL on port 5433, the Rust toolchain and the preview's server still there.
- **The repository's history was replaced between the two turns** (handoff §8, case 2): at 12:33 UTC, right after the thirty-seventh session's last line, the platform made a new `.git` with one commit, `Initial commit from v0`, on `master`, with no remote, and its own four-line `.gitignore`. The five commits of the thirty-seventh session (`bf691f6` to `e39eb1f`) were gone as objects. The working files held everything.
- Restored as case 2 says: the remote added again and `develop` fetched (`45a25b1`, unchanged), the project's `.gitignore` put back from it, `develop` pointed at `origin/develop` with the working files untouched. The index then had tree `84358ff`, exactly the tree the thirty-seventh session ended on. It is one commit now, `40d20a4`.

## The owner's word
- "Regarding pop-up style please using modal popup."
- "Yes promotional should be able to see in dashboard too, but user can close it as they want."
- Finish what is not done and not proven: step E.3, the wizard's gap, and the rest, except the memory note. Work fast.

## What was built (commit `208f3a4`, tree `837ca33`)
- **The pop-up is a modal** (`components/site/announcements.tsx`, `announcements.module.css`): the browser's own modal dialog, in the middle of the screen over a dimmed page, on every width. Focus moves into it and stays, the page behind is inert and does not scroll, and it closes with its button, with "Close", with Escape, with a press on the dimmed page, or by following its link. The corner card is gone.
- **The dashboard shows both placements** (`app/(customer)/dashboard/customer-shell.tsx`): the strip is the first row of the page area and always carries a close button; the modal is the same one. `lib/announcements/rules.ts` has the dashboard's rule, `everyOneCloses`.
- **The console's wording** says where each placement is shown and what the pin means now.
- **Step E.7, second slice** (`lib/invitation/theme-switch.ts`, `wizardThemesOfOtherForms`; `app/create/[slug]/page.tsx`, `trial-wizard.tsx`): under its choices a wizard lists the rest of the visitor's category as links to those designs' own wizards, because a wizard's fields are one form's. An anniversary reached 4 of 21 wedding-category designs and reaches 21 now; a community event reached 1 of 5 and reaches 5. B-032 holds: a memorial keeps to memorial designs.
- **Step E.3 (c)** (`lib/dev/fixture-seed.ts`): the preview's published product launch, `kopi-senja-launch`, is seeded with two agenda rows and a speaker row.
- `tests/announcements-modal-and-dashboard.test.ts` (4 tests), `tests/e3-ar44-programme-on-a-public-page.test.ts` (3 tests, in the documents' commit), four more tests in `tests/e7-wizard-designs-of-the-occasion.test.ts`, and the one test of `tests/announcements.test.ts` that said only the public site carries an announcement now says the two shells.

## Decisions made in this turn
- ADR-O40 records the owner's two answers. D-127 holds the engineer's readings: the modal's five ways of closing, the strip always closable in the dashboard, what the dashboard shows, and the links in the wizard.

## What the browser showed
- At 836 by 835: the modal is in the middle of the screen (440 by 215 px), it is the top-layer modal, focus is on its close button, four presses of Tab never leave it, Escape closes it and it stays closed after a reload.
- The dashboard, signed in as the fixture host: the pinned urgent strip is the first row of the page area with a close button; the modal opens; "Close" closes it; the strip's button closes the strip. On the public site afterwards the pinned strip is still shown, with no button.
- The wizard with `FLAG_CREATION_WIZARD=on`: `/create/silver-years` (an anniversary) has 4 choices and "More designs in this category (17)"; its link to Sage Garden opens `/create/sage-garden`, which has 17 choices and 4 links back.
- `/i/kopi-senja-launch`: the headings Agenda and Speakers, both rows and the speaker's card.

## Checks
- `docs/build/verification-register.md` §2, this session's section, has each row.
- `tsc --noEmit`: exit 0. The eight test files the changes touch: 57 of 57.
- The whole unit suite on tree `837ca33`: **1332 of 1332**, exit 0, in 105 s (12:50:15 to 12:51:59 UTC); the three tests of `tests/e3-ar44-programme-on-a-public-page.test.ts`, written after it, pass alone.
- Job `product-gates` on tree `837ca33`, with no server on port 3000: **FAIL, 15 of 18 steps ok and 3 red, 663 s (12:54:03 to 13:05:23 UTC).** Red as known: the 3 page-weight steps. The page-weight steps are step A.7's, which waits for the owner's answer to Q-O19 (D-087): the shell is 1192.8 KiB decoded against a budget of 640, and was 900.1 on tree `8c04aae`. The announcements' script and CSS reach the guest page through the root `app/not-found.tsx`, which is built on the public site's shell: the cause `phases.md` names for that step. Not changed here. No other step is red. Green: the migration, the seeds and the build; wrong links answer a real 404 (B-011); gift privacy on the served build (B-026); design acceptance (360 × 800); cover fold (phones and laptop); rendered contrast (Lighthouse); rendered contrast: new invitations (F-02); cover gate and music (B-009); gallery: layouts, lightbox and video facades (B-025).

## Not proven
- Step E.3 (a), (b) and (d) were not started.
- The modal was not rendered at a phone's width; its CSS differs there only in padding.
- A press on the dimmed page closing the modal is held by a source pin, not pressed in a browser.
- Focus returning to the element that had it: the modal opened on a fresh page each time, where nothing had focus.
- The dashboard's dark colours were read with the class `dark` added by hand; nothing in the application sets it.
- The preview runs with the wizard's flag at its default (off), so the wizard was read on a server started with the flag on and stopped afterwards.

## Mistakes
- **The clock was assumed, not read.** A quarter of the way in, the engineer believed it was 12:59 and cut the plan to fit; the machine said 12:44. The plan was restored once a command printed the time. Read the clock before deciding what fits.
- **A test run was read through a filter that could not match.** The filter looked for TAP lines; the runner prints its own format, so a passing run and a failing run both printed nothing. Run again with the right filter: 57 of 57.
- **Job `product-gates` was first started beside the preview's server** (`CI_BESIDE_PREVIEW=1`), against handoff §4, and without its tools. It ended in one second on "Chrome not found" and harmed nothing. The tools are installed with `bash scripts/dev/bootstrap-sandbox.sh tools` (the first call ran `check`, which installs nothing); the job then ran with the server stopped.

## Handoff
- **Next step:** E.3, item (a) of `docs/build/progress.md` §2: the form a new invitation is created with per niche profile, on both creation writers and the engine, ending with job `rust`.
- **Not to be built, on the owner's word:** payment (Phase D, the card rail) and the deployment (Phase C).
- **Nothing is pushed.** No bundle and no artifact is made.

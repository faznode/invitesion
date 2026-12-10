<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-10 — Session 40: the guest page's weight is inside its budgets
> WHAT: Worksheet of the fortieth session. Step A.7 was measured for the first time since the owner's yes to Q-O19, the last kilobytes were found in the fonts and in one script, and all three `product bytes` steps of job `product-gates` print `ok`. The owner's five answers are recorded (ADR-O43 to ADR-O45, D-129).
> STATUS: HANDED OFF. One code commit on `develop`, `5a37c39` (tree `ea44037`, the tree the jobs ran on), one commit that corrects a comment only (`9f82557`), and the record commits; local and not pushed. Step E.3 (a) is on hold on the owner's word. The live state is `docs/build/progress.md` §2; its "Left to do" is where the next turn starts.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/decisions.md, docs/build/phases.md, docs/build/open-questions.md, docs/build/audit-register.md, docs/build/verification-register.md, docs/build/engineer-handoff-prompt.md, docs/build/contracts.md, docs/build/design-system.md
> GREP: worklog, session 40, A.7, page weight, product bytes, product-gates, shell, 640, 625.7, 657.2, Manrope, Plus Jakarta Sans, preload, font swap, not-found, plain anchor, data-invitation-renderer, AR-75, ADR-O43, ADR-O44, ADR-O45, D-129, E.3 (a), on hold
> UPDATED: 2026-12-10

## Start state
- 14:30:06 UTC, a machine under a minute old with a stock scaffold and no repository (handoff §8, case 3). `develop` was restored from GitHub at `4232753` (tree `e0e2064`), the owner's merge of sessions 37 to 39; that tree is the tree the thirty-ninth session ended on, so nothing was missing. `git status --short` printed nothing after the scaffold's ten leftover files were removed, and `.gitignore` is the project's (77 lines).
- Tooling back in ninety seconds: the dependencies (11 s), PostgreSQL 16 on port 5433, the pinned Rust toolchain, Chrome for Testing 159 and Lighthouse.
- Read before any change: the brief (it is `docs/build/engineer-handoff-prompt.md`) and the three turns of the logs. The newest turn, the thirty-ninth session, was read whole; of the two older turns the reasoning, the commentary, the reports and the owner's replies were read, and the printed output of their commands was left out.

## The owner's word
- "Include both: Yes, keep the current model; just leave it as is." ADR-O43.
- "Font swap: Don't overthink this; just use something appropriate." ADR-O44.
- "Plain 404 in three places: Keep it as it is for now. I plan to reset the design later on." ADR-O44.
- The page weight: keep the site's look without lowering its quality, and keep it light, "whether that's using a CDN or something else; it's up to you". ADR-O44.
- Step E.3 (a): "let's put that on hold for now since I haven't purchased the VPS yet, much like Phase C". ADR-O45. The step does not need the server (D-129 (6)); the hold is the owner's word and nothing of the step was built.

## What was done
1. **Step A.7 measured on the merged tree `e0e2064`** (job `product-gates`, the page-weight steps and B-011; 14:32 to 14:33 UTC, 78 s). Shell 657.2 KiB decoded against 640 (it was 1192.8 on tree `837ca33`); `kartu`'s page total 723.7 against 720. Three steps red, as expected of a tree that had never been weighed. "Wrong links answer a real 404" ok.
2. **The census read resource by resource.** Fonts in the shell: Plus Jakarta Sans 26.6 KiB (not preloaded, fetched because drawn), Manrope 23.9 KiB (preloaded), Instrument Serif 14.7 KiB. One script of 7.7 KiB held the framework's link component, which the invitation's own code never imports.
3. **Who draws which face, read in a rendered browser** (the preview's server, 360 px, `/i/sari-and-raka`): 16 text elements in Plus Jakarta Sans, none in Manrope; no element on the page carries `data-invitation-renderer`, and no file under `app`, `components` or `lib` sets it. Manrope is drawn by the `sans` heading pairing of an invitation and by two readouts of the dashboard, and the wordmark is an image.
4. **The change** (commit `5a37c39`, tree `ea44037`). `app/layout.tsx`: Plus Jakarta Sans is preloaded again and Manrope is not. `app/not-found.tsx`: no import; the way home is a plain anchor. `tests/a7-root-not-found-is-plain.test.ts` holds both and fails when an element starts to carry the attribute.
5. **Measured again on tree `ea44037`** (14:37 to 14:38 UTC, 74 s): all three `product bytes` steps `ok`. Shell 625.7 KiB (212 KiB as served), 14 resources: fonts 41.3, styles 119, scripts 465.3. The heaviest page is `riang` with the long programme, 699.7 KiB against 720; the heaviest as served is `kartu` with music, 240.2 KiB against 320.

## Mistakes of this session, and what was done about them
- None found so far in this session's own work. One of the thirty-ninth session's is corrected: it took the display face for a face a guest page never draws, on the plan's word, and stopped its preload; the census shows the page draws it. The plan's own trial of that change (654.6 KiB, third session) had already shown the font was still fetched.

## Tests run
- `tsc --noEmit`: exit 0 (14:36 UTC, the working files that became `5a37c39`).
- `tests/a7-root-not-found-is-plain.test.ts`: 5 of 5. `node scripts/check-english-only.mjs`: OK.
- Job `product-gates`, the page-weight steps and B-011: red on `e0e2064`, green on `ea44037` (above).
- Job `rust` on tree `ea44037`, in two parts: the contract step and every end-to-end step (19 of 19 steps ok, 228 s, 14:38 to 14:42 UTC), then formatting, lint and the engine's own suite (158 of 158; 103 s, 14:48 to 14:50 UTC). 22 of 22 steps ok.
- Job `database` on tree `ea44037`: PASS, 15 of 15 steps, 18 s.
- Job `app` on tree `2683a06` (the code of `ea44037` and the records): PASS whole, 8 of 8 steps, 269 s; the unit suite 1353 of 1353 on both clocks, 101 static pages, the leak sweep clean with the new catch-all.
- In a rendered browser after the jobs (the preview's server, 14:49 to 14:50 UTC): an invitation page at 360 px and the pricing page at 1280 px look as before; the pricing page fetched one Manrope file, the one the wordmark preloads.
- The whole test suite on the session's last commit `9b0d684` (tree `5c68f87`): 1353 of 1353, exit 0 (14:51 to 14:53 UTC); `tsc --noEmit` exit 0 at 14:50 UTC.

## Not done, not proven
- Job `product-gates` whole (its eight browser gates after the page weight) on tree `ea44037`: not run this session. They last ran on tree `837ca33`.
- Step E.3 (a): on hold (ADR-O45).
- What the first paint of a page with the `sans` heading pairing looks like without the Manrope preload: not read in a browser. It now behaves as the default pairing's Instrument Serif always has.
- AR-75: which face an invitation is drawn in is the owner's at the design reset; nothing was changed.
- One file for the wordmark's face on a production build. The wordmark is live text in Manrope with its own declaration, which preloads the face on the pages that show it; the root layout declares the same face without a preload now, so a site page carries two rules for one face. The preview's server fetched one file on the pricing page; a production build was not read for it. The comment in `components/brand/wordmark.tsx` that asked for equal options is corrected (a comment only; no job ran after it, the type check and the step's test did).
- The memory note: the write failed with a platform error, as in earlier sessions. Nothing of it is in the project.

## Next action
`docs/build/progress.md` §2, "Left to do".

<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-10 — Session 39: Q-O19 built and not measured, an event's delivery mode, and the creation test for every active occasion
> WHAT: Worksheet of the thirty-ninth session. The owner answered three things: yes to Q-O19 (ADR-O42), an announcement is shown on the site and in the dashboard, both, and the modal may open on the editor's pages (ADR-O41). Step A.7's two changes, step E.3 (b) and step E.3 (d) are built.
> STATUS: HANDED OFF. Three code commits on `develop`, `f7910af`, `e669fca` and `dc993e4` (tree `2162efa`), local and not pushed. Step A.7 is not measured: no job of `scripts/ci/local.sh` ran. Step E.3 (a) was not started. The live state is `docs/build/progress.md` §2; its "Left to do" is where the next turn starts.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/decisions.md, docs/build/phases.md, docs/build/open-questions.md, docs/build/verification-register.md, docs/build/engineer-handoff-prompt.md, docs/build/contracts.md, docs/systems/announcements.md
> GREP: worklog, session 39, Q-O19, A.7, page weight, not-found, root boundary, catch-all, missing, preload, display font, Plus Jakarta Sans, deliveryMode, delivery mode, virtual, hybrid, online event, creation test, active occasion, E.3, ADR-O41, ADR-O42, D-128, announcement, editor, product-gates, not measured
> UPDATED: 2026-12-10

## Start state
- A machine two minutes old at 13:18 UTC. The project folder and its `.git` were whole: `develop`, clean, at `e8b43c0` (the thirty-eighth session's last commit). The preview's server was running on port 3000 with its fixture database.
- `/vercel/share/work` did not exist: no PostgreSQL, no Chrome, no Lighthouse, no Rust toolchain. So no job of `scripts/ci/local.sh` could run without a bootstrap, and job `product-gates` alone takes 11 minutes after one.

## The owner's word
- "Yes for Q-O19": ADR-O42.
- "for the announcement, include both, since this is limited to the website and the dashboard": ADR-O41, read in D-128 (1) as "show every announcement on both surfaces". **This reading is the first one to check with the owner**: if a switch per announcement was meant, it is not built.
- The modal may open while a host edits; the host closes it: ADR-O41, D-128 (2).
- Finish step E.3 (a), (b), (d) and what is not done.

## What was done
1. **Step A.7 (a)** (commit `f7910af`). `app/not-found.tsx` became a plain page. The designed screen moved to `components/site/not-found-screen.tsx` with its stylesheet. `app/[...missing]/page.tsx` answers a real 404 for an address no route knows, with the designed screen as its boundary; seven public segments name the same screen. `tests/b5-robots-sitemap.test.ts` skips `app/[...missing]` in its walk of top-level addresses: it is no address of its own.
2. **Step A.7 (b)** (commit `dc993e4`). `preload: false` on the display font in `app/layout.tsx`.
3. **Step E.3 (b)** (commit `f7910af`). `tests/e3-creation-for-every-active-occasion.test.ts`.
4. **Step E.3 (d)** (commits `f7910af`, `e669fca`). `events[].deliveryMode`: `lib/invitation/detail-config.ts`, `lib/invitation/content-contract.ts`, `lib/invitation/guest-copy.ts`, `components/invitation/guest-blocks.tsx` (one row in `EventFacts`, which all five layouts use), `editor.tsx` (a choice per event).
5. **ADR-O41.** No code changed: both things were already so. `tests/adr-o41-announcements-reach-the-editor.test.ts` pins them.

## Mistakes of this session, and what was done about them
- **A commit was made past a failing test.** The command that committed `f7910af` ran two test files first and did not stop on their result; one test had failed. The failure was the new delivery-mode test comparing two renders of a page byte for byte: a page counts down to its event, so two renders a second apart differ. It failed once in eight runs. Shown by rendering at two clock values one second apart, which differ. Fixed in the next commit, `e669fca`, by freezing the clock in that test; six runs in a row pass. History was not rewritten.
- **The first fixture of that test used Indonesian names** copied from an older test, and the English-only check failed (ADR-O25). Replaced before the commit.

## Tests run
- `tsc --noEmit`: exit 0, three times, the last on the working files of `e669fca`.
- The whole suite: see `docs/build/progress.md` §5, the closing line, for the last run's counts.
- By `curl` on the preview's server: `docs/build/verification-register.md` §2, the first rows.
- In a rendered browser at 836 px (13:29 to 13:35 UTC): the plain and the designed not-found pages; as the fixture host, an event saved as Online on draft 2 and read on `/preview/2` as "Online event". The first look at the preview was made while the editor still said "Saving…" and showed no event; the look after the save shows it. The event was removed from draft 2 afterwards and saved (13:39), so the preview's fixture is as it was found. A click made in the editor within about two seconds of the page's load did nothing, three times; after a short wait the same click worked. Not looked into: it may be the page not yet being ready for input in a development build.
- **Not run:** jobs `app`, `database`, `rust`, `product-gates`, `research`.

## Not done, not proven
- Step A.7's measurement: the three `product bytes` steps. The step stays open.
- Step E.3 (a).
- The "Online event" row on the four family layouts in a browser (read at 836 and 390 px on the default layout).
- An unknown slug under `/event-types`, `/features` and `/resources` gets the plain page (D-128 (3)).
- The display font is not preloaded on the site's own pages either (D-128 (4)); what first paint looks like there was not read in a browser.

## Next action
`docs/build/progress.md` §2, "Left to do": measure A.7 first, then E.3 (a) with job `rust`.

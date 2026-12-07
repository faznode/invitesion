<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-07 — Session 17: step B.5, `robots.txt` and the sitemap from the registries
> WHAT: Worksheet of the fourth engineer session. Restores `develop` in a fresh sandbox at the owner's merge of session 16, reads the brief and session 16's three transcripts in full, and builds the first part of step B.5: `/robots.txt` and `/sitemap.xml`, generated from the registries the pages are built from. The step's second part, server-rendered links on the catalog cards, is left and named in `docs/build/progress.md` §2.
> STATUS: HANDED OFF (B.5 in flight: the two addresses built and verified; the catalog cards' links left)
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/engineer-handoff-prompt.md, docs/build/phases.md, docs/build/verification-register.md, docs/build/audit-register.md, docs/build/leak-register.md, docs/build/contracts.md, docs/build/decisions.md, docs/systems/template-catalog.md, AGENTS.md
> GREP: worklog, session 17, B.5, robots.txt, sitemap, LK-06, AR-07, AUD-08, public-pages, PRIVATE_PATHS, LINK_PREVIEW_AGENTS, D-104, case 3, catalog links
> UPDATED: 2026-12-07

## Session goal
The owner's instruction: read the brief and the previous session's transcripts in full, verify where that session stopped, continue the unfinished work in the brief's order, and write progress into the repository the moment a task starts and the moment it ends. Everything stays in the repository, each thing in its place; no bundle and no artifact is made for the owner, who cannot read or download them. No push, no deploy, no live payment. Fictional data only. English in everything written into the repository.

## Start state (recorded before any change)
- Sandbox: a stock scaffold with no repository (handoff §8, **case 3**). `git init -b develop`, a fetch of `origin/develop`, `git checkout -f -B develop origin/develop`; the ten untracked scaffold leftovers the handoff names were removed.
- `git rev-parse --abbrev-ref HEAD`: `develop`
- `git rev-parse HEAD`: `73b5e0179a85bd1ac2328b17ac573d58970e695e`
- `git rev-parse 'HEAD^{tree}'`: `db2e1d439c34f2021341139d492a8e6749b728ae`
- `git status --short` after the leftovers were removed: nothing.
- **The remote holds session 16 in full.** `origin/develop` is `73b5e01`, the owner's merge "merge Invitesion build session 16 (occasion registry, progress ledger, step records)". Its tree `db2e1d4` is the tree session 16 ended at (its last commit `5392c55`), so nothing of that session is missing and no bundle was needed.
- Tooling: `CI=true pnpm install --frozen-lockfile` exit 0 on pnpm 10.34.3 (12 s); the Rust toolchain under the session's work folder; PostgreSQL 16.16 on `127.0.0.1:5433` (`scripts/dev/local-stack.sh pg`). The machine booted at 19:22 UTC.

## What the brief and the transcripts say, checked against the tree
- The pasted brief is the handoff prompt as merged in `73b5e01`: its §4 item 9 names B.5 as the next step. `docs/build/progress.md` on the remote says the same: nothing in flight, B.1, A.12 and A.13 done, next B.5.
- Session 16's three turns, read in full: the ledger and the records of B.7, B.3 and A.10 (first turn); B.1 built, then lost with the machine at 17:23 UTC (second turn); B.1 replayed from the transcript, A.12 and A.13 closed, the three jobs green on tree `a716498` (third turn). Every claim of its last report matches the merged tree.
- One stale line found: `docs/build/README.md` still called B.1 "next" in its Phase B row. Corrected in this session.

## Plan
1. Write B.5 into the ledger as in flight before the first change.
2. Read which pages are public and offered to search engines, and which surfaces are private.
3. The test first; then one module that computes both answers and two thin metadata routes.
4. Unit-level and served checks; the leak sweep's listing class; the jobs on one export.
5. Records; the ledger; the handoff's next step.

## Progress log
- [x] 19:25 UTC: `develop` restored at `73b5e01`; installs started in the background; brief and transcripts read.
- [x] 19:27 UTC: B.5 written into `docs/build/progress.md` as in flight (status line, §1, §2 with its checklist, §3, §5).
- [x] 19:27 UTC: the state before the step, on the preview: `/robots.txt` 404, `/sitemap.xml` 404, and 0 anchors to a template page in the server HTML of `/templates` (53 discoverable templates; the cards are buttons that open a quick-look dialog).
- [x] 19:29 UTC: the test first: `tests/b5-robots-sitemap.test.ts` cannot load, because its module does not exist.
- [x] 19:29 UTC: `app/public-pages.ts`, `app/robots.ts`, `app/sitemap.ts`. The step's test 7 of 7; `pnpm typecheck` exit 0; both addresses answer 200 on the preview.
- [x] 19:30 UTC: commit `91dd350`, tree `3a882bf`. Jobs `app` and `database` started on one export of that tree.
- [x] 19:30 UTC: the served answers read: 126 addresses on one origin, the same list as the computed one, none private, none of 36 excluded or alias names in either file.
- [x] 19:31 UTC: the leak sweep with one crawled page: 0 findings, LISTING 0, both listings 200.
- [x] 19:32 UTC: job `app` on tree `3a882bf` FAILED at its unit tests, 1031 of 1034, and not through B.5: the three failures are step A.12's test. Its script asked git for the repository root, and the job runs the suite in a copy that is not a git repository; job `app` had last run on a tree before A.12 (AR-53). Job `database` PASS (22 s, 15 of 15).
- [x] 19:34 UTC: step A.14. `scripts/dev/transcript-replay.mjs` finds the repository from its own place in it; `tests/a14-transcript-replay-without-git.test.ts` pins it. Red first with the old script in a folder that is not a git repository (1 of 5), then 5 of 5 there and 12 of 12 in the repository; `pnpm typecheck` exit 0. Commit `028116b`, tree `58808ec`.
- [x] 19:38 UTC: jobs on an export of tree `58808ec`: `app` PASS (189 s, 7 of 7 steps, 1035 of 1035 on both clocks, 101 static pages, no build warning), `database` PASS (18 s, 15 of 15). The preview answers 200 on `/`, `/templates`, `/pricing`, `/robots.txt` and `/sitemap.xml`. Job `rust` was not run in this session.
- [x] Records: `docs/build/verification-register.md` §2 (two sections), `docs/build/phases.md` (B.5's row; A.14), AR-07 closed, AR-53 added and closed, LK-06, AUD-08, `docs/build/contracts.md` §9, D-104, `docs/systems/template-catalog.md`, the handoff (next step; one tooling rule), the ledger.
- [ ] **Left of B.5:** server-rendered links on the catalog cards (next action below).

## Files changed
- `app/public-pages.ts`: new. `publicPagePaths`, `sitemapFor`, `robotsFor`, `PRIVATE_PATHS`, `LINK_PREVIEW_AGENTS`.
- `app/robots.ts`, `app/sitemap.ts`: new. The two metadata routes; each is one call.
- `tests/b5-robots-sitemap.test.ts`: new, 7 tests.
- `scripts/dev/transcript-replay.mjs`: the repository root comes from the script's location, not from git (A.14).
- `tests/a14-transcript-replay-without-git.test.ts`: new, 1 test.
- Documents: the ledger, the registers, the contract's §9 table, the system document of the catalog, the handoff prompt, the guide's index rows, this worklog.

## Decisions taken as the engineer (D-104; each is one line to change)
- **A page is listed exactly when it is built and its claims are available.** A marketing page that answers `noindex` (B-022) is not offered in the sitemap either. The event-type pages come from the page registry, which reads the occasion registry, so there is no second list to keep in step.
- **Private prefixes:** the signed-in surfaces, the API, guest links, creation, joining, registration, the preview pages, the sign-in pages and the protected media. Sign-in and sign-up are public but hold nothing to index.
- **Guest links stay open to link-preview fetchers.** Several of them obey `robots.txt`, and the preview of a shared guest link is part of the product (B-010). Every other agent is asked not to fetch `/i/`; the pages answer `noindex` in any case.
- **No modification date in the sitemap:** no registry records one, and an invented date is worse than none.
- **The origin** is `NEXT_PUBLIC_APP_URL` when set and the request's host otherwise (`getPublicOrigin`), as for every link that leaves the application. Without either, the sitemap is empty and `robots.txt` names none.

## Blockers and notes
- The catalog cards' links were not started: the change is in the owner's catalog component, in five card layouts, and it needs a look at each layout in a browser before and after. The sitemap already gives a crawler every template address.
- The 17 event-type pages that are not occasions (the audience pages and `holiday-parties`) are listed, because they are built and indexable today. Steps B.2 (Q-O16) and E.6 decide them; a page that leaves the registry leaves the sitemap.
- Memory writes: the memory folder holds no file. The notes a next session needs are in `docs/build/progress.md` and in the handoff's §8.

## Next action (for the next session)
1. Read `docs/build/progress.md` §2.
2. Finish B.5: give each catalog card a server-rendered link to its template page without changing how a card looks or behaves. The cards are in `components/worlds/shared/world-catalog.tsx`: each is a `<button>` that opens the quick-look dialog. A link that opens the dialog on a plain click and stays a link for a crawler, for a new tab and without JavaScript is the smallest form of it; look at all five layouts before and after. Check: the server HTML of `/templates` holds one anchor per listed template, and the catalog's existing tests stay green. Then update the comment in `scripts/discovery-leak-sweep.ts` that says the server HTML carries no link, close LK-06 and set B.5 to DONE.
3. Then B.14 → B.15 → B.16 → B.9, each from its row in `docs/build/phases.md`.

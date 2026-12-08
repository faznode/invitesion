<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-08 — Session 19: B.15's clean-up, then B.16
> WHAT: Worksheet of the sixth engineer session. Restores `develop` in a fresh sandbox at the owner's merge of session 18, reads the brief and session 18's three transcripts in full, removes the retired guest list's action file (the one clean-up step B.15 left) by moving the three database checks that drove it to the roster's actions, and starts step B.16.
> STATUS: HANDED OFF after the first turn. B.15's one clean-up is DONE and B.16 part 1 (the sent filter) is DONE, both on tree `13e5026` (commit `e060ad6`), with jobs `app`, `database` and `rust` green on one export of it. B.16 stays in flight: parts 2 to 4 are not started. The live state is `docs/build/progress.md` §2.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/engineer-handoff-prompt.md, docs/build/phases.md, docs/build/verification-register.md, docs/build/audit-register.md, docs/build/navigation-map.md, docs/systems/guest-management.md, AGENTS.md
> GREP: worklog, session 19, B.15, clean-up, retired guest list, guests/actions, addGuest, markGuestSent, verify-roster-api, verify-team-access-api, verify-workspaces, B.16, sent filter, Belum dikirim, case 3
> UPDATED: 2026-12-08

## Session goal
The owner's instruction: read the brief and the previous session's transcripts in full, verify where that session stopped, continue the unfinished work in the brief's order, and write progress into the repository the moment a task starts and the moment it ends, so the next session starts from the handoff without reading a transcript. Everything stays in the repository, each thing in its place; no bundle and no artifact is made for the owner, who cannot read or download them. A failed memory write is a platform fault, not a blocker. No push, no deploy, no live payment. Fictional data only. English in everything written into the repository.

## Start state (recorded before any change)
- Sandbox: a stock scaffold with no repository (handoff §8, **case 3**). `git init -b develop`, a fetch of `origin/develop`, `git checkout -f -B develop origin/develop`; the ten untracked scaffold leftovers the handoff names were removed, each only after it was confirmed untracked.
- `git rev-parse --abbrev-ref HEAD`: `develop`
- `git rev-parse HEAD`: `cd76cc95f6ee81432590cd25bfc1545d4ffeb212`
- `git rev-parse 'HEAD^{tree}'`: `3d4f41ad28af73ab28858015686a130e8fbccc0f`
- `git status --short` after the leftovers were removed: nothing.
- **The remote holds session 18 in full.** `origin/develop` is `cd76cc9`, the owner's merge "merge Invitesion build (manage center cards, per-invitation roster chooser)". Its tree `3d4f41a` is the tree session 18's last report names for its records commit `c4fa33c`, so no bundle was needed.
- Tooling: `CI=true pnpm install --frozen-lockfile` exit 0 on pnpm 10.34.3 (12 s); PostgreSQL 16 on `127.0.0.1:5433`; the Rust toolchain under the session's work folder. The machine booted at 08:55 UTC; the turn started on it at 08:55 UTC.

## What the brief and the transcripts say, checked against the tree
- The pasted brief is the handoff prompt as merged in `cd76cc9`. Its §4 item 9 and `docs/build/progress.md` say the same: nothing in flight, B.15 DONE on tree `3566a34`, one clean-up left under its own name, then B.16 and B.9.
- Session 18's three turns, read in full: the leftovers of session 17 and B.15 part 1 (first turn); part 2, the pair of pure functions for the pickers and the Mark as sent pin (second turn); part 3, the pickers and the chooser, AR-55, and the three jobs on tree `3566a34` (third turn). Every claim of its last report matches the merged tree.

## Plan
1. The clean-up first, as `docs/build/progress.md` §4 item 1 cut it. The restore stops the preview's server, so job `rust`'s cold half starts at once on the merged tree: the engine is compiled when the clean-up's own run needs it.
2. The pins first (the tests say the file is gone while it is still there), then the three scripts, then the deletion.
3. Jobs `database`, `rust` and `app` on one export of the tree the clean-up ends at; then the preview's server again.
4. B.16 from its row in `docs/build/phases.md`, in parts that each end on a green tree; the ledger says which part is done.

## Progress log
- [x] 08:55 UTC: `develop` restored at `cd76cc9`; installs started in the background; the brief, the ledger, the rules and session 18's three transcripts read in full.
- [x] 08:57 UTC: job `rust`'s first half (toolchain, fmt, clippy, the engine's tests, contract) started cold on an export of tree `3d4f41a`.
- [x] 08:59 UTC: the clean-up written into `docs/build/progress.md` as in flight (status line, §1, §2 with its checklist, §3, §5), before the first change.
- [x] 09:00 UTC: the pins first, red: 3 of 37, each because the retired file was still on disk. Then the three scripts and the deletion.
- [x] 09:02 UTC: `pnpm typecheck` exit 0; the six test files concerned 53 of 53; the docs link check 0 unresolved. Commit `28ddc8c`, tree `782fbf2`. Job `rust`'s first half PASS on the merged tree (321 s cold). Jobs `app`, `database`, `rust` started on an export of tree `782fbf2`.
- [x] 09:03 UTC: step B.16 written into the ledger as in flight, in four parts; part 1 is the sent filter.
- [x] 09:04 UTC: part 1's test first, red: 0 of 7. Then the code in `components/dashboard/guest-filters.tsx` and the roster page.
- [x] 09:04 UTC: **job `app` FAILED on tree `782fbf2` at its unit tests, 1104 of 1105:** `tests/g044-team-access.test.ts` held a floor of eight entries that write for a member, and the retired file was the eighth. Jobs `database` (21 s, 15 of 15) and `rust` (180 s, 22 of 22, the engine's suite 153 of 153) PASS on that export.
- [x] 09:05 UTC: the floor is seven, with the reason beside it. One pin of part 1's test was wrong and was corrected.
- [x] 09:07 UTC: in the repository, `pnpm typecheck` exit 0 and `pnpm test` 1112 of 1112. Commits `093921a` (the floor; tree `a377de1`) and `e060ad6` (B.16 part 1; tree `13e5026`).
- [x] 09:08 UTC: jobs `app`, `database` and `rust` started on one export of tree `13e5026`, with no server on port 3000.
- [x] 09:11 UTC: job `app` PASS on tree `13e5026` (192 s, 7 of 7, 1112 of 1112 on both clocks, 101 static pages, a build free of warnings). The preview's server started again with `pnpm run dev`; it answers 200 on the six addresses.
- [x] 09:12 to 09:14 UTC: the sent filter driven in a browser as the fixture host: a new guest is the one row under `Belum dikirim`; `Tandai dikirim` moves the guest to `Sudah dikirim` and the tile to `Terkirim 27`; the filters compose; the chips keep their row at 375 px.
- [x] 09:14 UTC: jobs `database` (19 s, 15 of 15) and `rust` (171 s, 22 of 22, the engine's suite 153 of 153) PASS on the same export. The three jobs on one tree.
- [x] 09:17 UTC: records: the ledger, the verification register, the build order (B.15's and B.16's rows), the navigation map, the handoff's next step, the index.

The turn's last checks and its last commit are in `docs/build/progress.md` §5, which is written at each stop.

## Decisions taken as the engineer (each is one place to change)
- **In `scripts/verify-roster-api.ts` the flow moved.** Its second scenario needs two adds and a second `sent` as set-up; they go through `addScopedGuest` and `updateGuestOperation` now, and the two notices it expects are the roster's (`/dashboard/invitations/<id>/guests?added=1` and `?error=phone`).
- **In `scripts/verify-team-access-api.ts` and `scripts/verify-workspaces.ts` the rows that drove the retired entry left with it.** Each stood beside a row that drives the roster's own action as the same person on the same invitation, so a moved copy would have proved the same thing twice. What they proved alone was the retired entry's own guard, which no longer exists. One row was kept and moved: with `FLAG_TEAM_ACCESS` off, Mark as sent by a co-host is still refused, now through `updateGuestOperation`.

- **Two count floors moved with the removal.** `tests/b10-authorization-coverage.test.ts` held at least 25 action files and `tests/g044-team-access.test.ts` at least eight entries that write for a member; the retired file was one of each. Each floor is one lower, with the reason beside it: the application shrank once, on purpose.
- **B.16 is taken in four parts** (the split is in `docs/build/progress.md` §2): the sent filter, the tone presets, the copy fallback, the link preview. The step's row stays one row; its status cell says which part is done.
- **The sending filter has two chips and no "all" chip.** Choosing the chip in force again takes the filter off, and that chip carries `aria-current="true"`. One function, `guestFilterHref`, builds every chip's address, so an answer chip keeps the sending filter and a sending chip keeps the answer and the search.
- **"Sent" is the stamp `sent_at` and nothing else.** The filter reads it and never writes it; manual Mark as sent stays the only writer.

## Files changed
- Deleted: `app/(customer)/dashboard/guests/actions.ts`.
- `scripts/verify-roster-api.ts`, `scripts/verify-team-access-api.ts`, `scripts/verify-workspaces.ts`: the calls of the retired entry.
- `tests/b033-roster-writer.test.ts`, `tests/p0-guest-features.test.ts`, `tests/b15-guests-chooser.test.ts`: the file is gone. `tests/b10-authorization-coverage.test.ts`, `tests/g044-team-access.test.ts`: one floor each.
- `components/dashboard/guest-filters.tsx`: `SENT_FILTERS`, `sentCounts`, `guestFilterHref`; `readGuestFilter` and `filterGuests` take the sending state; the two chips.
- `app/(customer)/dashboard/invitations/[id]/guests/page.tsx`: reads the filter, applies it, passes it on.
- `tests/b16-sent-filter.test.ts`: new, 7 tests.
- Documents: the ledger, the verification register, the build order (B.15's and B.16's rows), the navigation map (N-3), the guest system's document, the research note that cited the removed path, the handoff prompt, the index, this worklog.

## Blockers and notes
- **A job run was lost to a test the targeted files did not include.** Six test files were run before job `app`; the suite has 1105. The whole suite runs in the repository before a job from now on; the handoff's next step says so.
- **No bundle was made in this session.** The owner's instruction for the session says none is to be made; the handoff's §8 still asks for a local one after every commit, as a safety net against a replaced `.git`. What carries the work is the working files as they stand when the turn ends; the commits are local on `develop`. If `.git` is replaced between turns, the files are still the turn's last state and the next session commits them again (the same tree id comes out, as `docs/build/verification-register.md` §1 records for the fourteenth session).
- Memory writes: one was tried at 09:17 UTC and failed with a platform error; it left nothing in the repository. The notes a next session needs are in `docs/build/progress.md` and in the handoff's §8.

## Next action (for the next session)
1. Read `docs/build/progress.md` §2: it says what of this turn is finished and what is left.
2. B.16 part 2, the three tone presets: the data and its test first, then the inline template editor on the roster. Then part 3 (the copy fallback) and part 4 (the link preview); §2 has the cut under "Left to do for B.16".
3. Run `pnpm test` whole in the repository before a job. Never run job `app` while a server listens on port 3000; `scripts/ci/local.sh` refuses it.

## Second turn (2026-12-08, 09:23 to 09:46 UTC)
**Goal.** Continue step B.16 and apply the owner's new rule of this turn: English is the source language of the repository (ADR-O25).

**Start state.** The first turn's machine. `.git` was the platform's one-commit snapshot; `develop` was restored from the remote at `cd76cc9`, and the first turn's work returned as commit `921dbb0` (tree `57e2e7d`). PostgreSQL and the preview's server were running.

**Progress log.**
- 09:23 The task written into `docs/build/progress.md` §2 before any code.
- 09:27 `scripts/check-english-only.mjs`, `tests/english-only.test.ts`; first measure 7,873 lines in 421 files, three route folders.
- 09:28 `tests/b16-tone-presets.test.ts`, red at 09:28:29 UTC.
- 09:29 to 09:35 The presets and the default message in `lib/invitation/whatsapp.ts`; the template editor and the copy button under `components/dashboard/`; the roster's files in English; the automatic language choice; the pins of nine older tests and three quoted labels of the help article.
- 09:35 to 09:37 `pnpm typecheck` exit 0, `pnpm test` 1121 of 1121, the roster driven in a browser. Commit `1e3a63c`, tree `e4d8c8e`; the three jobs started on one export of it at 09:37:27 UTC.
- 09:38 to 09:45 While the jobs ran: `AGENTS.md` in English with the rule as hard rule 7; four more roster files in English; the records.

**Decisions taken as the engineer.** D-106 in `docs/build/decisions.md`, seven readings, each one place to change.

**Files changed.** New: `scripts/check-english-only.mjs`, `scripts/english-only-baseline.json`, `tests/english-only.test.ts`, `tests/b16-tone-presets.test.ts`, `components/dashboard/whatsapp-template-editor.tsx`, `components/dashboard/guest-copy-message.tsx`. Changed: `lib/invitation/whatsapp.ts`, `lib/invitation/roster-notices.ts`, `lib/i18n.ts`, `lib/locale-server.ts`, `proxy.ts`, `lib/help/articles.ts`, the roster page with `answer-summary.tsx`, `event-access.tsx` and `registration-actions.ts` beside it, `components/dashboard/guest-filters.tsx`, `components/dashboard/guest-whatsapp-action.tsx`, `components/dashboard/host-insights.tsx`, `components/dashboard/roster-banners.tsx`, `components/dashboard/registration-panel.tsx`, nine tests, `AGENTS.md`, and the documents under `docs/build/`.

**Next action.** `docs/build/progress.md` §2, "Left to do": B.16 part 4, then step B.17 a surface at a time, then B.9.


## Third turn (2026-12-08, 10:43 to 11:08 UTC)

**Started from.** `develop` at `a3d34e6`, a clean working tree, on a machine booted 10:36 UTC; PostgreSQL was started again, nothing was restored.

**Done.** Job `rust` passed on tree `60049c2`, the run the second turn left open. Step B.17, surface 1: 40 of the dashboard's 61 files carry no flagged line (commit `6445b27`, tree `1c75c49`), and three tools for the rest of the step are in `scripts/dev/`: `keep-english-branch.mjs`, `translate-lines.mjs`, `translate-pins.mjs`. Query names, anchors and export file names of the translated pages are English, with their writers and the two database checks that read them (commits `6f6748d`, `5cbbf70`).

**Verified.** `pnpm typecheck` exit 0 and `pnpm test` 1121 of 1121 on tree `1c75c49`; job `rust` PASS on that tree; job `database` PASS on tree `d8e0397` after two failures at `verify-host-logs`. Job `app` did not run. Three pages were read in a browser.

**Not done.** B.16 part 4 was not started. Sixteen dashboard files were put back because their tests quote them, and `edit/editor.tsx` was not translated. The words the check misses are not added to its list.

**Next action.** `docs/build/progress.md` §2, "Left to do": job `app` first, then the sixteen files each with its test.

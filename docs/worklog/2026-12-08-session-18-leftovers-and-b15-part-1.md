<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-08 — Session 18: the leftovers of session 17, and step B.15 part 1
> WHAT: Worksheet of the fifth engineer session. Restores `develop` in a fresh sandbox at the owner's merge of session 17, reads the brief and session 17's three transcripts in full, closes that session's three leftovers (jobs `app` and `rust` on the merged tree; the first-run host on `/preview-access`), and takes step B.15 in three parts, building part 1: the strict-schema traps of the Manage Center and the editor, the shared version guard, the check-in opt-in.
> STATUS: HANDED OFF after the second turn (B.15 part 2 DONE on tree `fde2d9c`, jobs `app`, `database` and `rust` green on it; of part 3 the pair of pure functions for the pickers and the Mark as sent pin are built, and no screen is changed yet; the second turn is the last section of this file). After the first turn: the leftovers closed; B.15 part 1 DONE on tree `6cc8e7b`, the three jobs green on it. The live state is `docs/build/progress.md` §2.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/engineer-handoff-prompt.md, docs/build/phases.md, docs/build/verification-register.md, docs/build/audit-register.md, docs/build/navigation-map.md, docs/build/design-system.md, AGENTS.md
> GREP: worklog, session 18, B.15, part 1, manage center, module-config-panel, AR-43, AR-45, AR-46, AR-47, CW-28, expectedVersion, check-in opt-in, streaming platform, preview-access, new-host, leftovers, case 3
> UPDATED: 2026-12-08

## Session goal
The owner's instruction: read the brief and the previous session's transcripts in full, verify where that session stopped, continue the unfinished work in the brief's order, and write progress into the repository the moment a task starts and the moment it ends, so the next session starts from the handoff without reading a transcript. Everything stays in the repository, each thing in its place; no bundle and no artifact is made for the owner, who cannot read or download them. A failed memory write is a platform fault, not a blocker. No push, no deploy, no live payment. Fictional data only. English in everything written into the repository. The existing templates and designs are mocks the owner replaces; nothing here changes a designed surface beyond the states a step names.

## Start state (recorded before any change)
- Sandbox: a stock scaffold with no repository (handoff §8, **case 3**). `git init -b develop`, a fetch of `origin/develop`, `git checkout -f -B develop origin/develop`; the ten untracked scaffold leftovers the handoff names were removed.
- `git rev-parse --abbrev-ref HEAD`: `develop`
- `git rev-parse HEAD`: `01a20b56c099231b7c33c44bc584c993505dbc7f`
- `git rev-parse 'HEAD^{tree}'`: `d2ad30e0232b4e4f81371c2cfbde9dc69579c2fe`
- `git status --short` after the leftovers were removed: nothing.
- **The remote holds session 17 in full.** `origin/develop` is `01a20b5`, the owner's merge "merge Invitesion build session 17 (B.5 robots and sitemap, B.14 first run, A.14, A.15)". `git diff --stat ac812f5 01a20b5` prints nothing: its tree is the tree session 17 ended at, so no bundle was needed.
- Tooling: `CI=true pnpm install --frozen-lockfile` exit 0 on pnpm 10.34.3 (11 s); PostgreSQL 16.16 on `127.0.0.1:5433`; the Rust toolchain under the session's work folder (job `rust` installs the pinned release itself). The machine booted at 06:26 UTC; the turn started on it at 06:26 UTC.

## What the brief and the transcripts say, checked against the tree
- The pasted brief is the handoff prompt as merged in `01a20b5`. Its §4 item 9 and `docs/build/progress.md` say the same: nothing in flight, B.14 and A.15 done, next B.15, with three leftovers beside it.
- Session 17's three turns, read in full: B.5's two addresses and A.14 (first turn); the catalog cards' links, B.5 closed (second turn); B.14, the fixture host with no invitation, the preview outage of AR-54 and its guard A.15 (third turn). Every claim of its last report matches the merged tree.
- Two stale lines found and corrected in this session: the Phase B row of `docs/build/README.md` still called B.5 "in flight", and the session-17 row of `docs/INDEX.md` still said the catalog cards' links "are left".

## Plan
1. The leftovers first. The restore stops the preview's server, which is exactly what job `app` needs: run it at once.
2. B.15 does not fit one turn. Take it in three parts, each ending on a green tree, and say so in the ledger before the first change.
3. Part 1: the saves that cannot succeed. The test first; one small module of reviewed lists; the panel, the centre, the page, the scanner's page, one select in the editor.
4. Served checks through the route and in a browser; the three jobs on the tree part 1 ends at.
5. Records; the ledger; the handoff's next step.

## Progress log
- [x] 06:26 UTC: `develop` restored at `01a20b5`; installs started in the background; the brief, the ledger, the rules and session 17's three transcripts read in full.
- [x] 06:27 UTC: job `app` started on an export of tree `d2ad30e`, with nothing on port 3000; job `database` behind it.
- [x] 06:30 UTC: the three defects of part 1 reproduced against the schema with a probe (AR-43, AR-45, AR-47).
- [x] 06:31 UTC: the tasks written into `docs/build/progress.md` as in flight (status line, §1, §2 with both checklists, §3, §5), before the first change.
- [x] 06:31 UTC: job `app` PASS on tree `d2ad30e` (177 s, 7 of 7, 1061 of 1061 on both clocks, 101 static pages); job `database` PASS (17 s, 15 of 15). Leftover (a) closed. The preview's server started again; job `rust`'s first half started beside it.
- [x] 06:31 UTC: both tests first, red: `tests/b14-preview-access-choices.test.ts` 2 of 4; `tests/b15-manage-center-schema.test.ts` could not load.
- [x] 06:33 UTC: the code. Both tests green; with the four older tests that pin the changed files 78 of 78; `pnpm typecheck` exit 0.
- [x] 06:34 UTC: two commits: `0326bd3` (tree `b3fd864`), the door; `bc10d26` (tree `6cc8e7b`), B.15 part 1.
- [x] 06:35 UTC: served through the detail route as the fixture host: the Settings save 200, the stale one 409, the old payloads 422, a platform from the list 200, the check-in switch 200.
- [x] 06:35 to 06:37 UTC: in a browser: the door and the first-run host (leftover (c) closed); the Settings panel's save and its conflict message; the editor's platform select.
- [x] 06:37 UTC: job `rust` PASS on tree `d2ad30e` in its two halves (304 s cold, then 39 s; every step ok; the engine's suite 153 of 153). Leftover (b) closed.
- [x] 06:38 UTC: the preview's server stopped; jobs `app`, `database` and `rust` started on one export of tree `6cc8e7b`.

- [x] 06:41 UTC: job `app` PASS on tree `6cc8e7b` (168 s, 7 of 7, 1075 of 1075 on both clocks, 101 static pages); job `database` PASS (17 s, 15 of 15).
- [x] 06:41 to 06:42 UTC: the scanner's page on a second dev server with `FLAG_GUEST_PASS=1` on port 3100, while the preview's own server was still down: the owner's switch is on the page while check-in is off; the save the switch sends answers 200 and a stale one 409; the page then shows the scanner. The session's browser reaches the preview's port only, so the click and the reload were driven later, at 06:47 UTC, on the preview's own port with the flag on for one minute: the switch saved, the page reloaded into the scanner. The preview's server was then started again with its default flags.
- [x] 06:42 UTC: the second server stopped; the preview's own server started again with its default flags; it answers 200.
- [x] 06:43 UTC: job `rust` PASS on tree `6cc8e7b` (129 s, 22 of 22, the engine's suite 153 of 153). The three jobs on one export of one tree.
- [x] 06:45 UTC: records: the verification register (two sections), the build order (B.15's row, the order line, the stage table), AR-43, AR-45, AR-46 and AR-47 closed, the navigation map, the design system's build note, the handoff's next step, the guide's two stale index rows, the ledger.

The turn's last checks and its last commit are in `docs/build/progress.md` §5, which is written at each stop.

## Files changed
- `components/auth/preview-access-panel.tsx`: the third choice, the first-run host.
- `tests/b14-preview-access-choices.test.ts`: new, 4 tests.
- `lib/invitation/manage-panel.ts`: new. `EVENT_OPERATIONS_FIELDS`, `STREAMING_PLATFORMS`, `STREAMING_PLATFORM_OPTIONS`: plain data, held to the schema by the step's test.
- `app/(customer)/dashboard/invitations/[id]/manage/module-config-panel.tsx`: `expectedVersion` on every save and the 409 in words; the Settings fields from the reviewed list; the `secondary-events` branch removed; the four stored-only registration inputs removed; the desk link by flag; `reloadAfterSave`.
- `app/(customer)/dashboard/invitations/[id]/manage/manage-center.tsx`: the `secondary-events` card removed; the editor card names the schedule; the version and the flag passed to the panel.
- `app/(customer)/dashboard/invitations/[id]/manage/page.tsx`: the config and its version from `loadContentState`.
- `app/(customer)/dashboard/invitations/[id]/checkin/page.tsx`: the owner's switch on the page that reports check-in as off.
- `app/(customer)/dashboard/invitations/[id]/edit/editor.tsx`: the platform is a select; one import.
- `tests/b15-manage-center-schema.test.ts`: new, 10 tests.
- Documents: the ledger, the verification register, the build order, the audit register, the navigation map, the design system's build note, the handoff prompt, the guide's index rows, this worklog.

## Decisions taken as the engineer (each is one place to change)
- **B.15 is taken in three parts** (the split is in `docs/build/progress.md` §2). The step's row stays one row; its status cell says which part is done.
- **The Settings fields come from one reviewed list**, `EVENT_OPERATIONS_FIELDS`. `maxCheckInsPerMinute` has no control: nothing reads it yet.
- **The retired schedule panel gets no replacement card.** The editor has no address for a single section, so the card that opens the editor names the schedule in its description. A deep link into the editor's `events` section is part 2's to add if the owner wants one.
- **A cleared platform is not sent.** The editor's selects send `undefined` for their placeholder, and the save merge keeps a key a save leaves out, so a platform once chosen is changed, not removed. The same holds for every select in the editor today.
- **The stored-only registration inputs are removed, not disabled.** What is stored stays stored: the save sends the section it loaded with the questions replaced.
- **The scanner's page shows the same panel as the Manage Center**, not a second form: one writer of `checkInSettings` in the browser.

## Blockers and notes
- The preview runs with every launch flag at its default, so the scanner's page answers not found there (with status 200, because the segment has a `loading.tsx`). `docs/build/progress.md` §2 records how part 1 looked at it and what was seen.
- These payloads went through the Next writer. The route validates a patch before either writer, and the engine models none of these sections; job `rust`'s content step saves a section through both writers.
- Memory writes: the memory folder holds no file. The notes a next session needs are in `docs/build/progress.md` and in the handoff's §8.

## Next action (for the next session)
1. Read `docs/build/progress.md` §2: it says what of this turn is finished and what is left.
2. B.15 part 3 (part 2 is done: the second turn, below): the two inputs in the editor on the pair of functions that is built, then the `/dashboard/guests` chooser, which adds the `Sent` counter to the roster (the pin is built and fails otherwise); from the list in §2 and the step's row in `docs/build/phases.md`.
3. Then B.16 → B.9. Never run job `app` while a server listens on port 3000; `scripts/ci/local.sh` refuses it.

## Second turn (07:09 to 07:30 UTC): B.15 part 2, and the first item of part 3

### Start state (recorded before any change)
- Sandbox: the platform's snapshot of `.git` (handoff §8, **case 2**): branch `master`, one commit `be0f160` "Initial commit from v0", no remote; the project's files present. The machine booted 06:58 UTC and the turn started on it at 07:09 UTC. This time `/vercel/share/work` was still on the disk, with the toolchains and the first turn's bundle, and the dependencies were still installed.
- `develop` restored without touching a file: `origin/develop` fetched at `01a20b5` (the owner had not merged since), the bundle fetched into `develop` at `c57f27d`; `HEAD` left on the platform's branch; the project's `.gitignore` put back from `develop`.
- `git rev-parse develop 'develop^{tree}'`: `c57f27d2a43228930fcf0fdd416d74bf366021fb`, `2d728b17aa872743accd88131a050db68e4ce62a`. The working files, staged into the session's index, hash to the same tree: nothing of the first turn was missing.
- PostgreSQL was not running and was started on its kept data folder. The preview's server was up and answered 200 on `/`, `/templates` and `/pricing`.

### Progress log
- [x] 07:12 UTC: part 2 written into `docs/build/progress.md` as in flight, before the first change.
- [x] 07:15 UTC: the test first, red: `tests/b15-manage-center-groups.test.ts`, 0 of 7.
- [x] 07:16 UTC: the code. The test 7 of 7; with part 1's test and the five older tests that read these files 71 of 71; `pnpm typecheck` exit 0.
- [x] 07:17 to 07:18 UTC: in a browser as the fixture host: the pills `Live` and `Draft`, the four groups, Checkout for the draft only; every target of the live invitation 200; the old addresses.
- [x] 07:18 UTC: commit `270d79d`, tree `fde2d9c`; the preview's server stopped; the tree exported.
- [x] 07:19 to 07:25 UTC: jobs `app` (193 s, 7 of 7, 1082 of 1082 on both clocks, 101 static pages), `database` (20 s, 15 of 15) and `rust` (164 s, 22 of 22, the engine's suite 153 of 153) PASS on that export. The preview's server started again at 07:22 UTC and answers 200.
- [x] 07:23 to 07:24 UTC: part 3's first item. `tests/b15-datetime-local.test.ts` red (its module did not exist), then `lib/invitation/datetime-local.ts`: 8 of 8; `pnpm typecheck` exit 0.
- [x] 07:25 UTC: `pnpm test` on the turn's last code: 1090 of 1090.
- [x] 07:27 UTC: records, the docs link check (0 unresolved), and commit `15b79af`, tree `7ca1a84`.
- [x] 07:28 UTC: part 3's pin: `tests/b15-mark-as-sent.test.ts`, 3 of 3; `pnpm typecheck` exit 0. It found that the per-invitation roster has no `Sent` counter today; only the all-guests page shows one, so the chooser change adds it to the roster.
- [x] 07:30 UTC: the pin's records and the turn's last commit.

### Files changed
- `lib/invitation/manage-panel.ts`: `manageLifecycle`, `manageGroups`, `MANAGE_PANEL_DEFAULTS`, `MANAGE_MODULE_ALIASES`.
- `app/(customer)/dashboard/invitations/[id]/manage/page.tsx`: selects `status` and `expiresAt`; passes the state and three more flags.
- `app/(customer)/dashboard/invitations/[id]/manage/manage-center.tsx`: renders the rule's groups; the state pill, Preview and Checkout in the header; four new cards; five cards gone.
- `app/(customer)/dashboard/invitations/[id]/manage/module-config-panel.tsx`: four panel branches gone; one door to the registration panel.
- `tests/b15-manage-center-groups.test.ts`: new, 7 tests.
- `lib/invitation/datetime-local.ts`: new, imported by nothing yet. `tests/b15-datetime-local.test.ts`: new, 8 tests.
- `tests/b15-mark-as-sent.test.ts`: new, 3 tests; a pin, it changes no product file.
- Documents: the ledger, the verification register, the build order, the navigation map, the design system's build note, the handoff prompt, the index, this worklog.

### Decisions taken as the engineer (each is one place to change)
The list for part 2 is in `docs/build/progress.md` §2 ("The engineer's readings in it"). Beside it, for the pair: the zone field in Settings is free text, so `pickerZone` also reads WIB, WITA and WIT, and falls back to Asia/Jakarta for a name nobody knows.

### Blockers and notes
- Five older tests read the Manage Center's files, not the four the first turn listed: `tests/b034-host-analytics.test.ts` is the fifth. None was edited.
- Not seen rendered: the pill `Expired` and the cards behind flags that are off in the preview. The test holds them as data.
- The two inputs in the editor were left for the next turn on purpose: they need a save driven in a browser and job `app` on their tree, and the machine was 26 minutes old when the pair was done.
- Memory writes: none made. The memory folder holds no file, and everything a next session needs is in the repository.

## Third turn (2026-12-08, 07:36 UTC onward): B.15 part 3, the pickers and the chooser

### Start state
The second turn's machine (booted 06:57 UTC). `.git` had its history (handoff §8, case 1): `develop` at `5597729`, tree `e56c2bb`, the working files equal to it; PostgreSQL and the preview's server running. Nothing was restored.

### What was done, in order
1. **The pickers.** Test first (`tests/b15-editor-pickers.test.ts`, red at 07:38:57 UTC), then `editor-datetime.tsx`, the two fields in `editor.tsx`, and `pickerZoneFor` and `pickerZoneLabel` in `lib/invitation/datetime-local.ts`. 7 of 7; driven in a browser on invitation 1.
2. **The chooser.** Test first (`tests/b15-guests-chooser.test.ts`, red at 07:44:20 UTC), then `lib/invitation/guests-chooser.ts`, the rewritten `app/(customer)/dashboard/guests/page.tsx`, and the roster's `Terkirim` tile with a grid of six. 5 of 5; driven in a browser as the fixture host and as the fixture's new host.
3. `pnpm typecheck` exit 0, `pnpm test` 1105 of 1105. Commit `4e5d2e9`, tree `3566a34`. Jobs on one export of that tree started 07:49:44 UTC; their result is in `docs/build/progress.md` §2, line 8, when it is ticked.

### Files changed
- New: `app/(customer)/dashboard/invitations/[id]/edit/editor-datetime.tsx`, `lib/invitation/guests-chooser.ts`, `tests/b15-editor-pickers.test.ts` (7 tests), `tests/b15-guests-chooser.test.ts` (5 tests).
- Changed: `app/(customer)/dashboard/invitations/[id]/edit/editor.tsx` (two fields, one zone line, two notes), `lib/invitation/datetime-local.ts` (two functions), `app/(customer)/dashboard/guests/page.tsx` (rewritten as the chooser), `app/(customer)/dashboard/invitations/[id]/guests/page.tsx` (one tile, the grid).
- Tests that follow the one list that is left: `tests/b018-whatsapp.test.ts`, `tests/p0-guest-features.test.ts`; comments only in `tests/b033-roster-writer.test.ts` and `tests/b15-mark-as-sent.test.ts`.
- Documents: the ledger, the verification register, the audit register (AR-55), the build order, the navigation map (N-3), the design system (the date field), the guest system's document, the handoff prompt, this worklog.

### Decisions taken as the engineer (each is one place to change)
`docs/build/progress.md` §2 lists them ("The engineer's readings in part 3"). The two that change what a host sees: a picker keeps the zone its value was saved in, and an emptied RSVP deadline is refused in words instead of being saved as if removed.

### Blockers and notes
- **A fact the ledger carried was wrong:** an event's start is optional in the schema. The plan had an emptied start refused; it is removed for real, and the field carries a hint.
- **AR-55 (new):** the save merge keeps every key a save leaves out, so a stored RSVP deadline cannot be removed, and an emptied guest limit is saved without its key and stays stored. Not fixed here: the fix is one explicit clear in the save contract of both writers.
- **The retired list's action file stays.** `pnpm typecheck` showed three database checks that drive its two actions; moving them needs jobs `database` and `rust`, which did not fit the turn. No page imports the file; the chooser's test holds that.
- The automation's `fill` and `type` do not reach a `datetime-local` picker's parts; single key presses do, and that is how the picker was typed into.
- Not seen rendered: a WITA or WIT event in the picker, the pill `Expired` on a chooser card, the chooser in Indonesian.
- The machine was 39 minutes old when the turn began and ran job `app` at 52: the "about 45 minutes" reading in the handoff's case 5 is not a limit.
- Memory writes: none made.

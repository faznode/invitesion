<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-08 — Session 23: job `app` on the merged tree; the editor's per-section forms in English
> WHAT: Worksheet of the tenth engineer session. Restores `develop` in a fresh sandbox at the owner's merge of the twenty-second session, reads the brief and that session's three transcripts in full, runs job `app` on the merged tree (the build that session left unproven), and translates the per-section forms of the editor, the last file of the dashboard that carried flagged lines.
> STATUS: HANDED OFF after the first turn. The editor is English and has left the recorded remainder; B.16, part 4 (the link preview), has its pure rule and no card. Nothing is in flight; the live state is `docs/build/progress.md` §2.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/phases.md, docs/build/verification-register.md, docs/build/engineer-handoff-prompt.md, AGENTS.md
> GREP: worklog, session 23, B.17, B.16, editor, forms, English, ADR-O25, job app, pins, negative assertion, corporate categories, case 3
> UPDATED: 2026-12-08

## Session goal
The owner's instruction: read the brief and the previous session's transcripts in full, verify where that session stopped, continue the unfinished work, and write progress into the repository the moment a task starts and the moment it ends. Everything stays in the repository, each thing in its place; no bundle and no artifact is made. A failed memory write is a platform fault, not a blocker. **Phase C stays on hold until a server is bought to host the project; what it needs is prepared (`docs/build/phase-c-readiness.md`) and waits for that server.** No push, no deploy, nothing sent to Mayar. Fictional data only. English in everything written into the repository (ADR-O25).

## Start state (recorded before any change)
- Sandbox: a stock scaffold with no repository (handoff §8, **case 3**), on a machine booted 20:30 UTC. `git init -b develop`, a fetch of `origin/develop`, `git checkout -f -B develop origin/develop`; the ten untracked scaffold leftovers the handoff names were removed, each only after it was confirmed untracked.
- `git rev-parse --abbrev-ref HEAD`: `develop`
- `git rev-parse HEAD`: `d4c65eff7c3399546b73efd69c7c8a1999e8bf23`, the owner's merge of the twenty-second session.
- `git rev-parse 'HEAD^{tree}'`: `f21e35d3875e6a02764b4c6e95fefec90914bda4`
- `git status --short` after the leftovers were removed: nothing.
- **The remote holds session 22 in full.** Tree `f21e35d` is the tree that session's third turn reported at its end (its commit `af82cc5`), so no bundle was needed.
- Tooling: `CI=true pnpm install --frozen-lockfile` exit 0 on pnpm 10.34.3 (11 s); PostgreSQL 16 on `127.0.0.1:5433`; the Rust toolchain under the session's work folder (installed, not used this turn).

## What the brief and the transcripts say, checked against the tree
- The pasted brief is the handoff prompt as it stood in an earlier session; `docs/build/progress.md` in the repository is the live state and wins, as the brief itself says. The two agree.
- Session 22's three turns, read in full: the deployment kit and the preflight check for step C0 (first turn); the engine's bind address, the owner's four answers and the proxy file for a content network (second turn); Cloudflare in the kit, step M8's shared vectors and the editor's frame in English (third turn). Its last report matches the merged tree. It left, in this order: job `app` (none ran in its third turn), the per-section forms of the editor, B.16 part 4.

## Progress log
- [x] 20:30 to 20:32 UTC: `develop` restored at `d4c65ef`; installs started in the background; the brief, the ledger, the rules, the newest worklog, the readiness page and the three transcripts read in full.
- [x] 20:32:57 UTC: job `app` started on one export of the merged tree `f21e35d`, with no server on port 3000.
- [x] 20:33 UTC: the task written into `docs/build/progress.md` §2 as in flight, before the first change.
- [x] 20:33 to 20:35 UTC: the forms read whole, from the organiser's form to the gallery (every line of the file from its line 268 on), and the three facts the wording depends on checked: the names of the sections the frame already uses; the placeholders the message builder replaces (`{name}` and `{link}`, in `lib/invitation/whatsapp.ts`); the texts of the first 267 lines, which held one word the check misses (the default of a choice list).
- [x] 20:35:50 UTC: the English applied in one guarded pass: 195 entries, 207 replacements. An entry is written only where it matches its exact count, and every entry matched on the first run.
- [x] 20:36:07 UTC: **job `app` PASS on the merged tree** (190 s: 7 of 7 steps, the unit suite 1217 of 1217 on both clocks, 101 static pages, a production build free of warnings).
- [x] 20:36 UTC: the diff read for what is not a word. Option values unchanged; three code changes, each meant (the ledger's §2 names them). `pnpm typecheck` exit 0.
- [x] 20:36:57 UTC: the 18 test files that name the editor: 165 of 174. Nine cases in eight files failed, each on a quote of a translated text.
- [x] 20:37 to 20:39 UTC: the pins followed. Two findings on the way: a negative assertion that would have passed for the wrong reason, and a test that ties the editor's category names to the guest page (both under "Blockers and notes").
- [x] 20:39:51 UTC: 189 of 189 with the English-only test; the remainder lowered to 6755 lines in 351 files; the docs link check 0 unresolved. 20:40:10 UTC: `pnpm typecheck` exit 0; commit `c210f47`, tree `da0d3c8`; job `app` started on one export of it.
- [x] 20:43:09 UTC: **job `app` PASS on one export of tree `da0d3c8`** (178 s: 7 of 7 steps, the unit suite 1217 of 1217 on both clocks, 101 static pages, a production build free of warnings).
- [x] 20:43 UTC: the preview's server started again; it answers 200 on `/`, `/templates`, `/pricing` and `/preview-access`.
- [x] 20:43 to 20:46 UTC: two forms read in a browser as the fixture host, invitation 1: the Couple section and the WhatsApp section, both English, no error reported. The other twelve sections and the forms of the other occasions were not opened. A click sent right after the page was opened did nothing, twice; the same click a little later worked.
- [x] 20:46 to 20:47 UTC: the records: the ledger, `docs/build/verification-register.md` §2, `docs/build/phases.md` (B.17), the handoff, `docs/INDEX.md`.
- [x] 20:47:44 UTC: **job `database` PASS on the same export of tree `da0d3c8`** (19 s, 15 of 15 steps), beside the preview's server. Job `rust` did not run: no file under `services/api`, no migration and no script changed.
- A memory write was tried once, at 20:47 UTC, and failed with the platform's error. It left nothing in the repository, and nothing depends on it.
- [x] 20:48:48 to 20:50:41 UTC: **B.16, part 4, its first item: the pure rule of the link preview, the test first.** Red (the module was absent), then 4 of 4; `pnpm typecheck` exit 0; the whole unit suite 1221 of 1221. New: `lib/invitation/link-preview.ts` and `tests/b16-link-preview.test.ts`. Nothing imports the module, so no screen changed; jobs `app` and `database` ran before it and not after it.
- The turn's last line is in `docs/build/progress.md` §5.

## Readings taken as the engineer (each is one place to change)
- **The forms were translated text by text, not line by line**, from a list that names each text by where it stands: an attribute, a quoted text, a text between tags, or an exact piece of code. The lines are up to three thousand characters long; a rewrite by line would have put code and words into one edit.
- **A switch is labelled `Enable …` or `Show …`**; a button that adds is `Add …`, one that removes is `Remove`.
- **A person's field is written without a possessive** (`Name of the father`), because an apostrophe inside a quoted text breaks the file (nineteenth session).
- **The gallery note names "the four design families"** and not their four names.
- **The music note says "the button on its cover"**, not the button's label, which is the guest page's text and is not translated yet.
- **`Birth order`** is the word for a child's place among siblings, as the first screen already says.
- **The editor's category names follow the English guest copy**, and the test holds them equal; the list `EVENT_CATEGORY_LABELS` stays the Indonesian guest page's list. One English guest word changed to match the editor without an apostrophe: `Shareholder meeting`.
- **A new event is titled `New event`.** It is a default the host edits, and guests read it until then.

## Files changed
- Code: `app/(customer)/dashboard/invitations/[id]/edit/editor.tsx`; `lib/invitation/guest-copy.ts` (one English word); `lib/invitation/corporate-mark.ts` (a comment).
- Tests: `tests/b027-event-ids.test.ts`, `tests/b029-mark.test.ts`, `tests/b032-memorial.test.ts`, `tests/b15-editor-pickers.test.ts`, `tests/e047-child-photo-access.test.ts`, `tests/g018-guest-language.test.ts`, `tests/g035-invite-share.test.ts`, `tests/g055-print-card.test.ts`.
- The recorded remainder: `scripts/english-only-baseline.json`.
- Documents: the ledger, `docs/build/verification-register.md`, `docs/build/phases.md`, the handoff, `docs/INDEX.md`, this worklog.

## Blockers and notes
- **B.16, part 4 (the link preview), has its pure rule and the rule's test; its card is not built.** The card needs the editor to know the invitation's address, which it does not today; the ledger's §2 has the read-ahead.
- **Phase C is on hold** until the owner's server exists (ADR-O28). Nothing of it was touched.
- **The Mayar sandbox steps stay parked** until the owner says the account is verified.
- **A negative assertion kept passing after the translation and held nothing.** `tests/e047-child-photo-access.test.ts` says that the two adult photo fields are not protected uploads, by matching their label; with the label translated the pattern matched nothing, so the assertion passed whatever the code did. It reads the English label now. **For the rest of B.17: after a translation, search the tests for `doesNotMatch` and `!/…/.test` on the translated text.** A positive pin fails loudly; a negative one keeps passing.
- **One test tied the editor to the guest page.** `tests/b029-mark.test.ts` held the editor's category names equal to a list of Indonesian guest words. The guest page reads its words per language from the guest copy, so the test now holds the editor equal to the English guest copy and that list equal to the Indonesian guest copy.
- **Two label lists in `lib/invitation` still hold the earlier language on purpose**: `THANKSGIVING_LABELS` and `EVENT_CATEGORY_LABELS` are the Indonesian guest page's words. They belong to the guest page's surface of B.17, not to the dashboard's.
- **Six lines in five other dashboard files are still on the recorded remainder**; `node scripts/check-english-only.mjs --report` lists them.
- **No bundle was made**, as the owner asked. The commits are local on `develop`; what carries the work is the working files as they stand when the turn ends.

## Second turn (21:32 UTC): B.16, part 4, the link preview card
Start state: the machine booted at 20:30 UTC, 62 minutes old. `.git` was the platform's snapshot (handoff §8, case 2) with no bundle on disk; `origin/develop` at `d4c65ef`; the working files differed from it by the first turn's 20 paths, returned as one commit, `570498b` (tree `7be6b3f`).
- [x] 21:33 UTC: `develop` restored; PostgreSQL started on its kept data folder; the preview's server was up.
- [x] 21:35:08 UTC: the card's test red (5 of 9); 21:35:42 UTC: 9 of 9; `pnpm typecheck` exit 0 at 21:35:54 UTC. Commit `f75196d` (tree `c3c108e`).
- [x] 21:36:50 UTC: job `app` on tree `c3c108e`: FAILED at the unit suite, 1225 of 1226. The new read of `invitations` lacked the deleted-row guard (B-031). Fixed and pinned: commit `ce23ba6` (tree `bbf7a51`).
- [x] 21:36:54 to 21:41:14 UTC: the card read in a browser on invitations 1, 2 and 3 of the fixture host, at 1280 and 390 px, and compared with the page's own metadata.
- [x] 21:39:41 UTC: the origin taken from `getPublicOrigin`, the one rule for it. Commit `532fcbb` (tree `25c4d1d`).
- [x] 21:41:48 UTC: the theme card's status label now reads `In use`. Commit `ac5f046` (tree `bfb7a83`).
- [x] 21:42 to 21:47 UTC: job `database` PASS on tree `bfb7a83`. Job `app`: each of its seven steps passed on that tree, in two runs. Beside the preview's server the production build was killed for memory, twice (exit 137; the kernel log names `next-build`); with the server stopped the build passed alone, free of warnings, 101 static pages. The preview's server was started again at 21:47 UTC.
- [x] 21:48:12 to 21:51:14 UTC: job `app` PASS whole on tree `bfb7a83` (182 s, 7 of 7 steps, the unit suite 1227 of 1227 on both clocks, 101 static pages, a build free of warnings), with the preview's server stopped and started again after it. **B.16 is DONE.**

Files changed in the second turn. Code: `app/(customer)/dashboard/invitations/[id]/edit/editor-link-preview.tsx` (new), `page.tsx`, `editor.tsx` and `editor-theme.tsx` beside it, `lib/invitation/link-preview.ts`, `lib/invitation/preview-image.ts`. Tests: `tests/b16-link-preview.test.ts`, `tests/b17-editor-theme-summary.test.ts` (new). Documents: `docs/build/progress.md`, `docs/build/verification-register.md`, `docs/build/phases.md`, `docs/build/engineer-handoff-prompt.md`, `docs/systems/guest-management.md`, this file.

Notes of the second turn. The card shows no search result, although the step's row names one: the guest pages ask search engines not to list them. The image is asked for under the address of saved content only. The passcode's state reaches the card when the page is opened, not when it changes. No bundle had survived the first turn: the commits of this turn each have one, and a bundle still goes with the machine.

## Third turn (22:13 UTC): the passcode's state in the link preview, and the admin console in English
- **Start state:** `.git` intact, `develop` at `1de8ecb`, equal to the working files; PostgreSQL and the preview's server up.
- **The passcode item of B.16, part 4** (commit `fd8792e`, tree `647edb6`): the test first (9 of 10, then 10 of 10). `GuestPasscodeChoice` reports the state the server answered with; `InvitationEditor` holds it and hands it to the link preview and back to the passcode card. A second fault went with it: the passcode card is mounted only while its section is shown and started again from the state the page was opened with. Seen in a browser both ways.
- **B.17, surface 3, the admin console** (commit `51211ae`, tree `13de93f`): `scripts/dev/keep-english-branch.mjs` on the two files with two languages, `scripts/dev/translate-lines.mjs --apply` for the eleven Indonesian-only files (193 texts, none refused), then 35 texts on words the check does not know and 14 edits on dates, rail labels and the account page, found by reading the files and the screens.
- **What the tool cost:** it changes the listed file only. The catalog copy became one language while its type, its three readers and one test still read it by language: `pnpm typecheck` named the readers (exit 2), and nothing named the test, which passed on no text. After a run of the tool on a copy map, search every reader of the map by name.
- **Checks:** `pnpm typecheck` exit 0; `pnpm test` 1228 of 1228; the English-only check OK at 6510 lines in 338 files, 3 names; the console read in a browser as the fixture administrator. **Job `app` PASS on tree `13de93f`** (184 s, 22:24:41 to 22:27:45 UTC, the preview's server stopped: 7 of 7 steps, 1228 of 1228 on both clocks, 101 static pages).
- **Files changed:** the two editor files and `tests/b16-link-preview.test.ts`; the thirteen console files, the three readers of the catalog copy, `tests/g062-catalog-admin.test.ts`, `scripts/english-only-baseline.json`; the records.
- **Not done:** surface 2 of B.17 (`lib/invitation`, `lib/help`), which the step's order puts first; no form of the console was sent in a browser. Two more words were found on the console's screens after job `app`, and three texts of the dashboard by searching the same words there; all are English (`pnpm test` 1228 of 1228 on the last code, 22:33:00 to 22:33:59 UTC; the job did not run after them, and the dashboard's three were not read in a browser). The dashboard's dates written with the Indonesian locale are counted in `docs/build/progress.md` §2, item 10, and not changed.

## Next action (for the next session)
0. Since the third turn: read `docs/build/progress.md` §2 first; its "Left to do" replaces items 2 and 3 below (the passcode item and the console are done; surface 2 of B.17 is next).
1. Read `docs/build/progress.md` §2: nothing is in flight, and "Left to do" is the order.
2. B.16, part 4, is built (second turn). B.16 is DONE on tree `bfb7a83`. The small item left of part 4 is the passcode's state reaching the link preview in the same visit (`docs/build/progress.md` §2 has the read-ahead).
3. Then the words the English-only list misses, surfaces 2 to 7 of B.17, and B.9.
4. When the owner's server exists: `docs/build/phase-c-readiness.md` §7. When the Mayar account is verified: the sandbox steps M3 to M7.

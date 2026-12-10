<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-09 — Session 24: B.17 surface 2, the texts under `lib/invitation` and `lib/help`
> WHAT: Worksheet of the eleventh engineer session. Restores `develop` in a fresh sandbox at the owner's merge of the twenty-third session, reads the brief and that session's three transcripts in full, runs job `app` on the merged tree, and takes surface 2 of step B.17: the files under `lib/invitation` and `lib/help` that still carry another language.
> STATUS: HANDED OFF after the first turn. The comments and the texts a host reads under `lib/invitation` are English, the roster's answer words among them; `lib/invitation/guest-copy.ts` waits for the owner's answer. Nothing is in flight; the live state is `docs/build/progress.md` §2.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/phases.md, docs/build/verification-register.md, docs/build/engineer-handoff-prompt.md, AGENTS.md
> GREP: worklog, session 24, B.17, surface 2, lib/invitation, lib/help, English, ADR-O25, guest copy, job app, case 3
> UPDATED: 2026-12-09

## Session goal
The owner's instruction: read the brief and the previous session's transcripts in full, verify where that session stopped, continue the unfinished work, and write progress into the repository the moment a task starts and the moment it ends. Everything stays in the repository, each thing in its place; no bundle and no artifact is made. A failed memory write is a platform fault, not a blocker. **Phase C stays on hold until a server is bought to host the project; what it needs is prepared (`docs/build/phase-c-readiness.md`) and waits for that server.** No push, no deploy, nothing sent to Mayar. Fictional data only. English in everything written into the repository (ADR-O25).

## Start state (recorded before any change)
- Sandbox: a stock scaffold with no repository (handoff §8, **case 3**), on a machine booted 07:56 UTC. `git init -b develop`, a fetch of `origin/develop`, `git checkout -f -B develop origin/develop`; the ten untracked scaffold leftovers the handoff names were removed, each only after it was confirmed untracked.
- `git rev-parse --abbrev-ref HEAD`: `develop`
- `git rev-parse HEAD`: `7dab362b9fab6295bcd2f02b8792042881412afb`, the owner's merge of the twenty-third session.
- `git rev-parse 'HEAD^{tree}'`: `fef771e117edf235b21321f5082db04f84d122a2`
- `git status --short` after the leftovers were removed: nothing.
- **The remote holds session 23 in full.** Tree `fef771e` is the tree that session's third turn reported at its end (its commit `e4daaad`), so no bundle was needed.
- Tooling: `CI=true pnpm install --frozen-lockfile` exit 0 on pnpm 10.34.3 (12 s); PostgreSQL 16 on `127.0.0.1:5433`; the Rust toolchain under the session's work folder.

## What the brief and the transcripts say, checked against the tree
- The pasted brief is the handoff prompt as it stood in an earlier session; `docs/build/progress.md` in the repository is the live state and wins, as the brief itself says. The two agree.
- Session 23's three turns, read in full: the editor's per-section forms in English and the pure rule of the link preview (first turn); the link preview card, with B.16 closed on a whole run of job `app` (second turn); the passcode's state in the link preview and the admin console in English (third turn). Its last report matches the merged tree. It left, in this order: surface 2 of B.17 (`lib/invitation`, `lib/help`), the words the English-only list misses outside the console, surfaces 4 to 7, then B.9.
- That session asked the owner one question and this session's message does not answer it: whether `lib/invitation/guest-copy.ts`, the guest page's own text in two languages, keeps its second language until the owner's translation system replaces it. The file is left as it is.

## Progress log
- [x] 07:57 to 07:59 UTC: `develop` restored at `7dab362`; installs started in the background; the brief, the ledger, the rules, the newest worklog, the readiness page and the three transcripts read in full.
- [x] 08:00:00 UTC: job `app` started on one export of the merged tree `fef771e`, with no server on port 3000.
- [x] 08:00 UTC: the task written into `docs/build/progress.md` §2 as in flight, before the first change.
- [x] 08:00 to 08:02 UTC: every flagged line of surface 2 read (586 lines in 42 files) and sorted: a comment, a text a host reads, or a text that stays. No file of the engine and no shared vector quotes the texts that were translated.
- [x] 08:02:47 UTC: the comments: 100 edits in 17 files, none refused.
- [x] 08:03:11 UTC: **job `app` PASS on the merged tree `fef771e`** (191 s: 7 of 7 steps, the unit suite 1228 of 1228 on both clocks, 101 static pages, a production build free of warnings).
- [x] 08:03:58 UTC: the host texts: 98 edits in 7 files, none refused. `pnpm typecheck` exit 0 at 08:04:19 UTC.
- [x] 08:04:34 UTC: the 30 test files that name the changed modules: 276 of 295. Eighteen cases failed, each on a quote of a translated text.
- [x] 08:06:09 to 08:07 UTC: the pins followed in seven test files and two database checks; two of them are negative assertions.
- [x] 08:07:39 to 08:08:45 UTC: `pnpm typecheck` exit 0; the whole unit suite 1228 of 1228; the English-only check OK at 6302 lines in 319 files, 3 names; the docs link check 0 unresolved. Commit `2a8f718`, tree `9771552`.
- [x] 08:08:48 to 08:09:08 UTC: **job `database` PASS on one export of tree `9771552`** (20 s, 15 of 15 steps; both changed checks ok). Job `app` started on the same export at 08:09:08 UTC.
- [x] 08:12:09 UTC: **job `app` PASS on the same export of tree `9771552`** (181 s: 7 of 7 steps, the unit suite 1228 of 1228 on both clocks, 101 static pages, a production build free of warnings).
- [x] 08:10 to 08:13:23 UTC: the roster's answer words (`lib/invitation/rsvp-rules.ts`, `lib/invitation/answer-summary.ts`). Read first: the guest page does not read them. Two pins follow (`tests/e036-answer-summary.test.ts`, `tests/b027-maybe.test.ts`), and three comments are corrected. `pnpm typecheck` exit 0; the whole unit suite 1228 of 1228; the remainder is 6298 lines in 317 files, 3 names. No job ran after them.
- [x] 08:13 UTC: the preview's server started again. Commit `c672e09` (tree `cd5d114`) holds the roster's answer words and the records up to here.
- [x] 08:15 to 08:17 UTC: read in a browser as the fixture host: the digest on the insights page and the draft's publish blockers on the list of invitations, both English. The reading showed the digest's date still written the Indonesian way.
- [x] 08:16:17 to 08:17:16 UTC: the digest's date written by `en-GB` (`lib/invitation/host-analytics.ts`), its pin in `tests/b034-host-analytics.test.ts`, `pnpm typecheck` exit 0, the whole unit suite 1228 of 1228. No job ran after it.
- [x] 08:18 UTC: read again in a browser: the digest's date line is English. The turn's last code commit is `f49b03e` (tree `8f25fe3`); the working files equal it, and the preview answers 200.
- A memory write was tried once, at 08:18 UTC, and failed with the platform's error. It left nothing in the repository, and nothing depends on it.
- The turn's last line is in `docs/build/progress.md` §5.

## Readings taken as the engineer (each is one place to change)
- **A text a host reads is translated; a text a guest reads in the language the host chose is not.** The second kind goes with the guest page's surface and with the owner's answer about `lib/invitation/guest-copy.ts`.
- **The version history names a section with the editor's word for it** (Couple, Theme & cover, Wishes & prayers, Guestbook, Love story).
- **The logs page** names a family as the family of the bride or of the groom; a gift's kind is Envelope, Present, Transfer or Other; the columns of both exports are English.
- **The RSVP digest** uses the insights page's words (Not opened yet, No answer yet), and its line about attending guests without a number of people reads right for one and for many.
- **The guest import writes a number the English way**; a rupiah amount keeps its own format.
- **A question's kinds** are Short text, Long text, Number, Dropdown list, Single choice and Checkboxes.

## Files changed
- Code, comments only: `lib/invitation/template-sync.ts`, `lib/invitation/theme-art.ts`, `lib/invitation/template-event-types.ts`, `lib/invitation/rsvp-events.ts`, `lib/invitation/autosave.ts`, `lib/invitation/corporate-mark.ts`, `lib/invitation/creation.ts`, `lib/invitation/detail-config.ts`, `lib/invitation/preview-image.ts`, `lib/invitation/print-card.ts`, `lib/invitation/content-contract.ts`, `lib/invitation/answer-summary.ts`, `lib/invitation/ceremony-profile.ts`, `lib/invitation/rsvp-questions.ts`, `lib/invitation/rsvp-rules.ts`, `lib/invitation/templates.ts`.
- Code, texts a host reads: `lib/invitation/version-history.ts`, `lib/invitation/question-authoring.ts`, `lib/invitation/import-messages.ts`, `lib/invitation/publish-rules.ts`, `lib/invitation/manage-panel.ts`, `lib/invitation/host-analytics.ts`, `lib/invitation/host-logs.ts`.
- Tests: `tests/g046-version-history.test.ts`, `tests/b027-question-authoring.test.ts`, `tests/b027-questions-repair.test.ts`, `tests/invitation-rules.test.ts`, `tests/b034-host-analytics.test.ts`, `tests/g045-host-logs.test.ts`, `tests/i04-gift-sides.test.ts`.
- Database checks: `scripts/verify-host-logs.ts`, `scripts/verify-host-analytics.ts`. The recorded remainder: `scripts/english-only-baseline.json`.
- Documents: `docs/build/progress.md`, `docs/build/verification-register.md`, `docs/build/phases.md`, `docs/build/engineer-handoff-prompt.md`, `docs/INDEX.md`, this worklog.

## Blockers and notes
- **`lib/invitation/guest-copy.ts` waits for the owner's answer** (166 of the surface's remaining 423 lines): does the guest page keep its second language until the owner's translation system replaces it?
- **Phase C is on hold** until the owner's server exists (ADR-O28). Nothing of it was touched. **The Mayar sandbox steps stay parked** until the owner says the account is verified.
- **Two database checks quoted the translated texts** and no unit test said so: only job `database` runs them. Search `scripts/` for a text before translating it.
- **Two pins were negative assertions.** Each reads the English text now; left on the earlier words, each would have passed whatever the code did.
- **The check misses words.** One text of the question editor carried none of the words it knows; it was found by reading the lines around the flagged ones.
- **After the jobs:** `lib/invitation/rsvp-rules.ts` and `lib/invitation/answer-summary.ts` (the roster's answer words), `tests/e036-answer-summary.test.ts`, `tests/b027-maybe.test.ts`, and one comment each in `components/invitation/guest-blocks.tsx` and `lib/invitation/guest-copy.ts`.
- **No bundle was made**, as the owner asked. The commits are local on `develop`; what carries the work is the working files as they stand when the turn ends.

## Next action (for the next session)
1. Read `docs/build/progress.md` §2: nothing is in flight, and "Left to do" is the order.
2. Run job `app` with the first change: the roster's answer words were written after the tree it last passed on.
3. The rest of B.17, surface 2, that needs no owner answer; each file is listed there with the reason it was left.
4. Ask the owner about `lib/invitation/guest-copy.ts` before touching its texts.
5. When the owner's server exists: `docs/build/phase-c-readiness.md` §7. When the Mayar account is verified: the sandbox steps M3 to M7.

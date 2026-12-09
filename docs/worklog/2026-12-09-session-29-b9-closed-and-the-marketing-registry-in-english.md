<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-09 — Session 29: step B.9 closed by the one whole run it owed, and the marketing registry in English
> WHAT: Worksheet of the sixteenth engineer session. Restores `develop` in a fresh sandbox at the owner's merge of sessions 26 to 28, reads the brief and that session's three transcripts in full, runs job `app` whole in one run on the merged tree (the run step B.9 owed), and translates the marketing registry into English in one change (B.17, surface 4).
> STATUS: HANDED OFF after the first turn. Step B.9 is DONE; the marketing registry is English in every entry and proven by job `app` whole on its tree; finding AR-60 is open. The live state is `docs/build/progress.md` §2; its "Left to do" is the order.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/phases.md, docs/build/verification-register.md, docs/build/engineer-handoff-prompt.md, docs/build/leak-register.md, AGENTS.md
> GREP: worklog, session 29, B.9, leak sweep, job app whole, B.17, surface 4, marketing registry, English, ADR-O25, claims lexicon, excluded event types, case 3
> UPDATED: 2026-12-09

## Session goal
The owner's instruction: read the brief and the previous session's transcripts in full, verify where that session stopped against the tree, continue the unfinished work, and write progress into the repository the moment a task starts and the moment it ends. Everything stays in the repository, each thing in its place; no bundle and no artifact is made. A failed memory write is a platform fault, not a blocker. No push, no deploy, nothing sent to Mayar. Fictional data only. English in everything written into the repository (ADR-O25).

## Start state (recorded before any change)
- Sandbox: a stock scaffold with no repository (handoff §8, **case 3**), on a machine booted 13:52 UTC. `git init -b develop`, a fetch of `origin/develop`, `git checkout -f -B develop origin/develop`; the ten untracked scaffold leftovers the handoff names were removed, each only after it was confirmed untracked.
- `git rev-parse --abbrev-ref HEAD`: `develop`
- `git rev-parse HEAD`: `7199584ba778fae5b0458eb13d54e3898133ea6e`, the owner's merge of the twenty-sixth, twenty-seventh and twenty-eighth sessions.
- `git rev-parse 'HEAD^{tree}'`: `58c306a3738d99bd2f941bee967f3089620fb82c`
- `git status --short` after the leftovers were removed: nothing.
- **The remote holds sessions 26 to 28 in full:** `git diff --stat d7d3231 HEAD` prints nothing, so the merged tree is the tree the twenty-eighth session's last commit ended at.
- Tooling: `CI=true pnpm install --frozen-lockfile` exit 0 on pnpm 10.34.3 (13 s); PostgreSQL 16 on `127.0.0.1:5433`; the Rust toolchain under the session's work folder.

## What the brief and the transcripts say, checked against the tree
- The pasted brief is the handoff prompt; `docs/build/progress.md` in the repository is the live state and wins, as the brief itself says. The two agree.
- Sessions 26 to 28, read in full: the proof of the guest page's step and the wishes book in English (26); the owner's rule ADR-O31 as code, with ten missing inputs (27); step B.9 built and proven as a step, with the leaks its sweep found corrected (28).
- **What the last turn left owed, by its own record:** job `app` had never run whole in one run with the new sweep step; each of its eight steps had passed across three filtered runs. The ledger's "Left to do" starts there, and so does this session. Its item 1 is the marketing registry in English.

## Progress log
- [x] 13:53 to 13:55 UTC: `develop` restored at `7199584`; installs started in the background; the brief, the ledger's live sections, the rules, the commit script, the three newest worklogs and the three transcripts read in full.
- [x] 13:55:35 UTC: **job `app` started whole, in one run, on one export of the merged tree `58c306a`**, with no server on port 3000 and nothing heavy beside it.
- [x] 13:56 to 13:59 UTC: `app/marketing-registry.ts` read whole (729 lines, 200 of them on the English-only remainder), with the test that ties its claims to capabilities (`tests/b022-claims.test.ts`), the sweep's test and the pages that render it.
- [x] 13:59 UTC: the task written into `docs/build/progress.md` §2 as in flight.
- [x] 13:59 UTC: **the marketing registry in English, as one command of exact replacements keyed by line**: 300 prose texts on 185 lines; 46 lines removed (the four entries of the excluded event types, and the transitional `language` field with its comments). The command refused a line whose count of texts differed and a prose line it was not told about. The English-only check then flags no line of the file; the seven test files that name the registry: 52 of 52.
- [x] 13:59 UTC: the three `lang` attributes of `components/site/registry/registry-pages.tsx` removed with the field, and its comment made true.
- [x] 13:59 UTC: `tests/b022-claims.test.ts` knows the English words of three kinds of claim it held by their Indonesian words only (an opened invitation, a registration link, dues). No sentence of the homepage's English copy uses them unbacked.
- [x] 14:00 UTC: found by reading while translating: the multi-language page promised a second language on the guest page, untrue since the twenty-fifth session. Its English copy says what is true today; the capability registry still calls the capability built. Recorded as **AR-60**, with the stale comment above the capability corrected. Reading the three other places that use the capability showed that making it `roadmap` alone would print that English guest pages are planned, the reverse of the truth: the row says so, and nothing of it was built.
- [x] 14:00:53 UTC: **job `app` PASS whole, in one run, on the merged tree `58c306a`** (318 s: 8 of 8 steps, the unit suite 1250 of 1250 on both clocks, 101 static pages, a production build free of warnings, the leak sweep ok in 84 s at 169 pages per language with LINK, TEXT, PAYLOAD, PAGE and LISTING 0). **Step B.9 is DONE.**
- [x] 14:01 to 14:03 UTC: on the working files, `tsc --noEmit` exit 0 and the whole unit suite 1250 of 1250; the recorded remainder lowered to 5,716 lines in 303 files, 3 names (5,916 in 304 before).
- [x] 14:04 UTC: the docs link check 0 unresolved in 2804 cited paths; the document tests and pins 119 of 119. **Commit `fc6f539`, tree `a3fde21`.**
- [x] 14:04:10 UTC: job `app` started whole on one export of tree `a3fde21`, with no server on port 3000 and only document edits beside it.
- [x] 14:09:23 UTC: **job `app` PASS whole, in one run, on tree `a3fde21`** (313 s: 8 of 8 steps, the unit suite 1250 of 1250 on both clocks, 101 static pages, a production build free of warnings, the leak sweep ok in 80 s at 169 pages per language with its five counted classes 0). No English sentence of the registry uses a word of an excluded category.
- [x] 14:09 UTC: the preview's server started again; `/`, `/templates`, `/pricing` and four translated pages answer 200. Commit `7183a5d` (tree `627dea9`) holds the job's records.
- [x] 14:10 to 14:12 UTC: **read in a browser at 1280 px**: `/features` (the document says `lang="en"`, no element says `lang="id"`, 28 English summaries, no sideways scroll), `/features/multi-language` and `/event-types/weddings` (the English lead as a plain paragraph, the highlight cards in English; a screenshot after the entrance animation shows hero and cards in place). A first screenshot, taken during that animation, showed an empty hero: the animation, not a fault.
- [x] 14:12 UTC: **AR-60 read on the pages that show it**: the multi-language page carries no status tag, and the homepage's FAQ and its list of what guests get both name a choice of two languages.
- [x] 14:12 to 14:14 UTC: **the corporate agenda and speakers read on their screen**, the rows editor two sessions had left unopened: a corporate draft from the theme list (the Boardroom design), a row of each kind added, typed and saved ("Saved at 14:13"), and all six values printed on the owner preview. No fault found.
- [x] 14:14 to 14:16 UTC: **a gift account's note read on its screen**: an account added on the fixture's wedding, typed and saved ("Saved at 14:14"); the first guest's personal link prints the bank, the number, the holder and the note. No fault found.
- A memory write was tried once at the end of the turn; the turn's report says how it ended. Nothing in the repository depends on it.
- The turn's last line is in `docs/build/progress.md` §5.

## Readings taken as the engineer (each is one place to change)
- **The four entries of the excluded event types are removed, not translated.** They build no page (step B.12), the claims check asks only that an entry has a title, and their titles stay for the rule, the sweep and the tests. Commit `fc6f539` is where they were last; an event type that becomes active again falls back to the generic copy until its entry is written.
- **The registry's copy says what the product does today.** Where the Indonesian copy promised a second language on the guest page, the English copy says English today and a translation in preparation, and the gap between that sentence and the capability registry is a finding (AR-60), not a silent fix.
- **A second-person voice without an apostrophe.** The copy is written without the possessive form, so no text needs an escaped quote in the source.
- **The claims check gained English words, and lost none.** The homepage still has its second language, so the Indonesian words of the check stay.
- **Words the leak sweep reads were kept out of the copy**: no English sentence names a public or religious festivity; the company party's page keeps the one reviewed word in its title.

## Files changed
- Code: `app/marketing-registry.ts`, `components/site/registry/registry-pages.tsx`, `lib/marketing/capabilities.ts` (one comment).
- Tests: `tests/b022-claims.test.ts` (three word lists). The recorded remainder: `scripts/english-only-baseline.json`.
- Documents: `docs/build/progress.md`, `docs/build/phases.md`, `docs/build/verification-register.md`, `docs/build/engineer-handoff-prompt.md`, `docs/build/audit-register.md`, `docs/build/decisions.md`, `docs/build/leak-register.md`, `docs/build/reference/06-backlog.md`, `docs/INDEX.md`, this worklog.

## Blockers and notes
- **AR-60 is open.** The public site says a guest page chooses between two languages; the guest copy registers one. Making the capability `roadmap` alone would print that English guest pages are planned, so the change needs new words for four pieces, two of them showcase pieces whose content is the owner's. The row has the acceptance and the question.
- **Jobs `database` and `rust` did not run in this turn:** no guest text, no check under `scripts/`, no migration and no file of the engine changed.
- **Not opened in a browser, still:** one input of the twenty-seventh session, the time of birth; it needs a stored invitation of the birth ceremony's form in the fixture. The agenda, the speakers and a gift account's note were read with a save at the end of this turn.
- **Phase C is on hold** until the owner's server exists (ADR-O28). **The Mayar sandbox steps stay parked** until the owner says the account is verified. Nothing of either was touched.
- **No bundle and no artifact was made**, as the owner asked. The commits are local on `develop`; what carries the work is the working files as they stand when the turn ends.

## Next action (for the next session)
1. Read `docs/build/progress.md` §2: nothing is in flight, and "Left to do" is the order.
2. Start job `app` whole in the turn's first minutes, while the preview's server is still down from the restore.
3. AR-60: ask the owner about the two showcase pieces, then change the capability, the feature page and the homepage's answer in one step.
4. The rest of surface 4 in code, largest first; then a design's own strings, the unread inputs, the rule for an event's end, the rest of B.17.

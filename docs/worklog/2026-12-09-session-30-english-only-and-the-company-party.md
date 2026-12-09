<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-09 — Session 30: English only until the translation system exists, and the company party as a business event
> WHAT: Worksheet of the seventeenth engineer session. Takes the owner's three answers of the turn (AR-60, the voice of the copy, Q-O16), closes AR-60, decides Q-O16 (a) after a short research and records it as ADR-O32, and puts the sample texts of the public site into English.
> STATUS: HANDED OFF after the first turn. AR-60 is closed; Q-O16 (a) is decided; step B.17 stays open. The live state is `docs/build/progress.md` §2; its "Left to do" is where the next session starts.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/decisions.md, docs/build/audit-register.md, docs/build/open-questions.md, docs/build/leak-register.md, docs/build/engineer-handoff-prompt.md, AGENTS.md
> GREP: worklog, session 30, AR-60, ADR-O32, ADR-O33, ADR-O34, Q-O16, English only, translation system, casual copy, company holiday party, B.17, surface 4, .gitignore
> UPDATED: 2026-12-09

## Session goal
The owner's instruction: continue where the twenty-ninth session stopped and finish what is not done. Three answers came with it:
- **AR-60:** wait until the translation system exists. Until then the codebase, the content and everything else is English, and no other language is used.
- **Voice:** no formal, machine-sounding language. Write the way a person explains a product in a relaxed, clear way.
- **Q-O16:** the owner is undecided and asks the engineer to make the call after a quick research; keeping the page as a business event is the owner's own first thought.

## Start state (recorded before any change, 14:30 UTC)
- The same machine as the twenty-ninth session, thirteen minutes after it ended.
- **The repository is a new one made by the platform:** branch `master`, one commit `7539128` ("Initial commit from v0"), no remote. `develop`, its history and the twenty-ninth session's seven commits are not in it as objects.
- `git rev-parse 'HEAD^{tree}'`: `0edf685`. The twenty-ninth session ended at tree `ac93fc9`. The two could not be compared: the old objects are gone.
- Read instead: `git status` clean; `docs/build/progress.md` carries the twenty-ninth session's last line (14:17 UTC); `.gitignore` had been replaced by the platform's short file.
- Tooling as the twenty-ninth session left it: dependencies installed, PostgreSQL 16 on `127.0.0.1:5433`, the preview's server answering 200.

## What was done
1. **`.gitignore` restored** from the twenty-ninth session's export of tree `a3fde21`. The platform's file dropped the project's rules for secrets and build output; the project's file already holds the platform's lines.
2. **AR-60 closed (ADR-O33).** Both language capabilities read `roadmap`; the backlog has a row for the translation system (G-069). `/features/multi-language` is a planned page. The homepage loses the item that offered two languages and the language tab on its sample card, and answers the language question with "English for now". The family page loses its languages piece (file and styles). A test named "AR-60" holds all of it.
3. **Q-O16 (a) decided (ADR-O32).** Two web searches and one fetched product page; `decisions.md` §1 says what they show and what they do not. The page is one kind of the `corporate` occasion (`EVENT_TYPE_KIND_OF`), has copy of its own that names no holiday, and sits with the business pages. A test named "ADR-O32" holds it.
4. **Sample texts in English** on the homepage's envelope, the family world, the weddings world, and one name each on the community and birthdays worlds. The reply card of the weddings page and the savings book of the family page were rewritten whole.
5. **The ceremony and the reception named in English** on the weddings page, its hero, its day's programme, the header's line for weddings and one design line; the gift piece's twelve class names renamed; then three more sample texts and five style comments. The English-only remainder ends the turn at 5,623 lines in 289 files (5,716 in 303 at its start).
6. **Records:** `progress.md` (§1, §2, §4, §5), `decisions.md` (three rows), `audit-register.md`, `open-questions.md`, `leak-register.md`, `phases.md`, `verification-register.md`, the handoff prompt, and this page.

## Checks (what ran, on what)
`docs/build/verification-register.md` §2 holds the rows; `docs/build/progress.md` §5 holds the times. In short: the type check and the whole unit suite on the working files of commit `8b2e5da`; job `app` whole on one export of that commit's tree; five pages in a browser at the owner's preview size.

## What the checks do not show
- Nothing ran on a server of the owner's. Every result is from this sandbox, on fixture data.
- Jobs `database` and `rust` did not run: no file they read changed.
- The research behind ADR-O32 is thin by design (the owner asked for a quick one): one product page read first-hand, two search summaries without the addresses behind them.
- The turn's later commits change fourteen text lines (the weddings page, two of its pieces, the header's line for weddings, one design line) after job `app` had exported its tree. Those lines are held by the type check and the whole unit suite and were read from the restarted preview, not by the job.
- The job ran beside the preview's server, which went down during the run and was started again. A browser reading taken in that minute returned an empty page and counts for nothing.

## Second turn (started 15:01 UTC, same day)
**Start state.** A machine booted at 14:57 UTC; `.git` was the platform's snapshot with the first turn's five commits (head `977f634`, tree `48bc9c5`), nothing uncommitted; the preview answered 200. No PostgreSQL, no Rust toolchain, no browser tool.

**What was done** (B.17, surface 4 in code; commit `c14edba`, tree `7d68f39`, then one more commit with the guest registration page and the records):
1. **The mock designs** (`lib/invitation/templates.ts`): a design's `tagline` became one English string (64 rows; five readers follow), the cards' sample texts and the category preset texts are English, and a preset names `en`. Written as two one-off commands of exact replacements that refuse a text they do not find; neither is kept.
2. **The plan copy** (`app/marketing-copy.ts`): the second locale is removed; the function keeps its inputs, and the locale formats prices only.
3. **The language choice:** `FLAG_GUEST_LANGUAGE` is off by default (ADR-O33).
4. **The design preview** (`app/templates/[slug]`): one set of words, English samples, English section ids and form values; the page reads no language.
5. **Where the presets led:** a new draft's first event is titled in English; the creation wizard's words (B-037, with `lib/invitation/trial.ts`) and the guest registration page's words (B-033) are English.
6. **Pins that follow:** `tests/b022-claims.test.ts`, `tests/b032-memorial.test.ts`, `tests/b11-excluded-categories.test.ts`, `tests/b12-excluded-pages.test.ts`, `tests/g018-guest-language.test.ts`, `tests/w11-guest-write-limits.test.ts`, and one string of `scripts/verify-creation-api.ts`.

**Checks.** The type check exit 0 on the final files; the whole unit suite 1252 of 1252 on commit `c14edba` after two runs that found six pins to follow; the English-only remainder 5,292 lines in 283 files (5,623 in 289 before); three pages read as HTML from the preview's server. The rows: `docs/build/verification-register.md` §2.

**What the checks do not show.** No job ran (no production build, no leak sweep, no database check). A browser, after Chrome's system libraries were installed, read one design preview (its gate, bottom nav and demo RSVP) and searched the five world pages and the homepage for leftover words; it found one day name the commands had missed, which is corrected. A design preview of the other categories was not opened, and the wizard was read as code only because its flag is off in the preview. The one changed string of `scripts/verify-creation-api.ts` has not run. One preset line is for the owner's eye: the opening line of the excluded category `aqiqah-khitanan` is a plain translation of the customary sentence that was there.

## Left to do
`docs/build/progress.md` §2, "Left to do", the second turn's block: job `app` whole on these files and the browser reading first; then the join pages (G-044, G-052), the help articles, and the voice of the marketing copy (ADR-O34).

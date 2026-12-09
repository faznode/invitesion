<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-09 — Session 32: the help articles in English, a larger word list, and job rust in both halves
> WHAT: Worksheet of the nineteenth engineer session. Puts the help articles into one English copy, teaches the English-only check 35 words and translates what they found on a screen, records the owner's answer to Q-O16 (c) as ADR-O36, and runs what the thirty-first session left unproven: the engine's own suite and the end-to-end half of job `rust`, which found three stale expectations.
> STATUS: HANDED OFF after the first turn. Step B.17 stays open: the voice of the hand-written marketing copy and the two-language registries are left. The live state is `docs/build/progress.md` §2; its "Left to do" is where the next session starts.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/decisions.md, docs/build/phases.md, docs/build/verification-register.md, docs/build/engineer-handoff-prompt.md, docs/build/audit-register.md, docs/build/leak-register.md, docs/build/open-questions.md, AGENTS.md
> GREP: worklog, session 32, ADR-O36, D-115, AR-61, Q-O16, LK-07, help articles, G-061, English only, word list, job rust, end to end, religious organizations, B.17
> UPDATED: 2026-12-09

## Session goal
The owner's instruction: continue where the thirty-first session stopped, finish what it reported as not done or not proven and the rest of B.17, and one answer: **the page for religious organisations stays public** (Q-O16 (c)).

## Start state (22:11 UTC, machine booted 22:06 UTC)
- Handoff §8, case 2: branch `master` with the platform's one commit, no history of ours, no bundle. The working files held the thirty-first session's end.
- `origin/develop` is still `7a5e41a` (tree `d100db6`): the thirty-first session is not merged on the remote.
- With the project's `.gitignore` put back, the working files' tree is `21a4c7e208d4af4588f828d8038e297c54999b47`: exactly the tree of the lost commit `d3055a4`. Nothing of that session is missing.
- `develop` was given one commit on `7a5e41a` with those files: `c4e0925` (tree `21a4c7e`). It replaces the five commits `ba6e0f0` to `d3055a4`, which went with the machine.
- `HEAD` stays on the platform's branch. Commits are made on `develop` through a session index, as §8 describes.
- Tooling installed again: PostgreSQL 16 on port 5433, Rust 1.100.1 (minimal profile, rustfmt, clippy).

## Progress log
- [x] **The help articles hold one copy, in English** (`lib/help/articles.ts`, 313 lines to 222). `HelpArticle.copy` is one `ArticleCopy` and `HELP_TOPICS` maps a topic to one name. Two Indonesian menu labels left the quoted labels; two labels listed twice are listed once; seven glosses in brackets after a quoted label are gone, because the label is English now.
- [x] **A quoted menu label names the menu that shows it.** Two labels named `lib/i18n.ts` as their source, a list nothing rendered. They name `app/(customer)/dashboard/customer-shell.tsx` now, and the unread list is removed.
- [x] **The help pages choose no wording by language.** The index page held two Indonesian strings behind a language test; they are two keys of `app/resources/help-center/help-copy.ts`.
- [x] **`lib/i18n.ts` holds one set of status words.** `invitationStatusLabel` and `rsvpStatusLabel` take the status alone. Before, a visitor who had chosen Indonesian in the switcher read the Indonesian status on three dashboard pages: that is the answer to the question the last turn left ("whether anything a visitor reads still uses them").
- [x] **`tests/g061-help-articles.test.ts` rewritten for one copy**: seven tests (six before), one of them new: a menu label is named by the menu that shows it. The first test passes every line of every article through the English-only check.
- [x] **The English-only check knows 35 more words** (33 that flag a line alone, 2 that flag it in a pair): the eleven the earlier sessions listed, two siblings of them, and 22 found by reading what those turned up. See "What the larger list found".
- [x] **ADR-O36: the audience page for religious organisations stays public** (the owner, this session). `tests/adr-o36-religious-organizations-page.test.ts` pins it in three tests. Q-O16 is closed in every part, LK-07 is closed.
- [x] **The leak sweep's skip list** no longer names a sign-in address in Indonesian that no route has (`scripts/discovery-leak-sweep.ts`).
- [x] **Job `rust`, first half, on tree `21a4c7e`** (the renamed tree): 6 of 6 steps, the engine's suite 155 of 155.
- [x] **Job `rust`, second half, on tree `6a25707`: FAILED in two steps, four checks.** All four were stale expectations in the check scripts, none a defect of the product (AR-61). Corrected in commit `2715ef9`.
- [x] **Job `rust`, second half, on tree `f5d2df4`: 18 of 18 steps.**
- [x] Job `database` on tree `f5d2df4`: PASS. Job `app` on tree `f5d2df4`: FAILED at one test, the recorded remainder two lines high; corrected in commit `d76677d`; PASS on tree `1709669`.
- [x] **ADR-O34 started** (commit `5deb958`, after the jobs): the generic copy that 23 of the 40 event-type pages show, six texts, in a plain voice; each text keeps its claims.
- [ ] The voice of the hand-written marketing copy (ADR-O34): the entries of `app/marketing-registry.ts` and `app/marketing-copy.ts`.
- [ ] The two-language registries in product code (see "Left to do").
- [ ] A design's own strings (ADR-O31); the refusal of an event's end that is not after its start; the time-of-birth input in a browser; the wizard in a browser (AR-50). Not started.

## What the larger list found
The check counted a file as English when none of its words was on the list. Eleven words were known to be missing. Adding them and two siblings flagged 58 files, and reading those lines showed more words of the same kind beside them, so the list grew twice more in this turn.

Read by a visitor, and translated:
- `app/join/workspace/staff-role.tsx`: two labels on the staff invitation page.
- `app/join/join-shell.tsx` and `app/(customer)/dashboard/invitations/[id]/team/team-invite.tsx`: the label above a role.
- `components/worlds/community/venue-map.tsx`: eight zone names of the sample map, one note and the map search.
- `components/worlds/community/lineup.tsx`, `components/worlds/community/stories.tsx`, `components/worlds/family/reading.tsx`: one sample place or name each.
- `lib/catalog/dna.ts`: one tagline of the catalogue.

Comments, translated: fourteen section comments of `lib/invitation/templates.ts`, two of `lib/invitation/detail-config.ts`, one each in `lib/catalog/dna.ts`, `components/ambient/painters/lanterns.ts` and `components/three/scenes/festoon.tsx`.

Recorded and left (the remainder grew by these, with `--write --allow-growth`, because the list is larger and not because anyone wrote Indonesian):
- The Indonesian half of the two-language registries: `lib/occasions/registry.ts` (17 lines), `lib/invitation/content-contract.ts` (21), `lib/invitation/families.ts` (7).
- Mock design names (ADR-O35 lets them stay): lines of `lib/invitation/templates.ts` and `lib/invitation/theme-art.ts`.
- Fixture names in tests, check scripts and the engine's tests; shared vectors; documents.

The remainder: **5,014 lines in 247 files, 0 names.** It was 4,941 in 244 under the shorter list. 72 lines came off by translation of what the shorter list already saw (the articles 53, their test 10, `lib/i18n.ts` 4, the help page 2, one test line, two lines of a check script), so the same tree counts 4,869 under the shorter list, and the larger list adds 145 lines to the record after what this turn translated.

## AR-61: three expectations no job had run
The second half of job `rust` runs the end-to-end scripts through both writers. No session ran it after the thirtieth session's second turn put the wizard into English, nor after the thirty-first renamed the routes, and those two changed what the scripts pin:
- `scripts/verify-creation-api.ts` waited for two Indonesian messages of the wizard. The wizard is English since the thirtieth session.
- `scripts/verify-roster-api.ts` waited for a query name that the rename of the thirty-first session never produced: the tool wrote the new route name where the new query name belonged.

The product answered correctly in all four checks. The lesson is the handoff's, now written there: a step that changes a message, an address or a query name is not proven until the second half of job `rust` has run on its tree.

## Files changed
- `lib/help/articles.ts`, `app/resources/help-center/page.tsx`, `app/resources/help-center/[slug]/page.tsx`, `app/resources/help-center/help-copy.ts`: one English copy.
- `lib/i18n.ts`; its callers `app/(customer)/dashboard/page.tsx`, `app/(customer)/dashboard/invitations/page.tsx`, `app/(customer)/dashboard/invitations/[id]/guests/page.tsx`, `app/(customer)/dashboard/workspace/page.tsx`, `components/dashboard/guest-filters.tsx`.
- The translated files named under "What the larger list found".
- `scripts/check-english-only.mjs`, `scripts/english-only-baseline.json`, `scripts/discovery-leak-sweep.ts`, `scripts/verify-creation-api.ts`, `scripts/verify-roster-api.ts`.
- `tests/g061-help-articles.test.ts`, `tests/b027-maybe.test.ts`, `tests/adr-o36-religious-organizations-page.test.ts` (new).
- Documents: `docs/build/progress.md`, `docs/build/decisions.md`, `docs/build/open-questions.md`, `docs/build/leak-register.md`, `docs/build/audit-register.md`, `docs/build/phases.md`, `docs/build/verification-register.md`, `docs/build/engineer-handoff-prompt.md`, `docs/INDEX.md`, this file.

## Checks run
| Check | Tree | Result |
|---|---|---|
| `pnpm typecheck` | the working files before commit `44f623c` | exit 0 |
| The whole unit suite | the files of commit `44f623c` (tree `6a25707`) | 1256 of 1256, 87 s |
| Job `rust`, first half (fmt, clippy, the engine's suite, the contract) | `21a4c7e` | PASS, 6 of 6 steps, 319 s cold, 22:14:27 to 22:19:46 UTC; the suite 155 of 155 |
| Job `rust`, second half (the engine's binary and every end-to-end step) | `6a25707` | **FAIL**: 16 of 18 steps; the roster step 18 of 19 checks, the creation step 53 of 56 (AR-61) |
| Job `rust`, second half, after the correction | `f5d2df4` | PASS, 18 of 18 steps, 38 s, 22:22:17 to 22:22:55 UTC; the roster step 19 of 19, the creation step 56 of 56 |
| Job `app` | `f5d2df4` | **FAIL** at the unit suite, 1255 of 1256: the English-only test. Commit `2715ef9` had translated two lines of a check script and left the record two lines high; commit `d76677d` lowers it |
| Job `app` | `1709669` | PASS, 248 s, 22:25:23 to 22:29:31 UTC, 8 of 8 steps: the unit suite 1256 of 1256 on both clocks, 101 static pages, a build free of warnings, the leak sweep clean |
| `pnpm typecheck`; the whole unit suite; a browser | the files of commit `5deb958` (tree `2b7883f`), changed after job `app` | exit 0; 1256 of 1256; the page for religious organisations shows the five new texts. No job ran on this tree |
| Job `database` | `f5d2df4` | PASS, 17 s, 15 of 15 steps |
| A browser, 1280 px, the preview's server | the files of commit `44f623c` | The help centre and one article read in English, with no gloss after a label; `/event-types/religious-organizations` answers 200 with no robots tag; the community page shows the ten English strings and none of the nine it replaced |
| The whole unit suite; the English-only check; the document links check | the turn's last files (tree `53b8c9e`) | 1256 of 1256 (22:33:13 to 22:34:12 UTC); both checks pass |

No file under `services/api` differs between tree `21a4c7e` and tree `f5d2df4`, so the first half holds for the tree the second half ran on.

## Second turn (22:40 UTC, the same machine)
**Start state.** `git rev-parse --abbrev-ref HEAD`: `master`, the platform's branch, by design. `develop` at `96eee39`, tree `5bd0647`; `git status --short` empty; the working files equal `develop`. PostgreSQL ran on port 5433; the Rust toolchain and the engine's build were kept. Nothing was restored.

**Goal.** The owner's word: finish what is not done or not proven and the rest of B.17; the page for religious organisations stays public (ADR-O36, unchanged).

**Progress log.**
- [x] Read the 132 flagged lines of the 35 product files (`node scripts/check-english-only.mjs --lines <file>`), then every test and script that names what they hold.
- [x] **Commit `0bba311` (tree `01bb561`, 42 files).** One English copy in the 404 page, the root error boundary, the two receipt pages, the countdown's default words and the calendar file; English names for the unlock and photo notices of a guest page and for the cover's ids; the slug of a guest whose name leaves nothing usable, in both writers with two shared vectors; comments in four files; the engine's doc comment with the generated API description and types. Written as one list of 66 exact replacements, each with its expected count, and 17 direct edits.
- [x] **Commit `80d11b4` (tree `f3c9339`, 10 files).** The editor's field names and the design families in one copy; `storedOnlyNotice` takes no language.
- [x] The records: D-116, AR-62 (closed), `progress.md`, the handoff with two new rules in its §3, the verification register, and two system documents that named the old query names.

**What the reading found that the check had not** (AR-62). The countdown's default words were half translated and the legacy layout showed them. The manage page's module panel asked for the Indonesian field names by a literal and listed four registration fields in Indonesian on an English screen. The check passed both: a line with one weak word, and 23 Indonesian field names it does not know.

**One mistake, caught by the suite.** The list of replacements renamed the photo notice's values and missed one of the six in a test: four expectations of `tests/i21-post-event.test.ts` waited for the old value. The unit suite failed at that test; a search for the old names in the tests would have found it first (the handoff's §3 has the rule now).

**Checks run.**
| Check | Tree | Result |
|---|---|---|
| `pnpm typecheck`; the whole unit suite | `01bb561` | `tsc` exit 0 (22:44:47 UTC); the suite 1256 of 1256 after two corrections (22:46:49 to 22:48:02 UTC) |
| Job `rust`, first half | the working files at 22:45:00 UTC (engine, vectors and generated types as in `01bb561`) | PASS, 6 of 6 steps, 147 s; the engine's suite 155 of 155 |
| Job `rust`, second half | `01bb561` | PASS, 18 of 18 steps, 111 s, 22:48:33 to 22:50:24 UTC |
| Job `database` | `01bb561` | PASS, 15 of 15 steps, 19 s |
| Job `app` | `01bb561` | started 22:50:46 UTC; the result is in `docs/build/progress.md` §5 |
| `pnpm typecheck`; eight test files | `f3c9339` | `tsc` exit 0 (22:50:17 UTC); 79 of 79. What ran after: `progress.md` §5 |

**The English-only remainder:** 4,889 lines in 217 files, 0 names (5,014 in 247 at the turn's start); 41 lines in 8 files of product code (132 in 35).

**Not done.** The occasion registry (the leak sweep needs its own list first, D-116); the voice of the hand-written marketing copy; the words the check does not know (`progress.md` §2 lists 23 candidates).

## Notes
- The message of commit `44f623c` says the check learned 44 words. The count is 35.
- The preview's server was stopped for job `app` and started again after it; drafts made in the preview before that are gone.

## Next action
`docs/build/progress.md` §2, "Left to do".

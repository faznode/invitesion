<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-09 — Session 33: one label per occasion, the leak sweep's own names, and the cover gate's id
> WHAT: Worksheet of the twentieth engineer session. Gives the occasion registry, the category labels, the group labels and the style labels one English label, gives the leak sweep its own reviewed list of the excluded categories' Indonesian names, renames the cover gate's own id, teaches the English-only check 49 words and translates what they found on a screen.
> STATUS: HANDED OFF after the first turn. Step B.17 stays open: the voice of the hand-written marketing copy and the remainder in tests, scripts and documents are left. The live state is `docs/build/progress.md` §2; its "Left to do" is where the next session starts.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/decisions.md, docs/build/phases.md, docs/build/verification-register.md, docs/build/engineer-handoff-prompt.md, docs/build/audit-register.md, AGENTS.md
> GREP: worklog, session 33, D-117, D-118, AR-63, AR-65, AR-66, AR-67, occasion registry, one label, style labels, leak sweep, excluded names, cover gate, English only, word list, document language, preview variables, page weight, B.17
> UPDATED: 2026-12-09

## Session goal
The owner's instruction: read the brief and the last agent's logs in full, verify what is done, pick up where the last agent stopped, and keep `progress.md`, the handoff and the related records current after every task. No bundle and no artifact: everything lives in the repository.

## Start state (23:28 UTC, machine booted 23:27 UTC)
- Handoff §8, case 3: a stock scaffold with no repository. `git init`, the remote added, `develop` fetched and checked out over the scaffold; ten untracked scaffold leftovers removed.
- `git rev-parse --abbrev-ref HEAD`: `develop`. `git rev-parse HEAD 'HEAD^{tree}'`: `2408937e6c38269421e2ce5bff4c5ba4198ac50c`, `a938bcb31d8d186bcda5767fc5aa9a7267ea5fc7`. `git status --short`: empty.
- `origin/develop` is the owner's merge of sessions 31 and 32. Its tree `a938bcb` is the tree the thirty-second session's second turn ended at (its last commit `f09ec74`), so nothing of that session is missing.
- `develop` is checked out directly; this repository has no platform branch, so a step is committed with `git commit` and the project's author.
- Tooling installed again: the dependencies (13 s), PostgreSQL 16 on port 5433, Rust 1.100.1 (minimal profile, rustfmt, clippy).

## Progress log
- [x] Read `progress.md` §5 first: job `app` had passed on tree `38a9102`, the tree with both code commits of the last turn, and the commits after it hold records only. Nothing was owed.
- [x] **Job `rust`, first half, started in the second minute on one export of the merged tree**, because it is the long step on a fresh machine (372 s cold) and the edits could be made beside it.
- [x] **The cover gate's own id is `cover`.** The component, the editor's preview pane, the stylesheet's comment, two tests, the harness's cover gate (13 places), one line of the guest system document.
- [x] **The occasion registry holds one label, in English**: 27 occasions and 5 groups. Readers: the category labels, the catalog groups, `categoryLabel`, the admin console's two design pages, the catalog page, the catalog's design notes.
- [x] **The style labels hold one label too** (`templateStyleTagLabels`, 12 tags): a second two-language map, on no list because the check knew none of its words.
- [x] **The leak sweep keeps the excluded categories' Indonesian names itself** (`EXCLUDED_CATEGORY_NAMES`, `excludedNameTerms`), with one new test. Its link rule names the creation wizard by its route.
- [x] **The English-only check knows 49 more words**, in three passes. See "What the larger list found".
- [x] **The frozen research archive is left out of the type check** (`tsconfig.json`).
- [x] Commit `e66a00c` (tree `6bd57b7`, 27 files).
- [x] **Two more nets** (commit `9240fff`, tree `fb43ec3`): words that end the way Indonesian words do, searched in product code, and every comment of the design preview read. One toggle of the manage page's check-in panel, twelve comments of the design preview and its style sheet, one comment of the schema.
- [x] The records: D-117, AR-63 (closed), `progress.md`, the handoff with one new rule in its §3, `phases.md`, the verification register, the index, this file.
- [ ] The harness's cover gate on the renamed id (`progress.md` §5 says whether the turn reached it).
- [ ] The voice of the hand-written marketing copy (ADR-O34).
- [ ] The refusal of an event's end that is not after its start, in both writers.

## What the reading found that no list held (AR-63)
The handoff named the occasion registry as the last two-language registry in product code. Reading its readers showed more:
- `toCatalogItems` chose a card's category label and its style labels by the request's language. A request served in the Indonesian locale read Indonesian labels on the catalog, one session after the records said no page chooses Indonesian wording. The last session had read the screens that chose a wording; this one chose a label out of a map.
- The style labels were a map of the same shape as the registry's. The check counted its file by other lines and flagged none of the twelve, because it knew none of the Indonesian words in it.
- The leak sweep's link rule named the creation wizard by the old name of its route. The rename of the thirty-first session replaced a route name after a slash; here the name stood in quotes. The sweep would still have found the address of such a link in the page source, in another class.

## What the larger list found
Twenty-nine words: the candidates the last session listed, the cover word, and the words of the style and group labels. The check then flagged 47 files with more lines than recorded.

Read by a visitor, a guest or an administrator, and translated:
- `components/invitation/public-renderer.tsx`: the legacy layout's link to a live stream. A guest reads it.
- `app/(admin)/admin/[entry]/(console)/error.tsx`: the heading of the admin console's error boundary.
- `components/worlds/family/birth-card.tsx`: three labels of the sample birth card, with a decimal point and a colon in two figures, and one comment.

Recorded and left (`--write --allow-growth`, because the list is larger and not because anyone wrote Indonesian): a fixture guest's key in the harness's cover fold tool, one line each in two harness tools and one shared vector file, and lines of documents.

The remainder: **4,951 lines in 217 files, 0 names** (4,891 in 217 at the turn's start). In product code 24 lines in 7 files (41 in 8), each standing by a recorded reason (`progress.md` §2, "Left to do", item 6).

## Files changed
- `lib/occasions/registry.ts`; its readers `lib/invitation/templates.ts`, `lib/catalog/catalog-items.ts`, `lib/catalog/discovery.ts`, `lib/catalog/dna.ts`, `app/templates/page.tsx`, `components/site/site-shell.tsx`, and the two design pages of the admin console.
- `components/invitation/cover-audio.tsx`, `app/(customer)/dashboard/invitations/[id]/edit/editor-save.tsx`, `app/globals.css`, `tools/template-harness/cover-gate.ts`.
- `components/invitation/public-renderer.tsx`, `app/(admin)/admin/[entry]/(console)/error.tsx`, `components/worlds/family/birth-card.tsx`.
- `scripts/leak-sweep-verdict.ts`, `scripts/discovery-leak-sweep.ts`, `scripts/check-english-only.mjs`, `scripts/english-only-baseline.json`, `tsconfig.json`.
- `tests/b1-occasion-registry.test.ts`, `tests/b9-leak-sweep.test.ts`, `tests/catalog-discovery.test.ts`, `tests/b009-cover-music.test.ts`, `tests/cover-image-src.test.ts`.
- Documents: `docs/build/progress.md`, `docs/build/decisions.md`, `docs/build/audit-register.md`, `docs/build/phases.md`, `docs/build/verification-register.md`, `docs/build/engineer-handoff-prompt.md`, `docs/INDEX.md`, `docs/systems/guest-management.md`, this file.

## Checks run
| Check | Tree | Result |
|---|---|---|
| Job `rust`, first half (migrate, toolchain, fmt, clippy, the engine's suite, the contract) | `a938bcb`, the merged tree | PASS, 6 of 6 steps, 372 s cold, 23:29:52 to 23:36:04 UTC; the engine's suite 155 of 155 |
| `tsc --noEmit` | the files of commit `e66a00c` (tree `6bd57b7`) | exit 0 (23:36:47 UTC). A first run failed on two lines of the archived copy of the sweep; the archive is left out of the type check since (D-117) |
| The whole unit suite | the same files | 1257 of 1257 (23:34:05 to 23:36:07 UTC, beside the engine's build); one test is new |
| Job `rust`, second half (the engine's binary and every end-to-end step) | `6bd57b7` | PASS, 18 of 18 steps, 56 s, 23:37:17 to 23:38:13 UTC |
| Job `database` | `6bd57b7` | PASS, 15 of 15 steps, 26 s, 23:38:13 to 23:38:39 UTC |
| Job `app` | `6bd57b7` | PASS, 323 s, 8 of 8 steps, the leak sweep clean |
| `tsc --noEmit`; the whole unit suite | the files of commit `9240fff` (tree `fb43ec3`): one label and thirteen comments, changed after the jobs | exit 0 (23:41:25 UTC); **1257 of 1257** (23:44:22 to 23:45:48 UTC). No job ran on this commit |
| The harness's cover gate; a browser | see `docs/build/progress.md` §2, items 13 and 14 of this session's block | as written there |

No file under `services/api` or `contracts` differs between tree `a938bcb` and tree `6bd57b7`, so the first half holds for the tree the other jobs ran on.

## Notes
- The work was written as two lists of exact replacements, each with its expected count, and six direct edits. Both lists wrote nothing unless every replacement was found.
- The preview's server was stopped for the restore and for job `app`; `docs/build/progress.md` §5 says when it answered again.
- The harness's cover gate ran twice (AR-64): 64 of 69 checks on tree `fb43ec3`, then 69 of 69 on tree `97ac6bb` after commit `20f4ad0` gave the tool the gate's English name. It ran with the Chrome the session's browser tool installs; the handoff's §3 has the command.
- The memory note failed to save again, with the platform's error. Nothing of it is in the project.

## Second turn (started 2026-12-09 23:57 UTC on a machine booted at 23:56 UTC)
- [x] The restore (handoff §8, case 2, no bundle): the working files hash to the first turn's last tree `406d023`; `develop` holds them as `f7feed1` on `2408937`.
- [x] The document's language and five neighbours (AR-65, D-118; commit `ae48211`, tree `61174d3`).
- [x] Three pages read in a rendered browser with the old cookies set.
- [x] Job `database` was red on 4 steps: the sandbox exports the preview's settings into every command (AR-66). The runner drops them; 15 of 15 without them.
- [x] Ten Indonesian texts in words the check lets through, translated; the check knows 8 more words.
- [x] Job `product-gates` on the whole list of steps: the page weight is red as it was (step A.7, AR-19; this turn's AR-67 was a duplicate and is withdrawn); stopped by hand before its browser steps finished.
- [ ] Not done: six browser steps of `product-gates`, the marketing copy's voice, the refusal of an event's end, the rest of the remainder.

Files changed in the second turn: `app/layout.tsx`, `proxy.ts`, `lib/locale-server.ts`, `lib/i18n.ts`, `lib/auth/clerk-appearance.ts`, `components/auth/auth-provider.tsx`, `components/site/pricing/plan-sheets.tsx`, `app/join/join-shell.tsx`, `app/create/save/page.tsx`, `app/create/[slug]/page.tsx`, `app/create/[slug]/trial-wizard.tsx`, `app/(customer)/dashboard/workspace/actions.ts`, `app/(customer)/dashboard/profile/actions.ts`, `components/dashboard/guest-import.tsx`, `lib/invitation/trial.ts`, `lib/invitation/roster-outcomes.ts`, `scripts/ci/local.sh`, `scripts/dev/session-commit.sh`, `scripts/check-english-only.mjs`, `scripts/english-only-baseline.json`, `tests/adr-o33-one-language.test.ts`, `tests/ci-preview-env.test.ts`, `tests/b015-clerk-scope.test.ts`, `tests/g018-guest-language.test.ts`, `docs/systems/guest-management.md` and the records.

## Third turn (started 2026-12-10 01:04 UTC on the second turn's machine, booted 23:56 UTC)
Start state: `.git` intact. `git rev-parse develop 'develop^{tree}'`: `56952a9`, `8c04aae`; the working files were that tree byte for byte (a separate index printed no difference); the platform's branch stays checked out, so a step is committed with `bash scripts/dev/session-commit.sh`. PostgreSQL was up; the toolchains and the browser tools were on the disk. Nothing was restored.

- [x] **Job `product-gates`, whole and alone, on one export of tree `8c04aae`** (the run the last two turns owed). The six browser steps that had not run since the guest page's words became English ran: five pass, **the gallery gate failed on its own stale expectations (AR-69)**. The three page-weight steps are red as known (step A.7).
- [x] **An event has to end after it starts, refused by both writers on the shared vectors (AR-68, D-119).** `lib/invitation/schedule-rules.ts`; `schedule_issues` in `services/api/src/content/rules.rs`; twenty new vector cases; the engine's problem `content.schedule_invalid`; `422 INVALID_SCHEDULE` from the editor's route and the restore route; the words in the save status line, under the end time and in the restore notice; the engine's own database test; one end-to-end check per writer; `tests/ar68-schedule-end-after-start.test.ts` for the chain.
- [x] The vector generator's sample values are English.
- [x] **The gallery gate asks for the lightbox's English names (AR-69)**, and the lightbox's unused default label holds the English word; the three default-label constants carry a name that says what they are.
- [x] Job `rust` in both halves and job `app` on the turn's code: `docs/build/progress.md` §5 and `docs/build/verification-register.md` §2 have each result and its tree.
- [ ] Not done: the refusal read in a rendered browser; the voice of the hand-written marketing copy; more words for the English-only check; the rest of the remainder.

Files changed in the third turn: `lib/invitation/schedule-rules.ts` (new), `lib/invitation/content-rules.ts`, `lib/invitation/content-api.ts`, `lib/invitation/autosave.ts`, the editor's `editor-save.tsx` and `editor.tsx`, the history page's `restore-version.tsx`, the two routes (`app/api/invitations/[id]/detail/route.ts` and the restore route), `components/invitation/gallery-lightbox.tsx`, `components/invitation/cover-audio.tsx`, `components/invitation/gift-copy.tsx`, `services/api/src/content/rules.rs`, `services/api/src/content/http.rs`, `services/api/openapi.json`, `lib/api/schema.d.ts`, `services/api/README.md`, `services/api/tests/content_vectors.rs`, `services/api/tests/content_database.rs`, `contracts/vectors/content-rules.json`, `scripts/api/content-vectors.ts`, `scripts/verify-content-api.ts`, `tools/template-harness/gallery-gate.ts`, `scripts/english-only-baseline.json`, five test files (`tests/ar68-schedule-end-after-start.test.ts` is new) and the records.

## Next action
`docs/build/progress.md` §2, "Left to do".

<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-09 — Session 27: what a host changes and what a design fixes (ADR-O31), and the one-seat sentence
> WHAT: Worksheet of the fourteenth engineer session. Restores `develop` from the platform's snapshot, records the owner's rule that a design is fully customizable in its content and fixed in its design, writes that rule as code with a check, builds the ten inputs the check found missing, and corrects the one-seat sentence of the reply form.
> STATUS: HANDED OFF after the first turn. The live state is `docs/build/progress.md` §2; its "Left to do" is the order.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/decisions.md, docs/build/engineer-handoff-prompt.md, docs/systems/template-catalog.md, AGENTS.md
> GREP: worklog, session 27, ADR-O31, D-113, customization, content, design lock, mock design, editor inputs, opening sentence, one seat, case 2
> UPDATED: 2026-12-09

## Session goal
The owner's instruction: continue from where the last session stopped and finish what is not done, fast; and a correction of direction. In the owner's words: every design is a mock and is not to be treated as a real design that should be worked on; it is about implementing the workflow, so that when a real theme arrives the functionality is already in place; the invitation templates will be fully customizable, everything from the text to the images, while the core design, such as the specific image assets or other supporting design elements, stays fixed.

Everything stays in the repository, each thing in its place; no bundle and no artifact is made. No push, no deploy, nothing sent to Mayar. Fictional data only. English in everything written into the repository (ADR-O25).

## Start state (recorded before any change)
- Sandbox: the platform's snapshot (handoff §8, **case 2**), on a machine booted 11:01 UTC: branch `master`, one commit `5f7f2d6` ("Initial commit from v0", tree `1fab1a2`), its remote a bundle that holds `master` only. The project's files were present, the twenty-sixth session's among them; the preview's server was up and the dependencies installed.
- The platform's GitHub credentials were unavailable in this turn. The repository answered a plain read: `origin/develop` is `ff0dc4a`, the owner's merge of sessions 24 and 25. **The twenty-sixth session was never merged, and its commits are gone as objects**; its working files held all of it.
- `develop` restored without touching a file of the work: the project's `.gitignore` put back from `origin/develop`, then one commit on `ff0dc4a` with the working files, **`33b1d8d` (tree `7bddbf6`)**: 22 files, 262 insertions, 104 deletions on the merge. It differs from the snapshot by `.gitignore` alone.
- Tooling: PostgreSQL 16.16 on `127.0.0.1:5433` (`bash scripts/dev/local-stack.sh pg`); the Rust toolchain installed under the session's work folder.

## What the owner's sentence changes, read against the tree
- The tree already had both halves of the rule, each in its own place: the design lock (`lib/invitation/design-lock.ts`, six paths a save may not change), the keys a design keeps for itself (`lib/invitation/template-defaults.ts`, its art), and the map of what a guest page shows (`lib/invitation/content-contract.ts`).
- What it did not have: one place that says "this is the host's, all of it", and a check that the host's screens offer all of it. The handoff said "hosts edit **supported** content". The owner says **everything from the text to the images**.
- So the last list's item 1, the mock designs' preset texts, is re-read: those texts are sample content a host rewrites. The fault was not their language; it was that a host could not rewrite the opening sentence at all.

## Progress log
- [x] 11:09 UTC: the saved history of the last session read; the tree, the ledger's "Left to do", the rules and the last worklog read.
- [x] 11:10 UTC: PostgreSQL and the Rust toolchain started in the background.
- [x] 11:11 UTC: `develop` restored as `33b1d8d` on `ff0dc4a`. The end-to-end half of job `rust` started on an export of the snapshot, as the baseline and to build the engine once.
- [x] 11:13:08 UTC: **the one-seat sentence, red first** (`tests/b029-ceremony.test.ts`: one case of twelve fails). The per-event sentence had the same fault. Both entries of `lib/invitation/guest-copy.ts` take a third part and the reader asks `countedEnding`; four test files, 47 of 47.
- [x] 11:11 to 11:14 UTC: **the audit.** A script matched every field the render map says a guest page shows against the sources of the editor and the manage centre. Ten had no input: the opening sentence, an event's address, note and end time, the time of birth, a gift account's note, a story's date, a corporate agenda and its speakers, the order of the couple's names.
- [x] 11:14 UTC: the ten inputs written in `app/(customer)/dashboard/invitations/[id]/edit/editor.tsx`, in the style of the forms beside them; rows for the agenda and the speakers.
- [x] 11:14:48 UTC: **the end-to-end half of job `rust` ok on the last turn's end state** (208 s cold; every step ok).
- [x] 11:15 to 11:16 UTC: `lib/invitation/customization.ts` and `tests/customization-contract.test.ts`. First run: three of seven red, on `gift.note` and `story.date` (two more missing inputs the first script's looser match had passed), on the gallery's upload (it is not a field the editor patches), and on a design's empty event list. Inputs added, the matcher taught the gallery's form and the manage centre as one screen, the sorter corrected. Seven of seven.
- [x] 11:16 to 11:17 UTC: **read on the screen** as the fixture host: invitation 1, Wishes & prayers; the new field held the mock design's sample sentence; rewritten, saved ("Saved at 11:17"); the owner preview showed the new sentence and not the old one.
- [x] 11:18 UTC: the whole unit suite: 1237 of 1238, the one case a pin that counted two date pickers (`tests/b15-editor-pickers.test.ts`); it holds three now. The type check named one line of the new module; corrected.
- [x] 11:18 UTC: the owner preview page's four texts in English (`app/preview/[id]/page.tsx`); the recorded remainder lowered to 5,935 lines in 305 files, 3 names.
- [x] 11:19:03 UTC: `pnpm typecheck` exit 0.
- [x] 11:19 to 11:21 UTC: the records: ADR-O31 and D-113, the ledger, the handoff prompt, the catalog's document, the router, the index, this worksheet.
- The turn's last lines, the jobs among them, are in `docs/build/progress.md` §5.

## Readings taken as the engineer (each is one place to change; `decisions.md`, D-113)
- **Content is what the render map says a guest page shows**, minus the design lock's paths. No second register.
- **Customizable means an input on a host screen**, not only a field the save accepts. All ten fields were accepted by the save.
- **One field has no input by design**, `settings.occasion`; the list that holds it may hold no text and no image.
- **A design's preset is sample content plus the design's own values.**
- **The guest page's own words are the product's**, not a design's content. If the owner means those too, it is a new step.
- **The check reads sources.** It proves an input exists in the statement that writes its section; it does not use the input. One input was used in a browser; nine were not.

## Files changed
- Code: `lib/invitation/customization.ts` (new), `lib/invitation/guest-copy.ts`, `components/invitation/guest-blocks.tsx`, `app/(customer)/dashboard/invitations/[id]/edit/editor.tsx`, `app/preview/[id]/page.tsx`.
- Tests: `tests/customization-contract.test.ts` (new), `tests/b029-ceremony.test.ts`, `tests/b15-editor-pickers.test.ts`. The recorded remainder: `scripts/english-only-baseline.json`.
- Documents: `docs/build/decisions.md`, `docs/build/progress.md`, `docs/build/engineer-handoff-prompt.md`, `docs/build/verification-register.md`, `docs/systems/template-catalog.md`, `docs/INDEX.md`, `AGENTS.md`, this worklog.
- The project's `.gitignore` is back in place of the platform's template; its content is `origin/develop`'s.

## Blockers and notes
- **No masterplan step is closed by this turn.** ADR-O31 is the owner's instruction of the turn; B.17 stays open.
- **The mock designs' texts were not translated**, on the owner's word that a mock is not worked on as a design. They remain ADR-O25's remainder; a host can now rewrite each of them.
- **Phase C is on hold** until the owner's server exists (ADR-O28). **The Mayar sandbox steps stay parked** until the owner says the account is verified. Nothing of either was touched.
- **No bundle was made**, as the owner asked. The commits are local on `develop`; what carries the work is the working files as they stand when the turn ends.

## Next action (for the next session)
1. Read `docs/build/progress.md` §2: "Left to do" is the order.
2. The harness gate that ties a design's slots to content fields (`tools/template-harness/schema.ts`, `hostContentFields()`).
3. Read the nine inputs on their screens, each with a save and the guest page after it.
4. Ask the owner whether "every text" includes the guest page's own headings and labels.
5. The mock designs' preset texts as ADR-O25's remainder; then the rest of surface 2, surfaces 4 to 7 and B.9.

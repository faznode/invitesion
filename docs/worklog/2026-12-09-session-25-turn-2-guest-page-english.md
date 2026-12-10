<!-- SUMMARY (first 7 lines — greppable) -->
# Worklog — session 25, second turn: the guest page's words in English only (B.17, surface 2)
> WHAT: The worksheet of the turn that finished the guest page's step: one set of words in `lib/invitation/guest-copy.ts`, the 57 unit cases followed, and what a machine replaced in the middle of the turn cost and taught.
> STATUS: DONE on the working files (unit suite and type check). No job, build, database check or browser reading ran.
> OWNER: The engineer of the session (Operator)
> DEPS: docs/build/progress.md §2, docs/build/phases.md (row B.17), docs/build/engineer-handoff-prompt.md §8
> GREP: worklog, session 25, guest copy, english only, B.17, surface 2, machine replaced, worktree, hashes
> UPDATED: 2026-12-09

## Timeline (UTC, the sandbox's clock)
- 09:35 start. The live ledger and the step's row read; the first command run; 57 of 1230 cases failing, in 22 files, as the trial had measured.
- 09:37 to 09:42 the cases followed by hand and by small scripts: 57, then 49, then 23 failing.
- 09:42:11 **the machine was replaced** (handoff §8, case 5). Working files back at the turn's start; `/vercel/share/work`, `node_modules` and `/tmp` gone.
- 09:43 `pnpm install --frozen-lockfile --prefer-offline` (1 s). The work written again as one second command.
- 09:44 both commands run in a separate checkout (`git worktree add /tmp/gc HEAD`); the stored hashes followed round by round from the failures.
- 09:46 whole suite in that checkout: 1216 of 1230. 09:49: 1227. 09:50: the last two files pass.
- 09:50 the 52 changed files copied into the project; the one-off commands deleted; the remainder written.
- 09:50:31 to 09:51:59 **`pnpm typecheck` exit 0 and `pnpm test` whole, 1230 of 1230, on the project's files.**
- 09:52 onwards the records.

## What changed
`docs/build/progress.md` §2 lists it item by item (one set and one rule; the second lists removed; English as the default date locale of the guest helpers; the gift number's id; the pins; the one comparison that went with the removed set).

## What was not done
- No job `app`, no `pnpm build`, no database check (`scripts/verify-gift-privacy.ts` changed and was not run), no browser reading.
- The row in `verification-register.md` §2 and the documents that still describe two sets of guest words.
- Not every negative assertion on a changed line was read one by one.
- The rest of surface 2, surfaces 4 to 7 of B.17, and B.9: not started.

## For the next engineer
Start at `docs/build/progress.md` §2, "Left to do". A step that turns the suite red belongs in a separate checkout until it is green (`docs/build/engineer-handoff-prompt.md`, the paragraph on case 5).

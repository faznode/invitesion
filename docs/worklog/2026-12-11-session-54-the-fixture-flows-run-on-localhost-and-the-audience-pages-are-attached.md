<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-11 — session 54: the fixture flows run on localhost, and the audience pages are attached
> WHAT: Worksheet of the fifty-fourth session. AR-84 closed (FX-02 stopped because of the runner's address, not the editor; D-148), step E.6 built (the 16 audience pages attached to active occasions, with the route's build rule; D-146), the last part of step E.5 built (the first-run steps of a Community invitation name the registration link; D-147).
> STATUS: HANDED OFF
> OWNER: Operator
> DEPS: docs/build/progress.md §2, docs/build/decisions.md (D-146, D-147, D-148), docs/build/audit-register.md (AR-84), tools/research/fixture-flow.mjs, app/marketing-registry.ts
> GREP: worklog, session 54, AR-84, FX-02, localhost, allowedDevOrigins, E.6, audience pages, AUDIENCE_OCCASIONS, E.5, guestsStep, D-146, D-147, D-148
> UPDATED: 2026-12-11

## Goal of the session
The owner's words: read the brief and the last session's log, verify, pick up where the last session stopped and
continue with the unfinished work; redo nothing that is finished and verified; keep everything in the repository.
The last session left, in order: FX-02's step 4 (AR-84), the rest of step E.5, then step E.6.

## Phase / task
Phase E: AR-84 (the fixture flows), step E.6, step E.5 (the last part of its row); the route's half of step B.2.

## How the session started
A stock scaffold with no repository (case 3 of the handoff's §8) on a machine one minute old, at 10:45 UTC.
`git init`, `develop` fetched from GitHub at `acbe4b2` (tree `2353c9a`): the owner's merge of sessions 51 to 53, and
the fifty-third session's last tree exactly. `bash scripts/dev/commit-identity.sh` before the first commit. The
dependencies were back at 10:46:09, PostgreSQL at 10:46:38, the browser tools at 10:47:24. The Rust toolchain was not
installed: no engine file changed. The log of the fifty-third session was read whole before the first change.

## What was done
1. **AR-84 closed (D-148; commit `69b73f2`, tree `1b1c0f0`).** The last session's note asked whether a host's own
   press opens the editor's section. It does. The flow runner ignored the plan's `base` (`http://localhost:3000`) and
   opened the preview on `http://127.0.0.1:3000`; a Next 16 dev server refuses its dev resources to a page opened by
   IP address, so the page never hydrated. Every step that had passed was a plain form post; the one press on a
   client control did nothing. The runner now takes `--base`, else the plan's `base`, else `localhost`.
2. **Step E.6 built (D-146; commit `d175ef0`, tree `94eb4d7`).** `AUDIENCE_OCCASIONS` attaches each of the 16
   audience pages to one to four active occasions; the page lists them under "Start from your event";
   `eventTypePlacementIssues` is the route's build rule and throws when the registry is loaded. None left the index.
3. **Step E.5, the last part of its row (D-147; commit `687675f`, tree `7f7da51`).** `guestsStep` words the guests
   step of the dashboard's readiness strip; for a Community invitation with both flags on it names the registration
   link and opens the guests page at its panel.
4. **Step B.2, the showcase half, first slice (commit `fb2dbfa`, tree `4ff18b0`).** The sample stories of the home page each
   name an active occasion by the registry's label; `showcaseOccasionIssues` refuses an excluded or unknown one.

## Files changed
- `tools/research/fixture-flow.mjs`, `tests/ar84-fixture-flow-base.test.ts`
- `app/marketing-registry.ts`, `components/site/registry/registry-pages.tsx`, `tests/e6-audience-pages-attached.test.ts`
- `lib/invitation/guests-step.ts`, `app/(customer)/dashboard/page.tsx`, `tests/e5-community-first-run-step.test.ts`
- `lib/marketing/showcase-occasions.ts`, `tests/b2-showcase-pieces-name-active-occasions.test.ts`
- Records: `docs/build/progress.md`, `decisions.md`, `audit-register.md`, `phases.md`, `verification-register.md`,
  `category-crosswalk.md`, `engineer-handoff-prompt.md`, `docs/systems/guest-management.md`,
  `docs/systems/template-catalog.md`, `docs/build/evidence/fixture-flows-2026-12-11-s54.json`, this worksheet.

## Tests run
- One flow on two addresses, same preview, same data: FX-02 with `--base http://127.0.0.1:3000` stops at step 4; with
  `--base http://localhost:3000` it passes 9 of 9. The server's log names the block.
- The whole plan with no `--base`, one server with both flags on, nothing running beside it (10:57:25 to 10:59:30
  UTC), exit 0: FX-01 13 of 15 (the same two optional steps absent as on 2026-12-05), FX-02 9 of 9, FX-03 13 of 13,
  FX-04 17 of 18 (one optional step absent), FX-05 17 of 17.
- The whole plan with no `--base` at default flags (10:49:29 to 10:54:57 UTC): FX-01 13 of 15, FX-02 9 of 9, FX-03 13
  of 13. FX-04 and FX-05 of that run timed out on `page.goto` and are not relied on (see the notes).
- The whole unit suite, `pnpm test`: 1450 of 1450, exit 0, 10:55:24 to 10:56:54 UTC, with no server running.
- `tsc --noEmit`: exit 0 at 10:57:07 UTC. The English-only check passes. The docs link check: 0 unresolved.
- The two audience pages read in the runner's browser on the flagged server: `/event-types/healthcare` shows "Start
  from your event" with Conferences, Workshops & classes and Employee appreciation, and "See the business designs";
  `/event-types/religious-organizations` shows Community events alone and "See the community designs".
- The leak sweep alone (`bash scripts/ci/leak-sweep.sh`, the preview stopped, 11:01:26 to 11:02:17 UTC, on the files of
  commit `687675f`): PASS. The five counted classes are 0 and every WORD match is on the reviewed list. It is step
  E.6's stated proof.
- The whole unit suite again on the final files, the records included: 1450 of 1450, exit 0, 11:03:12 to 11:04:21 UTC.
- `/event-types/healthcare` read as a screenshot at 1280 px: the new section uses the index's rows.
  `/event-types/religious-organizations` at 390 px: the section stacks under the details, with no sideways scroll.
- `tests/b2-showcase-pieces-name-active-occasions.test.ts`: 3 of 3; `tsc --noEmit` exit 0 again.
- The whole unit suite on the last code and the records: 1453 of 1453, exit 0, 11:07:16 to 11:08:25 UTC.
- Not run: jobs `app` whole, `database`, `rust` and `product-gates`; `pnpm build`.

## Blockers / notes
- **Memory, the engineer's own mistake.** At 10:51 UTC the type check was started beside the preview's server and a
  running flow. The machine went to 85 MB of free memory, the preview stopped answering and commands stalled for about
  three minutes. The type check was killed by its process number. What works on this 4.2 GB machine: stop the
  preview; type check and unit suite side by side (30 and 90 seconds); one server; the flows with nothing beside them.
- **The Community wording of the readiness strip, read in a browser** (11:04:52 to 11:05:06 UTC, after the records
  commit `c981987`). The dashboard shows the newest invitation; on a server started fresh the fixture host's newest is
  the Community one, and once a flow has made a draft it no longer is. Fresh, with both flags on: the guests step
  reads "Guests sign up by a link" and leads to the guests page at `#registration`; after the host's press on "Open
  registration" it reads "Registration link is open" and is marked done. For two other drafts it read "Each gets
  their own link". The wording case by case is held by `tests/e5-community-first-run-step.test.ts`.
- The preview's server was stopped three times this session (the checks, the flagged run, the leak sweep) and started
  again with `pnpm dev`; its fixture database is new each time.
- The step was not written into `progress.md` §2 before the first change, as the loop asks; the block was written with
  the records.

## Next action (for whoever continues)
1. `progress.md` §4, first item.
2. To see the Community strip in a browser again: start one server fresh with
   `FLAG_OCCASION_PROFILES=on FLAG_SELF_REGISTRATION=on` and open `/dashboard` as the fixture host before any flow
   makes a draft.
3. D-146's sixteen lines are readings: the owner may change any of them in `AUDIENCE_OCCASIONS`, one line per page.

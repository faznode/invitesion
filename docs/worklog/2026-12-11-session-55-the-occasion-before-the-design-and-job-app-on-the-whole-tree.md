<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-11 — session 55: the occasion before the design, the audience pages in their own words, and job `app` on the whole tree
> WHAT: Worksheet of the fifty-fifth session. Job `app` passes whole (E.6's condition), step E.7's fourth slice (the occasion before the design, the wizard reached before sign-in, the test that a trial writes no row, fixture flow FX-06), the 16 audience pages' own copy (B.17), the world pieces declare their occasion (B.2), a design page's hidden action (AR-85), and the review of sessions 44 to 48.
> STATUS: DONE (handed off; what is left is in "Not done" below and in `docs/build/progress.md` §4)
> OWNER: Operator (the engineer session); the review part as Guardian of sessions 44 to 48
> DEPS: docs/build/progress.md, docs/build/decisions.md (D-149 to D-152), docs/build/audit-register.md (AR-85, AR-86), docs/review/2026-12-11-review-of-sessions-44-to-48.md
> GREP: worklog, session 55, E.7, occasion before the design, /create, FX-06, B.17, audience pages, B.2, world pieces, AR-85, AR-86, job app, review
> UPDATED: 2026-12-11

## Goal of the session
The owner's words: finish what is not done or not proven in the phases, E.7, B.17 and the review of sessions 44 to 48.
Where a point waited for the owner's confirmation, decide it by the invitation flow: as easy as possible for a user,
with no confusion. E.6 stays open until job `app` has run. Follow the competitors' workflow with our own taste, not a
copy. A failed memory write is the platform's and stops nothing.

## Start state
11:26 UTC. The platform's snapshot again (case 2 of the handoff's §8): branch `master`, one commit `242524c`, its own
`.gitignore`, no remote; the same machine (PostgreSQL on 5433, the toolchain and the preview all still there).
`develop` was rebuilt beside it: GitHub's `acbe4b2`, then one restore commit `d5d6785` whose tree is `9e49614`, the
fifty-fourth session's last tree exactly. It replaces that session's seven local commits (`69b73f2`, `d175ef0`,
`687675f`, `fb2dbfa` and the records, to `115631e`). `bash scripts/dev/commit-identity.sh` was run before the commit.

## Progress log
- [x] **Job `app` whole, on tree `9e49614` (commit `d5d6785`), the preview stopped: PASS, 8 of 8 steps, 277 s, 11:27:31 to 11:32:08 UTC.** Type check; the unit suite on the real clock and on the skewed one, 1453 of 1453 each; both manifest checks; the production build with the proxy, free of warnings; the refused start without object storage; the leak sweep (the five counted classes 0). **This is the run step E.6 waited for (D-152).**
- [x] **Step E.7, fourth slice (D-149; commit `6350b2e`, tree `2b4ee51`).** `/create` is the wizard's first step and asks the occasion; each choice opens the wizard of that occasion's first design. "Start a free draft" on the pricing page (hero and plans) and on the marketing registry's pages leads there while the wizard is open. The wizard leads back ("Pick another occasion"). `tests/e7-occasion-before-the-design.test.ts`, `tests/e7-a-trial-writes-no-row.test.ts`.
- [x] **AR-85, found by FX-06 and closed in the same commit.** A design's page (`/templates/<slug>`) kept "All themes" and "Use this theme" invisible and inert until the visitor pressed "Open Invitation", and on a phone (560 px and narrower) "Use this theme" did not exist at all. This is why FX-01 could never press it (recorded 2026-12-05 without a reason). Both chips now sit above the cover gate from the first second, on every width.
- [x] **Fixture flow FX-06, on one server with `FLAG_CREATION_WIZARD`, `FLAG_OCCASION_PROFILES` and `FLAG_SELF_REGISTRATION` on, nothing running beside it.** First run 19 of 20 (11:33:49 to 11:34:29 UTC): the press on "Use this theme" timed out, which is AR-85. After the correction 22 of 22 (11:35:35 to 11:36:01), and 22 of 22 again on the final code (11:37:16 to 11:37:41): `/pricing` → "Start a free draft" → `/create` → Birthday → the wizard names the occasion → a typed name reaches the preview → "Pick another occasion" → back → "Sign in & save the draft" → the sign-in screen; then `/templates/sage-garden` → "Use this theme" → `/create/sage-garden`.
- [x] **Read in a rendered browser:** `/create` at 1297 px and at 390 px, `/templates/sage-garden` at 390 px (both chips over the cover) and at 1297 px with the cover closed and after "Open Invitation" (11:49 UTC, the preview at default flags: both chips stay in place, the section bar and the music button appear below them), `/event-types/healthcare` at 1297 px (the new copy and "Start from your event").
- [x] **Step B.17 with E.6 (D-150; commit `4403585`, tree `40d83a1`).** The 16 audience pages have copy of their own in the voice of ADR-O34, written from the occasions each is attached to. Every claim names a capability without a flag.
- [x] **Step B.2, the showcase half, second slice (D-151; commit `17b2648`, tree `9e8d315`).** The 32 pieces of the five world pages declare their occasion in `lib/marketing/world-pieces.ts`; the unit suite refuses an undeclared piece, an excluded occasion and an occasion of another world.
- [x] **A second run of job `app`, on tree `9e8d315`, was stopped by the engineer at its unit step:** one test failed, `tests/ar84-fixture-flow-base.test.ts`, which pinned the plan to five flows. Corrected in commit `c760fbd` (tree `ae5a2c6`).
- [x] **Job `app` whole on the session's code, tree `ae5a2c6` (commit `c760fbd`), the preview stopped:** **PASS, 8 of 8 steps, 264 s, 11:39:37 to 11:44:01 UTC**: the type check; the unit suite on the real clock and on the skewed one, 1467 of 1467 each; both manifest checks; the production build with the proxy, free of warnings; the refused start without object storage; the leak sweep, the five counted classes 0.
- [x] **The review of sessions 44 to 48** (`docs/review/2026-12-11-review-of-sessions-44-to-48.md`): four pairs of rule files read line by line, TypeScript beside the engine, and they agree. Three stale header comments found (AR-86); the two in TypeScript are corrected, the one in the engine is open.

## Files changed
- `app/create/page.tsx` (new), `lib/invitation/wizard-occasions.ts` (new), `lib/invitation/start-draft-href.ts` (new)
- `app/pricing/page.tsx`, `components/site/pricing/plan-sheets.tsx`, `components/site/registry/registry-pages.tsx`, `app/create/[slug]/trial-wizard.tsx`
- `app/templates/[slug]/preview.module.css` (AR-85)
- `app/marketing-registry.ts` (the 16 audience pages)
- `lib/marketing/world-pieces.ts` (new)
- `tests/e7-occasion-before-the-design.test.ts` (new), `tests/e7-a-trial-writes-no-row.test.ts` (new), `tests/b2-showcase-pieces-name-active-occasions.test.ts`, `tests/ar84-fixture-flow-base.test.ts`
- `tools/research/fixture-flows.json` (FX-06), `docs/build/evidence/fixture-flows-2026-12-11-s55-fx06.json`
- `lib/invitation/rsvp-capacity.ts`, `lib/invitation/rsvp-event-seats.ts` (header comments only, AR-86)
- Records: this file, the review, `docs/build/progress.md`, `decisions.md`, `audit-register.md`, `phases.md`, `engineer-handoff-prompt.md`, `navigation-map.md`, `docs/INDEX.md`

## Tests run
- Job `app` whole, twice to its end (above). Targeted runs while writing: 96 of 96 and 65 of 65.
- `node scripts/check-english-only.mjs`: OK; the remainder is unchanged (5,092 lines in 218 files, 0 names).
- After the job, on the final files (two header comments and the records changed after the job's copy): `tsc --noEmit` exit 0 (11:44:40 UTC) and the whole unit suite 1467 of 1467, exit 0 (11:44:09 to 11:45:28 UTC), on those final files with no server running.

## Not done
- **Jobs `database`, `rust` and `product-gates` were not run.** No engine file, no migration and no guest-page design changed.
- **Nothing is open of the six flows.** FX-05 and FX-06 ran last, on one server with their three flags on (11:49:55 to 11:50:35 UTC): FX-05 17 of 17, FX-06 22 of 22. FX-01 to FX-04 ran at default flags after the records were first committed (11:46:03 to 11:47:43 UTC): FX-01 14 of 15 with the press on "Use this theme" landing (AR-85), FX-02 9 of 9, FX-03 13 of 13, FX-04 17 of 18. FX-01's one absent step was the plan's own pattern ("start a draft" never matched "Start a free draft" on the pricing page); corrected, FX-01 ran 15 of 15 (11:47:57 to 11:48:20 UTC).
- **Of step E.7:** the header, the footer and the home page's own controls (`components/site/site-header.tsx` lines 214 and 316, `site-footer.tsx` line 46, `home/hero.tsx` line 126, `home/sections.tsx` line 237, and the home quick-start `home/create-cta.tsx`) still lead to `/sign-up` with the wizard open. "After sign-up the draft holds the chosen design and the typed fields" is not read in a browser: fixture mode has no sign-up, so FX-06 ends at the sign-in screen. The launch value of `CREATION_WIZARD` waits for C4 and F.5.
- **Of step B.17:** the event-type pages written before ADR-O34 are still correct and stiff; the remainder in tests, scripts and documents is unchanged.
- **Of the review:** the writers, `js.rs`, the screens and the tests are not read (the review's §3). AR-86 (c) is open.
- **The memory file** was not written (the owner's word: the platform's, not a blocker).

## Next
`docs/build/progress.md` §4, first item.

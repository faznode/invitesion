<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-11 — session 53: the registration flow runs as a fixture flow, and the flags of the pass are pinned
> WHAT: Worksheet of the fifty-third session. Step E.5's flow (FX-05) written and run, the owner's word on the seating pass's two flags recorded and pinned (D-144), AR-84 narrowed to FX-02, step E.6 measured and not started.
> STATUS: HANDED OFF
> OWNER: Operator
> DEPS: docs/build/progress.md §2, docs/build/decisions.md (D-144, D-145), docs/build/audit-register.md (AR-84), tools/research/fixture-flows.json
> GREP: worklog, session 53, FX-05, AR-84, D-144, D-145, self-registration, fixture flow, flags, E.6
> UPDATED: 2026-12-11

## Goal of the session
The owner's words: finish what is not done or not proven, the rest of step E.5, fix the fixture (AR-84), then start
step E.6. Two answers came with them: the pass's two flags are inside the condition as long as the server computes
them (with a preference for the engine reading them itself, the choice left to the engineer), and the default entry of
a Community invitation only orders the page.

## Phase / task
Phase E: step E.5 (slice 2), AR-84, D-144; step E.6 measured only.

## How the session started
The platform had reset `develop` to a commit of its own (`b66b616`, "Initial commit from v0"). Its files were the
fifty-first session's, so the fifty-second session's work was missing from the working tree. Its ten commits were still
in the repository: `git reflog` named `1e4c215` one entry down. The branch was moved back to `1e4c215` (tree `4d58cee`,
ten commits, all verified). The platform's commit is kept as the local branch `platform-snapshot-s53`; it held nothing
that `1e4c215` lacks.

## Progress log
- [x] `develop` restored on `1e4c215`; `scripts/dev/commit-identity.sh` run.
- [x] D-144: the two flags stay in the signed body, computed on the server from the deployment settings. Pinned by the
      fourth test of `tests/e4-waiting-pass-takes-no-guest-value.test.ts` (commit `0a30074`).
- [x] The fixture's published Community invitation of the fixture host, `riverside-clean-up-day`, and the runner's read
      of a form field's value or an attribute (commit `26c98d1`).
- [x] FX-05 written and run: 17 of 17 steps on a second server with both flags on (commit `9b0d486`).
- [x] AR-84: the plan run as recorded, twenty values renamed, the plan run again at default flags.
- [ ] AR-84 for FX-02: it passes its renamed step 3 and stops at step 4. Not diagnosed.
- [ ] Step E.6: measured only. All 16 audience pages resolve to `available` and are offered to search engines.
- [ ] Left of E.5: a Community draft's first-run steps naming the link.

## Files changed
- `tests/e4-waiting-pass-takes-no-guest-value.test.ts` — the fourth test (D-144).
- `lib/dev/fixture-seed.ts` — `COMMUNITY_FIXTURE_SLUG` and the ninth invitation.
- `tools/research/fixture-flow.mjs` — a read step takes a field's value, or an attribute with `attr`.
- `tools/research/fixture-flows.json` — FX-05; today's names in FX-01 to FX-04.
- `docs/build/evidence/fixture-flows-2026-12-11.json` — both runs, tokens redacted.
- `docs/build/decisions.md` (D-144, D-145), `audit-register.md` (AR-84), `phases.md` (E.5), `progress.md`,
  `engineer-handoff-prompt.md`, `docs/systems/guest-management.md`.

## Tests run
- The five test files that read the fixture seed: 30 of 30.
- `tests/e4-waiting-pass-takes-no-guest-value.test.ts`: 4 of 4.
- The whole unit suite, `pnpm test`: 1436 of 1436, exit 0, 10:18:27 to 10:19:47 UTC, before the records were written.
- Fixture flows, each on a fixture database built at server start:
  - as recorded, default flags: FX-01 13 of 15, FX-02 stopped at step 3, FX-03 13 of 13, FX-04 stopped at step 2;
  - today's names, default flags: FX-01 13 of 15, FX-02 stopped at step 4, FX-03 13 of 13, FX-04 17 of 18, FX-05
    stopped at step 2 (by design: both flags are off);
  - today's names, both flags on: FX-05 17 of 17, FX-04 17 of 18.
- Not run: `pnpm build`, jobs `rust`, `database`, `app` and `product-gates`, the two database proofs. No engine file and
  no migration changed.

## Blockers / notes
- **Memory.** The machine has 4.2 GB. A second dev server beside the preview, with the runner's browser, made the
  kernel kill the preview's server at about 10:14 UTC. The preview was restarted with `pnpm dev` and answers 200. The
  FX-02 and FX-03 results of the run on the second server are not relied on. Never run two dev servers here.
- The second server ran from `/vercel/share/work/ci-app` (a copy of the tree with its own `node_modules`), on port 3100,
  with the fixture database on port 54339 and the two flags in its `.env.development.local`. It is stopped.
- FX-05 leaves registration closed, so it can run twice on one preview. A run that stops midway leaves it open, and
  the next run then stops at step 3 until the host closes it.
- D-144, point 3: moving the RSVP flags into the engine is one step for the reply, the override and the pass, and is
  the owner's to order.

## Next action (for whoever continues)
1. `git reflog -5` first: when the newest entry is the platform's reset, move the branch back to the commit before it.
2. FX-02's step 4: open `/dashboard/invitations/2/edit` in a browser by hand, press "Birthday person", read the screen. A probe
   with the runner (6 s and 15 s before the press) still showed the section chooser, so the wait is not the cause. If
   a host's press opens no section either, that is a defect of the editor and comes before the flow.
3. What is left of E.5, then E.6 (`docs/build/progress.md` §4, first item).

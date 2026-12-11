<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-05 — checkout recovered, audit on the real tree, workflow traces, build guide under docs/build
> WHAT: Worksheet of the pass that restored the checkout after a sandbox reset, audited the code against the earlier claims, fixed step A.3, traced competitor host-setup workflows past the homepage with REA, and made `docs/build/` the maintained build guide.
> STATUS: DONE for the recovery, the audit register, A.3, eleven flow traces and the guide. OPEN: A.2 (owner), A.4, A.5, A.6; nine planned flows; the copy check without the research folder after the seed move.
> OWNER: Operator (v0 agent)
> DEPS: docs/build/README.md, docs/build/phases.md, docs/build/verification-register.md, docs/build/competitor-workflows.md
> GREP: worklog, build guide, docs/build, audit, A.3, next-font-stub, flow trace, REA, evite, partiful, luma, removal readiness

## Session goal
Owner brief of 2026-12-05 (continuation): verify the merged checkpoint in the real workspace; audit the code and reconcile every earlier claim; use REA to follow product workflows beyond the homepage; turn the evidence into build steps; make `docs/` the source of truth with one path from setup to production; check whether `invitation-research/` can be removed; shorten the root README with a new cover.

## Progress log
- [x] Workspace was the stock scaffold with no repository. Restored the checkout at the root from `develop` (`7f7dbec`, tree `70bddf6`), real history, `origin` set; scaffold leftovers backed up and removed; preview serves the checkout in fixture mode.
- [x] Baseline on the pristine tree: install exit 0 (pnpm 10.34.3), typecheck exit 0, unit suite 947 of 947.
- [x] Own inventory from the code: routes, handlers, actions, guards, schema, migrations, engine routes, flags, jobs. Every entry point authorizes or is public by design.
- [x] A.3 (BA-005): root cause found and fixed; job `database` PASS with Postgres 16.
- [x] REA 6.8.0 restored and smoke-tested on the fixture; eleven flows traced; evidence sanitized.
- [x] `docs/build/` written: entry point, phases, verification register, gates, contracts, runbook, workflows; decisions, open questions, leak register and reference chapters carried over.
- [x] Family review seed moved to `scripts/`; five test files repointed (49 of 49).
- [x] Job `research` exit 0 on the working tree.
- [ ] Jobs `app`, `rust`, `product-gates` on this tree. Nine planned flows. The copy check without the research folder after the seed move.

## Found
- **BA-005 root cause:** page-loading checks reach `next/font/google` through the brand wordmark; four sibling checks had the same latent failure.
- **Removal blocker:** without `invitation-research/`, typecheck failed (four tests imported a seed from it). Resolved for the tests; three job scripts and two tool scripts still read the folder (`docs/build/verification-register.md` §4).
- **Competitors, observed:** Evite, Partiful and Luma open the create screen before sign-in; Punchbowl and Viding serve their taxonomy as data; RSVPify and Satumomen answer a challenge at the door.
- **Our own gap:** no control from the catalog or pricing page was found that starts creation (CW-02).
- **Drift:** the capture browser is now build 159; earlier gate results used 156.

## Files changed
- **Product checks:** `scripts/next-font-stub.ts` (new); `scripts/verify-workspaces.ts`, `verify-host-logs.ts`, `verify-retention.ts`, `verify-team-access-api.ts`, `verify-wishes-book.ts`; `scripts/seed-family-review.ts` (moved copy); `scripts/ci/product-gates.sh`; five files in `tests/`.
- **Tools:** `scripts/check-docs-links.mjs` (new); `tools/research/flow-trace.mjs`, `tools/research/flow-plan.json` (new).
- **Docs:** `docs/build/` (new); `README.md`; `docs/INDEX.md`; `AGENTS.md`; `docs/assets/readme/cover.png` (new); the old masterplan entry point now points to the guide.

## Test dijalanin
| Check | Result |
|---|---|
| `pnpm typecheck` | exit 0 (pristine tree and after the changes) |
| `pnpm test` | 947 of 947 on the pristine tree; the five changed test files 49 of 49 afterwards |
| `bash scripts/ci/local.sh database` | PASS, 15 steps |
| `node scripts/check-docs-links.mjs` | exit 0 |
| `bash scripts/ci/research.sh` | exit 0 |
| REA smoke on the fixture | exit 0 |
| Not run | jobs `app`, `rust`, `product-gates`; anything with real credentials. The full unit suite after the seed move is recorded in `docs/build/verification-register.md` §2 if it finished in this session |

## Blockers and notes
- Owner answers still gate A.2 (Q-O12), B (Q-O13, Q-O16), C (Q-O15, Q-O17), D (Q-O14) and F.
- The sandbox loses everything outside the project folder: REA, Chrome, Postgres and the private trace output must be restored with the bootstrap script.
- Do not run `pnpm build` in the project folder while the preview runs.
- **The sandbox has about 4 GB of memory.** In this session the kernel killed the preview's dev server once, while two typechecks and the unit suite ran beside it. It was restarted and answers 200 again. Run heavy checks one at a time while the preview is up.

## Next action for the next engineer
1. Run `pnpm test` once on the committed tree, then step **A.4**: install rustup, `bash scripts/ci/local.sh rust product-gates`.
2. Step **A.6**: move `seed-local-demo.ts`, `local-stack.sh` and `bootstrap-sandbox.sh` out of the research folder; re-run the copy check without it.
3. Step **B.1**: the occasion registry beside the old lists.

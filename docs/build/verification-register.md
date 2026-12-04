<!-- SUMMARY (first 7 lines — greppable) -->
# verification-register.md — what was actually checked on this checkout, and what was not
> WHAT: The audit of 2026-12-05: the repository state, every check that ran with its tree and result, each earlier claim marked verified, failing, missing or unverified with its evidence, the callers that still depend on `invitation-research/`, and what no one has verified yet.
> STATUS: MAINTAINED. Earlier completion claims are history until a row here confirms them on a named tree. Evidence level reached: CODE and FIXTURE only.
> OWNER: Guardian; any builder adds a row when a check runs
> DEPS: phases.md, acceptance-gates.md, leak-register.md, reference/backend-audit-2026-12-04.md
> GREP: audit, verified, failing, missing, unverified, tree, AUD-, evidence, inventory, removal readiness, invitation-research

## 1. Repository state
| Item | Value |
|---|---|
| Remote | `https://github.com/faznode/invitesion.git`, branch `develop` |
| Checkpoint | commit `7f7dbecabd444561a204e8937c943831e5f13a32`, tree `70bddf667827b9880a19181aae584ab4cd6860f3`: remote head and local base agree |
| Workspace | The sandbox had been reset to the platform's stock scaffold with no repository. The checkout was restored at the workspace root from `develop`, with the real history (153 commits) and `origin` as its remote. No Invitesion change had survived the reset; the scaffold's files were backed up, then removed |
| Preview | The dev server runs from the same checkout in fixture mode (in-memory database: 64 templates, 6 users, 7 invitations, 71 guests, 5 orders); `/`, `/templates`, `/pricing`, `/rsvp` answer 200 |
| Inventory (counted from the tree) | 2,572 tracked files · 74 pages · 24 route handlers · 25 server-action files · 35 tables · 32 migrations · 23 engine routes · 110 unit-test files · 14 shared vector files · 27 `scripts/verify-*.ts` checks |

## 2. Checks run on 2026-12-05
| Check | Tree | Result | Evidence |
|---|---|---|---|
| `CI=true pnpm install --frozen-lockfile` | `70bddf6` | **exit 0**, pnpm 10.34.3, 14 s. Warning: build scripts ignored for `@tailwindcss/oxide`, `esbuild` | install log |
| `pnpm typecheck` | `70bddf6` | **exit 0** | run log |
| `pnpm test` | `70bddf6` | **947 of 947**, 96 s | run log |
| Job `database` (`bash scripts/ci/local.sh database`) | `70bddf6` plus the A.3 fix | **PASS**, 40 s, 15 steps: migrate from empty, no schema drift, seeds, every database-backed check including `verify-workspaces` | job log; Postgres 16.16 |
| `pnpm typecheck`, `pnpm test` after every change of this pass | code of tree `e3a83e3` | **exit 0**; **947 of 947** | run log |
| Copy without `invitation-research/`, **after** the seed move | `e3a83e3` | `pnpm typecheck` **exit 0**; docs links **0 unresolved**; the five files that failed before **49 of 49**. The full suite and the product jobs were not run in that copy | run log |
| REA smoke on the local fixture | — | **exit 0** for `list-browser-targets`, `capture-browser-scenario`, `inspect-web-page`, `analyze-web-bundle`, `capture-web-screenshot`; REA 6.8.0 (the pinned version), Node 24.22.2, Chrome for Testing 159 | smoke summary |
| Copy without `invitation-research/`, **before** the seed move | `70bddf6` | **typecheck exit 2** (15 errors); 4 test files fail | §4 |
| Job `app` (harness manifests, production build) | — | **not run** on this tree | — |
| Job `rust` | — | **not run**: no Rust toolchain in the sandbox | — |
| Job `product-gates` | — | **not run** | — |
| Job `research` (`bash scripts/ci/research.sh`) | working tree | **PASS** (exit 0): references resolve, commit guard, derived outputs reproduce, research-tool tests | run log |
| `node scripts/check-docs-links.mjs` | working tree | **exit 0**: no unresolved link or cited path in the build guide | run log |

**One recorded tree is not reached yet.** The results above span the checkpoint tree and the working tree. Step A.5 re-runs every job on one committed tree.

## 3. Earlier claims, reconciled
| Id | Claim (source) | Status | Evidence |
|---|---|---|---|
| AUD-01 | The merged checkpoint is `7f7dbec`, tree `70bddf6` (brief) | **verified** | `git ls-remote`, `git rev-parse` |
| AUD-02 | The real checkout is at the workspace root and the preview serves it (ADR-O21) | **verified after recovery**; the reset had removed it | §1 |
| AUD-03 | Typecheck passes; 947 unit tests pass (worklog 2026-12-05) | **verified** | §2 |
| AUD-04 | No package-manager pin; install result depends on the pnpm version (BA-004) | **verified, open** | `package.json` has no `packageManager`; exit 0 on 10.34.3 |
| AUD-05 | The workspace database check does not load (BA-005) | **was failing; fixed** | reproduced: `Manrope is not a function` from `components/brand/wordmark.tsx`; after `scripts/next-font-stub.ts`, job `database` PASS |
| AUD-06 | The Rust suite and the product gates pass (earlier sandboxes) | **unverified** on this tree | no toolchain here; 146 `#[test]` functions and 99 query-metadata files exist; no `rust-toolchain` file pins the version `Cargo.toml` names (1.99) |
| AUD-07 | Every entry point authorizes (backend audit) | **verified by reading all 49 files** | 24 handlers, 25 action files: administrator actions use `assertAuthorizedAdmin`; host surfaces use the signed-in user with `accessFor` or an ownership check; guest routes use the guest gate or passcode gate; the webhook authenticates by signature; `csp-report`, `/daftar/[token]`, `/gabung/*` are public by design. Five files flagged by a name search were read one by one and do authorize |
| AUD-08 | No `robots.txt`, no sitemap (LK-06) | **missing** | no `app/robots.ts`, `app/sitemap.ts` or `public/robots.txt` |
| AUD-09 | The theme switcher offers hidden-occasion themes (LK-03) | **verified open** (CODE) | `lib/invitation/theme-switch.ts` has no reference to the hidden set |
| AUD-10 | The jobs runner is scheduled nowhere (LK-22) | **missing** | no deploy, container or schedule configuration is tracked; no workflow files, by decision ADR-O13 |
| AUD-11 | No Mayar code exists | **missing** | no match in `app/`, `lib/`, `services/`, `scripts/`, `contracts/`, `tests/` or `.env.example` |
| AUD-12 | 30 flags (masterplan F.5); six domain flags | **verified** | `lib/flags.ts` holds 30; `BACKEND_VIEWS`, `_RSVP`, `_WISHES`, `_ROSTER`, `_CONTENT`, `_PAYMENT` in code |
| AUD-13 | The design lock is checked in one route only (LK-20) | **verified open, with a nuance** | `designLockViolations` is called only in `app/api/invitations/[id]/detail/route.ts`; the shared path (`lib/invitation/content.ts`) calls `keepStoredDesign`, which keeps the design silently instead of refusing |
| AUD-14 | Production can start without object storage (LK-14) | **verified open** (CODE) | `lib/storage/index.ts` refuses a partial S3 configuration and falls back to local disk when none is set |
| AUD-15 | Stripe is reachable for non-IDR checkout (LK-21) | **verified open** (CODE) | `lib/payment/registry.ts` builds both rails |
| AUD-16 | The engine has six writers and a jobs binary | **verified** (CODE) | 23 routes in `services/api/src/app.rs`; binaries `invitesion-api`, `invitesion-jobs`, `openapi`, `index` |
| AUD-17 | 32 migrations apply from empty with no drift | **verified** (FIXTURE) | job `database` |
| AUD-18 | REA 6.8.0 is the vetted version and works here (D-077) | **verified** | version matches the research notes; smoke on the fixture exit 0 |
| AUD-19 | Browser build used by the gates | **new finding: drift** | the bootstrap installs the current Chrome for Testing (159); earlier results were recorded on 156. See step A.4 |
| AUD-20 | The hidden set is exactly four occasions (ADR-O15) | **verified** | `HIDDEN_CATEGORIES` in `lib/catalog/discovery.ts` |
| AUD-21 | The previous session ended while writing its worklog | **verified complete** | `docs/worklog/2026-12-05-masterplan-v2.md` is in the merged tree and matches the transcript's last state |
| AUD-22 | Four sibling checks had the same latent load failure as BA-005 | **new finding; fixed** | `verify-host-logs`, `verify-retention`, `verify-team-access-api`, `verify-wishes-book` load pages without a font stub; all pass in job `database` after the fix |

## 4. What still depends on `invitation-research/`
The folder is intact. **It is not yet safe to remove.**

| Caller | Needs | State |
|---|---|---|
| `tests/b030-family-manifest.test.ts`, `tests/cover-gate-tool.test.ts`, `tests/g018-guest-language.test.ts`, `tests/g041-theme-choices.test.ts` | the family review seed | **resolved**: the seed now lives at `scripts/seed-family-review.ts`; 49 of 49 pass |
| `tests/b022-claims.test.ts` | the backlog item register | **resolved**: reads `docs/build/reference/06-backlog.md` |
| `scripts/ci/product-gates.sh` | the same seed | **resolved** (path updated; the job itself has not run) |
| `scripts/ci/database.sh` | `invitation-research/_tools/setup/seed-local-demo.ts` | **open**: move to `scripts/` (step A.6) |
| `scripts/ci/rust.sh` | the frozen feasibility experiment under `invitation-research/08-backend-rust-plan/` | **open**: drop the step or move the crate (A.6) |
| `scripts/ci/research.sh` and `local.sh research` | the whole folder | **open**: retire the job with the folder |
| `README.md`, `docs/build/production-runbook.md`, `docs/build/competitor-workflows.md` | `_tools/ops/local-stack.sh` (Postgres) and `bootstrap-sandbox.sh` (REA, Chrome) | **open**: move both to `tools/research/` (A.6) |
| `.gitignore`, `SKILLS-LOCK.md`, `docs/systems/payment.md`, `docs/systems/template-catalog.md`, comments in `lib/` and `tools/template-harness/report.ts`, template briefs | text references only | harmless; update when the folder goes |

**Before the owner removes the folder:** finish step A.6, then confirm in a copy without it that `pnpm typecheck`, `pnpm test`, `node scripts/check-docs-links.mjs` and the product jobs pass. After the seed move, typecheck, the docs link check and the five formerly failing test files pass in such a copy (§2). The full unit suite and the jobs `database`, `rust` and `product-gates` have **not** been run without the folder, and three of those jobs still read it.

## 5. Not verified by anyone yet
- The engine's own suite, the product gates and the production build **on this tree**.
- Any signed-in flow with a real account; any call to Mayar; any real bucket; any deployment.
- The behaviour behind rows marked CODE above: they were read, not exercised.
- Competitor workflows behind sign-in (`competitor-workflows.md` §6).

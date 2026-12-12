<!-- SUMMARY (first 7 lines — greppable) -->
# acceptance-gates.md — what "passed" means, at which evidence level, for every phase
> WHAT: The evidence levels, the release checks and their commands, and the gate each phase must meet before the next one starts.
> STATUS: MAINTAINED. Gate definitions are in force; the result of each gate on the current tree is in verification-register.md.
> OWNER: Architect; Guardian reviews each gate
> DEPS: phases.md, verification-register.md, production-runbook.md, leak-register.md
> GREP: gate, acceptance, evidence level, CODE, FIXTURE, SANDBOX, STAGING, PRODUCTION, release checks, exit

## 1. Evidence levels
A claim is only as strong as the weakest level it was shown at. Never write a higher level than was reached.

| Level | Meaning | Who can produce it |
|---|---|---|
| **CODE** | read in the repository at a named tree | any builder |
| **FIXTURE** | run locally with labelled fictional data (preview in fixture mode, disposable database) | any builder |
| **SANDBOX** | run against a provider's test environment (Mayar sandbox, a Clerk test instance) | builder, with credentials from the owner |
| **STAGING** | run on the deployed staging stack with real accounts | owner or an operator the owner names |
| **PRODUCTION** | observed in the live service | owner only |

Competitor facts use a separate scale: **observed**, **vendor-documented**, **inferred**, **unverified** (`competitor-workflows.md` §1).

## 2. The release checks
All run from the repository root. "Disposable" means a throwaway copy with a fresh database (`scripts/ci/local.sh` makes one); the project folder and its preview are never built in place.

| Check | Command | Needs | Level |
|---|---|---|---|
| Install | `CI=true pnpm install --frozen-lockfile` | Node 24, pnpm 10.34 | CODE |
| Types | `pnpm typecheck` | install | CODE |
| Unit suite | `pnpm test` | install | CODE |
| Job `app` | `bash scripts/ci/local.sh app` | disposable copy | FIXTURE |
| Job `database` | `bash scripts/ci/local.sh database` | Postgres 16 on `127.0.0.1:5433` | FIXTURE |
| Job `rust` | `bash scripts/ci/local.sh rust` | Postgres; rustup with the toolchain `services/api/Cargo.toml` names | FIXTURE |
| Job `product-gates` | `bash scripts/ci/local.sh product-gates` | Postgres; Chrome for Testing; Lighthouse 12.8.2 | FIXTURE |
| Job `research` | `bash scripts/ci/local.sh research` | Python 3, Node, tar and local Git history including `097aa89`. **Optional archive job only:** checks frozen sources at their original revision, then the live guide and current worktree guard. Retired when the owner removes the archive. | CODE |
| Docs links | `node scripts/check-docs-links.mjs` | Node | CODE |
| Handoff paths (LK-41) | `node scripts/dev/check-handoff.mjs` | Git checkout. Independent of the optional archive; not a history review. | CODE |
| Fixture receipts (F.10) | `pnpm exec tsx scripts/ci/verify-receipts.ts TREE APP_LOG DATABASE_LOG RUST_LOG PRODUCT_GATES_LOG` | All four jobs run with `CI_TREE` set to the same full tree hash and `CI_WITHOUT_RESEARCH=1`. See `production-runbook.md` §2. | FIXTURE |
| Recovery preparation (F.8, F.13–14) | `pnpm exec tsx scripts/verify-existing-data.ts --local-fixtures` | Local PostgreSQL 16 on 5433, `097aa89` in local history. Optional link walk on a disposable measurement build only. This does not close a staging requirement. | FIXTURE |
| Payment vectors | `npx tsx scripts/verify-payment.ts` | Postgres | FIXTURE |
| Client catalog (AR-116/120) | `scripts/ci/check-client-catalog.ts` inside the production build step of `app`; reject matching ID and slug literals in the same object regardless of intervening properties, plus permanent mood references. Preserve the nonzero script count in that step of the receipt. | compiled application | FIXTURE |
| Leak sweep | the discovery leak sweep (since step B.9 the last step of job `app`: `scripts/ci/leak-sweep.sh`) | running app | FIXTURE |
| Own-fixture flows | the command in the header of `tools/research/fixture-flow.mjs`, with the plan `tools/research/fixture-flows.json` | the preview **started fresh** in fixture mode (the flows write to its in-memory database); the browser tools of A.4 | FIXTURE |

**One recorded tree.** A gate result counts only with the tree id it ran on (`git rev-parse 'HEAD^{tree}'`). Results from different trees are never added together. Preserve logs and browser version outside the repository. Verifying retained logs checks consistency, not provenance. The release owner must check the origin of the evidence and approve the actual candidate.

## 3. Gate per phase
| Phase | Gate (all must hold) | Level required | Blocks |
|---|---|---|---|
| **A** Baseline, backend track (step A.5, D-087) | install exit 0 on a clean clone; 0 failing unit tests; jobs `app`, `database`, `rust` exit 0 **on one tree**, its id recorded; docs links check exit 0 | FIXTURE | B, C0 |
| **A** Page weight, frontend track (step A.7) | job `product-gates` exits 0 on the release tree, its browser build recorded; the budgets in `tools/template-harness/policy.ts` unchanged | FIXTURE | F.10 |
| **B** Category enforcement, leaks and the occasion registry | a creation for each of the four excluded categories is refused through both writers with no row written, and none of their 15 pages answers (B.11, B.12; ADR-O22); the active-period vectors pass in both suites (B.13; cases 1 to 5 of `contracts.md` §11); leak sweep reports 0 links, names, payload entries, indexable pages and listings; every B step has a test that failed before and passes after; job `app` green; registry values proven equal to the old lists by a test before the lists are removed | FIXTURE | C4 (needs B.6 and B.11), E |
| **C** Engine cutover | per domain: vectors pass in both suites on the deployed tree; staging runs `BACKEND_<DOMAIN>=rust` through the acceptance flows; default becomes `rust`; production refuses `next` | STAGING | F |
| **D** Mayar QRIS | every sandbox scenario of `reference/10-data-privacy-security-payments.md` §4 recorded with its date; every PENDING point answered and written back; `verify-payment` and both suites green; the manual acquirer still works | SANDBOX | F.9 |
| **E** Niche profiles | a test iterates the registry and creates an invitation for every active category with its profile's form; no editor label of an active category carries an excluded category's word (AR-38); the module table is data; the leak sweep is still 0 | FIXTURE | promotion of the affected occasions |
| **F** Trust, acceptance, launch | **Two-stage collection (`D-098`):** **(1) Before F.10 go/no-go (STAGING with release-candidate config + SANDBOX + FIXTURE on the exact release tree):** every line of `production-runbook.md` §8 proven on staging RC — jobs `app`/`database`/`rust`/`product-gates` (A.7) green on the release tree, zero open P1 rows in `leak-register.md` or `audit-register.md`, staging RC refuses `BACKEND_<DOMAIN>=next` (C7), private upload storage verified (the persistent server disk under ADR-O29, or a private bucket if explicitly selected instead), launch flag matrix approved and checked against the running configuration (F.5), real-account Clerk acceptance (F.4), legal texts live (F.1), Mayar sandbox & production-channel readiness confirmed (Phase D), backup/restore (F.13), existing-data & active-period walk (F.14), scheduled jobs & alerts (F.15), named rollback owner. **(2) After F.11 production deploy (PRODUCTION on that deployed tree):** repeat the release checks & pre-payment smoke on production (`F.11`: public routes, `robots.txt`/`sitemap.xml`, zero excluded categories on public pages, production writer refuses excluded creation, `/v1/health/ready` 200, engine active / `next` refused, private upload storage, scheduled runner healthy, real-account sign-in & draft), then execute one real small Mayar QRIS payment, receipt, reconciliation line, refund check & post-payment guest smoke (`F.9`), then pass first-day watch & end-of-day reconciliation (`F.12`) | STAGING (RC) for F.10 → PRODUCTION for F.11, F.9, F.12 | launch |

## 4. What a gate may not be replaced with
- A green unit suite is not acceptance of a signed-in flow. No signed-in flow has run against a real account yet (DA-01).
- A fixture run is not a provider answer. Nothing has called Mayar, and no real Clerk instance, bucket or payment account has answered.
- A competitor's public page is not proof of how its private services work. Label it observed, vendor-documented, inferred or unverified.
- A passing check on an old tree is history. Re-run it on the tree being released.
- A flow that stopped at a step is not a result. All four own-fixture flows (`FX-01` to `FX-04`) now have recorded chains (`phases.md` A.8): `FX-01` and `FX-04` in `evidence/fixture-flows-2026-12-05.json`, and `FX-02` (9/9) and `FX-03` (13/13, Indonesian locale, manual QRIS) in `evidence/fixture-flows-2026-12-05-s8.json`. Remaining explicit gaps — English-locale checkout hitting Stripe (B.8, recorded as stopped in `fixture-flows-2026-12-05-s6.json`), `/pricing` lacking a create CTA (E.7), `/checkin` gated off by default (`FLAG_GUEST_PASS=false`), and Mayar sandbox / production payment acceptance (Phase D, F.9) — remain open on their own gates.
- A mock is not a design approval. A green harness run on today's templates says the contracts hold, not that the owner accepted a look (ADR-O23).

<!-- SUMMARY (first 7 lines — greppable) -->
# production-runbook.md — one executable path from a clean machine to production
> WHAT: Nine stages in order: clean setup, fixture and database verification, registry and leak fixes, staged engine rollout, Mayar sandbox and reconciliation, niche profiles and frontend contracts, staging acceptance, go or no-go, then smoke checks, monitoring and rollback. Each stage names its commands, the evidence level it produces and who must act.
> STATUS: MAINTAINED. Stages 1 and 2 were executed on 2026-12-05 (results in verification-register.md). Stages 3 to 9 are prepared, not executed: nothing is deployed, no provider has been called. The owner controls deployment, provider activation and live transactions.
> OWNER: The owner (stages 5, 7, 8, 9); Operator (stages 1 to 4, 6)
> DEPS: phases.md, acceptance-gates.md, contracts.md, verification-register.md, ../systems/payment.md, ../systems/auth.md, ../DATABASE_SCHEMA.md
> GREP: runbook, setup, staging, production, go no-go, rollback, smoke, monitoring, migrations, object storage, jobs runner, receipts, Clerk, launch flags

## Evidence produced per stage
| Stage | Phase | Evidence level | Executed? |
|---|---|---|---|
| 1 Clean setup | A | CODE | yes, 2026-12-05 |
| 2 Fixture and database verification | A | FIXTURE | **backend baseline closed (A.5)** on tree `50f4bd7` (commit `51706b3`, sixth session): clean install, `app`, `database`, `rust` unfiltered (22 of 22 steps) all PASS on one machine (`verification-register.md` §2); all four own-fixture flows `FX-01`–`FX-04` recorded (A.8, fifth & eighth sessions; English-locale checkout stays open under B.8); job `product-gates` remains red on page-weight checks (step A.7, frontend track) |
| 3 Category enforcement, occasion registry and leak fixes | B | FIXTURE | no |
| 4 Staged engine rollout | C | STAGING | no |
| 5 Mayar QRIS sandbox and reconciliation | D | SANDBOX | no (needs Q-O14) |
| 6 Niche profiles and frontend contracts | E | FIXTURE | no |
| 7 Staging acceptance | F | STAGING | no |
| 8 Go or no-go | F | PRODUCTION | no |
| 9 Smoke, monitoring, rollback | F | PRODUCTION | no |

## 1. Clean setup
```bash
git clone https://github.com/faznode/invitesion.git && cd invitesion && git checkout develop
corepack enable                      # Node 24; pnpm 10.34.3, pinned by packageManager (step A.2)
CI=true pnpm install --frozen-lockfile
cp .env.example .env.local           # fill only what the stage in hand needs; never commit it
pnpm dev                             # fixture mode: in-memory database, fictional data, no account needed
```
**Expected:** install exit 0; the preview answers 200 on `/`, `/templates`, `/pricing`, `/rsvp`. **If the install exits 1 with `ERR_PNPM_IGNORED_BUILDS`:** the machine ignored the pin and runs pnpm 12; run `corepack enable` so the pinned 10.34.3 is used. Verified 2026-12-05 on tree `18b53af`: exit 0 in 10 s.

## 2. Fixture and database verification
```bash
pnpm typecheck && pnpm test                         # 947 tests, 0 failing
bash scripts/dev/local-stack.sh pg   # Postgres 16 on 127.0.0.1:5433
bash scripts/ci/local.sh database                   # migrations from empty, drift, seeds, every database-backed check
bash scripts/ci/local.sh app                        # typecheck, unit, harness manifests, production build
bash scripts/ci/local.sh rust                       # needs rustup (step A.4). One job per call: the script reads its first argument only
bash scripts/ci/local.sh product-gates              # needs the browser tools (step A.4)
git rev-parse 'HEAD^{tree}'                         # record it beside the results (step A.5)
```
**Rules:** never run `pnpm build` in the project folder while the preview runs (the sandbox runs out of memory and the two fight over `.next`); the jobs build in a disposable copy. **Migrations:** drizzle-kit is the only owner; 32 migrations apply from empty; a schema change without its generated migration fails the drift step.

## 3. Category enforcement, occasion registry and leak fixes (Phase B)
Build B.11 first, then B.12, then B.6, then the rest in the order `phases.md` gives (D-093). Before leaving the stage: a creation for each of the four excluded categories is refused through both writers and none of their pages answers (ADR-O22); the active period's vectors pass in both suites (B.13); the leak sweep is 0 in every class; `robots.txt` and the sitemap exist and list no excluded, guest, dashboard, API or administrator path; a production configuration without object storage refuses to start.

## 4. Staged engine rollout by domain (Phase C) — OWNER: where it runs (Q-O15), the order (Q-O17)
| Order | Action | Check before moving on | Back out |
|---|---|---|---|
| C0 | Deploy `invitesion-api` and `invitesion-jobs` privately beside the database on staging; set the service secret and the owner-token settings; schedule the runner | `/v1/health/ready` 200; one image gets variants; one manual-acquirer order gets a receipt | remove the deployment |
| C1 → C4 | Per domain: set `BACKEND_<DOMAIN>=rust` on staging, run the domain's `scripts/verify-*-api.ts` and the acceptance flows, make `rust` the default, make production refuse `next` | the four gate points recorded | flag back to `next` until production refuses it; afterwards redeploy the previous release |

**Object storage:** `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` are required together (a partial set is refused today; a missing set falls back to local disk until B.7). Confirm the bucket has no public reads before the children's-photo migration (LK-15). **Jobs runner:** receipts, image variants and purges exist only while it runs; it is scheduled nowhere today (LK-22).

## 5. Mayar QRIS sandbox and reconciliation (Phase D) — PROVIDER: sandbox account and keys (Q-O14)
1. Owner creates the sandbox account and hands the keys over outside the repository.
2. Build M1 to M12 in the order `phases.md` gives; answer every item of its "Needs sandbox confirmation" list (M12). Run every scenario of `reference/10-data-privacy-security-payments.md` §4 in the sandbox and record each with its date.
3. Prove the three things a public page cannot: a return from the hosted page marks nothing paid; a forged notification settles nothing; a late payment for a closed order is listed, not lost.
4. Run reconciliation for the test period: zero unexplained differences.
5. Keep `QRIS_ACQUIRER=manual` working: it is the rollback.

Undocumented provider behaviour is verified here, in the sandbox, never assumed from the public pages.

## 6. Niche profiles and frontend contracts (Phase E)
Build E.1 to E.7 behind `FLAG_OCCASION_PROFILES`. The owner's separate frontend and theme work builds against `contracts.md` §5 and §10 and against `design-system.md`, and needs nothing from this stage except the registry's fields. The current templates and examples are mocks (ADR-O23); they are replaced in the order `contracts.md` §10.1 gives, so no fixture or check breaks.

## 7. Staging acceptance (Phase F.1 to F.8, F.13 to F.15) — OWNER: real accounts, legal texts
- **Real Clerk acceptance:** every signed-in flow with real accounts on staging, on the engine's writers: sign-up, create, edit, publish, pay, invite, reply, check in, team access, administrator console. No signed-in flow has ever run against a real account (DA-01).
- **Flag matrix:** a launch value for each of the 30 flags in `lib/flags.ts`, applied on staging first.
- **Content-security policy:** report-only until a clean period, then `CSP_ENFORCE`.
- **Rehearsals:** the migration on a copy of the target database; each alert fired once in a drill.
- **Legal texts** present for every feature that needs one, or that feature off.
- **Backup and restore (F.13):** a backup of staging restored into an empty database, the smoke list run on it, both durations written down. No step of this guide had one before 2026-12-05.
- **Existing data and the active period (F.14):** a snapshot with published invitations (one a day before its last active day, one past it), a stored invitation of an excluded category if staging has one, versions saved before the design lock and older gift settings is migrated and walked under each engine writer; every issued link answers as before, and the invitation past its last active day is read-only for guests (`contracts.md` §11).
- **Scheduled jobs (F.15):** receipts, image variants, purges, the expiry sweep and the reconciliation each seen once on schedule; the oldest-job alert fired once.
- **Page weight (A.7):** job `product-gates` green on the release tree.

## 8. Production go or no-go — OWNER decides
Go only when every line is true:
- [ ] the unit suite and every release job are green **on the release tree**, its id recorded
- [ ] no P1 row is open in `leak-register.md`
- [ ] production refuses the TypeScript writers for the cut-over domains
- [ ] Mayar's production key, webhook address and QRIS channel are confirmed by the owner
- [ ] object storage is configured and private
- [ ] the jobs runner is scheduled and a receipt was issued on staging
- [ ] the flag matrix is applied
- [ ] the administrator's runbook was read by whoever operates launch day
- [ ] a rollback owner is named and reachable
- [ ] no P1 row is open in `audit-register.md`
- [ ] a backup was restored on staging, and one is taken right before the production migration (F.13)
- [ ] issued links of the staging snapshot still work, an invitation past its last active day is read-only for guests, and a stored invitation of an excluded category still opens (F.14)
- [ ] a creation request for each excluded category is refused by the production writer, and none of their pages answers (B.11, B.12)
- [ ] every scheduled job and the oldest-job alert were seen once on staging (F.15)
- [ ] job `product-gates` is green on the release tree (A.7)

**Deploy note:** the `vercel-build` script runs `pnpm db:migrate` and the template seed before `next build` when `VERCEL_ENV=production`. A production deploy therefore migrates the production database. Migrations must be additive, and rehearsed in stage 7.

## 9. Smoke checks, monitoring, rollback
**Smoke, right after deploy (owner or named operator; strict order `F.10 → F.11 → F.9 → F.12`):**
1. **F.11 (deploy + pre-payment smoke):** deploy the release tree, then verify home, catalog, pricing, `robots.txt` and `/sitemap.xml` answer 200; verify no excluded category appears on any public page and a creation request for each excluded category is refused; sign in with a real account and create a draft.
2. **F.9 (live Mayar QRIS payment + post-payment smoke, on the release F.11 deployed):** publish that draft with one real small Mayar QRIS payment; confirm verified settlement, receipt issuance, reconciliation match, and one refund check in Mayar's dashboard; then open the live invitation as a guest, submit a reply, confirm the reply shows on the roster, and check the guest in.
3. **F.12 (first-day watch & reconciliation):** monitor engine health/readiness, job queue depth and oldest job age, webhook failures, settlements versus Mayar's paid list, CSP reports, and guest-write error rate; run end-of-day reconciliation with zero unexplained differences.
**Rollback, in order of reach:** a feature flag off → `QRIS_ACQUIRER=manual` → redeploy the previous release. A migration is never rolled back by hand in production; it is additive so the previous release still runs on it.
**Rollback triggers (any one):** a smoke line fails; a settlement is recorded without a verified transaction; the oldest waiting job is older than its threshold for two checks in a row; guest writes fail above the agreed rate; an excluded category appears on a public page or can be created.
**Forward recovery, when the previous release cannot run:** restore the backup of F.13 into a new database and point the previous release at it; payments made in between are found by the reconciliation against Mayar's paid list (M6) and settled once.
**Evidence that the backend is live:** the release tree's id; the smoke list with times; one real payment with its receipt and its reconciliation line (F.9); `/v1/health/ready` answering 200; a first-day reconciliation with no unexplained difference (F.12). All written into `verification-register.md` at PRODUCTION level.

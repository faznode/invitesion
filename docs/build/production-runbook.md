<!-- SUMMARY (first 7 lines — greppable) -->
# production-runbook.md — one executable path from a clean machine to production
> WHAT: Nine stages in order: clean setup, fixture and database verification, registry and leak fixes, staged engine rollout, Mayar sandbox and reconciliation, niche profiles and frontend contracts, staging acceptance, go or no-go, then smoke checks, monitoring and rollback. Each stage names its commands, the evidence level it produces and who must act.
> STATUS: MAINTAINED. Session 77: §7 three-runtime venue clock preflight, local evidence only. Session 76: disclosure, F.2, venue and operator review criteria, not execution. Session 75: explicit outer pipes on every decision row. Session 74: unique decision IDs, explicit status cells and compiled literal checks. Session 73: require a visible flag matrix and retain the client inspection count in the production build step. Session 72: require owner-table decisions, validate paired client catalog records during the production build. Session 71: review controls AR-110–112. Session 69: B.17 closed with exact evidence (ADR-O47). Release decisions, staging and provider acceptance remain open. Local proof only. No release approval, provider run or deployment.
> OWNER: The owner (stages 5, 7, 8, 9); Operator (stages 1 to 4, 6)
> DEPS: phases.md, acceptance-gates.md, contracts.md, verification-register.md, ../systems/payment.md, ../systems/auth.md, ../DATABASE_SCHEMA.md
> GREP: runbook, setup, staging, production, go no-go, rollback, smoke, monitoring, migrations, object storage, jobs runner, receipts, Clerk, launch flags

## Evidence produced per stage
| Stage | Phase | Evidence level | Executed? |
|---|---|---|---|
| 1 Clean setup | A | CODE | yes, 2026-12-05 |
| 2 Fixture and database verification | A | FIXTURE | A.5 proven on `50f4bd7`; A.7 passed on `5a838fb`, the expanded 19 steps on `ddeb53b` and again on `7276835` after the gallery checker fix. A.8 recorded. Repeat the release jobs together on the actual release tree. |
| 3 Category enforcement, occasion registry and leak fixes | B | FIXTURE | Local implementation checked, including B.8 (country, not language). B.17 closed under Q-O30 / ADR-O47: 133 exact retained lines, 35 files, zero flagged paths. New writing must be English. |
| 4 Staged engine rollout | C | STAGING | no |
| 5 Mayar QRIS sandbox and reconciliation | D | SANDBOX | no (needs Q-O14) |
| 6 Niche profiles and frontend contracts | E | FIXTURE | E.1–6 locally checked. E.7 still needs real staging sign-up and activation decisions. |
| 7 Staging acceptance | F (F.1–F.8, F.13–F.15) | STAGING (release-candidate config) | no |
| 8 Go or no-go (F.10) | F (F.10) | STAGING (release-candidate config) + SANDBOX + FIXTURE | no (decision gate before production deploy) |
| 9 Deploy, repeated production checks, live Mayar payment, monitoring, rollback | F (F.11 → F.9 → F.12) | PRODUCTION | no |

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
**Decision evidence (F.5).** Keep the launch matrix and owner register in plain Markdown: exact headings, unindented tables, no HTML wrappers, block comments or fenced examples. The file summary may be a single standalone comment. Use ordinary, unescaped cell separators. Include both outer pipes on every row, even when the Markdown renderer would supply them. The owner table has three cells per row. End it with a blank line or a heading, not a note in the first column. Keep IDs unique across plain and bold entries. Only bold owner IDs with explicit bindings in the status cell can approve a flag. Do not change a pending decision to make a check pass.

**Build evidence (ADR-O49).** Keep the original application log, including the single nonzero client script count within the production build step. A result pasted into another step is not build evidence. When the script check fails, trace the compiled file back to its import or serialized data. Parentheses and character escapes do not make private references public.

Session 72: the `app` build step also checks the emitted client scripts. If that check reports a private catalog record, inspect runtime imports, including modules that export design tokens. Removing fields from page props does not stop a shared module from pulling an entire catalog into the browser. This check does not replace the discovery sweep or a browser review.

Session 71: keep test names unique. Both clock logs must list each passing test once in the same order. The local recovery fixture must show an enabled confirmation button and a separate writable wish with an enabled submit. This checks markup, not actual writes. Keep approvals in the single uninterrupted table immediately below the owner heading in `decisions.md` §2. A blank line ends that table; proposals and copies elsewhere cannot approve flags. Use plain rows, without multiline comments, code fences or indented approvals.

For a recorded run, set `CI_TREE` to the full result of `git rev-parse 'HEAD^{tree}'`. The four product jobs then copy that committed tree, not uncommitted work, and record its ID. Use `CI_WITHOUT_RESEARCH=1` for the archive-free product checks (A.6). Keep each job log before another invocation overwrites it. Only an unfiltered PASS with exit 0 and the expected steps counts. REFUSED, RETIRED, PARTIAL, a missing final line and a different input tree are not evidence. The research job always checks the working directory. Use the default scratch database `invitesion_ci` or a dedicated `CI_DB` starting with `invitesion_ci_` (lowercase letters, digits and underscores). Its contents are replaced on each run. Never point it at an application database.
```bash
pnpm typecheck && pnpm test                         # record actual totals and require zero failures
bash scripts/dev/local-stack.sh pg   # Postgres 16 on 127.0.0.1:5433
bash scripts/ci/local.sh database                   # migrations from empty, drift, seeds, every database-backed check
bash scripts/ci/local.sh app                        # typecheck, unit, harness manifests, production build
bash scripts/ci/local.sh rust                       # needs rustup (step A.4). One job per call: the script reads its first argument only
bash scripts/ci/local.sh product-gates              # needs the browser tools (step A.4)
git rev-parse 'HEAD^{tree}'                         # record it beside the results (step A.5)
```
Retain the job logs and the browser version outside the project. Before F.10, compare the four archive-free logs, in order, with the selected **tree** (not a commit): `pnpm exec tsx scripts/ci/verify-receipts.ts TREE APP_LOG DATABASE_LOG RUST_LOG PRODUCT_GATES_LOG`. It reads the declared steps from that Git tree, checks their names and order, requires a complete suite inside each of the two app test steps with matching totals and identical ordered successful test names (durations may differ), the Rust archive-omission notice when declared, and one final PASS and exit 0 per job. This catches inconsistent records; it is not signature verification and does not confer approval. Before handoff, `node scripts/dev/check-handoff.mjs` checks the ignore rules, committed paths, index and non-ignored untracked paths independently of the optional research archive. Keep runtime environment files outside the project. This is a path check, not a check of file contents or history. Follow LK-41 as well.

### Local recovery exercise, not staging acceptance

`pnpm exec tsx scripts/verify-existing-data.ts --local-fixtures` requires local Git history including `097aa89`, the installed project, tar and PostgreSQL 16 tools. It works on two newly created databases from `template0` on the sandbox server at `127.0.0.1:5433`, not the process database. It takes no connection string or input dump. The tool uses the audited migrations through 0031, the catalog seed and synthetic old rows. A custom-format dump and a tar of public and protected upload samples stay in memory. The test checks both recovered stores, migrates the copy with drizzle-kit, compares all old application columns and sequence states, checks the new nulls, repeats the migration and runs payment and view checks. The test deliberately stops when the migration range changes. It removes its disposable databases and scratch directory on exit.

For the HTTP walk, after `product-gates` has stopped, use its disposable copy with the measurement build still present. From the source checkout, set `SOURCE=$PWD`, then from that copy run `pnpm exec tsx "$SOURCE/scripts/verify-existing-data.ts" --local-fixtures --http`. Use the same application revision for both. This checks the loopback public routes with profiles on, then off. It requires the event, distinct enabled RSVP and wish controls tied to the requested invitation and guest, no personal controls on the general link, and the expired notice without forms. It checks the file bytes on the served public media routes. Both the initial restore and migration must preserve the entire public and protected file inventory. No form is submitted. It is **not** a previous-release rollback, off-host backup, account or provider test. The measurement build omits the proxy. Never use it for protected-route or launch sign-off. The actual staging requirements remain in §7.

**Rules:** never run `pnpm build` in the project folder while the preview runs (the sandbox runs out of memory and the two fight over `.next`); the jobs build in a disposable copy. **Migrations:** drizzle-kit is the only owner; all committed migrations must apply from empty; a schema change without its generated migration fails the drift step.

## 3. Category enforcement, occasion registry and leak fixes (Phase B)
Build B.11 first, then B.12, then B.6, then the rest in the order `phases.md` gives (D-093). Before leaving the stage: a creation for each of the four excluded categories is refused through both writers and none of their pages answers (ADR-O22); the active period's vectors pass in both suites (B.13); the leak sweep is 0 in every class; `robots.txt` and the sitemap exist and list no excluded, guest, dashboard, API or administrator path; a production configuration without explicit persistent storage refuses to start.

## 4. Staged engine rollout by domain (Phase C) — OWNER: where it runs (Q-O15), the order (Q-O17)
| Order | Action | Check before moving on | Back out |
|---|---|---|---|
| C0 | Deploy `invitesion-api` and `invitesion-jobs` privately beside the database on staging; set the service secret and the owner-token settings; schedule the runner. **On one server (ADR-O28): the files and their order are `../../deploy/README.md`; check both settings files with `scripts/deploy/preflight.ts` before anything starts, and again before every restart of a cutover (`phase-c-readiness.md`). Prepared, never run** | `/v1/health/ready` 200; one image gets variants; one manual-acquirer order gets a receipt | remove the deployment |
| C1 → C4 | Per domain: set `BACKEND_<DOMAIN>=rust` on staging, run the domain's `scripts/verify-*-api.ts` and the acceptance flows, make `rust` the default, make production refuse `next` | the four gate points recorded | flag back to `next` until production refuses it; afterwards redeploy the previous release |

**Protected uploads (ADR-O29).** The owner chose a single Linux server with a persistent disk. Check the mounted `UPLOAD_ROOT` and explicit `STORAGE_LOCAL_DISK_IN_PRODUCTION=1` against `lib/storage/config.ts` and `../../deploy/README.md`. The web service and jobs runner must use the same persistent store outside every public document root. Never use this setting on an ephemeral or hosted runtime. Without explicit configuration a production process refuses to start (B.7). If a bucket is chosen instead, all four S3 settings are required together; a partial set is refused.

Before the photo migration (LK-15), establish that neither the origin nor the CDN serves protected files directly. Verify anonymous refusal, private authorized responses and no shared caching; keep source bytes through sign-off. The synthetic checks `scripts/verify-child-photo-migration.ts` and `scripts/verify-child-photo-access.ts` create and delete test data: use disposable environments only, **never production**. They do not supply real owner or staging evidence. The cutover record must include the actual storage driver and a per-environment byte comparison.

**Jobs runner:** receipts, image variants and purges exist only while it runs; the kit has not been deployed (LK-22).

## 5. Mayar QRIS sandbox and reconciliation (Phase D) — PROVIDER: sandbox account and keys (Q-O14)
1. Owner creates the sandbox account and hands the keys over outside the repository.
2. Build M1 to M12 in the order `phases.md` gives; answer every item of its "Needs sandbox confirmation" list (M12). Run every scenario of `reference/10-data-privacy-security-payments.md` §4 in the sandbox and record each with its date.
3. Prove the three things a public page cannot: a return from the hosted page marks nothing paid; a forged notification settles nothing; a late payment for a closed order is listed, not lost.
4. Run reconciliation for the test period: zero unexplained differences.
5. Keep `QRIS_ACQUIRER=manual` working: it is the rollback.

Undocumented provider behaviour is verified here, in the sandbox, never assumed from the public pages.

## 6. Niche profiles and frontend contracts (Phase E)
Check the profile behavior and rollback with `FLAG_OCCASION_PROFILES`. E.7 also needs `FLAG_CREATION_WIZARD` and a real account on staging to prove sign-up preserves the typed draft. Record launch values separately under F.5. The owner's design work follows `contracts.md` §5 and §10 and `design-system.md`. The current templates and examples are mocks (ADR-O23); they are replaced in the order `contracts.md` §10.1 gives, so no fixture or check breaks.

## 7. Staging acceptance (Phase F.1 to F.8, F.13 to F.15) — OWNER: real accounts, legal texts
- **Real Clerk acceptance:** every signed-in flow with real accounts on staging, on the engine's writers: sign-up, create, edit, publish, pay, invite, reply, check in, team access, administrator console. No signed-in flow has ever run against a real account (DA-01).
- **F.5 flag matrix:** record the owner's decisions in `decisions.md` and the [32-row matrix](../PROJECT_OVERVIEW.md#launch-flag-matrix-f5) before applying them on staging. The default is not consent. When the owner decides, put only bindings in the status cell, one per approved flag, separated by semicolons, for example F.5: `FLAG_CARD_RAIL=off`. Keep all explanatory prose in the decision cell. Remove superseded bindings and keep the original decision history. Update the corresponding sheet row and the reviewed expectations in `tests/f5-launch-flags.test.ts`. The checker requires the flag, value and owner decision ID to agree and rejects duplicate bindings. A human must still confirm the decision and scope. Run `pnpm exec tsx scripts/verify-launch-flags.ts` from the release checkout with the exact environment of the web process on staging and again before production traffic. It reads the inherited environment, not deployment files. Any pending row, mismatch, missing flag, invalid override or unrecognized flag blocks sign-off. Use the deployment preflight to compare `FLAG_OCCASION_PROFILES` in the web and engine files before C4. Verify both running processes separately. A match is not legal, identity or provider acceptance.
- **Content-security policy:** report-only until a clean period, then `CSP_ENFORCE`.
- **Rehearsals:** the migration on a copy of the target database; each alert fired once in a drill.
- **Legal texts** present for every feature that needs one, or that feature off.
- **Backup and restore (F.13):** take a consistent staging database and upload snapshot, with an off-host copy. Restore into an empty database and separate upload root. Compare schema, ordered row digests, sequence states and media digests, then run the smoke list on that isolated stack. Record timings, location and custodian without publishing the data. A database-only comparison is not a complete restore. Repeat the backup before the production migration.
- **Existing data and the active period (F.14):** a snapshot with published invitations (one a day before its last active day, one past it), a stored invitation of an excluded category if staging has one, versions saved before the design lock and older gift settings is migrated and walked under each engine writer; every issued link answers as before, and the invitation past its last active day is read-only for guests (`contracts.md` §11).
- **Scheduled jobs (F.15):** receipts, image variants, purges, the expiry sweep and the reconciliation each seen once on schedule; the oldest-job alert fired once.
- **Page weight (A.7):** job `product-gates` green on the release tree.

### Acceptance worksheet for stage 7

Use the [cross-screen paths](coverage.md#acceptance-paths-that-must-span-screens) and [settings groups](coverage.md#proposed-acceptance-order-for-the-30-pending-settings). A test recommendation is not a flag decision. For each case record the exact tree, configuration revision, environment, date, responsible role, expected result, actual result, pass/fail, restricted evidence location and exception owner. Leave a missing result pending. Keep raw materials outside the repository.

**F.1: disclosures to prepare with counsel.** The following are requirements for review, not approved legal copy. Record audience, jurisdiction, version, owner and approval date. If the feature cannot be disabled and its required disclosure is missing, block release. Do not infer lawful consent from a checkbox, use of a link or a configuration default.

| Audience and point of decision | Required content and verification |
|---|---|
| Host before importing guests or publishing | Identify the data entered, purpose, authorized recipients, guest contact permission, what counts as an open, access to lists and exports, retention and contact route. Test the first-run and returning paths. |
| Guest on general and personal invitation links | Explain which open and response facts hosts can see. Check the timing of collection relative to notice and any required consent, including on direct links and after a passcode gate. Opening an invitation is not consent to marketing. |
| Registration applicant and RSVP respondent | Identify the organizer, question purpose, optional fields, who receives answers, waiting-list behavior and how to correct a reply. Test withdrawal and closed states without exposing another guest. |
| Guest photographer and host moderator | Explain permission for subjects, minors, visibility before and after moderation, cloud and local copies, deletion limits and support. Verify no unapproved material appears publicly. |
| Buyer before creating an order | Identify the processor, the email transfer, purpose, destination, one-time terms, currency, receipt, support and applicable refund process. Align text with actual enabled channels. |
| Host at expiry or deletion | Resolve Q-O22. Distinguish active period, read-only access, export and restore windows, backup, purge and required financial retention. Do not promise a duration not yet approved. |

Require positive and disabled-state tests for each approved feature and notice pair. Review the [F.2 inventory instructions](../systems/guest-management.md#international-scheduling-and-privacy-inventory-sessions-7677) before handling legacy records. Require the operator to walk [F.7](../systems/payment.md#f7-operator-rehearsal) after M7. Neither a checklist nor a local fixture is acceptance.

**International schedule acceptance:** record browser, runtime and host zone database versions. Compare wall times and UTC instants between the wizard, restored draft, guest page, calendar and daily reports. Include the same local hour repeated twice, a skipped hour, a fractional offset, midnight, the date line and current local rules for the markets offered. Local results differed between the web and database runtimes for six locations. Insights uses the web clock for day grouping, but version alignment and independent real-calendar checks still matter. Resolve material discrepancies before promising service in an affected market.

**Reproducible clock check (session 77).** On an authorized isolated machine, use `pnpm exec tsx scripts/dev/check-venue-clocks.ts 2027` with the intended year, an installed Chrome (`CHROME_PATH` or the harness setup) and a preconfigured read-only `psql` connection. For the local fixture only, set `PGHOST=127.0.0.1 PGPORT=5433 PGDATABASE=postgres PGUSER=postgres` for the command. Do not include credentials in arguments. The browser runs an in-memory page; PostgreSQL runs only a read-only calculation with no application tables. The report compares minutes east of UTC at 12:00 UTC on each month's 16th, in trial order. Exit 0: sampled agreement only. Exit 1: discrepancies, recorded by zone and month. Exit 2: incomplete, not a pass. Keep the runtime and browser versions with the report. Refresh the zone rules and repeat on the proposed stack before relying on it. Test transition days and devices separately; matching samples do not prove current local law or calendar delivery. See [measured differences](../worklog/2026-12-12-session-77-venue-review.md#clock-preflight).

**F.6 and F.8 rehearsal:** compare stored-only, relational-only and mixed seating fixtures before and after the planned retirement. Counts, seat assignment and export must match without duplicate tables. Do not remove the import before F.3 or alter real seating to make the check pass. Record migration start/end, release and previous-release smoke on the same migrated copy, restore durations and alert delivery with the agreed thresholds. Missing rollback proof means no-go.

## 8. Production go or no-go (F.10) — OWNER decides (STAGING release-candidate proof)
Go only when every line below is proven **before production deployment**, using **staging configured with the release-candidate (production-equivalent) configuration** on the exact release tree (`git rev-parse 'HEAD^{tree}'`), plus FIXTURE and Mayar SANDBOX evidence (`D-098`):
- [ ] the unit suite and every release job (`app`, `database`, `rust`, `product-gates` A.7) are green **on the release tree**, its tree id and browser build recorded (FIXTURE)
- [ ] no P1 row is open in `leak-register.md` or `audit-register.md`
- [ ] staging with the release-candidate configuration (`NODE_ENV=production` equivalent, C7) refuses `BACKEND_<DOMAIN>=next` for all cut-over domains and serves live traffic through the Rust engine writers
- [ ] staging with the release-candidate configuration has private upload storage verified (§4, B.7 and LK-15), the approved flag matrix applied and checked (F.5), and legal texts live for every flagged feature that requires one (F.1)
- [ ] the jobs runner is scheduled on staging, a staging receipt was issued, and every scheduled job plus the oldest-job alert were seen once (C0, F.15)
- [ ] real-account Clerk acceptance passed on staging RC across all signed-in flows (F.4)
- [ ] Mayar sandbox acceptance is complete (Phase D / M1–M12), and Mayar's production key, webhook address, and QRIS-only channel are confirmed ready by the owner (Q-O14, Q-O20)
- [ ] a staging backup was restored into an empty database with smoke green (F.13), and a production backup procedure is queued to run immediately before the production migration
- [ ] existing-data snapshot walk passed on staging RC: issued links still work, an invitation past its 12-month active period is read-only for guests, and a stored invitation of an excluded category still opens on its guest link (F.14)
- [ ] on staging RC, a creation request for each of the four excluded categories is refused (`category-excluded`) by the Rust writer and none of their 15 pages answers (B.11, B.12)
- [ ] the administrator's runbook (F.7) was read by whoever operates launch day, and a named rollback owner is reachable

**Deploy note:** the `vercel-build` script runs `pnpm db:migrate` and the template seed before `next build` when `VERCEL_ENV=production`. A production deploy therefore migrates the production database. Migrations must be additive, rehearsed in stage 7 (F.8), and preceded by a fresh production backup (F.13).

## 9. Production deploy, repeated release checks, live Mayar payment, monitoring, rollback
**Strict post-go-decision rollout order (`F.10 → F.11 → F.9 → F.12`, owner or named operator; PRODUCTION evidence):**
1. **F.11 (production deploy + repeat release checks / pre-payment smoke):** take the pre-migration production backup (F.13), deploy the exact release tree approved in F.10, and **immediately repeat the release checks on production** before any live payment runs:
   - public routes (`/`, `/templates`, `/pricing`), `robots.txt` and `/sitemap.xml` answer 200;
   - zero excluded categories appear on any public page, their 15 legacy addresses answer 404, and a creation request for each of the four excluded categories is refused by the production writer;
   - `/v1/health/ready` answers 200, production runs on the Rust engine writers (refusing `BACKEND_<DOMAIN>=next`), upload storage is private, and the scheduled jobs runner is healthy;
   - sign in with a real Clerk account and create a fictional draft successfully.
   Record every repeated production check with timestamp and tree id in `verification-register.md` at **PRODUCTION** level. Any failed check triggers the rollback order before F.9 runs.
2. **F.9 (live Mayar QRIS payment + post-payment guest smoke, on the production release F.11 deployed):** publish that draft with one real small Mayar QRIS payment by the owner; confirm server-verified settlement, receipt issuance by the scheduled jobs runner, reconciliation line match against Mayar's paid list, and one refund check in Mayar's dashboard; then open the live invitation as a guest, submit an RSVP reply, confirm the reply shows on the host roster and insights page, and check the guest in. Record at **PRODUCTION** level.
3. **F.12 (first-day watch & reconciliation):** monitor engine health/readiness, job queue depth and oldest job age, webhook failures, settlements versus Mayar's paid list, CSP reports, and guest-write error rate; run end-of-day reconciliation with zero unexplained differences.
**Rollback, in order of reach:** a feature flag off → `QRIS_ACQUIRER=manual` → redeploy the previous release. A migration is never rolled back by hand in production; it is additive so the previous release still runs on it.
**Rollback triggers (any one):** a repeated production check or smoke line fails; a settlement is recorded without a verified transaction; the oldest waiting job is older than its threshold for two checks in a row; guest writes fail above the agreed rate; an excluded category appears on a public page or can be created.
**Forward recovery, when the previous release cannot run:** restore the pre-migration backup of F.13 into a new database and point the previous release at it; payments made in between are found by the reconciliation against Mayar's paid list (M6) and settled once.
**Evidence that production is live:** the release tree's id; the repeated production release checks & pre-payment smoke with times (F.11); one real Mayar QRIS payment with its receipt, reconciliation line, refund check, and post-payment guest smoke (F.9); `/v1/health/ready` answering 200; a first-day reconciliation with no unexplained difference (F.12). All written into `verification-register.md` at PRODUCTION level.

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
| Checkpoint | commit `097aa89e66553bff08d6e8c8b3b92070f451ea59`, tree `18b53af0ea3c67455ce01ef7e456be928fa352f6`: remote head and local base agree (fourth session, 2026-12-05). It contains the audit export `1e7db07`. Against the earlier base `7f7dbec` (tree `70bddf6`) it changes 68 files and nothing under `app/`, `lib/`, `components/`, `services/`, `contracts/`, `templates/`, `proxy.ts` or `next.config.ts` |
| Fourth session (2026-12-05) | The sandbox was again the platform's stock scaffold with no repository. The checkout was restored at the workspace root from `origin/develop` (157 commits), the ten untracked scaffold leftovers were removed after a byte comparison with a backup, and the status was clean on `097aa89` before any edit. This session changed documents only |
| Workspace | The sandbox had been reset to the platform's stock scaffold with no repository. The checkout was restored at the workspace root from `develop`, with the real history (153 commits) and `origin` as its remote. No Invitesion change had survived the reset; the scaffold's files were backed up, then removed |
| Recovery (second session, 2026-12-05) | The platform had replaced `.git` at the workspace root with its own repository: one commit, branch `master`, no remote. The seven local commits no longer existed as objects, and no bundle or patch had been written. Their content was intact in the working files except for two files the platform had touched (`.gitignore` overwritten, its scaffold's `pnpm-workspace.yaml` put back). Proof: with those two restored the files hash to tree `b3dc47485e101b6c00fdea02a0a2b46526b0ecc8`, the recorded checkpoint; without the last worklog line they hash to `519fc666adfd6445b249eb832cc60fede14873a5`, the tree of the commit before it; the difference to `7f7dbec` is the recorded 48 files, 8,086 insertions, 167 deletions. `develop` was rebuilt on `7f7dbec` as two commits carrying those two trees. The original commit ids (`91a15ee` to `158f70c`) are gone for good (D-086) |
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

The table above is the first session: its results span the checkpoint tree and the working tree.

### Second session of 2026-12-05: every job in one copy without `invitation-research/`, tree `4d4bc2f` (commit `d52e2d9`)
The copy was made by `CI_WITHOUT_RESEARCH=1 bash scripts/ci/local.sh <job>` in a new folder with no `node_modules`. The jobs ran one after another with the dev server stopped (the sandbox has 4 GB). Commits after `d52e2d9` add documentation, the evidence export and two copied tools; no job reads them.

| Check | Result | Evidence |
|---|---|---|
| Clean `CI=true pnpm install --frozen-lockfile` | **exit 0**, pnpm 10.34.3, 10 s; postinstall ran for `@tailwindcss/oxide` and for `esbuild` 0.18.20, 0.25.4 and 0.28.1; no ignored-script warning | `ci-install.log` |
| Job `app` | **PASS**, 224 s: typecheck ok (37 s) · unit tests **947 of 947** (94 s) · family manifests ok · catalog manifests ok · **production build with proxy ok** (79 s) | `ci-app.log` |
| `node scripts/check-docs-links.mjs` inside the copy | **exit 0**: 0 unresolved; 35 archive citations counted, none required | chain log |
| Job `database` | **PASS**, 35 s, 15 steps, the demo seed from `scripts/seed-local-demo.ts` included | `ci-database.log` |
| Job `rust`: toolchain, format, lints | **ok**: Rust 1.100.1 (`Cargo.toml` asks for 1.99); `cargo fmt --check`; `cargo clippy --all-targets -- -D warnings` on the committed query metadata (103 s) | `ci-rust.log` |
| Job `rust`: the engine's suite | **146 of 146**, 99 s (`cargo test --locked`, committed query metadata, database migrated by drizzle-kit) | `ci-rust.log` |
| Job `rust`: contract artifacts (`openapi.json`, `schema.d.ts`, `.sqlx`) | **ok**, 35 s | `ci-rust.log` |
| Job `rust`: API binary and the end-to-end steps through both writers | **FAIL, 281 s.** Passed: API binary, views, RSVP, wishes, roster, guest passes, team access, workspaces. **Failed: `content end to end`**, 81 assertions pass and 23 fail: the same 11 through each writer plus the parity check (AUD-25). Did not run because the job stops there: creation, replay isolation, jobs binary, retention, payment, receipts, coupons | `ci-rust.log` |
| Job `product-gates` | **FAIL, at `product bytes: wedding`.** Passed before it: migrate, the seeds, the generated fixtures, the measurement build (57 s), serve, a real 404 for wrong links (B-011), gift privacy on the served build (B-026). The byte gate measures the shell at 899.5 KiB decoded against a budget of 640 (scripts 524.2, stylesheets 310.1, fonts 65.2); the page total of every family is 952 to 981 KiB against 720; `kartu` is also over on design bytes (81.1 against 80) and as served (327.4 against 320) (AUD-26). Did not run because the job stops there: the two other byte variants, design acceptance, cover fold, both rendered-contrast steps, cover gate and music, gallery | `ci-product-gates.log`; Chrome for Testing 159 |
| Job `research` | without the folder: reports that it retired, exit 0 (both `local.sh research` and `research.sh` in the copy). With the folder present: **PASS**, 11 s, on the working tree | `ci-research.log` |
| `pnpm typecheck` in the workspace, with the copied leak sweep | **exit 0** | run log |
| `flow-evidence.mjs --check` | **exit 0**: 20 of 20 planned flows present; the eleven earlier records still follow the rule | run log |
| `bash -n` on the six changed or moved shell scripts; `scripts/dev/local-stack.sh check`; `scripts/dev/bootstrap-sandbox.sh check` | syntax ok; both report from the new place (Postgres up on 5433; Node 24.22.2, REA 6.8.0, Lighthouse 12.8.2, Chrome for Testing 159) | run log |

**One recorded tree:** on tree `4d4bc2f` the install, job `app`, the docs link check and job `database` pass. Job `rust` passes its toolchain, format, lint, suite and contract steps and eight end-to-end steps, then **fails at `content end to end`** (AUD-25). Job `product-gates` passes nine steps, then **fails its first byte budget** (AUD-26). Phase A's gate (step A.5) is not reached: both failures have to be explained and fixed, and the seven `rust` steps and the eight gate steps behind them have to run, on one tree.

### Third session of 2026-12-05: HISTORICAL, from its transcript only
That session ended on a timeout before it recorded anything here, and its sandbox, with every log, is gone. Its transcript shows the following; none of it was repeated except where the fourth session says so.

| Check | Tree | Result as the transcript shows it |
|---|---|---|
| Job `rust`, unfiltered, after `scripts/verify-content-api.ts` was rewritten to assert the design lock of the route | `daca95c` (a local tree that was never pushed) | every step `ok`; the engine's suite 146 of 146; the content step reported LK-20 open for both writers |
| Job `product-gates` with `CI_KEEP_GOING=1` | `4ca3ac8` | all three `product bytes` steps fail: shell 899.5 KiB decoded against 640 |
| Attribution of the shell | `4ca3ac8` | the root not-found boundary carries the marketing site's shell into every guest page (192.7 KiB of styles, 59.9 KiB of scripts, about 14 KiB of markup); the root layout preloads a display font guest pages never draw (26.6 KiB) |
| Remedy measured in a scratch copy, never committed: a plain root not-found file and no preload of the display font | scratch copy of `4ca3ac8` | shell 654.6 KiB against 640; `kartu`'s page total 723.6 KiB against 720. Both changes are necessary and not sufficient |

### Fourth session of 2026-12-05: tree `18b53af` (commit `097aa89`), in a copy without `invitation-research/`
Made by `CI_WITHOUT_RESEARCH=1 bash scripts/ci/local.sh <job>`. The dev server was stopped. Node 24.16.0, pnpm 10.34.3, Postgres 16, Rust 1.100.1.

| Check | Result | Evidence |
|---|---|---|
| `CI=true pnpm install --frozen-lockfile` at the workspace root | **exit 0**, 9.9 s, pnpm 10.34.3 | install log |
| Job `database` | **PASS**: 15 of 15 steps `ok` (migrate from empty, no drift, seeds, every database-backed check) | `ci-database.log` |
| `node scripts/check-docs-links.mjs` inside the copy and in the workspace | **exit 0**: 0 unresolved. Limit: the check exempts a whole line that holds a word such as "new", so four citations of a missing file passed (AUD-30) | run log |
| Job `rust`, filtered: `CI_KEEP_GOING=1 CI_ONLY='migrate\|toolchain\|api binary\|end to end\|replay isolation\|jobs binary'` | **PARTIAL by design, all 18 steps that ran `ok`**, 155 s: migrate, toolchain, API binary, views, RSVP, wishes, roster, guest passes, team access, workspaces, **content end to end (106 of 106 checks)**, creation, host replay isolation, jobs binary, retention, payment, receipts, coupons | `ci-rust.log` |
| Job `rust`, the other half: `CI_KEEP_GOING=1 CI_ONLY='migrate\|toolchain\|fmt\|clippy\|^test \|contract'` | **PARTIAL by design, all 6 steps `ok`**, 97 s: migrate, toolchain, `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, the engine's suite **146 of 146** (79 s), the contract artifacts. Its copy held this session's uncommitted document edits; every other file equalled tree `18b53af`. The two halves together cover all 22 steps the job has without the research folder | `ci-rust.log` |
| **Job `rust`, unfiltered:** `CI_WITHOUT_RESEARCH=1 bash scripts/ci/local.sh rust` | **PASS in 135 s, 22 of 22 steps `ok`**, warm caches: format, lints, the engine's suite **146 of 146**, contract artifacts, the API binary, and all 15 end-to-end steps through both writers (RSVP 41 checks, wishes 44, roster 18, guest passes 24, content 106, creation 47, replay isolation 29, retention 66, then payment, receipts, coupons). Its copy held this session's document commits and edits; every non-document file equalled tree `18b53af` (`git diff 097aa89` over the non-document paths printed nothing) | `ci-rust.log` |
| The two report lines of the content step | `OPEN  next: LK-20 below the route, the shared write path answered "saved" to a changed locked path (theme.sectionOrder) and stored it`, and the same line for `rust` | `ci-rust.log` |
| `cargo clippy --locked --all-targets -- -D warnings` with `SQLX_OFFLINE=true`, run directly in `services/api` | **exit 0**, 91 s | pre-warm log |
| `cargo test --locked --no-run`, run directly in `services/api` | **exit 0**: every test binary builds | pre-warm log |
| Job `app` | **not run** in this session. The owner's merge check verified typecheck, 947 unit tests, both manifest checks, the production build and the docs links on `097aa89` | the session's brief |
| Job `product-gates` | **not run**: the browser tools were not rebuilt. Product code is identical to the tree the third session measured, so its three `product bytes` steps are taken as still failing | `git diff 7f7dbec 097aa89` over the product paths prints nothing |

**What this session proves and does not.** On tree `18b53af`, without the research folder: the install, job `database`, the docs link check and **job `rust`, unfiltered, 22 of 22 steps** pass. `content end to end`, which the guide recorded as failing, passes: the failure was the stale check (AUD-25). The defect behind it is real and reproduced here through both writers (LK-20, step B.6). Not proven here: job `app` on this machine (the owner's merge check verified it on this commit), and job `product-gates`. Step A.5 closes when all three backend jobs have run once on one machine and one tree.

## 3. Earlier claims, reconciled
| Id | Claim (source) | Status | Evidence |
|---|---|---|---|
| AUD-01 | The merged checkpoint is `7f7dbec`, tree `70bddf6` (brief) | **verified** | `git ls-remote`, `git rev-parse` |
| AUD-02 | The real checkout is at the workspace root and the preview serves it (ADR-O21) | **verified after recovery**; the reset had removed it | §1 |
| AUD-03 | Typecheck passes; 947 unit tests pass (worklog 2026-12-05) | **verified** | §2 |
| AUD-04 | No package-manager pin; install result depends on the pnpm version (BA-004) | **was open; closed** | `packageManager` pins pnpm 10.34.3 and `pnpm-workspace.yaml` names the two allowed build scripts (D-084); clean install, typecheck and suite in §2 |
| AUD-05 | The workspace database check does not load (BA-005) | **was failing; fixed** | reproduced: `Manrope is not a function` from `components/brand/wordmark.tsx`; after `scripts/next-font-stub.ts`, job `database` PASS |
| AUD-06 | The Rust suite and the product gates pass (earlier sandboxes) | **partly verified, one failure**: on tree `4d4bc2f` format, lints, 146 of 146 tests and contract artifacts pass; the end-to-end step `content end to end` **fails** (AUD-25). **Product gates fail** at the first byte budget (AUD-26) | §2, second session. Rust 1.100.1 was installed for it; no `rust-toolchain` file pins the version `Cargo.toml` names (1.99) |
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
| AUD-23 | Seven local commits are present at checkpoint `158f70c` (owner brief, second session) | **not present as commits; content verified and restored** | §1, recovery row: tree `b3dc474` reproduced from the working files |
| AUD-24 | Nine planned flows were not reached (first session's report) | **corrected** | the tracer had finished eight of them after the evidence file was exported; the ninth (F-SIT-02) ran in the second session. All 20 are in the evidence file; `competitor-workflows.md` §3 says which stay unverified |
| AUD-25 | Job `rust` passes end to end (earlier sandboxes; never run on this tree before) | **reconciled, fourth session: the check was stale and is rewritten in the merged tree; `content end to end` passes on tree `18b53af`, 106 of 106.** The rest of this row is the history of the failure on tree `4d4bc2f`. The defect it pointed at, LK-20, is open and tracked on its own (step B.6, AR-11) | `scripts/verify-content-api.ts`: 81 assertions pass, 23 fail: the same 11 through the Next.js writer and through the engine, plus the parity check. The G-041 saves of a family with its section order and font pairing are refused with 422; the B-041 check that a Premium palette on a Standard invitation is refused fails; two G-046 restore cases fail with them. The same 23 fail in the workspace with `invitation-research/` present, so the folder is not the cause. This branch changes no file under `app/`, `lib/`, `services/`, `contracts/`, `templates/` or `scripts/api/` against `7f7dbec`, so the failure is in the merged checkpoint. The unit suite does not catch it. **Explained at CODE level:** the editor's save route refuses a change to any locked design path with 422 `DESIGN_LOCKED` before either writer and before the entitlement check (`app/api/invitations/[id]/detail/route.ts`; `lib/invitation/design-lock.ts` locks `theme.familyId`, `theme.sectionOrder`, `theme.fontPairing` and `theme.paletteId`, and a restore keeps them). The failing assertions are exactly the ones that change those fields and still expect 200, or 403 for the Premium palette. The lock was last changed on 2026-12-02 (`0da2ebf`), the check on 2026-11-11 (`ea75579`): the check predates the design lock (ADR-O16). Not observed: the error code in the 422 body, which the check does not print. Fix: make the check assert the locked behaviour, then re-run the job so its last seven steps run |
| AUD-26 | The product gates pass (earlier sandboxes, Chrome build 156) | **still failing on all three `product bytes` steps; cause traced by the third session (HISTORICAL); not re-measured on `18b53af`, whose product code is identical.** Owner and exit: step A.7. First seen at `product bytes: wedding` on tree `4d4bc2f` | the shell is 899.5 KiB decoded against a budget of 640 (scripts 524.2, stylesheets 310.1, fonts 65.2); page totals are 952 to 981 KiB against 720 for all five families. These are sizes of what the build serves, so the newer browser build (159) does not explain a 40 % overage (inferred). Product code is identical to `7f7dbec`, so the weight is in the merged checkpoint. Since traced by the third session: the root not-found boundary and a preloaded font (LK-36, LK-37, `contracts.md` §5 point 8). The budget does not move. Still not established: where the last 15 KiB of the shell come from |
| AUD-27 | The verification register describes the current state of job `rust` (brief of the fourth session) | **was stale; corrected** | it still recorded the failure of tree `4d4bc2f`, while the third session had rewritten the check and seen the job pass. §2 now holds both sessions |
| AUD-28 | Our own fixture chain is traced, with results in a section of `competitor-workflows.md` (that file's §6; `phases.md` C6, E.5, E.7, F.4) | **missing; documents corrected** | the cited section and `tools/research/fixture-flows.json` do not exist; the tracer `tools/research/fixture-flow.mjs` does; the evidence file holds three own-fixture flows (`F-INV-01` to `F-INV-03`) and no `FX-` flow. Not rerun: the browser tools were not rebuilt in this session. Step A.8 produces the plan and the results |
| AUD-29 | Step A.7, LK-36, LK-37 and the scratch-copy measurements exist where other files cite them | **were missing; written** | cited by Q-O19, `contracts.md` §5 and `leak-register.md` §7; the third session ended before defining them |
| AUD-30 | The docs link check proves that every cited path exists | **overstated** | `scripts/check-docs-links.mjs` line 24 exempts a whole line that holds "new", "add" or "create"; a table row is one line. Step A.9 |
| AUD-31 | Hidden occasions gain nothing new at creation | **not decided; today they do** | every creation path and both writers accept a hidden-occasion template reached by its direct address; the shared creation vectors pin the mapping. Q-O21, step B.11, AR-04 |

## 4. What still depends on `invitation-research/`
The folder is intact and nothing in the repository deletes it. **Checked again on tree `18b53af` (fourth session):** in a copy without the folder the install, job `database`, the docs link check and all 18 end-to-end steps of job `rust` pass; the job reports "research archive absent; the frozen s26 experiment is skipped". No script, test, runtime import or job reads the folder; what remains are text references (`audit-register.md` AR-32). Other archive candidates with no caller: `archive/` and `supervisor/` (AR-33). **No build step and no release check reads it any more** (D-085). The removal verdict is the last paragraph of this section.

| Caller | Needs | State |
|---|---|---|
| `tests/b030-family-manifest.test.ts`, `tests/cover-gate-tool.test.ts`, `tests/g018-guest-language.test.ts`, `tests/g041-theme-choices.test.ts` | the family review seed | **resolved**: the seed now lives at `scripts/seed-family-review.ts`; 49 of 49 pass |
| `tests/b022-claims.test.ts` | the backlog item register | **resolved**: reads `docs/build/reference/06-backlog.md` |
| `scripts/ci/product-gates.sh` | the same seed | **path resolved**; whether the job passes without the folder is recorded in §2 |
| `scripts/ci/database.sh` | the demo seed | **resolved**: `scripts/seed-local-demo.ts`; job `database` passes in a copy without the folder (§2) |
| `scripts/ci/rust.sh` | the frozen feasibility experiment under `invitation-research/08-backend-rust-plan/` | **resolved**: that step runs only while the folder exists; the job's result without the folder is in §2 |
| `scripts/ci/research.sh` and `local.sh research` | the whole folder | **resolved**: the job reports that it retired when the folder is absent or excluded |
| `README.md`, `docs/build/production-runbook.md`, `docs/build/competitor-workflows.md` | the Postgres bootstrap and the tool bootstrap (REA, Chrome) | **resolved**: `scripts/dev/local-stack.sh` and `scripts/dev/bootstrap-sandbox.sh`; both `check` commands run from there |
| Step B.9, a planned release check | the discovery leak sweep | **resolved ahead of the step**: `scripts/discovery-leak-sweep.ts`, the same code; not yet wired into a job |
| The trace method (`competitor-workflows.md` §2) | the tracer, its evidence export, the REA smoke | **resolved**: `tools/research/flow-trace.mjs`, `flow-evidence.mjs`, `rea-har-smoke.mjs` |
| `scripts/dev/local-stack.sh` | two `tar --exclude` arguments name paths inside the folder | harmless when the folder is absent |
| The capture pipeline, the commit guard, the redaction tools, `invitation-research/00-setup/rea-verification.md`, masterplan v1 | research tooling and history | **goes with the folder.** No step of Phases A to F runs them. D-077 names the REA verification notes for a future REA upgrade: keep a copy outside the repository if that upgrade is wanted |
| `.gitignore`, `SKILLS-LOCK.md`, `docs/systems/payment.md`, `docs/systems/template-catalog.md`, comments in `lib/` and `tools/template-harness/report.ts`, template briefs | text references only | harmless; update when the folder goes |

**Removal verdict.** The folder can be removed without turning red any check that has run without it: the clean install, typecheck, the 947 unit tests, both manifest checks, the production build, the docs link check, job `database`, and the engine's format, lint, suite and contract checks all passed in a copy that does not contain it (§2). Job `rust` then fails at `content end to end` in that copy, and fails with the same 23 assertions in the workspace where the folder is present, so the folder's absence is not the cause (AUD-25). Its last seven steps have not run in either place; their scripts do not name the folder. Job `product-gates` fails a byte budget on the served build (AUD-26). That gate measures what the build ships, and no file under `app/`, `lib/` or `components/` imports from the folder, so the folder cannot change the number (inferred from the import search; the gate was not repeated with the folder present). **So the folder is ready to be removed:** no build step and no check reads it, and the two red jobs are red for reasons inside the product. The stated limit: the fifteen steps behind those two failures have run in neither configuration; a search of `scripts/` and `tools/` finds no path into the folder in them. Removal is also reversible, because the folder stays in the repository's history. What leaves with the folder is the last row above.

## 5. Not verified by anyone yet
- The eight steps of job `product-gates` behind the failing byte gate: two more byte variants, design acceptance, cover fold, both rendered-contrast steps, cover gate and music, gallery.
- Jobs `app`, `database` and `rust` in one run on one machine and one tree (step A.5). `database` and `rust` pass on the code of `18b53af`, the seven end-to-end steps that had never run included (§2, fourth session); `app` was not repeated there.
- The own-fixture flows `FX-01` to `FX-04` (step A.8), a backup restored (F.13), stored data walked after a migration (F.14), any scheduled job on a schedule (F.15).
- Any signed-in flow with a real account; any call to Mayar; any real bucket; any deployment.
- The behaviour behind rows marked CODE above: they were read, not exercised.
- Competitor workflows behind sign-in (`competitor-workflows.md` §6).

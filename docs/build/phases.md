<!-- SUMMARY (first 7 lines — greppable) -->
# phases.md — the one build sequence, Phases A to F, step by step
> WHAT: The single authoritative order of work from a clean clone to production. For every step: what to do, prerequisites, the files or services to change, the command or scenario that verifies it, the expected result, the exit condition and the rollback.
> STATUS: MAINTAINED. Audited head: `develop` at `097aa89`, tree `18b53af` (2026-12-05, fourth session). A.1, A.2, A.3 and A.6 are done. The content check that stopped job `rust` was a stale check and is corrected in the merged tree (AUD-25 reconciled; results in `verification-register.md` §2). Job `product-gates` still fails its three page-weight checks (AUD-26, step A.7): that gate belongs to the frontend track and holds no backend step (D-087). A.5, the backend baseline: `database` and `rust` pass on this tree's code; one run of all three jobs, `app` included, on one machine and tree closes it. Phases B to F are specified and not started. Step ids are stable: a new step gets a new id, an old id is never reused.
> OWNER: Architect; the owner decides every line marked OWNER
> DEPS: README.md, verification-register.md, acceptance-gates.md, contracts.md, open-questions.md, leak-register.md, decisions.md, competitor-workflows.md, production-runbook.md
> GREP: phase a, phase b, phase c, phase d, phase e, phase f, build sequence, A.2, A.3, B.1, C0, M1, E.1, F.9, exit, rollback, prerequisites

## How to use this file
- Work top to bottom. A phase starts when the one before meets its gate (`acceptance-gates.md` §3). Steps inside a phase can run in parallel unless a prerequisite says otherwise.
- **Shortest safe path to launch:** A → B → C → D → F, with E.4 beside D; the rest of E before the affected occasions are promoted.
- **Two tracks (D-087).** The backend track (A.5, then B, C, D, E) starts when jobs `app`, `database` and `rust` pass on one tree. The page-weight budgets (A.7) are the frontend track's release gate: they must pass before F.10 and they hold no backend step.
- **Findings:** every open finding is one row of `audit-register.md` (`AR-` ids) and names the step here that closes it.
- **First implementation step: B.6.** Before it, run A.5 once to prove the baseline on the tree in hand.
- **Status words:** DONE (verified on a named tree), OPEN (buildable now), OWNER (needs an owner answer; the recommended default is stated and work continues around it), PROVIDER (needs an external account), BLOCKED (needs an earlier step).
- **Ids:** `BA-` backend audit rows, `LK-` leak register rows, `Q-O` owner questions, `D-`/`ADR-` decisions, `B-`/`G-`/`R-` backlog items (register: `reference/06-backlog.md`), `AUD-` this checkout's audit rows, `CW-` competitor workflow findings.
- Nothing here is approved by being written here. Lines marked PROPOSED (D-080 to D-083) stay proposals until the owner answers.

## The sequence at a glance
| Phase | Name | Closes | Owner or provider dependency | Gate |
|---|---|---|---|---|
| **A** | Baseline | BA-001, BA-002, BA-004, BA-005, BA-010 | Q-O19, for A.7 only | backend track: jobs `app`, `database`, `rust` exit 0 on one recorded tree (A.5). Release: `product-gates` as well (A.7), before F.10 |
| **B** | Leaks and the occasion registry | LK-01 to LK-07, LK-14, LK-20, LK-21, LK-30 | Q-O13, Q-O16 | the leak sweep is 0 in every class and runs as a release check |
| **C** | Engine cutover | LK-22, LK-32 | Q-O15, Q-O17 | production refuses the TypeScript writer for five domains |
| **D** | Mayar QRIS | B-039, LK-23, LK-33 | Q-O14 (PROVIDER) | every sandbox scenario recorded as passed |
| **E** | Niche profiles | LK-31 | Q-O16 | every discoverable occasion creates an invitation with its profile's form |
| **F** | Trust, acceptance, launch | LK-10 to LK-13, LK-15, LK-17, DA-01, DA-02 | Q-O07, legal texts, go or no-go | the launch checklist is complete |

### From local setup to production: the five stages
| Stage | Steps, in order | Ends when |
|---|---|---|
| 1. Local baseline and defect fixes | A.5 → B.6 → B.10 → B.7 → B.3 → B.1 → B.5 → B.9; A.9, A.10 and A.8 beside them | job `app` is green with the leak sweep inside it; the backend baseline is recorded |
| 2. Backend implementation | C0 → C1 → C2 → C3 → C4 → C6 → C7; E.1 to E.7 after B.1 | production refuses the TypeScript writer for the moved domains |
| 3. Mayar QRIS | M1 → M8 → M2 → M3, M4 → M10, M11 → M5 → M6 → M7 → M9 → M12 → C5 | every sandbox scenario and every item of the confirmation list is recorded |
| 4. Staging acceptance | F.1, F.5 → F.4 → F.8 → F.13 → F.14 → F.15 → F.3 → F.7; A.7 green | every staging record exists on the release tree |
| 5. Production rollout | F.10 → F.9 → F.11 → F.12 | F.12's reconciliation is clean |

### What is blocked, by what, and what proceeds meanwhile
| Blocked | By | Proceeds meanwhile |
|---|---|---|
| A.7 page weight | Q-O19 (the owner's frontend) | every backend step; the builder may measure, not change the design |
| B.2, B.4 | Q-O16; replacement showcase content | B.1, B.3, B.5 to B.7, B.9, B.10 with the default "treat as hidden" |
| B.8 | Q-O13 | everything else in B; default: rupiah for everyone, behind the launch switch |
| B.11 | Q-O21 | everything; default: change nothing |
| C0 and all of C | Q-O15 (where the engine runs), then Q-O17 (the order) | all of B; M1, M8 and M2 as code with labelled fictional provider answers; E.1 to E.3 |
| Phase D acceptance (M3 to M7, M9 to M12 in the sandbox) | Q-O14 (Mayar sandbox account and keys) | M1, M8, M2 as code; the manual acquirer stays the working path |
| F.1, F.2, F.4, F.9 to F.12 | the owner: legal texts, real accounts, the go decision, the deployment | every code step before them |

---

## Phase A — Baseline
**Goal:** the same green checks everywhere, on one tree, so every later gate means something.
**Already true (verified 2026-12-05, `verification-register.md`):** clean install exit 0 on the pinned pnpm 10.34.3; `pnpm typecheck` exit 0; `pnpm test` 947 of 947; jobs `app` (production build included) and `database` PASS on tree `4d4bc2f` in a copy without `invitation-research/`; the preview serves the checkout in fixture mode.

### A.1 Administrator catch-all checks the role — DONE (BA-001, BA-002)
- **Evidence:** `app/(admin)/admin/[entry]/(console)/[...missing]/page.tsx` calls `assertAuthorizedAdmin(await getUser())` before `notFound()`; unit suite 947 of 947 (AUD-01, AUD-03).

### A.2 Package-manager policy — DONE 2026-12-05 (Q-O12 closed, D-084), BA-004
- **Why:** `package.json` had no `packageManager` field and no build-script policy. The install result depended on which pnpm the machine happened to have: exit 0 with a warning on 10.34.3, exit 1 (`ERR_PNPM_IGNORED_BUILDS`) on 12.x.
- **Decision:** the owner delegated the choice. pnpm is pinned at 10.34.3, the version the README named and that passed here.
- **Build scripts that may run:** `@tailwindcss/oxide` and `esbuild`, the only packages in the lockfile that declare one. Each is a postinstall step that places a native binary. Neither was required on this platform: typecheck and the unit suite passed in the first session with both ignored. They are allowed so the install is quiet on 10.x and does not stop on a stricter pnpm.
- **Files:** `package.json` (add `"packageManager": "pnpm@10.34.3"`); a new tracked `pnpm-workspace.yaml` (or the `pnpm` block of `package.json`) with `onlyBuiltDependencies: ["@tailwindcss/oxide", "esbuild"]`, the two packages whose build scripts pnpm reported as ignored; `README.md` install note.
- **Verify:** in a fresh clone, `corepack enable && CI=true pnpm install --frozen-lockfile && pnpm -v`.
- **Expected:** exit 0; no "Ignored build scripts" box; `pnpm -v` prints the pinned version on a machine whose default pnpm differs.
- **Result:** in a new copy with no `node_modules` (tree `4d4bc2f`): `CI=true pnpm install --frozen-lockfile` exit 0 in 10 s on pnpm 10.34.3; postinstall ran for `@tailwindcss/oxide` and for three `esbuild` versions; no "Ignored build scripts" box; then `pnpm typecheck` exit 0 and `pnpm test` 947 of 947.
- **Not verified:** a machine whose default pnpm differs (the sandbox's is already 10.34.3), and the hosting platform's own build.
- **Rollback:** revert the commit. No schema or data is touched.
- **Sandbox note:** the hosting sandbox's scaffold carries its own `pnpm-workspace.yaml` (`pmOnFail: ignore` and a release-age exclusion for `next`). The tracked file replaces it. If the sandbox puts its file back, restore the tracked one with `git checkout -- pnpm-workspace.yaml`.

### A.3 The workspace database check loads outside a Next.js build — DONE 2026-12-05 (BA-005)
- **Root cause found:** `scripts/verify-workspaces.ts` loads real dashboard pages; those pages now import `components/brand/wordmark.tsx`, which calls `next/font/google` at module scope. Outside the Next.js compiler that export is not a function, so the script died at import (`Manrope is not a function`) and stopped the `database` job.
- **Fix:** `scripts/next-font-stub.ts` (new) answers `next/font/google` and `next/font/local` with an inert face. It is wired into the five checks that load pages: `verify-workspaces`, `verify-host-logs`, `verify-retention`, `verify-team-access-api`, `verify-wishes-book`. The other four had the same latent failure.
- **Verify:** `bash scripts/ci/local.sh database`.
- **Result:** job `database` PASS (AUD-05).
- **Rollback:** revert the commit; the job fails at the same line again.
- **Follow-up for whoever adds a page-loading check:** stub `next/font/*` from the same helper.

### A.4 Rust toolchain and browser tools; run jobs `rust` and `product-gates` — TOOLING DONE; `rust` PASS on the code of `18b53af`; `product-gates` red, see A.7 (BA-010)
- **Prerequisites:** Postgres 16 on `127.0.0.1:5433`; rustup under `$WORK/rust` with the toolchain `services/api/Cargo.toml` names (`rust-version = "1.99"`; no `rust-toolchain` file is tracked, so the version is not pinned for a fresh machine); Chrome for Testing and Lighthouse 12.8.2.
- **Files:** none expected. If the toolchain needs pinning, add `services/api/rust-toolchain.toml`.
- **Verify:** `bash scripts/ci/local.sh rust product-gates`.
- **Expected:** both jobs print `PASS`; the Rust job builds with `SQLX_OFFLINE=true` from the committed query metadata and runs the engine's tests (146 `#[test]` functions counted in the tree) against a database migrated by drizzle-kit.
- **History (second session, tree `4d4bc2f`, copy without the research folder; the content failure it names was the stale check, since corrected):** Rust 1.100.1 with rustfmt and clippy is installed under `$WORK/rust`; stable satisfies the 1.99 that `Cargo.toml` names, so no pin was added. Job `rust` passed toolchain, format, lints (`-D warnings`), the engine's suite (146 of 146) and the contract artifacts. Eight end-to-end steps passed; **`content end to end` fails** (23 of 104 assertions, the same through both writers: AUD-25) and stops the job before its last seven steps. Job `product-gates` passed nine steps, then **failed `product bytes: wedding`**: the shell weighs 899.5 KiB decoded against a budget of 640 (AUD-26), and eight steps behind it did not run (`verification-register.md` §2). A cold dependency build takes about three minutes on the sandbox's two cores.
- **State on `18b53af` (fourth session, 2026-12-05):** the toolchain installs in about ten seconds (`rustup`, stable 1.100.1) and Postgres 16 in under a minute (`bash scripts/dev/local-stack.sh pg`). Results: `verification-register.md` §2, fourth session. The hosting sandbox ends a background command after ten minutes; a cold run of job `rust` can exceed that (a warm one took 135 s), so a cold run there is split into the two filtered halves of A.5.
- **Memory:** stop the dev server before a job that builds. The sandbox has 4 GB and the production build does not fit beside it.
- **Watch:** the bootstrap fetched Chrome for Testing build 159; earlier gate results were recorded on build 156. Record the browser build with every `product-gates` result, or pin it, so a metric change is not mistaken for a product change.
- **Rollback:** nothing to roll back; tooling only.

### A.5 Backend baseline: jobs `app`, `database` and `rust` on one recorded tree — OPEN, run it first (D-087)
- **Prerequisites:** A.2, A.3, the tooling of A.4 (Postgres on `127.0.0.1:5433`, rustup under `$WORK/rust`). No owner dependency.
- **Do:** stop the dev server, then run the three jobs on the tree in hand and write the tree id beside the results.
- **Verify:** `bash scripts/ci/local.sh app database rust`, then `git rev-parse 'HEAD^{tree}'`. Where a command may not run longer than ten minutes, run `rust` in two halves that together cover every step: `CI_KEEP_GOING=1 CI_ONLY='migrate|toolchain|fmt|clippy|^test |contract' bash scripts/ci/local.sh rust`, then `CI_KEEP_GOING=1 CI_ONLY='migrate|toolchain|api binary|end to end|replay isolation|jobs binary' bash scripts/ci/local.sh rust`. A filtered run prints `PARTIAL`; record both halves and say so.
- **Expected:** `app`, `database` and `rust` print `PASS` (or every step of both halves prints `ok`); the tree id is written into `verification-register.md` §2. The content step prints two `OPEN … LK-20` report lines: they are step B.6's defect, not a failure of this step.
- **State on `18b53af` (fourth session):** clean install exit 0; job `database` PASS; docs links 0 unresolved; job `rust` **PASS unfiltered**, 22 of 22 steps, 146 of 146 tests, and again as two filtered halves (`verification-register.md` §2, fourth session). Job `app` was verified on this commit by the owner's merge check and not repeated in that session. Only `app` is missing for the three results to stand on one machine and one tree.
- **Exit:** the three results stand on one tree id. Phase B may start; A.7 stays open on the frontend track.
- **Rollback:** nothing to roll back; verification only.
- **History (second session, tree `4d4bc2f`):** the install, `app`, `database` and `rust` up to its contract check passed. Failing on that tree: `rust` at `content end to end` (AUD-25) and `product-gates` at `product bytes: wedding` (AUD-26). No result yet: the seven `rust` steps and the eight gate steps behind them.
- **History, done since:** AUD-25 was explained at code level and the check was rewritten in the merged tree: the content check predates the design lock (ADR-O16). Make `scripts/verify-content-api.ts` assert the locked behaviour, then re-run `rust` so its last seven steps run. Once the engine binary is built the step reproduces in about ten seconds, by running `scripts/ci/rust.sh` with only its `migrate`, `toolchain`, `api binary` and `content end to end` steps against a scratch database. AUD-26 still needs its cause: which change put the shell over its byte budget.
- **History:** until D-087 this step also required `product-gates`; that part is now step A.7.

### A.6 Documentation and release checks no longer depend on `invitation-research/` — DONE 2026-12-05 (D-085)
- **Why:** the owner removes that folder by hand. The build guide lives here; four job scripts and several tests used to read files inside the folder (`verification-register.md` §4 lists each caller and where its file lives now).
- **Done:** seeds and the leak sweep moved to `scripts/`, the Postgres and tool bootstrap to `scripts/dev/`, the tracer, its evidence export and the REA smoke to `tools/research/`; the `research` job and the frozen s26 Rust experiment run only while the folder exists; callers and the guide updated (D-085). The originals inside the folder are untouched.
- **Verify:** `CI_WITHOUT_RESEARCH=1 bash scripts/ci/local.sh <job>` makes the disposable copy without the folder. Run `app`, `database`, `rust`, `product-gates`, and `node scripts/check-docs-links.mjs` inside the copy.
- **Expected:** all exit 0 with the folder absent.
- **Result:** without the folder, the clean install, typecheck, 947 unit tests, both manifest checks, the production build, the docs link check, job `database`, and job `rust` up to and including eight end-to-end steps pass. Job `rust` then fails at `content end to end`, and fails the same way with the folder present, so that failure is not this step's (AUD-25). The removal verdict is in `verification-register.md` §4.
- **Exit:** the owner can delete the folder with no red check.
- **Checked again on `18b53af` (fourth session):** `verification-register.md` §2 and §4.

### A.7 Guest page weight inside its budgets — OWNER (Q-O19); frontend track; required before F.10 (AUD-26, LK-36, LK-37, AR-19)
- **Why:** all three `product bytes` steps of job `product-gates` fail. The guest shell weighs 899.5 KiB decoded against a budget of 640 (third session, tree `4ca3ac8`; product code unchanged since).
- **Owner of the gate:** the owner's frontend track. The builder changes the two files below only after Q-O19 is answered; the recommended answer is yes to both.
- **Prerequisites:** Q-O19; Postgres, Chrome for Testing and Lighthouse 12.8.2 (`bash scripts/dev/bootstrap-sandbox.sh tools`).
- **Do:** (1) `app/not-found.tsx`: a plain root fallback that imports nothing from `components/site/`, `components/worlds/` or the dashboards; the designed "page not found" screen moves to a not-found file inside the marketing route group (LK-36). (2) `app/layout.tsx`: `preload: false` on the display font, preloaded only by the routes that draw it (LK-37). (3) Measure, then find the remaining 15 KiB of shell and 4 KiB of `kartu`'s page: with (1) and (2) applied in a scratch copy the shell measured 654.6 KiB and `kartu`'s page total 723.6 KiB against 720.
- **Files:** `app/not-found.tsx`, `app/layout.tsx`, a new not-found file under the marketing route group, `contracts.md` §5 point 8. Never `tools/template-harness/policy.ts`: the budgets are not relaxed.
- **Verify:** `CI_KEEP_GOING=1 CI_ONLY='migrate|seed|fixture|build|serve|product bytes' bash scripts/ci/local.sh product-gates`, then the whole job.
- **Expected:** the three `product bytes` steps print `ok`: shell at most 640 KiB, each family's page at most 720 KiB decoded and 320 KiB as served, each family's design at most 80 KiB. Then the eight steps behind them run for the first time on a recorded tree.
- **Exit:** job `product-gates` prints `PASS` on the release tree, with the Chrome build written beside it.
- **Rollback:** revert the commit; no data is touched. An unknown address then shows the designed screen from the root again.

### A.8 The own-fixture flow plan and its recorded results — OPEN (AUD-28, AR-34)
- **Why:** C6, E.5, E.7 and F.4 name fixture flows `FX-01` to `FX-04` of the planned file `tools/research/fixture-flows.json`. The tracer exists (`tools/research/fixture-flow.mjs`); the plan file and its results were never written. Recorded today: three flows of our own fixture, `F-INV-01` to `F-INV-03`, in `docs/build/evidence/flow-traces-2026-12-05.json`.
- **Prerequisites:** the browser tools of A.4; the preview running in fixture mode.
- **Do:** write the plan with one entry per flow: `FX-01` where creation starts from the home page, the catalog and the pricing page; `FX-02` a save in the editor and its preview; `FX-03` an order and its confirmation by the administrator; `FX-04` one reply and one arrival read on the roster, the insights page and the desk. For each, record user action, request, response, state change and the screen that shows it. Fictional data only.
- **Files:** a new `tools/research/fixture-flows.json`; a new `docs/build/evidence/fixture-flows-<date>.json` written by the tracer's `--evidence` option; `competitor-workflows.md` gains the section its §6 promised.
- **Verify:** the command in the header of `tools/research/fixture-flow.mjs`; then `node scripts/check-docs-links.mjs`.
- **Expected:** four records, each with at least one request and the screen that reflects it; the link check stays at 0 unresolved.
- **Exit:** every citation of an `FX-` flow in this file resolves to a record.
- **Rollback:** delete the two new files; nothing depends on them at run time.

### A.9 The docs link check judges a cited path, not its whole line — OPEN (AUD-30, AR-36)
- **Why:** line 24 of `scripts/check-docs-links.mjs` exempts a line that holds a word such as "new", "add" or "create". A table row is one line, so the four citations of the missing plan file of A.8 passed.
- **Do:** exempt a path only when the planned-word stands in the same table cell or sentence as the path.
- **Files:** `scripts/check-docs-links.mjs`; a new test in `tests/` with two rows: a missing path beside an unrelated "new" (must fail) and a path marked as new in its own cell (must pass).
- **Verify:** `pnpm test`, then `node scripts/check-docs-links.mjs`.
- **Expected:** the new test passes; the check lists every cited path that is neither on disk nor marked as planned. Fix or mark each one it then reports.
- **Rollback:** revert the commit.

### A.10 Pin the Rust toolchain — OPEN (AR-26)
- **Why:** `services/api/Cargo.toml` names `rust-version = "1.99"` and no toolchain file is tracked, so a fresh machine builds with that day's stable (1.100.1 on 2026-12-05).
- **Files:** a new `services/api/rust-toolchain.toml` naming the channel job `rust` last passed on, with `rustfmt` and `clippy`.
- **Verify:** `rustup show` inside `services/api`; then job `rust`.
- **Expected:** the pinned channel is active; the job's format and lint steps pass.
- **Rollback:** delete the file.

---

## Phase B — Leaks and the occasion registry
**Goal:** one list of occasions; hidden occasions out of every surface; the design lock where every writer passes through it.
**Why this order:** four lists describe the occasions today (27 categories, 6 internal event types, the event-type pages, 5 groups). The leaks and the wrong forms come from the gaps between them (LK-30). Competitors show one taxonomy feeding catalog, setup and pages alike (CW-01).
**Rollback for the whole phase:** code only. The registry is introduced beside the old lists; they are removed only when a test proves the derived values equal.

| Step | Status | Do | Files | Verify → expected |
|---|---|---|---|---|
| **B.1** Occasion registry (D-080 PROPOSED, LK-30) | OPEN | One entry per occasion: `id`, `group`, `discoverable`, `profile`, `labels`, `defaults`, `pages`. The category list, labels, groups, the hidden set and the event-type page table become computed from it. Today's 27 category ids are kept | new `lib/occasions/registry.ts`; `lib/catalog/discovery.ts`, `lib/invitation/templates.ts`, `lib/invitation/template-event-types.ts`, `app/marketing-registry.ts` | new unit test iterating every occasion, page and template → derived values equal today's lists; `pnpm test` green |
| **B.2** Build-time rules (LK-01, LK-02) | OWNER (Q-O16) for three scope answers; default: treat all three as hidden | Every `/event-types` page belongs to exactly one occasion or the build fails; a showcase piece declares its occasion and a hidden one fails the build | the registry; `app/marketing-registry.ts` | a test with a page attached to a hidden occasion → fails as designed |
| **B.3** Theme switcher (LK-03, BA-006) | OPEN | Offer only discoverable themes plus the invitation's own | `lib/invitation/theme-switch.ts` (verified: no hidden filter today, AUD-09) | test: a baby-shower invitation is offered no theme of a hidden occasion; a hidden invitation keeps its own |
| **B.4** Clean-up (LK-04) | OPEN; replacement showcase content is the owner's | Delete the unused strings; rebuild the Family and Private Events showcase around a discoverable occasion | `app/marketing-copy.ts`, `app/family/page.tsx` | leak sweep: 0 names |
| **B.5** `robots.txt` and sitemap (LK-06) | OPEN | Generate both from the registry; list no hidden, guest, dashboard, API or administrator path; server-rendered catalog links | new `app/robots.ts`, new `app/sitemap.ts` (verified absent today, AUD-08) | test on the generated sitemap → no excluded path; `curl /robots.txt` → 200 |
| **B.6** Design lock in the shared write path (LK-20, BA-007) | OPEN; required before C4. **Reproduced 2026-12-05:** below the route both writers answer "saved" to a changed `theme.sectionOrder` and store it | Refuse a locked path in the shared writer, with lock cases in the shared vectors that both writers run. Keep the route's 422 `DESIGN_LOCKED` answer; a template switch still brings the target's own palette | `lib/invitation/content.ts` (`saveInvitationContent`, before `writeContent`), `lib/invitation/design-lock.ts`, `services/api/src/content/rules.rs`, `contracts/vectors/content-rules.json`, `scripts/verify-content-api.ts` (its `OPEN LK-20` report becomes a check) | `CI_ONLY='migrate\|toolchain\|api binary\|content end to end' bash scripts/ci/local.sh rust` → the two `OPEN` lines read `CLOSED` and are asserted; vectors pass in both suites; `scripts/verify-theme-entitlement.ts` still passes. **Rollback:** revert the commit; the route's lock stays |
| **B.7** Production refuses to start without object storage (LK-14, BA-013) | OPEN | Today a missing bucket falls back to local disk silently; only a partial configuration is refused | `lib/storage/index.ts` | test: production configuration without `S3_BUCKET` → start refused |
| **B.8** Launch switch keeps checkout in rupiah (LK-21, BA-011) | OWNER (Q-O13); default: rupiah for everyone | One switch that makes every checkout use the QRIS rail | `lib/payment/registry.ts`, `lib/payment/types.ts` | test: an English-locale visitor is quoted and charged in IDR |
| **B.9** Leak sweep as a release check (D-083 PROPOSED) | OPEN | Give the sweep a permanent home and pin its reviewed word list; five counted classes must be 0 | `scripts/ci/app.sh`; `scripts/discovery-leak-sweep.ts` (moved there by A.6, called by no job yet) | job `app` fails on a planted leak, passes without it |
| **B.10** Authorization coverage pin (new 2026-12-05, AUD-07) | OPEN | A unit test that enumerates every `app/**/route.ts` and every `'use server'` file and requires a known guard or an entry in a reviewed public-by-design list | new test in `tests/` | adding a handler without a guard → the test fails |
| **B.11** A new draft from a hidden-occasion template (new 2026-12-05, AR-04) | OWNER (Q-O21); default: change nothing | Today every creation path accepts a hidden-occasion template reached by its direct address, through both writers, and the shared vectors pin that. Record the owner's answer; if new drafts are refused, refuse in the shared creation rules and keep stored invitations editable | `lib/invitation/creation-rules.ts`, `app/buat/[slug]/page.tsx`, `services/api/src/content/creation.rs`, `contracts/vectors/creation-rules.json` | a creation vector for a hidden category passes in both suites with the decided outcome; `scripts/verify-creation-api.ts` through both writers; a stored hidden-occasion invitation still opens and saves |

**Order inside Phase B:** B.6 first: it has no dependency and C4 waits for it. Then B.10 and B.7, which stand alone. Then B.3, B.1, B.5. B.9 last, once the sweep can be 0. B.2, B.4, B.8 and B.11 follow their owner answers; their defaults let the rest proceed.

**Exit:** the sweep reports 0 links, names, payload entries, indexable pages and listings; every step has a failing-then-passing test; job `app` is green.

---

## Phase C — Engine cutover (ADR-O19; D-081 PROPOSED, Q-O17)
**Goal:** the Rust engine is the only writer in production, one domain at a time, before there are customers.
**Contract and writer map:** `contracts.md` §2–§3. **Gate for every domain step:** (1) the domain's vectors pass in both suites on the deployed tree; (2) staging runs `BACKEND_<DOMAIN>=rust` through the acceptance flows that touch it; (3) the flag's default becomes `rust`; (4) production refuses `next` for that domain.
**Rollback:** until point 4, set the domain's flag back to `next` (the columns are shared, the migrations additive). After point 4, redeploy the previous release.

| Step | Status | Do | Prerequisites | Verify → expected |
|---|---|---|---|---|
| **C0** Deploy the engine and the jobs runner privately beside the database, staging first (LK-22, BA-012) | OWNER (Q-O15: where it runs) | Health and readiness answer; the service signature and telemetry work; the runner is scheduled. No deploy or schedule configuration is tracked today (AUD-10) | Phase A gate; A.4 | `GET /v1/health/ready` → 200 on staging; an uploaded image gets its variants; a paid staging order (manual acquirer) gets its receipt |
| **C1** Views | BLOCKED by C0 | `BACKEND_VIEWS=rust` | C0 | `view-dedupe.json` in both suites; `scripts/verify-views-api.ts` |
| **C2** Replies and wishes | BLOCKED by C1 | `BACKEND_RSVP=rust`, `BACKEND_WISHES=rust` | C1 | `rsvp-*.json`, `wish-decisions.json`; `scripts/verify-rsvp-api.ts`, `scripts/verify-wishes-api.ts` |
| **C3** Roster with the desk check-in | BLOCKED by C2 | `BACKEND_ROSTER=rust` | C2 | `roster-rules.json`, `guest-pass.json`; `scripts/verify-roster-api.ts`, `scripts/verify-guest-pass-api.ts` |
| **C4** Content and creation | BLOCKED by B.6 and C3 | `BACKEND_CONTENT=rust` | B.6 | `content-rules.json`, `creation-rules.json`; `scripts/verify-content-api.ts`, `scripts/verify-creation-api.ts` |
| **C5** Settlement | moves with Phase D | `BACKEND_PAYMENT=rust` | M1–M9 | `payment-settlement.json`; `scripts/verify-payment-api.ts` |
| **C6** Guest facts (D-082 PROPOSED, shaped by CW-08) | BLOCKED by C3 | One timestamp per fact on the guest's row, beside the ones that exist (`sent_at`, `opened_at`, `checked_in_at`): an additive migration adds `reminded_at` with a count and `thanked_at`. The roster writer records `sent_at` when the host uses the share action and `reminded_at` on a reminder press; the post-event module records `thanked_at`. No "delivered" fact: a link sent from the host's own WhatsApp gives no delivery receipt. The stage a screen shows is derived from the facts, never stored. The insights lists become the first reader (CW-04, CW-11, CW-12). **Files:** `lib/db/schema.ts` with its generated migration, `lib/invitation/roster-rules.ts`, `services/api/src/roster/rules.rs`, `contracts/vectors/roster-rules.json`, `lib/invitation/host-analytics.ts` | C3 | fixture flow FX-04 of `tools/research/fixture-flows.json`, the plan file step A.8 writes (one reply and one arrival read the same on the roster, the insights page and the desk); vectors in both suites: a declined guest is in no reminder audience, a guest without `sent_at` is listed as not yet sent. **Rollback:** the columns are additive and stay; the readers fall back to today's lists |
| **C7** Production refuses the TypeScript writer | BLOCKED by C1–C4 | A test pins that a production configuration refuses `BACKEND_<DOMAIN>=next` for each moved domain while the preview may still use it | each domain's gate | the test; a staging start with `next` → refused |

**Exit:** for each of the five domains the gate's four points are recorded with dates.

---

## Phase D — Mayar QRIS, written once in the engine (ADR-O14, D-074)
**Goal:** order → payment request → verified settlement → activation → receipt, with reconciliation. **Needs:** a Mayar sandbox account and keys from the owner (Q-O14, PROVIDER). Can start beside Phase C once C0 exists.
**State today:** no Mayar code exists anywhere in the product (AUD-11). The settlement writer, the checkout key, activation under the row lock, the outbox and receipts exist and pass their database checks with the manual acquirer.
**Rollback:** `QRIS_ACQUIRER=manual` returns to the administrator's confirmation at once; the migration is additive and stays.

| Step | Do | Files or services | Verify → expected |
|---|---|---|---|
| **M1** | Additive migration: what the order remembers about the provider's request (its id, the transaction id, the hosted link) | `lib/db/schema.ts` + generated migration | job `database`: migrate from empty, no drift |
| **M2** | Mayar client and acquirer in the engine, on Mayar's V2 addresses only (V1 ended on 1 October 2026): `POST /hl/v2/payments/create` with the order's amount, expiry and the `qris` method; store the request id, the transaction id and the hosted link; resume on repeat; treat 409 and 429 as "outcome unknown" and read the stored ids back (CW-13). **Prerequisite:** M1 | a new module under `services/api/src/payment/` | engine tests with labelled fictional provider answers (M8) |
| **M3** | Checkout: Next.js asks the engine to create or resume the request, sends the customer to the hosted link, shows the stored order state on return. The return marks nothing paid (CW-03). **Prerequisite:** M2 | `app/(customer)/dashboard/invitations/[id]/checkout/page.tsx` and its action | sandbox: abandon the hosted page and return → order still pending |
| **M4** | Webhook: Next.js keeps the public address, checks the token, forwards a hint; the engine reads the transaction with `GET /hl/v2/transactions/{id}` and settles only when it is paid, for the order's exact amount, on the stored request, by QRIS. A payment by another method is held for the administrator. Mayar documents no signature, so a notification is never trusted on its own. **Prerequisite:** M2 | `app/api/payments/[rail]/webhook/route.ts`, engine | sandbox: a forged notification settles nothing; a real one settles once; a request paid by another method activates nothing and is listed |
| **M5** (LK-23, BA-014) | Expiry sweep as a job: ask Mayar first; paid becomes paid, otherwise the order closes and the coupon is released | `services/api/src/jobs.rs` | sandbox: an unpaid order past expiry closes; a late payment is listed |
| **M6** | Reconciliation: Mayar's paid transactions and webhook history for a period against stored payments and events; every difference listed | engine job or script | sandbox: a planted difference appears in the list |
| **M7** | Administrator view: the provider's ids and last verified state, "check with Mayar", payments that arrived for a closed order | administrator orders page and actions | fixture walk-through |
| **M8** | Vectors and fixtures: labelled fictional provider answers for every status mapping, in both suites: paid, unpaid, closed, another amount, another method, unknown, 409 and 429 on create. In the sandbox, payments are made with Mayar's sandbox-only simulate call (`POST /hl/v2/payments/simulate`; its body is not documented and is confirmed there) | `contracts/vectors/` | both suites green |
| **M9** (LK-33) | Configuration: the new variables in `.env.example` and `docs/systems/payment.md` (the V2 base address per environment, the key, the webhook token); Stripe unreachable while the launch switch is on; at start the engine reads `GET /hl/v2/payment-channels` and refuses the Mayar acquirer when a channel other than QRIS is enabled (Q-O20) | `.env.example`, `lib/payment/registry.ts`, new `scripts/verify-mayar.ts` | `verify-mayar` green in sandbox; a start with a second channel enabled is refused; the manual acquirer still works |
| **M10** (new 2026-12-05) | Paid to published, on the Mayar acquirer: a verified settlement activates the invitation under the order's row lock, writes the outbox row, and the jobs runner issues the receipt with the next gapless number. A settlement for an order that is already paid, closed or expired changes nothing and is listed for the administrator. **Prerequisites:** M4, C0 (the runner) | the settlement writer and `services/api/src/jobs.rs`; `scripts/verify-payment-api.ts`, `scripts/verify-receipts.ts` | sandbox: one payment → the invitation is published, one receipt exists, the order shows the provider's ids; the same checks on fixtures through both writers |
| **M11** (new 2026-12-05) | Duplicate, late and out-of-order notifications: the same notification twice settles once; a notification before the stored request exists is kept and retried, never dropped; a notification after expiry follows M5; a failed forward to the engine answers the provider with an error so it retries. **Prerequisites:** M4 | `app/api/payments/[rail]/webhook/route.ts`, the engine's settlement module, new cases in `contracts/vectors/payment-settlement.json` | the new vectors in both suites; sandbox: a replayed notification from the webhook history changes nothing |
| **M12** (new 2026-12-05) | The confirmation log: every item of "Needs sandbox confirmation" below gets its observed answer, its date and the request that showed it, written back into `contracts.md` §7 and `reference/10-data-privacy-security-payments.md` §4. **Prerequisites:** Q-O14 | those two documents | no item is left as PENDING; an item Mayar's sandbox cannot answer is named with the question sent to Mayar |
| **C5** | The settlement domain is written by the engine in production | flag | Phase C gate |

**Order and prerequisites:** M1 → M8 → M2 → M3 and M4 → M10 and M11 → M5 → M6 → M7 → M9 → M12 → C5. M1, M8 and M2 are code that can be written and tested with labelled fictional provider answers before keys exist; nothing of Phase D is accepted before the sandbox answers (D-074).

**Needs sandbox confirmation (vendor-documented or undocumented today; none was ever called):**
1. The body and the answer of the simulate call, and whether a simulated payment sends the webhook.
2. Whether a notification carries a token or anything else that can be checked, and what Mayar does when our address answers an error: how often and for how long it retries.
3. Whether the same notification can arrive twice or out of order, and whether the webhook history replays it.
4. The exact status values and fields of a transaction read: paid, unpaid, closed, the amount, the method.
5. What a payment request does after its expiry: whether it can still be paid, and what closing it at Mayar changes.
6. What a create call answers on a repeat, on 409 and on 429, and whether the stored ids are enough to read the outcome back.
7. Whether the hosted page can be limited to QRIS when other channels are enabled in the account (Q-O20).
8. Whether the customer's e-mail is required on a payment request (LK-17).
9. How a refund made in Mayar's dashboard appears in the transaction list and the reconciliation.

**Exit (SANDBOX):** every scenario of `reference/10-data-privacy-security-payments.md` §4 passes and is recorded with its date; each PENDING point is answered and written back.

---

## Phase E — Niche profiles (ADR-O18)
**Goal:** every discoverable occasion gets its own form and defaults from one engine. Hidden occasions keep their current forms and gain nothing.
**Behind:** a new `FLAG_OCCASION_PROFILES`; off, every occasion uses today's event type. **Rollback:** the flag; stored occasion ids are additive.

| Step | Do | Where | Prerequisites | Verify → expected |
|---|---|---|---|---|
| **E.1** | Five profiles in the registry (Couple, Celebrant, Family arrival, Organisation, Community), each with its fields and module defaults as data; the new flag | the registry of B.1; new `lib/occasions/profiles.ts`; `lib/flags.ts` | B.1 | a new registry test: every discoverable occasion names one of the five profiles, and every profile lists its fields and default modules |
| **E.2** | A new invitation stores its occasion id (PROPOSED: an additive nullable column on `invitations`; empty means "derive from the stored event type"); the profile comes from the registry; stored invitations and old event-type values keep working | `lib/db/schema.ts` with its generated migration; `lib/invitation/create.ts`, `lib/invitation/creation-rules.ts`; `services/api/src/content/creation.rs`; `contracts/vectors/creation-rules.json` | E.1 | job `database` (migrate from empty, no drift); a compatibility test on the stored fixtures; `scripts/verify-creation-api.ts` through both writers |
| **E.3** | Forms per profile: an anniversary gets the couple's form; a graduation gets graduate fields; reunions and shows leave the corporate form; baby showers and gender reveals leave the thanksgiving form | `app/(customer)/dashboard/invitations/[id]/edit/editor.tsx`; `lib/invitation/new-invitation.ts`; `lib/invitation/detail-config.ts` | E.2 | a new test creates an invitation for every discoverable occasion and asserts the sections its profile declares |
| **E.4** | Capacity and a waiting list for Organisation and Community occasions (CW-05, CW-09): a capacity number per event in the invitation's content; the reply writer counts under the invitation's row lock and answers `full` or `queued` by the host's setting; the host promotes a queued guest through the existing reply override; promotion is an outbox event | `lib/invitation/detail-config.ts`, `lib/invitation/rsvp-rules.ts`, `lib/invitation/rsvp-writer.ts`; `services/api/src/rsvp/rules.rs`, `services/api/src/rsvp/decision.rs`; new `contracts/vectors/rsvp-capacity.json`; an additive migration only if `queued` needs a stored value | E.1; both writers until C2 has moved replies | the new vectors in both suites; `scripts/verify-rsvp-api.ts` gains: the last seat under concurrency goes to exactly one guest through each writer, a queued guest is promoted once |
| **E.5** | Self-registration as the default entry for the Community profile (its public notice comes from F.1) | `app/daftar/[token]/page.tsx`; the profile's defaults in the registry | E.1, F.1 | a new flow in `tools/research/fixture-flows.json`: a visitor registers, the host sees and accepts the registration, the personal link opens |
| **E.6** (LK-31) | Each audience page is attached to an occasion and profile that backs its claims, or leaves the index | `app/marketing-registry.ts`, `app/event-types/[slug]/page.tsx` | B.2 | the build rule of B.2; the leak sweep reports 0 |
| **E.7** | The creation wizard asks the profile's first fields; the occasion is chosen before the design; the wizard is reachable from the home page, the catalog and the pricing page before sign-in (CW-02, CW-07). Today the catalog and the pricing page lead to sign-up, not to the wizard (recorded by the third session from trace F-INV-01 and not re-run; fixture flow FX-01 is planned in step A.8 and has no recorded result yet) | `app/buat/[slug]/trial-wizard.tsx`, `app/buat/[slug]/page.tsx`, `app/templates/page.tsx`, `app/pricing/page.tsx`, `lib/invitation/trial.ts`; the launch value of `CREATION_WIZARD` in `lib/flags.ts` | B.1, C4, F.5 | fixture flow FX-01 reaches the first wizard step from `/templates` and from `/pricing` with no account; after sign-up the draft holds the chosen design and the typed fields; a new test pins that a trial writes no row |

**Rollback per step:** `FLAG_OCCASION_PROFILES` off returns every occasion to today's event type; the column of E.2 and any migration of E.4 are additive and stay; `CREATION_WIZARD` off closes E.7's entry.

**Exit:** the registry test creates an invitation for every discoverable occasion with its profile's form; the leak sweep is still 0.
**Not in this phase:** the number of themes per occasion. That is the owner's separate work, built against `contracts.md` §5.

---

## Phase F — Trust, acceptance, launch
**Goal:** real accounts, legal texts, the flag matrix, one real payment, go or no-go. Runbook: `production-runbook.md`.
**Rollback:** redeploy the previous release; `QRIS_ACQUIRER=manual`; feature flags off.

| Step | Status | Do | Where | Prerequisites | Verify → expected | Rollback |
|---|---|---|---|---|---|---|
| **F.1** | OWNER and counsel | Legal texts: guest notice and host disclosure for tracked opens (LK-12), the payment processor in the privacy notice (LK-17), the retention window | the legal pages of the site; the flags of the features that need a text, in `lib/flags.ts` | none | the affected features stay off until each text exists; a new test pins each such flag to its text | the flag off |
| **F.2** | OWNER | Opaque links for new invitations (LK-10); backfill of gift details on stored invitations (LK-11) | `lib/invitation/guest-link.ts`; `FLAG_OPAQUE_GUEST_LINKS` in `lib/flags.ts`; a new backfill script under `scripts/` with a dry run | F.1 | the owner's decision recorded; a new invitation's guest link names no guest; the backfill's dry-run report read before it runs | the flag off; issued links keep working either way |
| **F.3** | OPEN | Enforce the content-security policy after a clean report-only period on staging (LK-13) | `lib/security/csp.ts`, `proxy.ts`, `app/api/csp-report/route.ts`; the setting `CSP_ENFORCE` | C0 (a staging stack) | `CSP_ENFORCE` on; zero reports for the agreed period | `CSP_ENFORCE` off returns to report-only |
| **F.4** | OWNER (accounts) | Acceptance with real accounts on staging: every signed-in flow, on the engine's writers (DA-01). The flows are the ones of the fixture plan (`tools/research/fixture-flows.json`, written in step A.8): create, edit, preview, order, activate, invite, reply, check in, administrator view. Then the children's-photo migration, after confirming the bucket has no public reads (DA-02, LK-15) | staging; `scripts/migrate-child-photos.ts`, `scripts/verify-child-photo-migration.ts`, `scripts/verify-child-photo-access.ts` | C7, Phase D's exit, F.1, F.5 | each flow recorded with its date and tree; the migration's byte-verified report per environment | acceptance changes nothing; the migration keeps the originals until its report is clean |
| **F.5** | OPEN | The flag matrix: a launch value for each of the 30 flags in `lib/flags.ts` (count verified, AUD-12), written into `docs/PROJECT_OVERVIEW.md` | `lib/flags.ts`, `docs/PROJECT_OVERVIEW.md`, a new test | Phases B to E decide which features exist | the new test pins production defaults to the matrix | revert the matrix commit |
| **F.6** | OPEN | One table list for seating | `lib/invitation/host-logs.ts`, `lib/invitation/detail-config.ts` | none | a new unit test: the seating screen and the export read one list | revert |
| **F.7** | OPEN | The administrator's runbook: confirm, close, check with Mayar, a payment for a closed order, an amount mismatch, a payment by another method, a webhook outage | `docs/systems/payment.md` | M7 | read by whoever operates launch day, and walked through once on staging | none needed |
| **F.8** | OPEN | Rehearsals on staging. **Migration:** run `pnpm db:migrate` against a copy of the target database and record its duration. **Rollback:** deploy the previous release against the migrated copy and run the smoke list; migrations are additive, so it must pass. **Alerts:** fire each alert of the watch list once and write down its threshold | `lib/db/migrations/`; the `vercel-build` script in `package.json`; the hosting configuration, which is not tracked yet (planned in C0) | C0, F.4 | a rehearsal log with the tree id: migrate ok, the previous release passes the smoke list on the migrated schema, every alert seen once | this step is the rollback proof |
| **F.9** | OWNER, PROVIDER | One real, small Mayar payment by the owner: its receipt, its reconciliation line, a refund in Mayar's dashboard | production | Phase D's exit, F.8, F.10 | PRODUCTION evidence recorded with date | `QRIS_ACQUIRER=manual` |
| **F.10** | OWNER | Go or no-go: every line of the launch checklist ticked, each with the document row that proves it and the release tree's id | `production-runbook.md` §8; `verification-register.md` | F.1 to F.8, F.13 to F.15, A.7; no P1 row open in `leak-register.md` or `audit-register.md` | the checklist is complete on one tree; a named person owns the rollback | no-go costs nothing: nothing is deployed |
| **F.11** | OWNER or a named operator | Deploy the release tree and run the smoke list right after: public pages, sign-in, a draft, the real payment of F.9, its receipt, a guest's reply, the roster, a check-in, `robots.txt` and the sitemap, no hidden occasion on a public page | production; `production-runbook.md` §9 | F.10 | every smoke line recorded with its time; any failed line triggers the rollback order | a feature flag off, then `QRIS_ACQUIRER=manual`, then the previous release |
| **F.12** | OWNER or a named operator | Watch the first day: engine health and readiness, the job queue's depth and oldest job, webhook failures, settlements against Mayar's paid list, content-security reports, the error rate of guest writes; run reconciliation at the end of the day | the alerts drilled in F.8 | F.11 | the day's reconciliation shows no unexplained difference; every alert that fired has a written cause | the same order as F.11 |
| **F.13** (new 2026-12-05, AR-28) | OPEN, on staging | Backup and restore: take a backup of the staging database with the hosting provider's tool or `pg_dump`, restore it into an empty database, point a staging release at it and run the smoke list. Write down both durations and who holds the backup. From then on a backup is taken before every production migration | the hosting configuration planned in C0; `production-runbook.md` §7 and §8 | C0, F.8 | the restored database passes the smoke list; the two durations and the backup's location are in the rehearsal log | the restore is the rollback for data; a migration is never undone by hand |
| **F.14** (new 2026-12-05, AR-29) | OPEN, on staging | Existing data: load a snapshot that holds what production will hold on day one: invitations of each hidden occasion, issued general and personal links, versions saved before the design lock, older gift settings, a pending and a paid order. Migrate it, then run it under each engine writer | staging; a new `scripts/verify-existing-data.ts` that walks the snapshot | F.8, C7 | every issued link answers as it did before; a hidden-occasion invitation opens, saves content and keeps its theme; an old version restores without changing the design; no row is rewritten by the migration | redeploy the previous release on the migrated copy (F.8) |
| **F.15** (new 2026-12-05, AR-30) | OPEN, on staging | Scheduled jobs: on the schedule of C0 the runner issues a receipt, makes image variants and purges a deleted invitation; the expiry sweep (M5) and the reconciliation (M6) run at their set times; the alert on the oldest waiting job fires once in a drill | the schedule and alert configuration planned in C0; `services/api/src/jobs.rs` | C0, M5, M6 | each job seen once on schedule with its time; the alert seen once with its threshold | stop the schedule; jobs wait in the table and run when it resumes |

**Exit:** F.12's reconciliation is clean and the launch checklist in `production-runbook.md` §8 is complete.

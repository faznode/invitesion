<!-- SUMMARY (first 7 lines — greppable) -->
# phases.md — the one build sequence, Phases A to F, step by step
> WHAT: The single authoritative order of work from a clean clone to production. For every step: what to do, prerequisites, the files or services to change, the command or scenario that verifies it, the expected result, the exit condition and the rollback.
> STATUS: MAINTAINED. A.1, A.2, A.3 and A.6 are done. A.4 is done for the Rust toolchain and the engine's suite; job `rust` fails at its `content end to end` step (AUD-25) and job `product-gates` fails its first byte budget (AUD-26), so A.5, Phase A's gate, is open. Phases B to F are specified and not started. Step ids are stable: a new step gets a new id, an old id is never reused.
> OWNER: Architect; the owner decides every line marked OWNER
> DEPS: README.md, verification-register.md, acceptance-gates.md, contracts.md, open-questions.md, leak-register.md, decisions.md, competitor-workflows.md, production-runbook.md
> GREP: phase a, phase b, phase c, phase d, phase e, phase f, build sequence, A.2, A.3, B.1, C0, M1, E.1, F.9, exit, rollback, prerequisites

## How to use this file
- Work top to bottom. A phase starts when the one before meets its gate (`acceptance-gates.md` §3). Steps inside a phase can run in parallel unless a prerequisite says otherwise.
- **Shortest safe path to launch:** A → B → C → D → F, with E.4 beside D; the rest of E before the affected occasions are promoted.
- **Status words:** DONE (verified on a named tree), OPEN (buildable now), OWNER (needs an owner answer; the recommended default is stated and work continues around it), PROVIDER (needs an external account), BLOCKED (needs an earlier step).
- **Ids:** `BA-` backend audit rows, `LK-` leak register rows, `Q-O` owner questions, `D-`/`ADR-` decisions, `B-`/`G-`/`R-` backlog items (register: `reference/06-backlog.md`), `AUD-` this checkout's audit rows, `CW-` competitor workflow findings.
- Nothing here is approved by being written here. Lines marked PROPOSED (D-080 to D-083) stay proposals until the owner answers.

## The sequence at a glance
| Phase | Name | Closes | Owner or provider dependency | Gate |
|---|---|---|---|---|
| **A** | Baseline | BA-001, BA-002, BA-004, BA-005, BA-010 | none open (Q-O12 closed) | the release jobs exit 0 on one recorded tree |
| **B** | Leaks and the occasion registry | LK-01 to LK-07, LK-14, LK-20, LK-21, LK-30 | Q-O13, Q-O16 | the leak sweep is 0 in every class and runs as a release check |
| **C** | Engine cutover | LK-22, LK-32 | Q-O15, Q-O17 | production refuses the TypeScript writer for five domains |
| **D** | Mayar QRIS | B-039, LK-23, LK-33 | Q-O14 (PROVIDER) | every sandbox scenario recorded as passed |
| **E** | Niche profiles | LK-31 | Q-O16 | every discoverable occasion creates an invitation with its profile's form |
| **F** | Trust, acceptance, launch | LK-10 to LK-13, LK-15, LK-17, DA-01, DA-02 | Q-O07, legal texts, go or no-go | the launch checklist is complete |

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

### A.4 Rust toolchain and browser tools; run jobs `rust` and `product-gates` — PARTLY DONE 2026-12-05 (BA-010)
- **Prerequisites:** Postgres 16 on `127.0.0.1:5433`; rustup under `$WORK/rust` with the toolchain `services/api/Cargo.toml` names (`rust-version = "1.99"`; no `rust-toolchain` file is tracked, so the version is not pinned for a fresh machine); Chrome for Testing and Lighthouse 12.8.2.
- **Files:** none expected. If the toolchain needs pinning, add `services/api/rust-toolchain.toml`.
- **Verify:** `bash scripts/ci/local.sh rust product-gates`.
- **Expected:** both jobs print `PASS`; the Rust job builds with `SQLX_OFFLINE=true` from the committed query metadata and runs the engine's tests (146 `#[test]` functions counted in the tree) against a database migrated by drizzle-kit.
- **State today (tree `4d4bc2f`, copy without the research folder):** Rust 1.100.1 with rustfmt and clippy is installed under `$WORK/rust`; stable satisfies the 1.99 that `Cargo.toml` names, so no pin was added. Job `rust` passed toolchain, format, lints (`-D warnings`), the engine's suite (146 of 146) and the contract artifacts. Eight end-to-end steps passed; **`content end to end` fails** (23 of 104 assertions, the same through both writers: AUD-25) and stops the job before its last seven steps. Job `product-gates` passed nine steps, then **failed `product bytes: wedding`**: the shell weighs 899.5 KiB decoded against a budget of 640 (AUD-26), and eight steps behind it did not run (`verification-register.md` §2). A cold dependency build takes about three minutes on the sandbox's two cores.
- **Memory:** stop the dev server before a job that builds. The sandbox has 4 GB and the production build does not fit beside it.
- **Watch:** the bootstrap fetched Chrome for Testing build 159; earlier gate results were recorded on build 156. Record the browser build with every `product-gates` result, or pin it, so a metric change is not mistaken for a product change.
- **Rollback:** nothing to roll back; tooling only.

### A.5 All release jobs on one recorded tree — OPEN
- **Prerequisites:** A.2 decided, A.3, A.4.
- **Verify:** `bash scripts/ci/local.sh all`, then `git rev-parse 'HEAD^{tree}'`.
- **Expected:** every job `PASS`; the tree id written into `verification-register.md` §2 next to the five results.
- **State today:** on tree `4d4bc2f` the install, `app`, `database` and `rust` up to its contract check pass. Failing on that tree: `rust` at `content end to end` (AUD-25) and `product-gates` at `product bytes: wedding` (AUD-26). No result yet: the seven `rust` steps and the eight gate steps behind them.
- **Next:** AUD-25 is explained at code level: the content check predates the design lock (ADR-O16). Make `scripts/verify-content-api.ts` assert the locked behaviour, then re-run `rust` so its last seven steps run. Once the engine binary is built the step reproduces in about ten seconds, by running `scripts/ci/rust.sh` with only its `migrate`, `toolchain`, `api binary` and `content end to end` steps against a scratch database. AUD-26 still needs its cause: which change put the shell over its byte budget.
- **Exit:** this is Phase A's gate.

### A.6 Documentation and release checks no longer depend on `invitation-research/` — DONE 2026-12-05 (D-085)
- **Why:** the owner removes that folder by hand. The build guide lives here; four job scripts and several tests used to read files inside the folder (`verification-register.md` §4 lists each caller and where its file lives now).
- **Done:** seeds and the leak sweep moved to `scripts/`, the Postgres and tool bootstrap to `scripts/dev/`, the tracer, its evidence export and the REA smoke to `tools/research/`; the `research` job and the frozen s26 Rust experiment run only while the folder exists; callers and the guide updated (D-085). The originals inside the folder are untouched.
- **Verify:** `CI_WITHOUT_RESEARCH=1 bash scripts/ci/local.sh <job>` makes the disposable copy without the folder. Run `app`, `database`, `rust`, `product-gates`, and `node scripts/check-docs-links.mjs` inside the copy.
- **Expected:** all exit 0 with the folder absent.
- **Result:** without the folder, the clean install, typecheck, 947 unit tests, both manifest checks, the production build, the docs link check, job `database`, and job `rust` up to and including eight end-to-end steps pass. Job `rust` then fails at `content end to end`, and fails the same way with the folder present, so that failure is not this step's (AUD-25). The removal verdict is in `verification-register.md` §4.
- **Exit:** the owner can delete the folder with no red check.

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
| **B.6** Design lock in the shared write path (LK-20, BA-007) | OPEN; required before C4 | Refuse a locked path in the shared writer, with lock cases in the shared vectors that both writers run | `lib/invitation/content.ts`, `lib/invitation/design-lock.ts`, `contracts/vectors/content-rules.json` | a locked field refused through every caller; vectors pass in both suites |
| **B.7** Production refuses to start without object storage (LK-14, BA-013) | OPEN | Today a missing bucket falls back to local disk silently; only a partial configuration is refused | `lib/storage/index.ts` | test: production configuration without `S3_BUCKET` → start refused |
| **B.8** Launch switch keeps checkout in rupiah (LK-21, BA-011) | OWNER (Q-O13); default: rupiah for everyone | One switch that makes every checkout use the QRIS rail | `lib/payment/registry.ts`, `lib/payment/types.ts` | test: an English-locale visitor is quoted and charged in IDR |
| **B.9** Leak sweep as a release check (D-083 PROPOSED) | OPEN | Give the sweep a permanent home and pin its reviewed word list; five counted classes must be 0 | `scripts/ci/app.sh`; move the sweep out of `invitation-research/_tools/safety/` (A.6) | job `app` fails on a planted leak, passes without it |
| **B.10** Authorization coverage pin (new 2026-12-05, AUD-07) | OPEN | A unit test that enumerates every `app/**/route.ts` and every `'use server'` file and requires a known guard or an entry in a reviewed public-by-design list | new test in `tests/` | adding a handler without a guard → the test fails |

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
| **C6** Guest facts (D-082 PROPOSED) | BLOCKED by C3 | An additive migration for "reminded" and "thanked"; the roster writer records `SENT` and `REMINDED`, the post-event module `THANKED`; the insights lists become the first reader of the shared state (CW-04) | C3 | a guest's state reads the same on the roster, the insights page and the desk after one reply |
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
| **M2** | Mayar client and acquirer in the engine: one QRIS-only request per order with the order's amount and expiry; resume on repeat | `services/api/src/payment/` | engine tests with labelled fictional provider answers (M8) |
| **M3** | Checkout: Next.js asks the engine to create or resume the request, sends the customer to the hosted link, shows the stored order state on return. The return marks nothing paid (CW-03) | checkout page and action | sandbox: abandon the hosted page and return → order still pending |
| **M4** | Webhook: Next.js keeps the public address, checks the token, forwards a hint; the engine looks the transaction up at Mayar and only then settles | `app/api/payments/[rail]/webhook/route.ts`, engine | sandbox: a forged notification settles nothing; a real one settles once |
| **M5** (LK-23, BA-014) | Expiry sweep as a job: ask Mayar first; paid becomes paid, otherwise the order closes and the coupon is released | `services/api/src/jobs.rs` | sandbox: an unpaid order past expiry closes; a late payment is listed |
| **M6** | Reconciliation: Mayar's paid transactions and webhook history for a period against stored payments and events; every difference listed | engine job or script | sandbox: a planted difference appears in the list |
| **M7** | Administrator view: the provider's ids and last verified state, "check with Mayar", payments that arrived for a closed order | administrator orders page and actions | fixture walk-through |
| **M8** | Vectors and fixtures: labelled fictional provider answers for every status mapping, in both suites | `contracts/vectors/` | both suites green |
| **M9** (LK-33) | Configuration: the new variables in `.env.example` and `docs/systems/payment.md`; Stripe unreachable while the launch switch is on | `.env.example`, `lib/payment/registry.ts`, new `scripts/verify-mayar.ts` | `verify-mayar` green in sandbox; the manual acquirer still works |
| **C5** | The settlement domain is written by the engine in production | flag | Phase C gate |

**Exit (SANDBOX):** every scenario of `reference/10-data-privacy-security-payments.md` §4 passes and is recorded with its date; each PENDING point is answered and written back.

---

## Phase E — Niche profiles (ADR-O18)
**Goal:** every discoverable occasion gets its own form and defaults from one engine. Hidden occasions keep their current forms and gain nothing.
**Behind:** a new `FLAG_OCCASION_PROFILES`; off, every occasion uses today's event type. **Rollback:** the flag; stored occasion ids are additive.

| Step | Do | Verify → expected |
|---|---|---|
| **E.1** | Five profiles in the registry (Couple, Celebrant, Family arrival, Organisation, Community), each with its fields and module defaults as data | registry test |
| **E.2** | A new invitation stores its occasion id; the profile comes from the registry; stored invitations and old event-type values keep working | compatibility test on stored fixtures |
| **E.3** | Forms per profile: an anniversary gets the couple's form; a graduation gets graduate fields; reunions and shows leave the corporate form; baby showers and gender reveals leave the thanksgiving form | a test creates an invitation for every discoverable occasion |
| **E.4** | Capacity and a waiting list for Organisation and Community occasions: an additive migration, a rule in the reply writer, shared vectors (CW-05) | vectors in both suites |
| **E.5** | Self-registration as the default entry for the Community profile (its public notice comes from F.1) | fixture walk-through |
| **E.6** (LK-31) | Each audience page is attached to an occasion and profile that backs its claims, or leaves the index | registry build rule (B.2) |
| **E.7** | The creation wizard asks the profile's first fields; the occasion is chosen before the design (CW-02) | fixture walk-through |

**Exit:** the registry test creates an invitation for every discoverable occasion with its profile's form; the leak sweep is still 0.
**Not in this phase:** the number of themes per occasion. That is the owner's separate work, built against `contracts.md` §5.

---

## Phase F — Trust, acceptance, launch
**Goal:** real accounts, legal texts, the flag matrix, one real payment, go or no-go. Runbook: `production-runbook.md`.
**Rollback:** redeploy the previous release; `QRIS_ACQUIRER=manual`; feature flags off.

| Step | Status | Do | Verify → expected |
|---|---|---|---|
| **F.1** | OWNER and counsel | Legal texts: guest notice and host disclosure for tracked opens (LK-12), the payment processor in the privacy notice (LK-17), the retention window | the affected features stay off until each text exists |
| **F.2** | OWNER | Opaque links for new invitations (LK-10); backfill of gift details on stored invitations (LK-11) | `FLAG_OPAQUE_GUEST_LINKS` decision recorded |
| **F.3** | OPEN | Enforce the content-security policy after a clean report-only period on staging (LK-13) | `CSP_ENFORCE` on; zero reports for the agreed period |
| **F.4** | OWNER (accounts) | Acceptance with real accounts on staging: every signed-in flow, on the engine's writers (DA-01); the children's-photo migration after confirming the bucket has no public reads (DA-02, LK-15) | each flow recorded with date and tree |
| **F.5** | OPEN | The flag matrix: a launch value for each of the 30 flags in `lib/flags.ts` (count verified, AUD-12), written into `docs/PROJECT_OVERVIEW.md` | a test pins production defaults to the matrix |
| **F.6** | OPEN | One table list for seating | unit test |
| **F.7** | OPEN | The administrator's runbook in `docs/systems/payment.md`: confirm, close, check with Mayar, a payment for a closed order, an amount mismatch, a webhook outage | read by whoever operates launch day |
| **F.8** | OPEN | Rehearsals: a migration rehearsal on a copy of the target database; the alerts firing in a drill | rehearsal log |
| **F.9** | OWNER, PROVIDER | One real, small Mayar payment by the owner: its receipt, its reconciliation line, a refund in Mayar's dashboard | PRODUCTION evidence |

**Exit:** the launch checklist in `production-runbook.md` §8 is complete.

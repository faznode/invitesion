<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-04 — backend audit of `develop`, repository cleanup, masterplan as an executable launch sequence
> WHAT: Worksheet of the backend audit pass: the reproduced baseline, what was run and with which result, the defect and build-gap register, the cleanup that was authorized (religious-text corpus folder and unused UI primitives archived), and the documents brought to the code and to the owner's decisions.
> STATUS: DONE for the audit, the cleanup and the records; overall PARTIAL (see "Blockers and notes": each open item names what closes it)
> OWNER: Operator (v0 agent)
> DEPS: invitation-research/_handoff/backend-audit-20261204.md, invitation-research/09-masterplan/00-README.md, invitation-research/09-masterplan/06-backlog.md, invitation-research/09-masterplan/10-data-privacy-security-payments.md, docs/systems/payment.md
> GREP: worklog, backend audit, baseline, register, BA-001, launch build sequence, L1, Mayar, QRIS, religious text, corpus, archive, design lock, hidden categories, pnpm, ERR_PNPM_IGNORED_BUILDS, verify-workspaces
> UPDATED: 2026-12-04

## Session goal
Owner brief "Backend Audit, Repository Cleanup & Build Masterplan": audit the real `develop` branch, list defects and missing work, clean up the repository, and turn the existing masterplan into a step-by-step guide from a fresh checkout to production launch. Audit and authorized cleanup and documentation only; larger features go into the plan.

## Phase and task
1. Baseline: clone, install from the lockfile, run the documented dev server, record commit and tree.
2. Audit against the research and the owner's current decisions; register.
3. Mayar QRIS made executable in the plan, from the official documentation.
4. Masterplan 00–13 and related records edited in place.
5. Cleanup: unused files to `archive/`, the religious-text corpus folder out of the active tree.
6. Verify and hand off.

## Progress log
- [x] Remote head checked: `develop` = `18604d5ac8c361e4d4c50d59d5e6f171b61ca8dd`, tree `0f3ae0fb803f1af763b4113d317dad1c67b5a79c`, equal to the brief's last checked baseline. Clean clone into the workspace's project directory.
- [x] Read `AGENTS.md`, `AGENT_WORKFLOW.md`, the root README, `docs/INDEX.md`, the system docs for payment and the template catalog, `services/api/README.md`, the December worklogs, masterplan 00–13, `LATEST.md` (sessions 54–56), the supervisor's S6 tracker and audit map.
- [x] Installed from the lockfile, started `pnpm dev` in fixture mode from the checkout, probed four routes.
- [x] Baseline checks on the untouched tree: typecheck, unit suite, reference checker.
- [x] PostgreSQL 16.16 through `invitation-research/_tools/ops/local-stack.sh pg`; the database job's steps on a disposable database created empty for the run.
- [x] Audit by domain, the Next.js / Rust writer map, the owner's decisions against code: `invitation-research/_handoff/backend-audit-20261204.md`.
- [x] Mayar's public documentation read (index, webhook page, Headless API V1 and V2 pages); plan in masterplan 10 §4, decision D-074.
- [x] Religious-text corpus folder removed from the active tree with its runtime import, callers, tests, harness rule and documents (ADR-O17, D-075).
- [x] Five unused UI primitives archived after import, dynamic-caller, script, test and document checks.
- [x] Masterplan 00–13 reviewed in place; launch build sequence L1–L6 on top of 06; decisions ADR-O14 to ADR-O17, D-074, D-075; LATEST, IMPLEMENTATION-LOG (E-107), acceptance matrix (§10), open questions (§C), `_progress.md`.
- [x] Root README rewritten from the verified state; `AGENTS.md`, `docs/systems/payment.md`, `docs/systems/template-catalog.md`, the harness skill and `docs/INDEX.md` updated.
- [x] Reference checker back to exit 0 (12 unresolved at the baseline).
- [ ] Not done by design: no feature and no defect fix outside the authorized cleanup. BA-001 and BA-002 (the four failing tests) are the first build step, not part of this pass.

## Found (short; full rows in the register)
- **P0:** the unit suite is red on the merged tree, 942 of 946 (BA-001: the console's catch-all page lacks the page-level administrator check; BA-002: the overview pin names the page's old function). Each merge parent was green alone: `f50105f` has the pins, `625c8ee` has the rebuilt pages. · The merge had replaced `.gitignore` with a 15-line sandbox rewrite: `.env`, `/storage/`, `/.clerk/`, `*.pem` and `invitation-research/_private` were no longer ignored, and the commit guard failed (BA-016; restored in this pass from the other merge parent; no such file was tracked). · `scripts/verify-workspaces.ts` dies on `next/font/google` while loading and stops the database job (BA-005). · No Mayar code exists (B-039).
- **P1:** no package manager is pinned and no build-script policy is recorded: the install exits 0 with a warning on pnpm 10.34.3 (a standalone clone) and exits 1 with `ERR_PNPM_IGNORED_BUILDS` on pnpm 12.3.4 (BA-004). · The editor's theme switcher offers hidden-category themes: a `baby-shower` invitation gets 19 options, 8 of them from `syukuran`, `holiday-gathering` and `tahlilan` (BA-006). · The design lock is checked in the PATCH route, not in the shared write path (BA-007). · Non-IDR checkout goes to the deferred Stripe rail (BA-011). · The jobs runner that issues receipts is scheduled nowhere (BA-012). · Production does not fail closed without object storage (BA-013). · No sweep expires stale pending orders (BA-014). · No robots file or sitemap (W2.2).
- **Holds:** roles from the database and administrator checks in every admin action; fixture mode impossible in production; the single discovery rule on every public surface; `/rsvp` as a feature outside the Occasions list; restore keeps the stored design; publish refused without a paid order; settlement with amount and rail equality and two idempotency layers; 32 migrations with a consistent journal, applying from empty with no drift.

## Files changed
- `lib/invitation/religious-text.ts` — no corpus file import; an empty in-module corpus (`SHIPPED_CORPUS`); header states the omit rule.
- `tests/b032-memorial.test.ts`, `tests/p0-trust-fixes.test.ts` — off the corpus file; a pin against a returning corpus file or folder.
- `tools/template-harness/gates.ts`, `templates/_harness-samples/*/GENERATION-REPORT.md` — the gate message no longer names the removed file (one proof line per report follows it).
- `lib/invitation/templates.ts` — comment only.
- `tests/w15-create-cta.test.ts` — no longer scans the removed `content` directory.
- `.gitignore` — restored from the merge parent `f50105f` (BA-016).
- `content/verified-religious-texts/` → `archive/content/verified-religious-texts/` (moved unchanged).
- `components/ui/{avatar,dropdown-menu,input,label,radio-group}.tsx` → `archive/components/ui/` (moved unchanged).
- `archive/README.md` — two provenance rows.
- `invitation-research/09-masterplan/00-README.md` … `13-appendix.md` — reviewed; 00 "Start here", 04 §0, 06 launch build sequence, 10 §4 and §6, 12 new decisions.
- `invitation-research/_handoff/backend-audit-20261204.md` — new: register and writer map.
- `invitation-research/_handoff/LATEST.md`, `IMPLEMENTATION-LOG.md`, `acceptance-matrix.md`, `invitation-research/_open-questions.md`, `invitation-research/_progress.md` — records.
- `invitation-research/_tools/safety/check-references.py` — nine retired paths registered as intentionally absent.
- `README.md`, `AGENTS.md`, `docs/systems/payment.md`, `docs/systems/template-catalog.md`, `docs/INDEX.md`, `.agents/skills/invitesion-template-harness/SKILL.md`.

## Tests run
Baseline, on the untouched tree `0f3ae0f`:
- `CI=true pnpm install --frozen-lockfile` — in the nested checkout (pnpm 12.3.4, inherited from the workspace scaffold): 322 packages linked, then exit 1 (`ERR_PNPM_IGNORED_BUILDS`). In a standalone copy (pnpm 10.34.3): exit 0 with a warning.
- `bash invitation-research/_tools/safety/commit-guard.sh` — FAIL: `.gitignore` lost the rule for `invitation-research/_private` (BA-016).
- `pnpm dev` — ready; fixture database 64 templates, 6 users, 7 invitations, 71 guests, 5 orders; `/`, `/templates`, `/rsvp`, `/pricing` → 200.
- `pnpm typecheck` — exit 0.
- `pnpm test` — 946 tests, 942 pass, 4 fail (`tests/w13-admin-page-asserts.test.ts` ×2, `tests/w16-admin-overview-links.test.ts` ×2).
- `python3 -B invitation-research/_tools/safety/check-references.py` — exit 1, 12 unresolved.

Database job steps, on the disposable database `invitesion_ci` (PostgreSQL 16.16, created empty for this run):
- migrate from empty, schema drift (`drizzle-kit generate` is a no-op), three seeds — ok.
- `verify-payment`, `verify-checkout-key`, `verify-coupons` — ok.
- `verify-workspaces` — FAILED while loading (`TypeError: (0 , import_google.Manrope) is not a function`); the job stops here.
- Run one by one afterwards: `verify-view-dedupe`, `verify-theme-entitlement`, `verify-host-analytics`, `verify-host-logs` (97 checks), `verify-wishes-book` (34), `verify-retention` (51; its Rust section skipped) — all ok.

After the changes of this pass:
- Focused: `pnpm exec tsx --test tests/b032-memorial.test.ts tests/p0-trust-fixes.test.ts tests/template-harness.test.ts tests/design-lock.test.ts tests/catalog-discovery.test.ts` — 60 / 60.
- `pnpm typecheck` — exit 0.
- `pnpm test` — 947 tests, 943 pass, 4 fail: the same four as the baseline (BA-001, BA-002) and nothing else; the added corpus pin passes. An intermediate run had a fifth failure caused by this pass (see "Corrections"), fixed before this run.
- `bash scripts/ci/research.sh` — exit 0, 10 / 10 steps: references 0 unresolved, commit guard OK, the four reproduction checks and four tool unit tests. At the baseline its first two steps failed.
- App job steps in a disposable copy of the project, dev server stopped, the job's placeholder environment — `pnpm harness families` PASS (4 manifests), `pnpm harness catalog` PASS (64 manifests, 0 failing), `pnpm build` exit 0 with 109 / 109 static pages and no out-of-memory line. The job's own unit-test step would stop on the four failing tests, so the steps were run one by one.
- Dev server after the build — started again from the checkout; `/`, `/templates`, `/rsvp`, `/pricing` → 200.
- Theme switcher on the registry (`themeSwitchOptions('tasyakuran', <a baby-shower theme>)`) — 19 options, 8 hidden (evidence for BA-006).

Not run: the `rust` job (no toolchain in this sandbox), the `product-gates` job (no browser bootstrap in this pass), anything with real Clerk, Mayar, Stripe or S3 credentials.

## Blockers and notes
- **PARTIAL — unit suite red (BA-001, BA-002).** Closes with step L1.1; no decision needed.
- **PARTIAL — package manager not pinned (BA-004).** Closes when the owner answers Q-O12 (pnpm version, allowed build scripts).
- **Corrections made during the pass.** (1) Removing `content/` broke `tests/w15-create-cta.test.ts`, which scanned that directory; found by the full suite, fixed by dropping the directory from its list. (2) The install finding was first written as "the documented install exits 1"; a standalone install showed that this holds only on pnpm 12, so BA-004 was reworded and lowered to P1.
- **PARTIAL — database job (BA-005).** Closes when `scripts/verify-workspaces.ts` loads again; every other step passes.
- **PARTIAL — Rust suite and product gates (BA-010).** Closes when both run on the release tree after `bootstrap-sandbox.sh` and rustup.
- **PARTIAL — Mayar (B-039).** Closes with a sandbox account and keys from the owner (Q-O14), then steps M1–M9.
- **Skills.** The Skill Issue backend catalog was reachable. No skill was installed or applied: the matching entries (API design, auth patterns, PostgreSQL table design, Stripe integration) are generic, the repository's own contracts and pins are stricter, and `SKILLS-LOCK.md` forbids unvetted third-party skills. Every area was reviewed manually.
- **Sandbox notes.** The checkout sits inside the workspace scaffold, which has its own pnpm workspace file; pnpm 12 then looks for the wrong lockfile importer. A local, untracked `pnpm-workspace.yaml` in the checkout (listed in `.git/info/exclude`) makes the checkout its own root. The workspace's `dev` script was pointed at the checkout so the preview serves Invitesion. A 4 GB sandbox cannot build beside a running dev server (pass 8); the build ran in a disposable copy with the dev server stopped, then the dev server was started again.
- **Durability.** Earlier sessions lost unpushed commits to sandbox resets. This pass ends with a git bundle and a patch for the owner, besides the local commits.
- No credential was created, requested or committed. All data was fictional.

## Next action for the next engineer
- **L1.1** (`invitation-research/09-masterplan/06-backlog.md`, "Launch build sequence"): make `app/(admin)/admin/[entry]/(console)/[...missing]/page.tsx` assert the administrator before `notFound()`, and update the name match in `tests/w16-admin-overview-links.test.ts`. Exit: `pnpm test` with 0 failures.
- Then L1.2 to L1.4, L2, and L4 as soon as the owner provides a Mayar sandbox account.
- Owner: push the branch or apply the patch; answer Q-O12 to Q-O15 in `invitation-research/_open-questions.md` §C.

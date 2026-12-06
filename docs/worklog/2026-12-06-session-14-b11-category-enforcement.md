<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-06 — Session 14: first implementation session (B.11 onward)
> WHAT: Worksheet of the first engineer session after the audit. Restores `develop` in a fresh sandbox (handoff §8, case 3), proves the baseline, then implements the masterplan one verified step at a time, starting at B.11 (a new invitation cannot start from an excluded category). If this session stops, the next one continues from "Next action".
> STATUS: IN PROGRESS
> OWNER: Operator (engineer)
> DEPS: docs/build/engineer-handoff-prompt.md, docs/build/phases.md, docs/build/contracts.md, docs/build/audit-register.md, docs/build/verification-register.md, docs/build/design-system.md, docs/build/decisions.md, AGENTS.md
> GREP: worklog, session 14, B.11, B.12, B.6, AR-04, category-excluded, EXCLUDED_CATEGORIES, sandbox reset, case 3, bundle
> UPDATED: 2026-12-06

## Goal sesi
Implement the masterplan from the handoff prompt, one verified step per commit, in the owner's order (D-093): B.11, then B.12, then B.6, then the next eligible steps of `phases.md`. No push, no deploy, no live payment. Fictional data only.

## Start state (recorded before any change)
- Sandbox: a stock scaffold with no repository (handoff §8, **case 3**). `git init -b develop`, `git fetch origin develop`, `git checkout -f -B develop origin/develop`; no bundle was handed over.
- `git rev-parse --abbrev-ref HEAD`: `develop`
- `git rev-parse HEAD`: `4e41dc2077e60a8648ed7bc38cf08c07ceda91b5`
- `git rev-parse 'HEAD^{tree}'`: `bdab7790ff8ba13eecb5cb5a0a6f4406802c9f3c`
- `git status --short` right after the checkout: ten untracked scaffold leftovers, exactly the ones the handoff names (`next.config.mjs`, `public/apple-icon.png`, `public/icon-dark-32x32.png`, `public/icon-light-32x32.png`, `public/icon.svg`, `public/placeholder-logo.png`, `public/placeholder-logo.svg`, `public/placeholder-user.jpg`, `public/placeholder.jpg`, `public/placeholder.svg`). Deleted; `git status --short` then printed nothing. `.gitignore` is the project's (1,654 bytes).
- **The remote moved since the handoff was written.** The handoff names `origin/develop` at `e60a6ca` (tree `d5ffc42`). The remote is at `4e41dc2`: a merge whose first parent is `e60a6ca` and whose second parent is `814fe6b` (a platform snapshot branch rooted at `d75f8f9`). Against `e60a6ca` it changes 18 files, all under `docs/` and `tools/research/`: it is the Session 13 review commit the handoff describes as local, pushed by the owner. The checked-in `docs/build/engineer-handoff-prompt.md` equals the brief the owner gave this session (text identical apart from the summary header).
- Named commits verified: `097aa89` → tree `18b53af…`, `51706b3` → tree `50f4bd7…`, `e60a6ca` → tree `d5ffc42…`; all three, `d31ce0d` and `f1a36e3` are ancestors of `HEAD`.
- **Proof 1** (`git diff --stat 51706b3 HEAD -- . ':(exclude)docs' ':(exclude)README.md' ':(exclude)tools/research'`): prints nothing.
- **Proof 2** (`git diff --stat 097aa89 HEAD -- app lib components services contracts templates scripts tests proxy.ts next.config.ts package.json pnpm-lock.yaml`): prints nothing.
- Tooling: `CI=true pnpm install --frozen-lockfile` exit 0 on pnpm 10.34.3 (15.4 s); Postgres 16 on `127.0.0.1:5433` (`scripts/dev/local-stack.sh pg`); rustc 1.100.1, cargo 1.100.1, clippy 0.1.100, rustfmt 1.11.0 under `/vercel/share/work/rust`.
- Preview (`pnpm dev`, fixture mode, Next.js 16.4.5): `/` 200, `/templates` 200, `/pricing` 200.

## Fase / task
Phase B of `docs/build/phases.md`: B.11 → B.12 → B.6 → B.13 → B.10 → B.7 → B.3 → B.1 → B.5 → B.14 → B.15 → B.16 → B.9, with A.9 and A.10 beside them.

## Rencana
1. B.11: one list (`EXCLUDED_CATEGORIES`), the refusal in the shared creation rule, vectors first (both suites red, then green), entry points that refuse before any row, the wizard's choices.
2. B.12, B.6, then the next eligible steps, each with its own verification, register row and commit.
3. A bundle after every two or three commits and before the turn ends.

## Progress log
- [x] Restore `develop` (case 3), delete the ten scaffold leftovers, prove the baseline, install the tooling, check the preview.
- [x] Engine baseline on this machine, before any change: `CI_WITHOUT_RESEARCH=1 CI_ONLY='migrate|toolchain|^test ' bash scripts/ci/local.sh rust` on tree `bdab779`: `test (services/api)` ok in 176 s (cold build), 146 of 146.
- [x] **B.11, implementation** (the record of its verification follows in its own commit, so that the tree the jobs ran on is a committed tree):
  - (a) One list: `HIDDEN_CATEGORIES` renamed to `EXCLUDED_CATEGORIES`; `isExcludedCategory`, `creatableTemplateBySlug`.
  - (c) Vectors first: 23 new decisions plus `excludedCategories` and `activeEventTypes` in `contracts/vectors/creation-rules.json`, with the contract's refusals as the expectation while neither rule existed. **Both suites red on the same case:** TypeScript `actual { kind: 'write' }` and Rust (engine sources untouched) `left: {"kind":"write"}`, expected `category-excluded`, for "an excluded category is refused: aqiqah-khitanan".
  - (b) The shared rule in `creationDecision` and `creation_decision`: refuses first and alone. `scripts/api/creation-vectors.ts --check` then found the red vectors identical to what the rule derives; both suites green.
  - (d) Entry points: the wizard page, its preview and save pages (404 / no draft waiting), its actions (answered as an unknown theme, no cookie), the dashboard's `use` page and `useTemplate` (`error=category`, never passed on to the wizard), the lookup `getTemplateRowBySlug` (nothing, before any row), the one entry `createDraftInvitation` (before a writer is selected).
  - (e) The wizard offers themes of active categories only; the home quick-start already named active forms only and is now pinned.
  - `scripts/verify-creation-api.ts`: B-032's creation checks (a memorial and a syukuran draft, now forbidden) became the B.11 acceptance.

## File diubah
- `docs/worklog/2026-12-06-session-14-b11-category-enforcement.md` — this worksheet.
- B.11 code: `lib/catalog/discovery.ts`, `lib/invitation/creation-rules.ts`, `creation.ts`, `create-api.ts`, `template-sync.ts`; `app/buat/[slug]/page.tsx`, `app/buat/pratinjau/page.tsx`, `app/buat/simpan/page.tsx`, `app/buat/actions.ts`; `app/(customer)/dashboard/templates/use/page.tsx`, `…/templates/actions.ts`; `services/api/src/content/creation.rs`, `create.rs` (the 422 description), `services/api/openapi.json` and `lib/api/schema.d.ts` (regenerated, one description line each).
- B.11 vectors, checks and tests: `contracts/vectors/creation-rules.json`, `scripts/api/creation-vectors.ts`, `scripts/verify-creation-api.ts`, `scripts/discovery-leak-sweep.ts` (the renamed import), `tests/b11-excluded-categories.test.ts` (new), `tests/b037-creation-rules.test.ts`, `tests/b037-creation-writer.test.ts`, `tests/catalog-discovery.test.ts`, `tests/category-dna.test.ts`, `services/api/tests/creation_vectors.rs`.
- B.11 documents of behaviour: `docs/systems/template-catalog.md`, `docs/build/design-system.md` (DS-08).

## Test dijalanin
- The two identity proofs on `4e41dc2`: both print nothing.
- `curl` of `/`, `/templates`, `/pricing` on the preview: 200, 200, 200.
- B.11 on the working files, before the commit: `pnpm typecheck` exit 0; `pnpm test` 957 of 957 (947 + 10 new); `cargo fmt --check` exit 0; `cargo test --test creation_vectors` 4 of 4; `npx tsx scripts/api/creation-vectors.ts --check` "creation vectors current".
- B.11's own second command on the working files: `CI_WITHOUT_RESEARCH=1 CI_ONLY='migrate|toolchain|^test |api binary|creation end to end' bash scripts/ci/local.sh rust`: engine suite 147 of 147; the first run of the rewritten check stopped at its own bug (it passed JSON through `sql.json`, which the shared Drizzle-patched client does not take; the project's form is `${JSON.stringify(value)}::text::jsonb`); after the fix `verify-creation-api: all 56 checks passed`, 18 of them B.11.
- B.11 in the running preview (fixture mode, `agent-browser` and `curl`). Wizard flag on (`FLAG_CREATION_WIZARD=on` in the process environment only): `/buat/<slug>` answers 404 for each of the 11 templates of an excluded category and shows the root not-found screen; `/buat/pratinjau?tema=<excluded>` 404, `?tema=sage-garden` 200; `/dashboard/templates/use?slug=doa-khusyuk` and the picker's "Use theme" on the Doa Khusyuk row both land on `/dashboard/templates?error=category` with the alert "That theme could not be used. Please pick another one.". Wizard flag off (the preview's default): the same refusal, and `/dashboard/templates/use?slug=sage-garden` creates a draft and opens `/dashboard/invitations/8/edit` (the fixture holds seven invitations, so the refusals had created none).
- **Not rendered in a browser:** the wizard page of an active template. With the flag on in fixture mode it answers 500, on the baseline commit as well: see AR-50 below.

## Keputusan kecil yang bisa dibatalkan owner dalam satu baris
- **A deprecated alias `HIDDEN_CATEGORIES` stays exported from `lib/catalog/discovery.ts`.** `tsconfig.json` type-checks `invitation-research/`, whose frozen copy of the leak sweep imports that name; the archive must stay intact (handoff §6). No product file reads the alias (pinned by `tests/b11-excluded-categories.test.ts`) and it leaves with the archive.
- **A template row seeded before the catalog whose category is a core event type is judged as that form**, so a row with category `aqiqah` or `khitanan` is refused like the form itself (`decisions.md` §7 point 3: both stay in the enum only so that stored records resolve). The vector that pinned "a row seeded with a core category (aqiqah) creates that type" now pins the refusal, and a `tasyakuran` row keeps the positive case.
- **`/buat/pratinjau` and `/buat/simpan` refuse too**, although B.11's file list names only the wizard page and its actions: they are the same wizard, and a preview of a draft that cannot start would be a page of an excluded category.
- **Two commits per step:** the implementation, then the record of its verification, so that the tree id written into `verification-register.md` and `audit-register.md` is the committed tree the jobs ran on (they run from a `git archive` export of the first commit).

## Blocker / catatan
- **New finding, AR-50 (recorded in `audit-register.md` with B.11's record): the wizard cannot be reviewed in the preview.** `app/buat/[slug]/page.tsx` calls Clerk's `auth()` directly (line 46 on `4e41dc2`, line 50 now), the only file under `app/` that imports it. Fixture mode runs the proxy without Clerk, so with `FLAG_CREATION_WIZARD=on` the page answers 500 ("Clerk: auth() was called but Clerk can't detect usage of clerkMiddleware()") for every creatable template. Not caused by B.11 and not fixed inside it; production with Clerk's proxy is not affected by this cause. Owner of the fix: E.7 (the pre-sign-in wizard); F.5 decides the flag's launch value.
- **Sandbox file reader.** The platform's file reader returns the stock scaffold's copy of paths that existed in the scaffold (seen on `package.json`) although the file on disk is the project's. Read and check those paths through the shell (`package.json`, `tsconfig.json`, `.gitignore`, `app/layout.tsx`, `app/page.tsx`, `app/globals.css`, `components.json`, `components/ui/button.tsx`, `lib/utils.ts`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `postcss.config.mjs`), and run `git status --short` before every commit.
- Stopping the background task that runs `pnpm dev` leaves `next dev` and `next-server` alive; end them by process before a job that needs the memory.

## Next action (buat penerus)
- Continue at the first unchecked line of the progress log.

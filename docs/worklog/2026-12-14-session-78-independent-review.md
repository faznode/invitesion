<!-- SUMMARY (first 7 lines — greppable) -->
# Session 78 — independent review of AR-130–132 and the customer dashboard targets
> WHAT: Separate-session review of session 77's venue aliases (AR-130), coverage guard (AR-131) and panel recovery (AR-132); AR-133 left open; AR-134 found; DS-03 measured rendered and fixed across the shell and five dashboard pages; postgres driver 3.4.11; two git flattenings recovered.
> STATUS: DONE locally (see "Blockers and next action")
> OWNER: Engineering, a different session from the session 77 implementation
> DEPS: ../build/progress.md, ../build/audit-register.md, ../build/verification-register.md, ../build/design-system.md, 2026-12-12-session-77-venue-review.md
> GREP: AR-130, AR-131, AR-132, AR-133, AR-134, DS-02, DS-03, customer shell, dashboard targets, postgres 3.4.11, flattened git, raw offset, venue zone
> UPDATED: 2026-12-14 UTC (third turn)

## Session goal and phase
Review, not release. Verify the transfer, check session 77's corrections with controls of my own, and take the next DS-03 surfaces. No real data, provider, flag, price, design, push, deployment, bundle or artifact. C and D stay on owner hold; E.7 and F.1–15 stay open. The theme designs are mocks (owner, restated this turn): only the dashboard chrome around them was changed, never a theme.

## Start state
- The sandbox was a stock scaffold with no repository (handoff §8, case 3). The starter files were moved to `/tmp/starter`, not deleted.
- GitHub `develop` was `ebc9b8f` / tree `ba5006f`, the owner's merge of sessions 75–77. Its tree equals `0b49fa0`, the final session 77 documentation commit that the session 77 log reported as unconfirmed. **It is confirmed: nothing of session 77 was lost.**
- `.gitignore` is the project's (identical to `HEAD`). `bash scripts/dev/commit-identity.sh --check`: 0 commits above `origin/develop`, 0 that GitHub would not mark Verified.
- Dependencies installed (`pnpm install --frozen-lockfile`, exit 0), local PostgreSQL started on 5433.

## Final commits (above `origin/develop` `ebc9b8f`)
| Commit | Tree | Change |
|---|---|---|
| `7f2051f` | `c306ab577506d4b45e877b81bb224d29be4b8f8b` | DS-03 customer shell |
| `f5d7beb` | `e5b2422354929eef9ae912ba31d55ef0fd7d77b4` | DS-02 question editor roles |
| `4635848` | `11671b0a7eff789e7b4662e96fddf73f40b4ba0d` | `postgres` ^3.4.11 |
| `cf8f550` | `e0e9ce6b17f54e96bfbcfbec97d1ec60e8ff94b0` | DS-03 dashboard overview |
| `ee78075` | `673f5df62ed1ece66a734c730dfba215646d3f1f` | DS-03 invitations list |
| `a3d6ebe` | `b218611c841417d3e3ae10dee72214f0d0b50a38` | DS-03 templates and profile, lucide field icons |
| records | — | this worksheet and the build records |

Commit hashes changed twice (see "Git history flattened"); trees are the stable identity. The first four trees are byte-identical to the ones recorded in earlier turns.

## Plan and progress log
- [x] Transfer verified (above). No restore beyond the clone; no history rewrite.
- [x] AR-130 reviewed with an independent probe (below). Holds for its stated scope; one new reachable class found and recorded as **AR-134**.
- [x] AR-131 reviewed with six mutations of a scratch copy of `docs/` against the real `scripts/check-build-coverage.mjs` (below). Holds.
- [x] AR-132 focused suites re-run: the six scheduling, Manage Center, coverage, F.2 and clock files passed 32/32 with the job's placeholder environment. The session 77 controlled-response exercise was not repeated (identical inputs, no new code on that path).
- [x] AR-133 left **open**, as the handoff requires: no fresher time-zone data set was available in this sandbox, so no new comparison was made and no runtime change proposed.
- [x] DS-03 shell, overview, invitations list, templates and profile: measured rendered at 360 px and fixed; `guests` already clean.
- [x] DS-02 question editor roles.
- [x] `postgres` 3.4.11: removes the dev `TimeoutNegativeWarning`.

## AR-130: independent probe
Twenty venue settings (`WIT`, ` wit `, `wita`, `Asia/Ujung_Pandang`, `asia/jakarta`, `ASIA/JAYAPURA`, `Asia/Calcutta`, `Asia/Kolkata`, `America/Buenos_Aires`, `US/Eastern`, `Europe/Kiev`, `Etc/GMT-7`, `CST`, `-07:00`, `+0700`, `GMT`, `utc`, `Asia/Pontianak`, empty, null) × eight stored values. Compared the editor's wall time (`toDateTimeLocal(value, pickerZoneFor(value, zone))`, exactly as `editor-datetime.tsx` calls it) with the guest page's (`formatEventTime`).

- Every `Z` value and every Indonesian offset (`+07:00`, `+0700`, `+08:00`, `+09:00`) agreed for every setting, aliases and case variants included. This is the scope AR-130 claims, and it holds.
- 51 disagreements in four value classes. Two are **unreachable**: an offset-less value and a lowercase `z` are refused by `z.string().datetime({ offset: true })` in `lib/invitation/detail-config.ts` (checked), so no writer can store them.
- Two are **reachable** and are the same class: a schema-valid non-Indonesian offset that does not match the venue zone. Example: `2027-04-10T16:59:00+00:00` with venue `WIT` shows **16:59 UTC+00:00, Saturday** on the guest page and **01:59, Sunday 11 April** in the editor; `2027-12-31T23:30:00-03:30` with `WIT` shows 31 December on the guest page and 1 January 2028 in the editor. A host reaches it by saving a time under one foreign venue and then changing the venue zone in Settings. The guest reader keeps the stored wall time on purpose (`matchingInternationalZone`, "keep the stored wall time when they disagree"); the editor converts to the configured zone. **Recorded as AR-134.** Not fixed here: which reading is right decides what the host report day, the calendar file and the engine show too, and it was not decided in AR-129/130.

## AR-131: negative controls
A scratch copy of `scripts/check-build-coverage.mjs` and `docs/` under `/tmp/cov`, one mutation per run:

| Mutation of `coverage.md` | Exit |
|---|---|
| E.4 and E.7 states swapped | 1 (expected Complete) |
| E.4 state lowercased | 1 |
| E.4 row replaced by a duplicate E.7 row (same count) | 1 (duplicate coverage) |
| E.4 row duplicated | 1 (duplicate coverage) |
| E.4 id cell padded with a space | 0 (cell trimmed; same meaning, acceptable) |
| unchanged | 0 |

## DS-03: customer shell
`app/(customer)/dashboard/customer-shell.tsx`: phone menu button 40 → 44 px, header profile link (36 px avatar) → 44 px square target with the avatar centred, drawer close 36 → 44 px, sign-out `min-h-10` → `min-h-11`, brand link `min-h-11`. No colour, copy, route or guard changed; the drawer's `useModalDrawer`, the inert header/main/sidebar, the trigger focus return and the initial focus are pinned by `tests/ds03-customer-shell-targets.test.ts` (6/6). The six existing tests that read the shell passed with it (47/47 together).

**Rendered at 360 × 780** (fixture mode, cookie `ivs-fixture-role=customer`, fictional host): menu 44 × 44, profile 44 × 44; drawer open: brand 104 × 44, close 44 × 44, four nav links 239 × 44, profile card 221 × 52, sign out 221 × 44. Opening moved focus to Close and made `main` inert; Escape returned focus to the menu with `aria-expanded="false"` and `inert` lifted. Scroll width 360. Screenshots stayed under `/tmp/agent-browser/`.

## DS-03: rendered sweep of the dashboard pages
Same method; standalone controls in `main`, inline links inside a sentence excluded (WCAG 2.5.8 inline exception).
- **Overview** (`page.tsx`): New invitation 38 px, Open invitation 36, See all 20 tall, Browse the guides and the support email 40; first-run (`new-host`) Choose a theme 40. All six `min-h-11` with a 2 px focus outline (`cf8f550`). Re-measured: nothing below 44 in either state. `tests/ds03-dashboard-overview-targets.test.ts` 6/6 on the fix, 0/6 on the parent.
- **guests**: nothing below 44, scroll width 360. No change.
- **invitations**: Build an event, Edit invitation, Planner, View live page, Publish, Unpublish at 40 px. Ten `min-h-10` → `min-h-11` and one unsized link sized (`ee78075`, class-only). Re-measured: all 20 actions at least 44. `tests/ds03-invitations-list-targets.test.ts` 2/2 on the fix, 0/2 on the parent; the three existing page tests 22/22.
- **templates** (dashboard chrome only, the theme cards are mocks): Use theme and Open my invitations 40 px → 44 px; Open my invitations had no focus outline and now has one (`a3d6ebe`). Re-measured: nothing below 44.
- **profile**: the six text inputs measure 20 px, but each sits in an `h-11` box inside its `<label>`, so the clickable target was already 44 px (re-measured: six boxes at 44); not changed. Changed (`a3d6ebe`): Save 40 → 44, the file input 38 → 46, the consent checkbox 16 → 20 px with `accent-brand-600` and a visible focus outline (the old `focus:ring-*` drew nothing without the forms plugin), the consent label `min-h-11` (60 rendered). The six emoji field icons became lucide `User`, `Mail`, `Phone`, `MessageCircle`, `AtSign`, `AtSign` at 16 px, `aria-hidden` (design system: no emoji icons). `tests/ds03-templates-profile-targets.test.ts` 3/3 on the fix, 0/3 on the parent; `w13-admin-page-asserts` still passes; English-only OK (133 lines in 35 files, unchanged).

## DS-02/03: nested registration question editor
`app/(customer)/dashboard/invitations/[id]/manage/question-editor.tsx`. DS-03 already held: the input, select, icon buttons (move, delete, delete option), add buttons and check rows are all `h-11` / `min-h-11`. DS-02 did not: 33 raw palette classes. One deterministic replacement mapped them to the roles `module-config-panel.tsx` uses (`text-foreground`, `text-muted-foreground`, `border-border`, `bg-card`, `bg-muted`, `text-destructive`, `aria-[invalid=true]:border-destructive`); the diff is class-only, read line by line. The amber change notes stay: `app/globals.css` has no caution role, and adding one is a design-system decision. `f5d7beb`. `tests/ds02-question-editor-roles.test.ts` with the question-authoring tests: 12/12.

## Driver warning
The rendered pass showed a dev overlay issue: `TimeoutNegativeWarning: -288324 ms` under `CustomerLayout`. Cause: `postgres` 3.4.5 `src/connection.js:353` reconnects with `setTimeout(connect, closedDate + delay - performance.now())`; when the 20 s `idle_timeout` closed a connection longer ago than the back-off, the delay is negative and Node warns (it then fires after 1 ms). Harmless but noisy, and not the sandbox clock. 3.4.11, inside the existing `^3.4.5` range, has `Math.max(0, …)` in `reconnect()`. Bumped to `^3.4.11` (`4635848`; only `package.json` and the lockfile). **Job `database` on tree `11671b0`: PASS in 42 s.** The restarted preview served about 30 requests with idle gaps past the pool timeout and logged no warning.

## DS-07: loading boundaries (inventory only)
Two `loading.tsx` files exist: `app/(customer)/dashboard/invitations/[id]/loading.tsx` and `app/(admin)/admin/[entry]/(console)/activity/loading.tsx`. The first already covers every nested invitation route. Uncovered: the dashboard root, `event-blueprint`, `guests`, `invitations`, `planner`, `planner/[id]`, `profile`, `receipts`, `receipts/[number]`, `templates`, `templates/use`, `workspace`. **Not built, on purpose:** a boundary at `dashboard/` would stream every one of those pages, and a `notFound()` after streaming starts no longer answers 404 (job `app`'s B-011 checks and the leak sweep read those statuses). The next step is per segment, below its access check, and only where the page has no `notFound()` path, or with that path resolved before the boundary; check each with a served build.

## Git history flattened by the platform (twice)
- **Second turn start:** `.git` held one commit, "Initial commit from v0" on `master`, no remote; the working tree was intact; `.gitignore` had been replaced by a short stub.
- **Third turn start:** the same flattened `.git`, and the working tree itself was back at the end of the **first** turn: the second turn's driver bump, overview and list fixes, their tests and every second-turn record edit were gone. The fixed pages survived as `/tmp/page.fixed` and `/tmp/list.fixed` (scratch copies from the mutation checks); they were checked to differ from the checkout only by size and focus classes, then restored. The overview test was rewritten byte for byte from the turn's transcript (its tree reproduced exactly); the list test was rewritten (the list tree is new).
- **Recovery, both times:** move the flattened `.git` aside (`/tmp/v0-flattened-git*`), `git init -b develop`, fetch `origin/develop`, `git reset` (keeps files), `git checkout -- .gitignore`, re-commit in the recorded order, compare each tree hash with the record. No push and no bundle (owner rules).
- **Lesson for the next agent:** at the start of every turn check `git log -1` first; if it says "Initial commit from v0", also check that the previous turn's files are in the tree (`git diff --stat origin/develop` against this worksheet's commit table) before doing anything else. Keep scratch copies of each fixed file under `/tmp` until the turn's records are committed.

## Files changed and tests run
- Code: `customer-shell.tsx`, `invitations/[id]/manage/question-editor.tsx`, `dashboard/page.tsx`, `invitations/page.tsx`, `templates/page.tsx`, `profile/page.tsx`, `package.json`, `pnpm-lock.yaml`.
- Tests: `ds03-customer-shell-targets`, `ds02-question-editor-roles`, `ds03-dashboard-overview-targets`, `ds03-invitations-list-targets`, `ds03-templates-profile-targets`.
- Records: this worksheet, `../build/progress.md`, `../build/audit-register.md`, `../build/verification-register.md`, `../build/design-system.md`, `../build/engineer-handoff-prompt.md`.
- Job `app` on tree `c306ab5`: **PASS 8/8 in 588 s**, 1,607/1,607. Log SHA-256 `60083ec90120d11ddf6238ad5b4e18679a4a6f3be115c1e323a9c29dfef1fedf`.
- Job `app` on tree `e0e9ce6` (overview, includes shell, editor, driver): **PASS 8/8 in 535 s** (re-read this turn from the surviving wrapper log `s78-app2.log`, SHA-256 `70249aa104e4004077ce47a3fa2293ad460485413680a5c959d953f0db393b05`). The second turn recorded 1,615/1,615 on both clocks and `ci-app.log` SHA-256 `a62847ff…f426`; that job log was overwritten by the next run, so those two figures are as recorded, not re-checked.
- Job `app` on tree `b218611` (final code): **PASS 8/8 in 514 s**, 1,620/1,620 on both clocks, build, storage refusal and leak sweep ok. Job log SHA-256 `c32e3bf7153a1884bc0c2547d7026e9ef6b2a5ff69d0dd5ea043467e3c9fc45e` (kept as `s78-ci-app3.log`)
- Job `database` on tree `11671b0`: PASS in 42 s.
- None of these is an F.10 receipt.

## Blockers and next action
[Queue](../build/progress.md#4-next-eligible-steps-in-order). AR-130–132 independently reviewed; the dashboard's DS-03 sweep (shell + six pages) is done; do not repeat either. Next: an owner or architect reading for AR-134 (stored wall time or venue clock for a non-matching foreign offset), then one shared rule with vectors for editor, guest page, report day, calendar file and engine. Design: DS-02 on the dashboard pages' raw palette. Palette-class counts at `b218611` (`bg|text|border|ring|from|to|outline` × `slate|gray|white|rose|amber|emerald|red|brand`): overview 84, invitations 111, customer shell 82, templates 39, profile 33, receipts 30, guests 25, workspace 1, planner 0. `brand-*` is the project's own scale; decide first whether it counts as a role or must map to `primary`, then replace page by page with a class-only diff, as `f5d7beb` did, then DS-07 per segment, then the same rendered sweep on `receipts`, `planner`, `workspace` and `event-blueprint`. AR-133 stays open until current zone rules agree on staging. C and D held.

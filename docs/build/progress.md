<!-- SUMMARY (first 7 lines — greppable) -->
# progress.md — the live progress ledger: done, in flight, next
> WHAT: The one page that answers "where do I start?" without reading a session transcript: the checkpoint, the task in flight with what is finished and what is left of it, every step of the build order with its state and its proof, and the next eligible steps. The running session updates it when a task STARTS and when it ENDS, in the same commit as the work.
> STATUS: LIVE. Last update: 2026-12-07 17:28 UTC, sixteenth session, second turn. **Step B.1 (the occasion registry) is IN FLIGHT: it was built and checked once, the sandbox replaced the machine at 17:23, and only the registry file is back on disk. §2 lists what is left, in order.** Before it: steps B.7, B.3 and A.10 verified and recorded on tree `ef378a1`; step A.9 closed on tree `4689a54`.
> OWNER: The engineer of the running session
> DEPS: phases.md, engineer-handoff-prompt.md, verification-register.md, audit-register.md, leak-register.md, ../worklog/
> GREP: progress, ledger, live state, in flight, resume, next step, where to start, checkpoint, handoff, done, open
> UPDATED: 2026-12-07

## 0. How this page is kept
- **When a task starts:** write it into §2 with the UTC time, the files it will touch and its checklist, and set its row in §3 to IN FLIGHT. Commit that with the first change, or alone.
- **When a task ends:** tick its checklist, set its row in §3 to DONE with the tree and the proof, put the next task into §2 or leave §2 saying "nothing in flight", move §1 forward, add one line to §5. Same commit as the step's record.
- **A turn can end without warning** (the hosting sandbox stops a turn near 27 minutes, replaces `.git` with a one-commit snapshot and exports the working files; the owner merges that export). What is neither on this page nor in the working files is lost to the next session. Never leave §2 without its "left to do".
- **This page states; it does not prove.** The proof of a step is `verification-register.md` §2; its specification and the order of work is `phases.md`; a finding is `audit-register.md`. Where they disagree with this page, they win and this page is corrected in the same commit.
- **A pasted handoff prompt can be older than the repository.** This page in the repository is newer than any paste: where the two disagree, this page wins.
- State words: DONE (verified on a named tree), IN FLIGHT (started; §2 says what is left), OPEN (buildable now), OWNER (needs an owner answer; work continues around it with the stated default), PROVIDER (needs an external account), BLOCKED (needs an earlier step).

## 1. Checkpoint
| | |
|---|---|
| Branch | `develop` of `https://github.com/faznode/invitesion` |
| Commit on the remote when the sixteenth session started | `582ae22c171b97d4c428e7464f6bedb4ed09957d`: the owner's merge of the fifteenth session |
| Its tree | `ef378a15603e2540f9a014f533e64866dabdb349` |
| Jobs on that tree | **`app` PASS (7 of 7 steps, unit suite 1007 of 1007), `database` PASS (15 of 15), `rust` PASS (22 of 22, the engine's suite 153 of 153)**, sixteenth session, one machine (`verification-register.md` §2) |
| On top of it, the sixteenth session | documents; step A.9 (`scripts/check-docs-links.mjs`, one new test; tree `4689a54`, `pnpm test` 1014 of 1014). No product code differed from tree `ef378a1` when the first turn ended (tree `44738bd`). **The second turn adds one product file, `lib/occasions/registry.ts`, which nothing imports yet** (§2). |
| How the session's work reaches the owner | the sandbox's export of the working files, which the owner merges; and a bundle of the session's commits (`engineer-handoff-prompt.md` §8) |
| A new session checks | `git log --oneline -3` on `origin/develop`: when the owner has merged the sixteenth session, its tree holds this page with the same §3. Then run nothing again: start at §4 |

## 2. In flight
**Step B.1, the occasion registry: IN FLIGHT.** Started 2026-12-07 17:10 UTC (sixteenth session, second turn). It was built once and lost with the machine at 17:23; only its first file is back.

**What happened, so that nobody trusts a file that is not there.** By 17:20 the step was implemented, checked at unit level and committed as `993ff05` (tree `ef40ca4`). At 17:23, three minutes into job `app`, the hosting sandbox replaced the machine (handoff §8, case 5). The working files returned to the state of the turn's start; `/vercel/share/work` was gone with the toolchains, the logs and every bundle, among them the only copy of that commit; so was the artifacts folder. Nothing of the step was on disk. The restored files were then proven to be the first turn's tree `44738bd`, and `develop` was given a parent again: commit `3e75761`, that same tree on the owner's merge `582ae22`.

**On disk now:**
- [x] `lib/occasions/registry.ts`, written again from the session's transcript: 27 occasions (23 active, 4 excluded), 5 groups, 6 forms, 17 aliases. It imports nothing and **nothing imports it yet**, so no behaviour has changed and the unit suite is as it was. Checked on the file as written again (17:27 UTC): `pnpm typecheck` exit 0; read directly, it holds 27 distinct ids, the four excluded in the owner's order, menus of 3, 1, 3, 12 and 4, 27 distinct addresses and 17 distinct aliases, and `activeOccasionFor` answers `conference` for "Webinar" and nothing for `syukuran`. Its equality with the lists still kept by hand is NOT proven on this file: that is the test of item 3.

**Left to do, in an order in which every stop is a green state:**
1. [ ] **The derivations, in one change.** `lib/invitation/templates.ts`: `export type TemplateCategory = OccasionId;` and `templateCategoryLabels` as `Object.fromEntries` of each occasion's `id` and `labels`. `lib/invitation/template-event-types.ts`: `CoreEventType = OccasionProfile`, `CORE_EVENT_TYPES = OCCASION_PROFILES`, `templateEventTypes` from each `profile`. `lib/catalog/discovery.ts`: `EXCLUDED_CATEGORIES = excludedOccasions().map((occasion) => occasion.id)`, `CatalogGroupId = OccasionGroupId`, `CONFIGURABLE_PLACEMENTS` from the entries with `reviewable`, `CATALOG_GROUPS` from `OCCASION_GROUPS` and `occasionsInGroup`; `FIXED_PLACEMENTS`, `GROUP_LABELS` and `configuredCategories` leave. `app/marketing-registry.ts`: `EVENT_TYPE_CATEGORY` as `Object.fromEntries` of each `pages.eventType` and `id`, still declared before `marketingPages`; six titles leave `eventTypesTitles` because they are aliases now: Customer appreciation, Brand activations, Summits & forums, Field marketing, Donor stewardship, Anniversary parties (50 to 44 titles, 46 to 40 pages). `next.config.ts`: `redirects()` returns, for every alias of an active occasion, `/event-types/<alias>` to `/event-types/<its page>`, permanent (17). Every exported name stays; no reader changes.
2. [ ] **The pins that move with it, in the same change:** `tests/b12-excluded-pages.test.ts` (`built.size` 46 to 40) and `tests/b022-claims.test.ts` (`[50, 28, 14]` to `[44, 28, 14]`, `[46, 28, 14]` to `[40, 28, 14]`).
3. [ ] **A new file `tests/b1-occasion-registry.test.ts`, to create again, with seven tests:** the computed lists equal the lists as they stood, pinned as literals, value for value and in order; each list is the registry read one way; the registry's rules (two states, a group exactly when active, gapless positions per list, a known form, every template in an occasion, the file imports nothing); the page table (27 addresses, none shared, `corporate` and `anniversary` named once, a page exactly for an active occasion, 44 titles, 40 pages, 17 titles without a category); aliases (one occasion each, never an id, an address or a title, none on an excluded occasion, `activeOccasionFor`); the 17 redirects; the four files read the registry and keep no list.
4. [ ] `pnpm typecheck && pnpm test`; `scripts/api/creation-vectors.ts --check` must say current.
5. [ ] Jobs `app`, `database`, `rust`. **PostgreSQL and the Rust toolchain left with the machine: install them first (handoff §3), and start the jobs in the turn's first five minutes.**
6. [ ] The served proof: `curl -sI localhost:3000/event-types/anniversary-parties` answers 308 to `/event-types/wedding-anniversaries`. Restart the preview after the last edit to `next.config.ts`: it restarts on the first edit and serves that half.
7. [ ] Records: `phases.md`, `verification-register.md` §2, AR-49 (closed for its duplicate, its missing category and its six synonyms; `holiday-parties` stays with B.2, the 16 audience pages with E.6), LK-30, `contracts.md` §9, `category-crosswalk.md` §3.1, `docs/systems/template-catalog.md`, `decisions.md` (the readings below), the worklog; and a new `AR-` row for the finding below.

**Where the lost text is.** The session's transcript holds the full test file and every edit, and a new session in the same chat can read it in its saved conversation history. Without it, the list above and the registry's own comments are enough to write them again.

**The engineer's readings, each undone in one line of the registry:** `corporate`'s page is the existing "Internal meetings & trainings" (the first label `category-crosswalk.md` §2.4 lists under it); `anniversary` keeps `wedding-anniversaries`, the address with hand-written text, and `anniversary-parties` is its alias; `donor-stewardship` resolves to `community-event` (`category-crosswalk.md` §2.5 lists it there; AR-49 also named `gala`); an alias address answers a permanent redirect, because a page that existed keeps its URL (`tests/b022-claims.test.ts`), and the six retired pages carried the generic fallback text only; until E.1 `profile` is today's form and an occasion holds no `defaults`; `position` is new data, because the menu order inside a group and the order of the owner's excluded list both differ from the catalog's order and the shared creation vectors carry the latter.

**Results on the lost machine, for orientation only; they prove nothing about files written after it.** With the registry written and the lists still kept by hand, the test's three equivalence tests passed and the rest failed on AR-49's two defects. After the derivations: the step's test 7 of 7, the six suites that read the lists 44 of 44, `pnpm typecheck` exit 0, the creation vectors current, and Next's own loader returned the 17 redirects in the development and the build phase. The full suite stood at 1018 of 1020 before the last two edits; job `app` had passed its typecheck step when the machine went.

**Found beside the step, not fixed:** `tests/b019-image-variants.test.ts` ("generation is flagged and best-effort") depends on the machine. `tests/support/render-guest-page.ts` sets its unreachable `POSTGRES_URL` only when none is set (`??=`); when the shell exports the preview's fixture database (`127.0.0.1:54329`) and the preview runs, the enqueue reaches a database and the test fails: 11 of 12, and 12 of 12 with `env -u POSTGRES_URL`, on the same files.

## 3. Ledger
The owner's order inside Phase B is D-093. Rows are in the order of work, not of their ids.

### Phase A — baseline and tooling
| Step | State | Verified on tree | What | Proof, or what it waits for |
|---|---|---|---|---|
| A.1 | DONE | before the audit | The administrator catch-all checks the role | `phases.md` A.1 |
| A.2 | DONE | 2026-12-05 | Package-manager policy | `phases.md` A.2 (D-084) |
| A.3 | DONE | 2026-12-05 | The workspace database check loads outside a build | `phases.md` A.3 |
| A.4 | DONE (tooling) | `18b53af` | Rust toolchain and browser tools | `phases.md` A.4 |
| A.5 | DONE | `50f4bd7` | Backend baseline: jobs `app`, `database`, `rust` on one tree | `verification-register.md` §2, sixth session |
| A.6 | DONE | 2026-12-05 | Checks no longer depend on `invitation-research/` | `phases.md` A.6 (D-085) |
| A.7 | OWNER | — | Guest page weight inside its budgets (frontend track) | Q-O19; holds no backend step |
| A.8 | DONE | 2026-12-05 | Own-fixture chains FX-01 to FX-04 | `verification-register.md` §2, ninth session |
| A.9 | DONE | `4689a54` | The docs link check judges a cited path in its own cell or sentence (AR-36) | `verification-register.md` §2, sixteenth session |
| A.10 | DONE | `ef378a1` | The Rust toolchain is pinned; job `rust` installs and uses that release (AR-26) | same |
| A.11 | DONE | `a14a53b` | No unit test depends on the second it runs in | `verification-register.md` §2, fourteenth session |

### Phase B — category enforcement, leaks, the occasion registry
| Step | State | Verified on tree | What | Proof, or what it waits for |
|---|---|---|---|---|
| B.11 | DONE | `a8993c1` | A new invitation cannot start from an excluded category (AR-04) | `verification-register.md` §2, fourteenth session |
| B.12 | DONE | `6482ac1` | An excluded category has no public page (AR-39) | same |
| B.6 | DONE | `1a7662a` | The design lock in the shared write path, both writers (AR-11, LK-20) | `verification-register.md` §2, fifteenth session |
| B.13 | DONE | `e399ad2` | The active period: one rule, pinned at its boundary (AR-40 for its rule) | same |
| B.10 | DONE | `ff06d27` | Authorization coverage pin (AR-02) | same |
| B.7 | DONE | `ef378a1` | A production process without object storage ends with code 1 (AR-13, LK-14) | `verification-register.md` §2, sixteenth session |
| B.3 | DONE | `ef378a1` | Only themes of active categories are offered, and the writers refuse the rest (AR-03, LK-03) | same |
| **B.1** | **IN FLIGHT** | — | Occasion registry (LK-30, AR-49; D-080 proposed) | §2: built once, lost with the machine; the registry file is back, the rest is listed |
| B.5 | OPEN | — | `robots.txt` and sitemap from the registry (LK-06) | after B.1 |
| B.14 | OPEN | — | Canonical signed-in first-run path and honest readiness strip | prerequisite B.11 (done) |
| B.15 | OPEN | — | Manage center consolidation and strict-schema fixes (AR-43, AR-45, AR-46, AR-47) | after B.14 |
| B.16 | OPEN | — | WhatsApp tone presets, sent filter, copy fallback, live link preview | prerequisite B.15 |
| B.9 | OPEN | — | Leak sweep as a release check (D-083 proposed) | last of the stage |
| B.2 | OWNER | — | Build-time rules for `/event-types` pages | Q-O16; default: treat the three as excluded |
| B.4 | OPEN | — | Clean-up of unused strings; the replacement showcase content is the owner's | the owner's content |
| B.8 | OWNER | — | Launch switch keeps checkout in rupiah | Q-O13; default: rupiah for everyone |

### After Phase B
| Steps | State | What they wait for |
|---|---|---|
| M1 → M8 → M2 (Phase D, as code) | OPEN after Phase B | labelled fictional provider answers; acceptance needs Q-O14 (a Mayar sandbox account) |
| E.1 to E.3 | OPEN after Phase B | — |
| C0 and every C step | OWNER | Q-O15 (where the engine and the jobs runner run), then Q-O17 |
| F.1, F.2, F.4, F.9 to F.12 | OWNER | legal texts, real accounts, the go decision, the deployment |

## 4. Next eligible steps, in order
1. **B.1, the occasion registry** (its row in `phases.md`; `contracts.md` §9; `category-crosswalk.md` §3.1; AR-49, LK-30). Read for it already, on tree `ef378a1`:
   - **The lists the step makes computed, and where they live today.** The 27 category ids and their labels: the type `TemplateCategory` and `templateCategoryLabels` in `lib/invitation/templates.ts`. Category to form (27 to 6): `templateEventTypes` in `lib/invitation/template-event-types.ts`. The excluded set and the five groups: `EXCLUDED_CATEGORIES`, `FIXED_PLACEMENTS`, `CONFIGURABLE_PLACEMENTS`, `GROUP_LABELS` and `GROUP_ORDER` in `lib/catalog/discovery.ts`. The event-type page table: `EVENT_TYPE_CATEGORY` (27 entries) and `eventTypesTitles` (50 titles) in `app/marketing-registry.ts`.
   - **The two defects of AR-49 the step fixes.** `wedding-anniversaries` and `anniversary-parties` both map to `anniversary`; the active category `corporate` has no entry in `EVENT_TYPE_CATEGORY`, so it has no canonical page.
   - **Who reads those lists:** 29 files (`grep -rlE "templateCategoryLabels|templateCategories\b|templateEventTypes|EVENT_TYPE_CATEGORY|CATALOG_GROUPS|EXCLUDED_CATEGORIES" app lib components scripts tests`). Keep the exported names and derive them from the registry, so the readers do not change in this step.
   - **What the documents answer about the page table** (`category-crosswalk.md` §3.1, read on 2026-12-07; nothing of it is in code yet). Of the 50 event-type titles: 16 are audience verticals (E.6; B.1 leaves them alone); 4 belong to excluded categories and build no page since B.12; `holiday-parties` collides with an excluded category (B.2, default: excluded); 6 are synonyms of active categories and become `aliases[]`: `customer-appreciation` to `client-vip`; `brand-activations` and `field-marketing` to `product-launch`; `summits-and-forums` to `conference`; `internal-meetings-and-trainings` to `corporate` or `workshop`; `donor-stewardship` to `gala` or `community-event`. The crosswalk's row for `corporate` names "Internal meetings & trainings" as its label, so the simplest reading is that this existing page becomes the canonical `corporate` page: no new page and no new copy. `anniversary` keeps one canonical page of its two and the other becomes an alias.
   - **Still to settle before the first change** (the engineer's reading; write each as a small decision the owner can undo in one line): which anniversary address is canonical and what the alias address answers (a redirect, or not found); one target for each of the two double-valued synonyms; what `profile` and `defaults` hold before E.1 adds the five profiles as data.
   - **A test that already reads the table:** `tests/b12-excluded-pages.test.ts` iterates `EVENT_TYPE_CATEGORY` and pins that it is declared before `marketingPages` is built. Keep both true.
   - **Order:** the new unit test first (every occasion, alias, page and template; derived values equal today's lists; one canonical page per active category and no duplicate mapping; an alias resolves to an active category only), then the planned `lib/occasions/registry.ts` as data, then the derivations, then the page table.
   - **Verify:** `pnpm typecheck && pnpm test`; `scripts/api/creation-vectors.ts --check` must still say current (the creation vectors carry the category-to-form pairs); then jobs `app` (the count of static pages changes with the page table), `database`, `rust`. Nothing waits for Q-O23: build on the 23 active categories of `decisions.md` §7.
2. **B.5 → B.14 → B.15 → B.16 → B.9**, each from its row in `phases.md`.
3. After Phase B: **M1 → M8 → M2** as code, and **E.1 to E.3**.

## 5. Update log (newest first)
- 2026-12-07 17:28 UTC, sixteenth session, second turn: **the machine was replaced at 17:23, in the middle of job `app`; B.1 went with it.** A tool call answered "Terminal not found" and `uptime` then showed a machine seconds old. The working files were the turn's start again; `/vercel/share/work` and the artifacts folder were gone, with the toolchains and with commit `993ff05` (tree `ef40ca4`), B.1's implementation, whose bundle had not been handed over. Recovered so far: the restored files proven to be the first turn's tree `44738bd`; `develop` re-parented as `3e75761` (that tree on `582ae22`); `.gitignore` restored; `lib/occasions/registry.ts` written again; handoff §8 has the case. Not recovered: the derivations, the test, the records. Jobs ran on nothing that survives.
- 2026-12-07 17:10 UTC, sixteenth session, second turn: **B.1 started.** Between the turns the platform had replaced `.git` with its one-commit snapshot and `.gitignore` with its template (handoff §8, case 2); `develop` was restored from the bundle at `d9f61df` and the working files proven equal to tree `44738bd` before the first change. `origin/develop` is still `582ae22`: the owner has not merged the sixteenth session yet.
- 2026-12-07 17:00 UTC, sixteenth session: end of the turn's work. The session's commits on top of `582ae22`: `5ffacfb` (this page), `99a587c` (A.9), `60f0c35` (the records), then this page's last update; the bundle of the session ends at that last commit. The preview answers 200 on `/`, `/templates` and `/pricing` (fixture mode). B.1 was read ahead and not started: §4 holds what the documents answer and what is still to settle. Two stale status lines corrected (`README.md`, `phases.md`).
- 2026-12-07 17:00 UTC, sixteenth session: **B.7, B.3 and A.10 DONE on tree `ef378a1`.** Jobs `app` (217 s, 7 of 7, 1007 of 1007), `database` (21 s, 15 of 15) and `rust` (426 s cold, 22 of 22, 153 of 153) pass on the merged tree. Records written: `phases.md`, `audit-register.md` (AR-13's tree corrected, AR-03 and AR-26 closed), `leak-register.md` (the placeholder replaced), `verification-register.md` §1 and §2, `README.md`, the handoff prompt §1 and §4.
- 2026-12-07 16:52 UTC, sixteenth session: **A.9 DONE on tree `4689a54`** (commit `99a587c`). The narrowed check found 9 citations of 4 files that do not exist yet; each is marked; `pnpm test` 1014 of 1014.
- 2026-12-07 16:49 UTC, sixteenth session: jobs `app` and `database` pass on tree `ef378a1`; job `rust` started cold; A.9 started beside it.
- 2026-12-07 16:48 UTC, sixteenth session: this page created (commit `5ffacfb`). Checkpoint `582ae22` restored into a stock scaffold (handoff §8, case 3). Task "verify and record B.7, B.3 and A.10" started.

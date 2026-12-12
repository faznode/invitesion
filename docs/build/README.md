<!-- SUMMARY (first 7 lines — greppable) -->
# docs/build — the Invitesion build guide: start here
> WHAT: The single maintained source of truth for building Invitesion from a clean clone to production: where the product stands, the one build sequence (Phases A to F), the decisions in force, what waits for the owner, the leak register, the integration contracts, the acceptance gates and the production runbook.
> STATUS: NOT READY FOR LAUNCH. See the session 67 blockers below. Historical record: maintained since 2026-12-05 (updated by the **sixteenth session, 2026-12-07: steps B.7, B.3 and A.10 are DONE on tree `ef378a1`, the owner's merge of the fifteenth session, where jobs `app`, `database` and `rust` pass; A.9 is DONE on tree `4689a54`; the live state of every step is `progress.md`**, after the **fifteenth session: steps B.6 (tree `1a7662a`), B.13 (tree `e399ad2`) and B.10 (tree `ff06d27`) are DONE**, after the **fourteenth session: implementation has started; steps B.11 (tree `a8993c1`) and B.12 (tree `6482ac1`) are DONE**; before it the Session 13 review, 2026-12-06, `D-101`). Replaces `invitation-research/09-masterplan/` as the entry point; that folder is frozen and the owner removes it by hand. Evidence is code and fixture runs only: nothing has been accepted with real accounts, no provider has been called, nothing is deployed. Step A.5 closed on tree `50f4bd7`; step A.8 (`FX-01`–`FX-04`) closed in s8/s9. Sessions 10–13 + review completed official REA 6.8.0 verification across **all 12 owner-authorized targets** (Zola out of scope; `evidence/account-deep-2026-12-05-s10.json`–`s12.json`, `account-deep-2026-12-06-s13.json`, and **`account-deep-2026-12-06-s13-joy.json`**): **RSVPify authenticated non-wedding** (`20/20` `rea=0` + HAR `1,673`), **Joy 4-track end-to-end funnel & Classic Website creation** (`4/4` + **`27/27` `rea=0` + HAR `5,464` `exit 0`**), **Paperless Post** (`3/3` public `rea=0` + s10 `12/12` signed-in), and **Evite Business/Pro** (`4/4` `rea=0`), maintaining reconciled coverage at **7 signed in & inspected + 2 paywalled + 3 sign-in not completed = 12/12 REA 6.8.0 verified**, publishing [`category-crosswalk.md`](category-crosswalk.md) (incl. §3.1 `app/marketing-registry.ts` overlap audit `AR-49`), catching 7 code-verified defects (`AR-43`–`AR-49`), and folding `CW-26`–`CW-36` into existing steps (`B.1`, `B.2`, `B.14`–`B.16`, `E.1`–`E.4`, `E.6`, `E.7`) while keeping **`B.11` strictly first** (`D-093`, `D-100`, `D-101`).
> OWNER: The product owner; the Architect role maintains it
> DEPS: phases.md, audit-register.md, verification-register.md, acceptance-gates.md, contracts.md, production-runbook.md, decisions.md, open-questions.md, leak-register.md, competitor-workflows.md, category-crosswalk.md, comparison-matrix.md, navigation-map.md, design-system.md, engineer-handoff-prompt.md, progress.md
> GREP: build guide, masterplan, start here, phases, source of truth, entry point, next step, launch, category crosswalk, RSVPify, Joy, D-100, D-101

## Current starting point — session 67, 2026-12-12 UTC

**Do not launch yet. All 11 pre-deployment checklist items still need release sign-off.** This does not mean 11 missing features. Several work locally and need proof on the actual server. See [current progress](progress.md) §§1–5, the newest [verification records](verification-register.md) §2 and the [release checklist](production-runbook.md) §8. Older tables below are snapshots. A.7, B.4, the nine research translations and both session 66 verifier reviews are complete. The 19 product gates passed together on `ddeb53b`; this is not evidence on a future release candidate.

### What still prevents launch

| Decision or proof | Who and what happens next |
|---|---|
| B.17 · Q-O30 | **Owner:** decide whether the exact 133 historical, test and compatibility lines may remain. The checker pins their identities and catches substitutions. It still counts them. See [the inventory](../worklog/2026-12-11-session-66-research-english.md) and [the two choices](open-questions.md#d-english-only-exit-and-compatibility). |
| Real designs · ADR-O23/46 | **Owner:** supply launch designs, licenses and prices. None of the 64 catalog designs or three sample packages is enrolled in paid options. **Optional asset sales** must stay off until versioned editor placement, saved selections, itemized order snapshots, verified rights and publication checks work together. Do not charge customers for the current examples. |
| C0–C7 · Q-O15/17/26 | **Owner/operator:** provide the Linux host, domain and staging environment, decide Cloudflare zone verification and approve writer order and preview policy. **Engineering:** rehearse all six writer switches, guest facts, production refusal of old writers, protected uploads and scheduling. The accepted temporary RSVP window ends at the writer cutover; do not silently change the deferred policy. |
| D · Q-O14/20 | **Owner/provider:** clear the hold, provide Mayar sandbox access outside the repository and confirm QRIS-only collection. **Engineering:** finish outstanding integration, validated settlement, expiry, reconciliation, exception handling and sandbox scenarios. Adapter fixtures are not a payment. |
| F.1, F.2, F.5 | **Owner/counsel:** approve tracking and payment disclosures, retention, new guest links and treatment of older gift details. Review the [flag matrix](../PROJECT_OVERVIEW.md#launch-flag-matrix-f5): two off decisions, 30 pending. Approval of a default is not implied. |
| E.7, F.4, F.8, F.13–15, F.3, F.6–7 | **Staging team:** prove real Clerk sign-up preserves a draft, roles and all signed-in flows; verify protected photos and migration; rehearse deployment and rollback, database **and upload** restoration, old links and expiry, scheduled work and alerts. Observe then enforce CSP. Retire the old seating import in order and walk the payment runbook with an operator. |
| F.10 → F.11 → F.9 → F.12 | **Owner/operator:** resolve all P1s, including the standing repository handoff risk (LK-41); collect all four job receipts and staging proof on one release tree, name the rollback owner and approve go/no-go. Only then deploy, repeat smoke checks, do one real QRIS payment with follow-up checks and reconcile the first day. |

The [session 67 worksheet](../worklog/2026-12-12-session-67-verifiers-and-launch.md) separates scratch rehearsals from release evidence. Q-O22 (renewal and host expiry policy) and Q-O18 (automatic messages) do not authorize new offers or sending. No step here licenses a push, provider request, migration of user data or deployment.

## 1. Where the product is (verified 2026-12-05)
Invitesion is one Next.js application on PostgreSQL with a Rust domain engine beside it. Hosts draft free, pay once to publish, and edit for 12 months. The feature surface is close to complete; it is **not launched**.

| Fact | State | Evidence |
|---|---|---|
| Checkpoint | **Implementation commits (from the fourteenth session, 2026-12-07) sit on `origin/develop` at `4e41dc2` (tree `bdab779`: the Session 13 review as the owner pushed it). Each step's commit and tree are in `phases.md` and `verification-register.md` §2; the first, B.11, is `0f3f734` (tree `a8993c1`), the first commit that changes product code since `097aa89`. They are local and leave as a verified `git bundle`.** The audited checkpoint before them: remote `develop` at `e60a6cad6d82dd4384af82453d080f2d49f0ec14`, tree `d5ffc42b9c0edd9c59f58a7ecbf3c7eddb32c481` (contains audited baseline `51706b3` / tree `50f4bd7`, code baseline `097aa89` / tree `18b53af`, and s8–s13 checkpoints). Product code is byte-identical across all checkpoints (`git diff` over product paths is empty); commits since `51706b3` touch only `docs/`, `README.md` and `tools/research/`. Session 13 review local commit sits cleanly on top and leaves as a verified `git bundle` (`invitesion-develop-2026-12-06-s13-review.bundle`, D-086, D-101) | `verification-register.md` §1, AUD-01, AUD-02, AUD-32, AUD-33 |
| Install, types, unit suite, build | pnpm pinned at 10.34.3; clean install exit 0; `pnpm typecheck` exit 0; `pnpm test` 947 of 947; production build ok (job `app` PASS on tree `4d4bc2f`, in a copy without `invitation-research/`). With B.11, on tree `a8993c1`: `pnpm test` 957 of 957 and job `app` PASS; with B.12, on tree `6482ac1`: 963 of 963 and jobs `app`, `database` and `rust` PASS (fourteenth session); with B.6: 973 of 973, jobs `app` and `database` PASS on tree `97d7edb` and job `rust` PASS on tree `1a7662a`; with B.13: 980 of 980 and jobs `app`, `database` and `rust` PASS on one tree, `e399ad2`; with B.10: 986 of 986 and job `app` PASS on tree `ff06d27` (fifteenth session); with B.7, B.3 and A.10: 1007 of 1007 and jobs `app`, `database` and `rust` PASS on one tree, `ef378a1`; with A.9: 1014 of 1014 on tree `4689a54` (sixteenth session) | AUD-03, AUD-04, `verification-register.md` §2 |
| Database | 35 tables, 32 migrations; job `database` PASS (migrate from empty, no drift, 15 checks) | AUD-05, AUD-17 |
| Backend baseline (step A.5) | **closed on 2026-12-05 (sixth session) on one tree, `50f4bd7` (commit `51706b3`), one machine:** job `app` PASS (typecheck, 947 of 947 unit tests, both manifest checks, the production build), job `database` PASS (15 of 15 steps), job `rust` PASS unfiltered (22 of 22 steps, 146 of 146 engine tests). The backend track is open to start | AUD-33; `verification-register.md` §2, sixth session |
| Engine | 23 routes, six domain writers behind `BACKEND_<DOMAIN>` flags, default `next`; **not deployed**. On tree `4d4bc2f` its format, lint and contract checks pass and its suite passes 146 of 146; the `content end to end` failure seen there was a stale check, rewritten in the merged tree (AUD-25 reconciled). On the code of `18b53af` job `rust` passes unfiltered: 22 of 22 steps, 146 of 146 tests (`verification-register.md` §2, fourth session), and again on tree `50f4bd7` beside `app` and `database` (sixth session). The design lock, which was missing from the shared write path, is in it and in the engine since step B.6 (tree `1a7662a`, fifteenth session; AR-11 and LK-20 closed) | AUD-06, AUD-16, AUD-25, AUD-27 |
| Payment | manual QRIS confirmation works in fixture. **Since 2026-12-08 the Mayar QRIS adapter exists as code (`lib/payment/mayar-acquirer.ts`, chosen with `QRIS_ACQUIRER=mayar`), proven against labelled fictional answers and never called against Mayar.** The price in the other currency is a quote at the market rate (ADR-O27) | AUD-11; `verification-register.md` §2, twentieth session, third turn |
| Accounts | no signed-in flow has run against a real account | `leak-register.md`, DA-01 |
| Categories | 23 active in five groups, 4 excluded, no hidden state (ADR-O22). Since step B.11 (tree `a8993c1`) a new invitation cannot start from an excluded category, on any path or through either writer (AR-04 closed). Since step B.12 (tree `6482ac1`) its 15 pages answer not found, as an unknown address does (AR-39 closed); a published invitation keeps its guest link for its active period (ADR-O24) | `decisions.md` §7, `contracts.md` §9, AR-04, AR-39 |
| Templates and examples | all mocks (ADR-O23): 64 templates, four design families, the showcase pieces. The owner designs the final ones; nothing reads a template package's manifest at run time yet | `contracts.md` §10, AR-41 |
| Active period | twelve calendar months from the first publication, read-only for guests afterwards. Since step B.13 (tree `e399ad2`) the rule is one function on each side, pinned at its boundary by shared vectors in both suites; what the host's screens show after expiry is the owner's (Q-O22) | `contracts.md` §11, AR-40, DS-04 |
| Own fixture flows | **All four flows (`FX-01`–`FX-04`) recorded (step A.8 DONE, reconciled ninth session):** `FX-01` (13/15) and `FX-04` (17/18) in `evidence/fixture-flows-2026-12-05.json`; `FX-02` (9/9, `PATCH /api/invitations/:n/detail` 200 → `/preview/:n` verified) and `FX-03` (13/13, Indonesian locale, manual QRIS, admin search by `orderRef` → guest 200) in `evidence/fixture-flows-2026-12-05-s8.json`. Explicit open gaps stay on their owning steps: English-locale checkout hitting Stripe (`B.8` / AR-21, observed in `fixture-flows-2026-12-05-s6.json`), Mayar sandbox/live payment (Phase D / F.9), `/pricing` create CTA (E.7 / AR-42), `/checkin` desk count under `FLAG_GUEST_PASS=false` (F.4 / F.5) | `phases.md` A.8, `audit-register.md` AR-34, `verification-register.md` AUD-28 |

## 2. The one sequence
Detail, per step, with prerequisites, files, verification, exit and rollback: **`phases.md`**.

| Phase | Name | State | Next action |
|---|---|---|---|
| **A** | Baseline | A.1, A.2, A.3, **A.5**, A.6 and **A.8** done; A.4 tooling done; **A.11 done** (new in the fourteenth session: a clock-dependent unit test, AR-51; job `app` now also runs the suite on a skewed clock); A.9 and A.10 DONE (sixteenth session: the docs link check judges a path in its own cell; the Rust toolchain is pinned); A.7: the three page-weight steps pass on tree `ea44037` (fortieth session, 2026-12-10: shell 625.7 KiB against 640; Q-O19 answered yes, ADR-O42; D-129), open until the whole job `product-gates` has run on that tree | None on the backend track: the baseline stands on tree `50f4bd7` (sixth session) and all four fixture chains are recorded (A.8). A.7 (page weight, Q-O19) is the frontend track's release gate and holds no backend step (D-087); A.9 and A.10 ran beside Phase B and are done |
| **B** | Category enforcement, leaks, registry and workspace parity | in progress: **B.11 DONE** on tree `a8993c1` and **B.12 DONE** on tree `6482ac1` (fourteenth session); **B.6 DONE** on tree `1a7662a`, **B.13 DONE** on tree `e399ad2` and **B.10 DONE** on tree `ff06d27` (fifteenth session: the design lock in the shared write path; the active period as one rule, pinned at its boundary; the authorization coverage pin); **B.7 DONE** and **B.3 DONE** on tree `ef378a1` (written in the fifteenth session, verified on its merged tree in the sixteenth: a production process without object storage ends with code 1; only themes of active categories are offered and the writers refuse the rest) | **B.1 DONE** on tree `a716498` (sixteenth session: every category list is the occasion registry read one way). **B.5 DONE** on tree `5d1e16c` and **B.14 DONE** on tree `34cff07` (seventeenth session: `robots.txt` and the sitemap from the registries, each catalog card a server-rendered link; the signed-in first-run path and the derived readiness strip). **B.15 in flight** (eighteenth session, taken in three parts: part 1 DONE on tree `6cc8e7b`, the strict-schema traps AR-43, AR-45 and AR-47, the shared version guard and the check-in opt-in AR-46), then **B.16**, B.9. The live state: `progress.md` |
| **C** | Engine cutover | specified; proposal D-081 waits for Q-O17 | C0 after Phase A and Q-O15 |
| **D** | Mayar QRIS | specified; needs sandbox keys (Q-O14) | M1 once keys exist |
| **E** | Niche profiles | specified | after B.1 |
| **F** | Trust, acceptance, launch | specified | legal texts and real accounts are the owner's |

## 3. The guide
| File | It answers |
|---|---|
| `phases.md` | **What do I build next, and how do I know it is done?** |
| `audit-register.md` | **Which findings are open, how severe, and which step closes each?** One row per finding, by workflow |
| `verification-register.md` | What was actually checked on this tree, and what was not? |
| `engineer-handoff-prompt.md` | What do I paste into a fresh engineer session so it starts at the right commit and step? |
| `progress.md` | Where exactly is the work right now: what is done, what is in flight and what is left of it, what is next? The live ledger, written when a task starts and when it ends. **Read it first when resuming** |
| `acceptance-gates.md` | What does "passed" mean, at which evidence level? |
| `contracts.md` | How do Next.js, the Rust engine and PostgreSQL fit; what may a frontend or theme builder rely on; what do the category, template and active-period contracts say? |
| `design-system.md` | Which tokens, type, components and patterns exist, which screen state follows which backend answer, and where does the owner's final design plug in? |
| `production-runbook.md` | How do we get from a clean machine to production, and back out? |
| `decisions.md` | Which decisions are in force, and which are still proposals? |
| `open-questions.md` | What waits for the owner, and what is the recommended default? |
| `leak-register.md` | Every known leak, its fix, its phase and its closure test |
| `competitor-workflows.md` | What competitors' product workflows show beyond the homepage, and what Invitesion adopted (public-only §§3 & 6 marked historical; current 12-platform REA 6.8.0 coverage in §§11–15, incl. Session 13 RSVPify non-wedding 20/20, Joy 4-track 27/27 deep audit in §15.5 & `CW-26`–`CW-36`) |
| [`category-crosswalk.md`](category-crosswalk.md) | Canonical multi-niche category crosswalk mapping RSVPify, Joy, Paperless Post, and Evite labels onto Invitesion's 23 active categories, 5 target profiles, catalog aliases (`B.1`), event formats (`E.3`), `app/marketing-registry.ts` overlap audit (§3.1, `AR-49`), and 4 owner-excluded categories (`ADR-O22`, REVIEW-VERIFIED) |
| [`comparison-matrix.md`](comparison-matrix.md) | Per workflow (16 rows) + Session 13 & review decision register (`CW-26`–`CW-36`): REA 6.8.0 competitor evidence across all 12 platforms (`s10`–`s13` + `s13-joy`: 12/12 REA 6.8.0 verified; **7 signed in & inspected incl. RSVPify non-wedding 20/20 & Joy 4-track 27/27 `rea=0`**, 2 paywalled, 3 sign-in not completed incl. Punchbowl pre-sign-in REA-verified), code-verified Invitesion state (`AR-43`–`AR-49`), explicit decision, build step and acceptance check |
| [`navigation-map.md`](navigation-map.md) | Complete route & shell inventory (public, customer, manage center, guest, admin console), consolidation findings (`N-1`–`N-7`, `AR-43`, `AR-45`–`AR-48`), proposed canonical map and full launch-visible per-action table with reusable components, roles, operations & UI states (COMPLETE & RECONCILED: Session 13 review) |
| `reference/` | The carried chapters behind the plan: flows (07), niche model and template contract (08), architecture (09), privacy and payments (10), the item register (06), the systems study, the backend audit |

## 4. The owner's decisions, in force
| Decision | Id |
|---|---|
| Every invitation niche competitors serve, on a launch list of 23 active categories. **There are no hidden categories:** `aqiqah-khitanan`, `tahlilan`, `holiday-gathering` and `syukuran` are excluded, and a direct template link cannot create a new invitation for one | ADR-O22, ADR-O18, ADR-O15 |
| The current invitations, template designs and invitation-site examples are mocks; the owner replaces them and designs the final ones separately | ADR-O23 |
| A real published invitation stays accessible by its link during its active period of up to 12 months | ADR-O24 |
| RSVP is a feature, not an occasion | ADR-O15 |
| Rust is the foundation of the backend; one authoritative production writer per domain | ADR-O19 |
| Mayar QRIS is the launch payment rail; other gateways are deferred | ADR-O14 |
| The owner builds the frontend design and the final themes separately. Hosts edit supported content; a template's visual design is locked | ADR-O16 |
| An unavailable or unapproved religious quotation is omitted, never replaced | ADR-O17 |
| One plan; leaks are recorded and closed during the rebuild; no feature exists twice | ADR-O20 |
| The project lives at the workspace root; the owner pushes by hand; no agent pushes or rewrites history | ADR-O21 |

**Proposed, not approved** (wait for the owner): the occasion registry (D-080), engine first and its order (D-081), the guest-state model (D-082), the leak sweep as a release check (D-083). The ambiguous category cases of Q-O16 are answered (ADR-O32, ADR-O33, ADR-O36); the active period's undecided rules under Q-O22; the confirmation of the launch list under Q-O23.

## 5. Reading order by role
| You are | Read |
|---|---|
| The owner | this file, `open-questions.md`, the OWNER lines of `phases.md`, `leak-register.md` |
| Building the backend | `verification-register.md`, `contracts.md`, `phases.md`, then `reference/09-…` and `reference/10-…` |
| Building the frontend or themes | `design-system.md`, `contracts.md` §5, §6 and §9 to §11, `reference/08-template-system-and-harness.md`, `reference/07-canonical-flows.md` |
| Operating a release | `acceptance-gates.md`, `production-runbook.md` |
| Starting a new agent session | `progress.md` first (the live state), `engineer-handoff-prompt.md` (paste it), then this file, `audit-register.md`, `verification-register.md` §2 and §5, the latest file in `../worklog/` |

## 6. Rules that hold in every file
- A number without evidence is not written. Traffic, revenue and conversion are not established.
- "Built" means in code with tests. It never means accepted or deployed. Every claim carries its evidence level.
- Competitor facts are labelled observed, vendor-documented, inferred or unverified. What a browser shows is kept apart from assumptions about private services.
- A category is active or excluded. An excluded one gains nothing, is not reachable and cannot be created; "hidden" is not a state.
- Fictional data only; no credential, token, customer link or real record id in a commit; no agent pushes.
- After changing a system, update its document in the same session (`AGENTS.md`, hard rule 2).

<!-- SUMMARY (first 7 lines — greppable) -->
# 04-current-state.md — Invitesion today: what exists, what was run, what is open
> WHAT: The product as it stands on 2026-12-05: stack and boundaries, the checks run in this session with their results, strengths to keep, every open defect and gap with its register row, debt, performance and constraints.
> STATUS: v2, 2026-12-05. Evidence is CODE and FIXTURE only (`02-evidence-coverage.md` §1): no real integration has answered and nothing is deployed. The session-25 record this replaces is `invitation-research/09-masterplan/_archive/v1-2026-12-04/04-current-state.md`; the audit behind §4 is `backend-audit-2026-12-04.md`.
> OWNER: Research agent
> DEPS: invitation-research/01-codebase-audit/*, backend-audit-2026-12-04.md, invitation-research/_handoff/IMPLEMENTATION-LOG.md, invitation-research/_handoff/deferred-acceptance.md, invitation-research/04-template-benchmarks/own-builds/own-build-comparison-s23r.md, 05-feature-matrix-and-gaps.md, 06-backlog.md, ../leak-register.md
> GREP: current state, stack, baseline, tests, strengths, defects, register, debt, performance, constraints, fixture mode, engine
> UPDATED: 2026-12-05
> CARRIED 2026-12-05 from `invitation-research/09-masterplan/04-current-state.md`, which is frozen. **This copy is the maintained one.** A path that starts with `invitation-research/` points into the research archive; the owner may remove that folder, and such a path is then history, not a dependency.

## 1. In one paragraph
Invitesion is one Next.js application on PostgreSQL with a Rust domain engine beside it. The feature surface is close to complete (`05-feature-matrix-and-gaps.md` §2) and the unit suite is green. What separates it from launch is not features: it is one taxonomy instead of four, one writer per domain instead of two, an automated payment, the acceptance of the signed-in flows with real accounts, a deployment, and the leaks in `../leak-register.md`.

## 2. Stack and boundaries
| Part | What it is | State |
|---|---|---|
| Frontend | Next.js 16.4.5 (App Router, `proxy.ts`), React 19.3.1, TypeScript, Tailwind 4. All HTML, sessions, metadata and share images | runs; the production build passed on 2026-12-04 |
| Data | PostgreSQL through Drizzle; 32 additive migrations (`0000`–`0031`) with a matching journal; drizzle-kit is the only migration owner | migrations from empty and the drift check passed on a disposable database (2026-12-04) |
| Engine | `services/api`: Rust (axum, sqlx), 22 paths under `/v1`, writers for views, replies, wishes, the roster, content and creation, settlement; the jobs runner (image variants, purge, receipts) | built and tested in earlier sandboxes; **deployed nowhere; its suite was not run here** (no Rust toolchain, BA-010) |
| Writer selection | `BACKEND_<DOMAIN>` in `lib/backend.ts`, one flag per domain, default `next`, no fallback | every domain is written by the TypeScript writer today |
| Identity | Clerk sessions; roles in the local `users` table | never exercised with a real Clerk instance in this project's records (DA-01) |
| Preview | fixture mode: a fictional identity and an in-memory database, impossible in a production build (`lib/dev/fixture-mode.ts`) | this is what the workspace preview runs |
| Payments | one rail interface; manual QRIS confirmation; a Stripe adapter; one settlement writer per call; two idempotency layers; an entitlement outbox; receipts; coupons | no Mayar code yet (Phase D); no live payment has ever run |
| Storage | local disk or an S3-compatible store with an in-house signer; a protected prefix for children's photos | production does not fail closed without a store (LK-14) |
| Release checks | five sandbox jobs in `scripts/ci/local.sh` (research, app, database, rust, product-gates); no workflow files by owner decision (ADR-O13) | research and app pieces run here; database, rust and product-gates last ran on older trees |
| Flags | 30 feature flags in `lib/flags.ts`: 17 on, 13 off | the launch value of each is decided in Phase F |

## 3. What this session ran (fictional data only)
| Check | Result |
|---|---|
| `pnpm test` | **947 tests, 947 pass.** It was 943 of 947 at the start of the session: the four failures were the two administrator-console pins broken by the December design merge (BA-001, BA-002), repaired on 2026-12-05 (E-108) |
| `pnpm typecheck` | exit 0 |
| The preview in fixture mode | serves the public pages; this is where the sweep below ran |
| Discovery leak sweep | 175 public pages in each language: no link to, and no name of, a template or page of an excluded category in visible text or page source; no indexable page of one. Words that denote an excluded category: 4 groups on 10 pages in visible text and 1 in one page's source, so the sweep exits 1 until those are settled (P-INV-011, `../leak-register.md` §2) |
| Reference checker over the living documents | exit 0 after this rebuild |
| Commit guard | exit 0; the four ignore rules that protect secrets and private research are present |
| The read tool's own tests | 30 pass, including the rules that drop customers' result-page addresses and theme-preview addresses |
| REA 6.8.0 | re-verified in this sandbox (V-REA-008) |
| Not run here | the Rust suite, `product-gates`, the database job (no toolchain, no browser bootstrap for the gates in this pass); the production build (last run 2026-12-04) |

## 4. Open defects and gaps
Rows keep their ids. "LK" rows are in `../leak-register.md`; "BA" rows in `backend-audit-2026-12-04.md` §6.
| Id | What | Priority | State | Phase |
|---|---|---|---|---|
| BA-001 | The console's catch-all page did not check the administrator itself | P0 | **Fixed 2026-12-05** | A |
| BA-002 | A pin named the overview page's old function name | P0 | **Fixed 2026-12-05** | A |
| BA-016 | The merge had replaced `.gitignore` with a sandbox template | P0 | Fixed 2026-12-04; standing risk LK-41 | — |
| BA-005 | `scripts/verify-workspaces.ts` dies while loading outside a Next.js build | P0 | Open | A |
| BA-004 | No pinned package manager; the install result depends on the pnpm version | P1 | Open, owner (Q-O12) | A |
| BA-010 | The Rust suite and the product gates have not run on the current tree | P1 | Open | A |
| BA-006 = LK-03 | The editor offers themes of excluded categories | P1 | Open | B |
| BA-007 = LK-20 | The design lock is checked in one route, not in the shared write path | P1 | Open | B |
| BA-013 = LK-14 | Production only warns when object storage is missing | P1 | Open | B |
| W2.2 = LK-06 | No `robots.txt`, no sitemap | P1 | Open | B |
| BA-011 = LK-21 | A non-Indonesian visitor is quoted USD and sent to an unconfigured rail | P1 | Open, owner (Q-O13) | B |
| LK-01, LK-02 | An excluded category as a showcase piece; an indexable page for an excluded category | P1 | Open; LK-02 owner (Q-O16) | B |
| LK-30, LK-31 | Four taxonomies; 23 audience pages with no occasion | P1, P2 | Open | B, E |
| BA-012 = LK-22 | The jobs runner runs nowhere: no receipts, no image variants, no purges | P1 | Open, owner (Q-O15) | C |
| LK-32 | Two writers per domain | P1 | Open (Q-O17) | C |
| B-039 | No Mayar adapter | P0 for launch | Open, owner (Q-O14) | D |
| BA-014 = LK-23 | A pending order never expires by itself | P1 | Open | D |
| LK-10 to LK-13, LK-15, LK-17 | Guessable guest links, gift details on old invitations, the tracking notice, the report-only content-security policy, the children's-photo migration, the processor notice | P1, P2 | Open; several owner or legal | F |
| DA-01, DA-02 | Signed-in acceptance with a real identity provider; the children's-photo migration per environment | P1 | Not run | F |

Closed by the 2026-12-04 pass and kept for the record: BA-003 (stale resume point), BA-008 (stale documents), BA-009 (retired paths in the checker), BA-015 (a bundle and a patch for the owner).

**Defects from the first audit (`invitation-research/01-codebase-audit/quality-audit.md`), all closed or carried above:** QA-001 preset loss, QA-002 time zones, QA-005 allowance overwrite, QA-009 link preview, QA-011 preview 404, QA-012 CSV formulas, QA-015 unverified religious text and QA-007 the identity script on guest pages are fixed. QA-006 (render cost) is partly fixed (§7). QA-008 contrast is fixed with two legacy pages incomplete by design. QA-003 is LK-10. QA-022 is LK-11. QA-023 is LK-12. QA-013, QA-016 and QA-024 were closed by the WhatsApp link builder, the image pipeline and the capability map.

## 5. Strengths to keep
- **A light guest page.** No third party, no identity script, design bytes within the harness budgets; in the November lab comparison our page was several times lighter and faster than every measured Indonesian competitor (`invitation-research/06-gap-analysis/where-we-lead.md`, with its limits).
- **Correctness under retries.** Replies, wishes, checkout and settlement carry keys; a repeated submit writes once (D-064, D-071, D-072).
- **A real access model.** Ownership checks on every query; children's photos behind an access contract (D-040); a private 404 for any failed check; an administrator console behind a private entry.
- **Content and design are separate.** Hosts edit words, dates and photos; the design belongs to the template (ADR-O01, ADR-O16), with a harness that gates every template.
- **Additive data changes.** 32 migrations, none destructive; old code runs on the new schema.
- **Shared rule vectors.** Fourteen language-neutral vector files in `contracts/vectors/` hold both writers to the same decisions.
- **Honest product policies.** Free drafting, pay once to publish, 12 months, unlimited edits, fictional samples, guest pages out of search engines.
- **A test suite that pins behaviour:** 947 tests, with mutation controls on the security pins.

## 6. Debt
| Debt | Consequence | Where it goes |
|---|---|---|
| Four taxonomies | leaks and wrong forms | Phase B, E |
| Two writers per domain | a rule can exist on one side only | Phase C |
| Five layouts over one data path (four families and the frozen legacy layout) | every new block is checked on all five by the harness | kept; the legacy layout stays frozen (D-041) |
| Module defaults as comparisons against event-type names | a new niche touches many files | Phase E |
| Configuration-only modules without a guest surface (meals, ticketing) | labelled as foundations in the manage centre | not launch work |
| Release checks run by hand | a regression is found late | Phase A runs all five; automation is the owner's choice (ADR-O13) |
| Documents written across 56 sessions and two December passes | this rebuild; version 1 is archived | done |

## 7. Performance posture
- **Server cost of a guest page:** 22.2 ms of server CPU per view on one host (session 21), down from 28.5 ms. About 85–90 % of it is React rendering the page, which a different backend language does not remove (ADR-A1's measurement).
- **Whole-page caching** was built, measured and not shipped: it saved about 1 ms of 29.6 ms (D-039).
- **Client side:** against our own older builds on one host, the current page paints about 0.7–0.8 s earlier and transfers about 67–69 KB less; largest paint is not established (RQ-OWN-02).
- **Engine:** in the session-9 spike a minimal Rust route handled replies at about four to five times the throughput of the Next.js routes on the same host, with a few megabytes of memory; the database was the limit. These are relative lab figures, not capacity.
- **At risk:** original uploads until the jobs runner makes variants (LK-22); music and motion, held by the harness budgets.
- How the system scales from here: `09-backend-and-frontend-architecture.md` §6.

## 8. Constraints
- No production, no analytics, no device lab.
- No real Clerk keys in this phase; with placeholder keys a build with the proxy hangs on its first request (P-INV-010), so signed-in acceptance needs the owner's staging instance.
- No Mayar sandbox account yet (Q-O14).
- Legal text is pending for the guest notice and for retention (LK-12).
- No Rust toolchain in this sandbox until Phase A installs it.
- The owner pushes by hand; no agent pushes or rewrites history (ADR-O21).
- The workspace sandbox can be recycled: the repository with the project's real history lives outside the project folder, so every session ends with a bundle and a patch (LK-42).

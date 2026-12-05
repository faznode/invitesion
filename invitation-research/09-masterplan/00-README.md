<!-- SUMMARY (first 7 lines — greppable) -->
# 00-README.md — Invitesion masterplan v2: start here
> WHAT: The entry point to the fifteen chapters (00–14): where the product is, what the owner decided, the plan in six phases, what each chapter answers, and how to read them by role.
> STATUS: **v2, rebuilt 2026-12-05** from a re-audit of version 1, the backend audit of 2026-12-04 and a new research pass on how 17 competitors are built as systems. It is one implementation plan with one build sequence. Version 1 is archived unchanged in `_archive/v1-2026-12-04/`. Evidence is code and fixture runs only: nothing here has been accepted with real accounts or deployed.
> OWNER: The product owner; the architect role maintains it
> DEPS: 01-executive-summary.md, 06-backlog.md, 12-decision-log.md, 14-leak-register.md, ../_handoff/LATEST.md, ../_open-questions.md, ../03-teardowns/_systems/README.md
> GREP: masterplan, start here, index, reading order, phases, version 2, owner decisions, chapters
> UPDATED: 2026-12-05

> **MOVED 2026-12-05.** The maintained build guide is `docs/build/README.md` (sequence: `docs/build/phases.md`). This folder is frozen and will be removed by the owner; do not update it. Decisions, open questions, the leak register and the chapters the plan relies on were carried to `docs/build/`.

## 1. Where the product is
Invitesion is one Next.js application on PostgreSQL with a Rust domain engine beside it. Hosts draft free, pay once to publish, and edit without limit for 12 months. The feature surface is close to complete and the unit suite is green (947 of 947). It is not launched: there is no automated payment, every domain still has two writers, the signed-in flows have never run against real accounts, and nothing is deployed (`04-current-state.md`).

## 2. What the owner decided
All of these are in force and win over any older text (`12-decision-log.md`).
| Decision | Id |
|---|---|
| Invitesion serves every invitation niche its competitors serve, except four hidden occasions | ADR-O18, ADR-O15 |
| The four hidden occasions (`aqiqah-khitanan`, `tahlilan`, `holiday-gathering`, `syukuran`) stay out of public discovery; their stored invitations and direct links keep working | ADR-O15 |
| Rust is the foundation of the backend, and the system is built to scale | ADR-O19 |
| One masterplan; leaks are recorded and resolved during the rebuild; no feature exists twice | ADR-O20 |
| The project lives at the workspace root and the owner pushes it by hand | ADR-O21 |
| The owner builds the frontend design and the final themes separately; hosts edit content, the design is locked | ADR-O16 |
| Mayar is the provider for launch QRIS | ADR-O14 |
| RSVP is a feature, not an occasion | ADR-O15 |

## 3. What the research found, in three sentences
Every multi-niche competitor is **one engine with one taxonomy**: a niche only selects designs, fields and default modules (`03-market-and-competitors.md` §3). Their modules stay in sync because every one of them reads **one record of each guest's state** (`07-canonical-flows.md` §3). Invitesion has the engine and nearly all the modules, but describes its occasions in four lists and its guest state in several screens, and that is where today's confusion and leaks come from (`14-leak-register.md`).

## 4. The plan: one sequence, six phases
Detail: `06-backlog.md` §3. A phase starts when the one before meets its exit.
| Phase | Name | In one line |
|---|---|---|
| **A** | Baseline | the same green checks everywhere (the unit suite is done; four steps left) |
| **B** | Leaks and the occasion registry | one list of occasions; hidden occasions out of every surface; the design lock in the shared path |
| **C** | Engine cutover | the Rust engine becomes the only writer in production, domain by domain |
| **D** | Mayar QRIS | order to verified settlement to receipt, written once in the engine |
| **E** | Niche profiles | five profiles give every occasion its own form and defaults; capacity for open events |
| **F** | Trust, acceptance, launch | legal texts, real accounts, the flag matrix, one real payment, go or no-go |

**First open tasks:** A.2 and A.3. **What waits for the owner:** eight questions and three legal texts, each with a recommended default where one exists (`06-backlog.md` §6).

## 5. The chapters
| # | Chapter | It answers |
|---|---|---|
| 00 | this file | where to start |
| 01 | `01-executive-summary.md` | the whole plan on two pages, in English and Indonesian |
| 02 | `02-evidence-coverage.md` | how far each conclusion can be trusted |
| 03 | `03-market-and-competitors.md` | who the 17 references are and how multi-niche platforms are built |
| 04 | `04-current-state.md` | what exists, what was run, what is open |
| 05 | `05-feature-matrix-and-gaps.md` | every module and its state; which things exist twice; the gaps and what happens to each |
| 06 | `06-backlog.md` | **the build sequence**, the state of every item, the item register |
| 07 | `07-canonical-flows.md` | the invitation process step by step, and the guest-state model |
| 08 | `08-template-system-and-harness.md` | the niche model (one registry, five profiles) and the template contract |
| 09 | `09-backend-and-frontend-architecture.md` | Rust engine and Next.js frontend: ownership, cutover, scaling |
| 10 | `10-data-privacy-security-payments.md` | personal data, abuse, roles, Mayar QRIS, messaging |
| 11 | `11-pricing-growth-roadmap.md` | prices, growth levers, the roadmap by phase, risks |
| 12 | `12-decision-log.md` | every decision in force |
| 13 | `13-appendix.md` | vocabulary, id families, where everything is, commands |
| 14 | `14-leak-register.md` | every known leak, its fix and the phase that closes it |

## 6. Reading order by role
| You are | Read |
|---|---|
| The owner | 01, then `06-backlog.md` §2 and §6, then 14 |
| Building the backend | 04, 09, `06-backlog.md` §3, 14, then the chapter of the phase in hand (08 for B and E, 10 for D) |
| Building the frontend or themes | 08 §5 and §6 (the contracts that are frozen for that work), 07, `05-feature-matrix-and-gaps.md` §2 |
| Continuing the research | 02, 03, `../03-teardowns/_systems/README.md` |
| Starting a new session | `../_handoff/LATEST.md` first, then this file |

## 7. What changed from version 1
1. **One sequence.** Phases A to F replace the launch steps L1–L6, the upgrade order U1–U7, the 90-day sprints and the supervisor's waves; each older order is mapped in `06-backlog.md` §5.
2. **Engine first.** The Rust cutover moves from "after launch" to Phase C, because the owner confirmed Rust as the foundation and because moving a writer is cheapest before there are customers (D-081).
3. **Every niche.** The niche model (chapter 08) is new: one occasion registry and five profiles (D-080).
4. **A leak register.** Chapter 14 is new: 29 rows, four closed, 25 open with a phase each.
5. **No feature twice.** `05-feature-matrix-and-gaps.md` §3 lists fifteen duplicates and the one home of each.
6. **A guest-state model** (D-082) so that every module reads the same facts.
7. **Seventeen references** instead of fifteen dossiers read alone: a system-level study across them.
8. **Present tense.** Each chapter says what is true now; session-by-session history stays in the archive and in `../_handoff/`.

Nothing was lost: every backlog id, decision id, evidence id and register row of version 1 still resolves.

## 8. Rules that hold in every chapter
- A number without evidence is not written. Traffic, revenue and conversion are not established (ADR-O06).
- Competitor facts are their own claims unless marked observed.
- "Built" means in code with tests in the sandbox. It never means accepted or deployed.
- Hidden occasions gain nothing new.
- Fictional data only; no credential in a commit; no agent pushes.

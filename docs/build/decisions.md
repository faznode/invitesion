<!-- SUMMARY (first 7 lines — greppable) -->
# decisions.md — every decision in force, on one page
> WHAT: The register of decisions: the owner's (ADR-O…), the architecture's (ADR-A…, ADR-F1), the research exception (ADR-W1) and the working decisions (D-NNN) that the plan still relies on. One line each: what was decided, whether it is in force, what replaced it.
> STATUS: v2, 2026-12-05. Four owner decisions added from the owner's message of 2026-12-05 (ADR-O18 to ADR-O21); eight working decisions added (D-076 to D-083), four of them PROPOSED (D-080 to D-083) and waiting for the owner's answers. The full records (context, alternatives, evidence, revisit triggers) of everything up to 2026-12-04 are unchanged in `invitation-research/09-masterplan/_archive/v1-2026-12-04/12-decision-log.md`.
> OWNER: Architect role; the product owner for every ADR-O row
> DEPS: invitation-research/09-masterplan/_archive/v1-2026-12-04/12-decision-log.md, invitation-research/_progress.md, open-questions.md, reference/06-backlog.md, leak-register.md
> GREP: decision, ADR, ADR-O18, ADR-O19, ADR-O20, ADR-O21, ADR-A2, in force, superseded, proposed, D-080, D-081
> UPDATED: 2026-12-05
> CARRIED 2026-12-05 from `invitation-research/09-masterplan/12-decision-log.md`, which is frozen. **This copy is the maintained one.** A path that starts with `invitation-research/` points into the research archive; the owner may remove that folder, and such a path is then history, not a dependency.

## 1. Rules of this log
- A decision is **in force**, **superseded** (by the id named) or **closed** (it did its job and binds nothing now).
- The owner's decisions win over every other line in this folder. Where two of the owner's decisions meet, the later one wins.
- A PROPOSED decision is this plan's recommendation. It binds nothing until the owner confirms it; the question that carries it is named.
- New decisions are added here in one line and, when they need more, in `invitation-research/_progress.md`.

## 2. The owner's decisions
| ID | Decision | State |
|---|---|---|
| ADR-O01 | A template's art belongs to the template; the invitation's own configuration stays strict | In force |
| ADR-O02 | `lib/pricing.ts` is the only source of prices, and marketing shows those prices | In force |
| ADR-O03 | Payments stay provider-neutral behind a rail interface, with idempotent settlement and manual confirmation as the fallback | In force for the engineering rules; "no provider chosen" is superseded by ADR-O14 |
| ADR-O04 | No religious text from memory; only approved, sourced text | In force (the rule); the corpus folder is superseded by ADR-O17 |
| ADR-O05 | Keep the product brand; a template's style evolves per theme (also cited as ADR-STYLE-001) | In force |
| ADR-O06 | Plan for hosting in Singapore beside the database; never invent traffic, revenue or analytics | In force |
| ADR-O07 | No agent rewrites git history; keep the current minimisation | In force (see LK-16) |
| ADR-O08 | Implementation may start while research rows are open | Closed |
| ADR-O09 | Reviews are self-reviews under the owner's authority, labelled as such | In force |
| ADR-O10 | The demo-coverage requirement is qualified by availability | Closed (research status) |
| ADR-O11 | Research, then the final masterplan, then the upgrade | Closed |
| ADR-O12 | The profile and review requirements are qualified by availability | Closed (research status) |
| ADR-O13 | Release checks run in the agent sandbox; no workflow files in the repository | In force |
| ADR-O14 | Mayar is the provider for launch QRIS; other gateways wait | In force |
| ADR-O15 | `aqiqah-khitanan`, `tahlilan`, `holiday-gathering` and `syukuran` stay out of public discovery; stored records, issued invitations and direct links keep working; hidden pages stay out of indexing. RSVP is a feature, not an occasion | In force; open leaks in `leak-register.md` §2 |
| ADR-O16 | The owner builds the frontend design and the final themes separately. Hosts edit content; a template's design is locked | In force; gap LK-20 |
| ADR-O17 | The religious-text corpus folder is out of the active tree; an unavailable quote is omitted, never replaced | In force |
| **ADR-O18** | **Invitesion serves every invitation niche its competitors serve, except the four categories of ADR-O15.** The product is one platform for many occasions, not a wedding product with extras (owner, 2026-12-05) | In force. Built by `reference/08-template-system-and-harness.md` (the occasion registry) and Phase E |
| **ADR-O19** | **Rust remains the foundation of the backend engine, and the system is built to scale** (owner, 2026-12-05). This confirms ADR-A2 and removes "the Rust rollouts do not block launch" from the plan | In force. Built by `reference/09-backend-and-frontend-architecture.md` and Phase C |
| **ADR-O20** | **One masterplan, rebuilt from an audit and from competitor research; leaks are recorded and resolved during the rebuild; no feature exists twice** (owner, 2026-12-05) | In force. This folder; `leak-register.md`; `reference/05-feature-matrix-and-gaps.md` §3 |
| **ADR-O21** | **The project lives at the root of the workspace, and the owner pushes it to GitHub by hand.** No agent pushes, force-pushes, rebases or rewrites history (owner, 2026-12-05; the last part restates `AGENTS.md`) | In force. Done 2026-12-05 (D-076) |

## 3. Architecture decisions
| ID | Decision | State |
|---|---|---|
| ADR-A1 | Keep the Next.js stack and fix the render path there; no Rust service (session 9) | Superseded by ADR-A2 for the backend. Its measurements stand: about 85–90 % of a guest page's server cost is React rendering, which Rust does not remove |
| ADR-A2 | Rust is the authoritative backend for domain rules and writes, one data domain at a time, with drizzle-kit as the only migration owner | In force, confirmed by ADR-O19 |
| ADR-A3 | The browser writes only through same-origin Next.js routes; the Rust API stays private and sends no cross-origin headers | In force |
| ADR-F1 | Next.js stays the frontend: all HTML, sessions, metadata, share images | In force |
| ADR-W1 | Research planning proceeded with lower confidence for competitors that have no safe public demo | Closed (research status; the limits it names stay stated in `reference/02-evidence-coverage.md`) |

## 4. Working decisions the plan relies on
Grouped by subject; each id has its full text in `invitation-research/_progress.md`.
| Subject | Decisions |
|---|---|
| Research conduct | D-008 demo pages that show real people are not captured; D-030 which robots rules bind this research; D-031 Enviory's guest-page evidence stays provisional |
| Guest answers | D-034 to D-037: "maybe", custom questions, one answer per event, events a guest is not invited to stay hidden from that guest |
| Photos | D-038 person photos; D-040 children's photos behind an access contract |
| Rendering | D-039 a whole-page cache was measured and not shipped; D-041 the legacy layout is frozen for old invitations and new ones use a design family |
| Editor and themes | D-042 theme entitlement checked on save; D-053 version-checked saves and autosave; D-054 free theme switching inside the paid tier; D-055 the creation wizard |
| Guest interactions in the engine | D-043 RSVP; D-044 wishes with moderation and replies; D-071 and D-072 write limits and form-key replay on the default writers |
| Guest page blocks | D-045 cover and music; D-047 gift details on personal links; D-049 profiles; D-068 the sober memorial preset; D-069 the guest passcode; D-070 the post-event message and guest photos |
| Host tools | D-050 one WhatsApp link builder; D-051 follow-up lists and insights; D-052 import and self-registration; D-056 guest pass and scanner; D-057 co-host and usher roles; D-058 seating, souvenir and gift logs; D-059 gifts by family; D-060 the wishes book |
| Trust | D-061 the enforced content-security policy; D-062 marketing claims tied to a capability map; D-063 deletion and retention mechanics; D-073 loading states only below an access decision |
| Commerce | D-064 one settlement writer per call; D-065 receipts; D-066 coupons and affiliate attribution; D-067 reseller workspaces (the ledger's mechanics only); D-074 Mayar QRIS, one payment request per order and no settlement without a server-side verification |
| Content rules | D-075 the religious-text rules work without a corpus file |

## 5. Decisions of 2026-12-05
| ID | Decision | State |
|---|---|---|
| D-076 | The project's files sit at the workspace root (`/vercel/share/v0-project`); the repository with the project's real history sits outside it, with the root as its work tree, exactly as `scripts/dev/bootstrap-sandbox.sh` already expects. The platform's scaffold files were moved to a backup folder, not deleted. The move was checked: same commit, same tree, 2,549 tracked files, clean status | Done |
| D-077 | REA stays pinned at 6.8.0, the version the capture pipeline was verified with. 6.9.0, 6.10.1 and 7.0.0 have been published since; a major version is adopted only after the verification steps of `invitation-research/00-setup/rea-verification.md` are repeated on it | Done; re-verified in this sandbox as V-REA-008 |
| D-078 | A read tool never records the address of a customer's own page. Result-page addresses are dropped at collection and counted; the commit guard checks the read outputs; path lists are read by a person before they are committed | Done (LK-40) |
| D-079 | Masterplan v2 keeps the fourteen file names, adds chapter 14, and is written in the present tense. Version 1 is archived unchanged in `invitation-research/09-masterplan/_archive/v1-2026-12-04/`. The backlog keeps every item id and this log keeps every decision id, so every existing reference still resolves | Done |
| D-080 | **PROPOSED.** One occasion registry is the only place that says which occasions exist, which group each belongs to, whether it is discoverable, which profile it uses and which pages describe it. Categories, the six internal event types, the event-type page table and the groups are derived from it (`reference/08-template-system-and-harness.md` §2). It closes LK-02, LK-03 and LK-30 | Waits for the owner's Q-O16 on two entries; the design itself needs no decision |
| D-081 | **PROPOSED.** Engine first: before public launch every flagged domain is cut over to its Rust writer and production refuses the TypeScript writer for it; the Mayar adapter is written once, in the engine. The TypeScript writers stay only as the stand-in of the owner's preview (fixture mode has no engine), bound to the shared vectors and unselectable in a production build. Reason: before launch there is no customer data, so this is the cheapest moment to end the duplicate writers; after launch each cutover is a live migration. Rollback stays one flag per domain until production refuses it (`reference/09-backend-and-frontend-architecture.md` §4) | Waits for the owner (Q-O17). It replaces the 2026-12-04 recommendation to launch on the TypeScript writers, because of ADR-O19 |
| D-082 | **PROPOSED.** A guest's state per event is one small state machine (invited, delivered, opened, answered, reminded, arrived, thanked). Every module reads it; every change is written once by the engine with an outbox row, and reminders, counts, the desk and exports are consumers (`reference/07-canonical-flows.md` §3) | Design; adopted as each consumer is built |
| D-083 | **PROPOSED.** The discovery leak sweep is a release check (`leak-register.md` §7) | Phase B |
| D-084 | pnpm is pinned at 10.34.3 (`packageManager` in `package.json`), the version the README named and the sandbox runs. `pnpm-workspace.yaml` is the project's own tracked file and names the only two packages whose build scripts may run: `@tailwindcss/oxide` and `esbuild`. Each is a postinstall step that puts a native binary in place. Neither was required on linux-x64 with optional dependencies installed: typecheck, the 947 unit tests and the dev server passed on 2026-12-05 with both ignored. They are allowed because they are the fallback where the optional binary package is missing, and because a stricter pnpm stops the install on any unlisted script (BA-004). A dependency that adds a build script later is reported as ignored until a reviewed line is added. The sandbox's own untracked file of the same name (`pmOnFail: ignore` and a release-age exclusion for `next`) is replaced, not merged | Done (step A.2; Q-O12 closed under the owner's delegation). Evidence: `verification-register.md` §2 |
| D-085 | Everything a release check needs lives outside `invitation-research/`: seeds and the discovery leak sweep in `scripts/`, the Postgres and tool bootstrap in `scripts/dev/`, the tracer, its evidence export and the REA smoke in `tools/research/`. The `research` job and the frozen s26 Rust experiment run only while the folder exists. The originals inside the folder are untouched; the owner removes the folder by hand | Done (step A.6). Evidence: `verification-register.md` §4 |
| D-086 | The hosting platform owns `.git` at the workspace root. After the first session of 2026-12-05 it replaced the project's repository there with its own one-commit snapshot; seven local commits stopped existing as objects and were rebuilt from the working files, proven by tree id (`verification-register.md` §1). The project's history is therefore kept outside the root (D-076) and leaves every session as a verified `git bundle`. A session starts by comparing the tree id of the working files with the recorded one; commit ids are not trusted across sessions | In force |
| D-087 | Phase A's gate has two tracks. The backend track starts when jobs `app`, `database` and `rust` pass on one tree (step A.5). The page-weight budgets of job `product-gates` are the frontend track's release gate (step A.7): they must pass before the go decision (F.10), they hold no backend step, and no budget is relaxed. Reason: the three failing checks come from the marketing site's shell and a preloaded font, which are the owner's frontend (Q-O19), and the owner asked that independent backend work keep moving (brief of the fourth session) | Phase A; `acceptance-gates.md` §3 |
| D-088 | `audit-register.md` is the one current list of findings. A finding gets an `AR-` id there with its older ids as aliases; the leak register keeps the measured sweep, the verification register keeps what ran on which tree. A step that closes a finding names its `AR-` row | every phase |
| D-089 | Where a command may not run longer than ten minutes, job `rust` is recorded as two filtered halves that together cover every step; each is reported as `PARTIAL` and both are named. Step A.5 still asks for one unfiltered run on one tree | Phase A |

## 6. Superseded statements, so nobody follows them
- "Launch stays on the Next.js writers; the Rust rollouts do not block launch" (2026-12-04) → ADR-O19, D-081.
- "The Mayar adapter is a TypeScript module" (2026-12-04) → D-081: written once, in the engine. The design in D-074 is unchanged.
- The 90-day sprint plan, the upgrade order U1–U7, the launch sequence L1–L6 and the supervisor's waves as work lists → the one sequence in `reference/06-backlog.md`, which maps each of them.
- "Islamic family events are the next niche win" (research, November) → ADR-O15.
- "Redis with BullMQ" and an unofficial WhatsApp gateway as planned stack → the PostgreSQL job table with the Rust runner (ADR-A2); WhatsApp sending is the owner's Q-O18.

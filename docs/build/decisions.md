<!-- SUMMARY (first 7 lines — greppable) -->
# decisions.md — every decision in force, on one page
> WHAT: The register of decisions: the owner's (ADR-O…), the architecture's (ADR-A…, ADR-F1), the research exception (ADR-W1) and the working decisions (D-NNN) that the plan still relies on. One line each: what was decided, whether it is in force, what replaced it.
> STATUS: v2, 2026-12-05. Four owner decisions added from the owner's message of 2026-12-05 (ADR-O18 to ADR-O21); eight working decisions added (D-076 to D-083), four of them PROPOSED (D-080 to D-083) and waiting for the owner's answers. Fifth session of 2026-12-05: three owner decisions added (ADR-O22 to ADR-O24: no hidden categories, the mocks, the active period), ADR-O15 and ADR-O18 reworded by ADR-O22, four working decisions added (D-090 to D-093), and §7 records the launch category list with the discrepancy between the older documents. The full records (context, alternatives, evidence, revisit triggers) of everything up to 2026-12-04 are unchanged in `invitation-research/09-masterplan/_archive/v1-2026-12-04/12-decision-log.md`.
> OWNER: Architect role; the product owner for every ADR-O row
> DEPS: invitation-research/09-masterplan/_archive/v1-2026-12-04/12-decision-log.md, invitation-research/_progress.md, open-questions.md, reference/06-backlog.md, leak-register.md
> GREP: decision, ADR, ADR-O18, ADR-O19, ADR-O20, ADR-O21, ADR-O22, ADR-O23, ADR-O24, ADR-A2, in force, superseded, proposed, D-080, D-081, excluded, launch list, active period, mocks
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
| ADR-O15 | `aqiqah-khitanan`, `tahlilan`, `holiday-gathering` and `syukuran` stay out of public discovery; stored records, issued invitations and direct links keep working; hidden pages stay out of indexing. RSVP is a feature, not an occasion | **Reworded by ADR-O22 (2026-12-05).** The four stay excluded, and "hidden but still usable" no longer exists: no direct link creates a new invitation and no page of theirs answers. Still in force from this row: stored records are never deleted or rewritten, and RSVP is a feature, not an occasion. Open leaks: `leak-register.md` §2 |
| ADR-O16 | The owner builds the frontend design and the final themes separately. Hosts edit content; a template's design is locked | In force; gap LK-20 |
| ADR-O17 | The religious-text corpus folder is out of the active tree; an unavailable quote is omitted, never replaced | In force |
| **ADR-O18** | **Invitesion serves every invitation niche its competitors serve, except the four categories of ADR-O15.** The product is one platform for many occasions, not a wedding product with extras (owner, 2026-12-05) | In force; the four are excluded categories in the sense of ADR-O22. Built by `reference/08-template-system-and-harness.md` (the occasion registry) and Phase E |
| **ADR-O19** | **Rust remains the foundation of the backend engine, and the system is built to scale** (owner, 2026-12-05). This confirms ADR-A2 and removes "the Rust rollouts do not block launch" from the plan | In force. Built by `reference/09-backend-and-frontend-architecture.md` and Phase C |
| **ADR-O20** | **One masterplan, rebuilt from an audit and from competitor research; leaks are recorded and resolved during the rebuild; no feature exists twice** (owner, 2026-12-05) | In force. This folder; `leak-register.md`; `reference/05-feature-matrix-and-gaps.md` §3 |
| **ADR-O21** | **The project lives at the root of the workspace, and the owner pushes it to GitHub by hand.** No agent pushes, force-pushes, rebases or rewrites history (owner, 2026-12-05; the last part restates `AGENTS.md`) | In force. Done 2026-12-05 (D-076) |
| **ADR-O22** | **There are no hidden categories.** A category is **active** (on the launch list: listed, promoted, creatable) or **excluded** (not part of the product for anything new). `aqiqah-khitanan`, `tahlilan`, `holiday-gathering` and `syukuran` are excluded. A direct template link cannot be used to create a new invitation for an excluded category. RSVP remains a product feature (owner, 2026-12-05, fifth session). The launch list: §7 | In force. Closes Q-O21 and the question of AR-04. Built by steps B.11 (creation), B.12 (pages), B.3 (theme choice) and B.1 (registry); contract: `contracts.md` §9 |
| **ADR-O23** | **The current invitations, template designs and invitation-site examples are mocks.** The owner may remove or replace them and creates the final designs separately; removal is the owner's (owner, 2026-12-05) | In force. Inventory, dependencies and the order that breaks nothing: `contracts.md` §10; the plug-in points: `design-system.md` §12 |
| **ADR-O24** | **A real published invitation stays accessible by its link during its active period of up to 12 months** (owner, 2026-12-05). It restates locked decision 5 of `docs/PROJECT_OVERVIEW.md` | In force. What starts the period and what guests and hosts see at its end is verified in code: `contracts.md` §11. Pinned by step B.13. The renewal and timing rules that are not decided: Q-O22 |

**Reconfirmed by the owner on 2026-12-05 (fifth session), unchanged:** ADR-O19 (Rust is the foundation; the writer cutover of Phase C), ADR-O14 (Mayar QRIS is the launch rail; the settlement rules of D-074 and Phase D), and the staging requirements of Phase F.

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
| D-082 | **PROPOSED.** A guest's state per event is one record per guest carrying one reply status and one timestamp per independent fact (`sent_at`, `opened_at`, `rsvp_status`, `reminded_at`, `checked_in_at`, `thanked_at`; no `delivered` column while links are sent through the host's own WhatsApp, CW-08). Every module reads it; every change is written once by the engine with an outbox row, and reminders, counts, the desk and exports are consumers (`contracts.md` §8; `reference/07-canonical-flows.md` §3) | Design; built in step C6 |
| D-083 | **PROPOSED.** The discovery leak sweep is a release check (`leak-register.md` §7) | Phase B |
| D-084 | pnpm is pinned at 10.34.3 (`packageManager` in `package.json`), the version the README named and the sandbox runs. `pnpm-workspace.yaml` is the project's own tracked file and names the only two packages whose build scripts may run: `@tailwindcss/oxide` and `esbuild`. Each is a postinstall step that puts a native binary in place. Neither was required on linux-x64 with optional dependencies installed: typecheck, the 947 unit tests and the dev server passed on 2026-12-05 with both ignored. They are allowed because they are the fallback where the optional binary package is missing, and because a stricter pnpm stops the install on any unlisted script (BA-004). A dependency that adds a build script later is reported as ignored until a reviewed line is added. The sandbox's own untracked file of the same name (`pmOnFail: ignore` and a release-age exclusion for `next`) is replaced, not merged | Done (step A.2; Q-O12 closed under the owner's delegation). Evidence: `verification-register.md` §2 |
| D-085 | Everything a release check needs lives outside `invitation-research/`: seeds and the discovery leak sweep in `scripts/`, the Postgres and tool bootstrap in `scripts/dev/`, the tracer, its evidence export and the REA smoke in `tools/research/`. The `research` job and the frozen s26 Rust experiment run only while the folder exists. The originals inside the folder are untouched; the owner removes the folder by hand | Done (step A.6). Evidence: `verification-register.md` §4 |
| D-086 | The hosting platform owns `.git` at the workspace root. After the first session of 2026-12-05 it replaced the project's repository there with its own one-commit snapshot; seven local commits stopped existing as objects and were rebuilt from the working files, proven by tree id (`verification-register.md` §1). The project's history is therefore kept outside the root (D-076) and leaves every session as a verified `git bundle`. A session starts by comparing the tree id of the working files with the recorded one; commit ids are not trusted across sessions | In force |
| D-087 | Phase A's gate has two tracks. The backend track starts when jobs `app`, `database` and `rust` pass on one tree (step A.5). The page-weight budgets of job `product-gates` are the frontend track's release gate (step A.7): they must pass before the go decision (F.10), they hold no backend step, and no budget is relaxed. Reason: the three failing checks come from the marketing site's shell and a preloaded font, which are the owner's frontend (Q-O19), and the owner asked that independent backend work keep moving (brief of the fourth session) | Phase A; `acceptance-gates.md` §3 |
| D-088 | `audit-register.md` is the one current list of findings. A finding gets an `AR-` id there with its older ids as aliases; the leak register keeps the measured sweep, the verification register keeps what ran on which tree. A step that closes a finding names its `AR-` row | every phase |
| D-089 | Where a command may not run longer than ten minutes, job `rust` is recorded as two filtered halves that together cover every step; each is reported as `PARTIAL` and both are named. Step A.5 still asks for one unfiltered run on one tree | Phase A |
| D-090 | **The reading of ADR-O22 for pages** (the Architect's; the owner can overrule it in one line). An excluded category has no public page: its template pages and event-type pages answer the not-found state instead of 200 with `noindex`, and leave the static parameters, the sitemap and the workspace's theme list. A published invitation of an excluded category is not such a page: it keeps answering on its guest link for its active period (ADR-O24) | Step B.12 |
| D-091 | **Category enforcement keys on the category, never on the internal event type.** Five active categories (`anniversary`, `baby-shower`, `graduation`, `gender-reveal`, `community-event`) use the `tasyakuran` form, so a rule on the event type would refuse them. A creation without a template is allowed only for an event type that an active category resolves to (`wedding`, `birthday`, `tasyakuran`, `corporate`); `aqiqah` and `khitanan` are refused. The refusal lives in the shared creation rule and its vectors, so both writers run it; entry points refuse earlier, before any row is written | Step B.11; `contracts.md` §9 |
| D-092 | **Mocks are replaced by contract, not by search and replace** (ADR-O23). Fixtures keep their ids and addresses; a final template enters through its manifest and the registry; a mock entry leaves only after no test, vector, seed or job names it | `contracts.md` §10; with the owner's design work |
| D-093 | **The first implementation steps, in the owner's order of 2026-12-05:** A.5 (the baseline, no code), then B.11 and B.12 (category enforcement), then B.6 (the design lock in the shared write path). B.6 was first only while B.11 waited for Q-O21. Both must close before C4 and neither depends on the other | `phases.md` |
| D-094 | **A baseline of several jobs runs from one export of one commit.** Each job of `scripts/ci/local.sh` copies the working files when it starts, so jobs started one after another can see different files. For a result that must stand on one tree, the commit is exported once (`git archive`), the export's tree id is checked (`git write-tree` on a scratch index), and every job runs from the export. Step A.5 was closed this way on tree `50f4bd7` | Step A.5; `engineer-handoff-prompt.md` §3 |
| D-095 | **Commit identity in the hosting sandbox.** `AGENTS.md` names the author of the project's commits. The hosting platform sets its own identity in `.git/config` and signs every commit with its key. From the sixth session on, a local commit names the author `AGENTS.md` asks for (`--author`); the committer and the signature stay the platform's, and its signing configuration is not changed. The five earlier local commits carry the platform's identity as author too; history is not rewritten (ADR-O21), and the owner decides at push whether to re-author them | every local commit; `verification-register.md` AUD-36 |
| D-096 | **Workspace parity and navigation consolidation (`B.14`–`B.16`), preserving D-093 order.** Authenticated REA walkthroughs across 13 competitor accounts and a full source audit of `app/`/`lib/`/`components/` produced three launch-prep steps (`B.14` canonical signed-in first-run path, distinct from public wizard `E.7`; `B.15` Manage Center zero-dead-end consolidation, single Check-in and Roster destinations, and retiring duplicate `seatingPlan`/`secondaryEvents` panels; `B.16` 3-tone WhatsApp presets, phone-less copy fallback, and live OG link preview card). They sit in Stage 1 **after** `B.11 → B.12 → B.6 → B.13 → B.10 → B.7 → B.3 → B.1 → B.5` and before `B.9`, so `B.11` remains the first implementation step. `/admin/[entry]/profile` already redirects to `/admin/[entry]/general` in code and needs no new step | `phases.md`, `navigation-map.md`, `comparison-matrix.md` |
| D-097 | **Tenth-session 12-account REA pass & code-verified refinements (`CW-23`–`CW-25`), preserving D-093 order (`B.11` first).** Unlocking Paperless Post (12/12 `rea=0`, HAR 1,335) and deepening 7 other signed-in platforms (`evidence/account-deep-2026-12-05-s10.json`, 8/8 HAR `exit 0` / 3,864 entries, 29/31 `rea=0`; Zola excluded by owner decision, historical 13-target ledger preserved) exposed three surgical zero-schema refinements verified against Invitesion source code: (1) upgrade `editor.tsx:280` raw `"Batas RSVP (ISO)"` input to a `datetime-local` picker and strip the conflicting stored-only `registrationForm.deadline`/`allowPlusOne`/`confirmationMessage` box in `module-config-panel.tsx` (**B.15**); (2) add a `Belum dikirim`/`Sudah dikirim` filter chip on `/guests` reading existing `guests.sent_at` (**B.16**); (3) compute readiness step 1 (`Detail`) in `dashboard/page.tsx:60` from real stored config fields instead of hardcoded `done: false` (**B.14**). Intentionally **not adopted**: Paperless Post's public guest-list visibility toggle (Invitesion keeps guest names private from other guests under UU PDP). Logged post-launch: Paperless Post's 4-toggle per-co-host permission matrix and `Speakers`/`Sponsors` corporate blocks, plus Katsudoto's `Masa Aktif Tanpa Batas Rp100k` benchmark inside **Q-O22** | `phases.md`, `competitor-workflows.md`, `comparison-matrix.md`, `navigation-map.md`, `contracts.md`, `open-questions.md` |

## 6. Superseded statements, so nobody follows them
- "Launch stays on the Next.js writers; the Rust rollouts do not block launch" (2026-12-04) → ADR-O19, D-081.
- "The Mayar adapter is a TypeScript module" (2026-12-04) → D-081: written once, in the engine. The design in D-074 is unchanged.
- The 90-day sprint plan, the upgrade order U1–U7, the launch sequence L1–L6 and the supervisor's waves as work lists → the one sequence in `reference/06-backlog.md`, which maps each of them.
- "Islamic family events are the next niche win" (research, November) → ADR-O15.
- "Redis with BullMQ" and an unofficial WhatsApp gateway as planned stack → the PostgreSQL job table with the Rust runner (ADR-A2); WhatsApp sending is the owner's Q-O18.
- "Hidden occasions stay out of discovery while their direct links keep working", and "a new draft from a hidden template: change nothing" (ADR-O15 as worded until 2026-12-05; the default of Q-O21) → ADR-O22: a category is active or excluded; an excluded one is neither reachable nor creatable. What survives is the guest link of a real published invitation, for its active period (ADR-O24).
- "B.6 is the first implementation step" (fourth session) → D-093: B.11 and B.12 come first, then B.6.
- "Hidden" as a category state, anywhere in this folder → "excluded". The leak register keeps the word only where it reports what the sweep measured on 2026-12-05.

## 7. The launch category list (ADR-O22), and the discrepancy on record
The owner's instruction of 2026-12-05: the launch category list approved at the start of the project is authoritative; the four stay excluded; where the documents disagree, record the exact discrepancy and follow the owner's confirmed decisions.

**What the documents say (read 2026-12-05):**
| Source | From | List |
|---|---|---|
| `docs/PROJECT_OVERVIEW.md`, line 11 | the project's start (July) | "wedding / birthday / corporate / aqiqah" |
| `docs/systems/template-catalog.md`, line 17 | the project's start (July) | the `occasion` enum, called the one source of truth: `wedding`, `birthday`, `aqiqah`, `tasyakuran`, `khitanan`, `corporate` |
| `AGENTS.md`, scope paragraph | 2026-12-05 | every kind of event (weddings, birthdays, family, business, community) except the four |
| Code: `lib/invitation/templates.ts`, `lib/catalog/discovery.ts` | tree `18b53af` | 27 catalog categories in five groups, four of them in `HIDDEN_CATEGORIES`; six internal event types |

**The discrepancy, exactly.** Both start-of-project lists include `aqiqah`; the enum also includes `khitanan` and `tasyakuran`. The owner's later, confirmed decisions exclude `aqiqah-khitanan` and `syukuran` (ADR-O15; in code since 2026-12-01, `syukuran` since 2026-12-02; restated on 2026-12-05 as ADR-O22). The two cannot both be the launch list.

**Resolution.** The owner's confirmed decisions win, and of two owner decisions the later wins (§1):
1. The launch list is the 23 active categories below, inside the five groups of the product's scope.
2. The four excluded categories are not on it.
3. The six-value enum is no longer a list of occasions. It survives in code as the internal form profile (`eventType`): `tasyakuran` is the form of five active categories; `wedding`, `birthday` and `corporate` serve the rest; `aqiqah` is reached only by the excluded `aqiqah-khitanan`, and `khitanan` by no category at all. The last two stay in the enum only so that stored records still resolve (D-091).
4. If the list the owner approved at the start names a category that is missing from the 23, or does not include one of them, that difference is Q-O23. Nothing waits for it.

| Group | Active categories (templates today; every one is a mock, ADR-O23) |
|---|---|
| Weddings | `wedding` (15), `anniversary` (4), `bridal-shower` (2) |
| Birthdays | `birthday` (6) |
| Family and private | `baby-shower` (3), `gender-reveal` (1), `graduation` (2) |
| Business and organisations | `corporate` (3), `product-launch` (2), `conference` (1), `tradeshow` (1), `sales-kickoff` (1), `workshop` (1), `networking` (1), `team-building` (1), `investor-meeting` (1), `client-vip` (1), `employee-appreciation` (1), `retirement` (1) |
| Community and shows | `community-event` (1), `shows` (1), `reunion` (2), `gala` (1) |
| **Excluded** | `aqiqah-khitanan` (3), `syukuran` (3), `holiday-gathering` (4), `tahlilan` (1) |

Counted from the tree on 2026-12-05 (`CATALOG_GROUPS` and the template registry): 23 active categories with 53 templates; 4 excluded with 11. Three editorial cases stay with the owner under Q-O16: a company holiday party, the ordinary word "syukuran" in copy, and the page for religious organisations.

**A consequence found in the preview on 2026-12-05 (observed, `audit-register.md` AR-38):** because five active categories borrow the `tasyakuran` form, the editor of an anniversary invitation names its sections "Tuan rumah & syukuran" and "Rangkaian syukuran". The excluded occasion's word reaches the host of an active category. Step E.3 (a form per profile) removes it; Q-O16 (b) decides the word itself.

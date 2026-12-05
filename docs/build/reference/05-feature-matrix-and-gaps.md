<!-- SUMMARY (first 7 lines — greppable) -->
# 05-feature-matrix-and-gaps.md — every module and its state, the "no feature twice" map, and the gaps against the reference set
> WHAT: What Invitesion has today, module by module, in the same nine subsystems the competitors have; which things exist twice and which copy stays; which competitor capabilities are missing and what the plan does with each.
> STATUS: v2, 2026-12-05. §2 is read from `lib/flags.ts`, the item states in `06-backlog.md` and the backend audit; nothing in it has been accepted with real accounts (DA-01). §3 is the owner's "no duplicate features" rule (ADR-O20) applied. §4 uses the system-and-sync pass. The November matrix is unchanged research (§5).
> OWNER: Research agent
> DEPS: invitation-research/05-feature-matrix/{feature-matrix.csv,feature-matrix-long.csv,coverage-summary.md,niche-coverage.md}, invitation-research/06-gap-analysis/{upgrade-map.csv,gap-analysis.md,where-we-lead.md,pricing-packaging.md,template-catalog-roadmap.md,must-have-p0.md}, competitor-systems-study.md, ../../../lib/flags.ts, 06-backlog.md, 08-template-system-and-harness.md, ../leak-register.md
> GREP: feature matrix, module, state, flag, duplicate, no feature twice, dedupe, gaps, capacity, waiting list, reminders, registry, subsystems
> UPDATED: 2026-12-05
> CARRIED 2026-12-05 from `invitation-research/09-masterplan/05-feature-matrix-and-gaps.md`, which is frozen. **This copy is the maintained one.** A path that starts with `invitation-research/` points into the research archive; the owner may remove that folder, and such a path is then history, not a dependency.

## 1. Supporting files
| Question | File |
|---|---|
| What exactly is compared, and how is each cell justified? | `invitation-research/05-feature-matrix/features.csv` (criteria), `assessments/*.csv` (evidence), `build-matrix.py` (rules, `--check`) |
| The matrix | `invitation-research/05-feature-matrix/feature-matrix.csv` (187 rows; Invitesion and 15 Tier-A columns) |
| How much is known per vendor | `invitation-research/05-feature-matrix/coverage-summary.md` |
| Niches | `invitation-research/05-feature-matrix/niche-coverage.md` (its §6 recommendations are superseded by ADR-O15; the file says so) |
| Gaps mapped to modules and priorities | `invitation-research/06-gap-analysis/upgrade-map.csv` (G-001…G-068) |
| How competitors are built as systems | `competitor-systems-study.md` |

## 2. Every module and its state
**How to read the state.** *Built* = in code with tests, running in fixture mode. *Flag off* = built, switched off until an acceptance step or an owner decision. *Partial* and *Missing* are what they say. Nothing here has run against a real identity provider, payment provider or object store. "Writer" names where the data is written today: **TS** (the Next.js writer, the default everywhere), **TS + Rust** (both exist behind `BACKEND_<DOMAIN>`), **Rust** (only the engine writes it).

| Subsystem | Module | State | Flag (default) | Writer | Ids |
|---|---|---|---|---|---|
| 1 Catalog and taxonomy | Catalog of 64 templates, filters, the discovery rule that leaves the excluded categories out of every list | Built for lists; creation and the categories' own pages are not refused yet (steps B.11, B.12) | — | — | ADR-O22, ADR-O15 |
| | One occasion registry | **Missing**: four lists today | — | — | D-080, LK-30 |
| | Event-type, feature and resource pages with a capability map | Built; 23 audience pages have no occasion behind them | — | — | D-062, LK-31 |
| | `robots.txt` and a sitemap | **Missing** | — | — | LK-06 |
| 2 Event and content | Editor with version-checked saves and a refused stale save | Built | — | TS + Rust | B-035, D-053 |
| | Autosave with the preview beside the fields | Flag off | `EDITOR_AUTOSAVE` (off) | TS + Rust | B-035 |
| | Creation wizard: names and date on a theme before any account | Flag off | `CREATION_WIZARD` (off) | TS + Rust | B-037, D-055 |
| | Theme switching inside the paid tier, entitlement checked on save | Built; offers themes of excluded categories (LK-03) | — | TS + Rust | B-036, B-041 |
| | Design lock: content editable, design refused | Built in one route only (LK-20) | — | TS | ADR-O16 |
| | Version history and restore | Built | `VERSION_HISTORY` (on) | TS + Rust | G-046 |
| | Four design families and the frozen legacy layout | Built | `DEFAULT_FAMILY` (on) | — | B-030, D-041 |
| | Guest language (Indonesian, English), large-text mode, map on tap | Built | `GUEST_LANGUAGE`, `GUEST_READING`, `GUEST_MAP` (on) | — | G-018, G-036, G-029 |
| | Guest passcode in front of the invitation | Built | `GUEST_PASSCODE` (on) | TS | G-047, D-069 |
| 3 Guest list | Roster with groups, party allowance, events a guest is invited to | Built | `INVITE_ONLY_EVENTS` (on) | TS + Rust | D-037 |
| | Import by paste or CSV as one undoable batch | Built | `GUEST_IMPORT` (on) | TS + Rust | B-033, D-052 |
| | Self-registration link with a queue the host approves | Flag off (waits for the notice text) | `SELF_REGISTRATION` (off) | TS + Rust | B-033 |
| | Opaque personal links | Flag off (owner's choice) | `OPAQUE_GUEST_LINKS` (off) | TS | B-011, LK-10 |
| 4 Delivery | A personal link per guest; one WhatsApp link builder with the host's editable message | Built | — | — | B-018, D-050 |
| | Share sheet and a Status or Story image for guests; printable cards with a QR | Built | `GUEST_SHARE`, `CARD_EXPORT` (on) | — | G-035, G-055 |
| | Automatic sending on any channel | **Missing by decision** until the owner chooses an official channel | — | — | Q-O18 |
| 5 Response | Reply with party size, "maybe", a deadline, custom questions, a reply per event | Built | `RSVP_MAYBE`, `RSVP_QUESTIONS`, `RSVP_PER_EVENT` (on) | TS + Rust | B-027, D-034…D-037 |
| | Wishes with moderation, hosts-only visibility and replies | Built | — | TS + Rust | B-028, D-044 |
| | Write limits and form-key replay on replies and wishes | Built | `GUEST_WRITE_LIMITS` (on) | TS + Rust | B-013, D-071, D-072 |
| | Capacity and a waiting list | **Missing** | — | — | §4 |
| 6 Tracking and reminders | Atomic open counts per guest | Built | — | TS + Rust | B-017a |
| | Insights: not opened, opened without reply, totals by group and event, a digest, one-tap reminders | Built | — | TS (reads) | B-034, D-051 |
| | "Reminded" and "thanked" as stored states | **Missing** | — | — | D-082 |
| 7 Day of the event | Guest pass, scanner (camera, handheld, name search), offline queue, greeting screen | Flag off | `GUEST_PASS` (off) | TS + Rust | B-024, D-056 |
| | Co-host and usher roles by one-time link | Flag off (waits for DA-01) | `TEAM_ACCESS` (off) | TS | G-044, D-057 |
| | Seating, souvenir and gift logs; gifts by family | Flag off | `HOST_LOGS` (off) | TS | G-045, D-058, D-059 |
| 8 Money from guests | Gift details on personal links, copy buttons, the host's own static QRIS image | Built for new invitations (LK-11 for stored ones) | — | TS | B-026, D-047 |
| | Registry, cash funds, ticketing, donations | **Not planned** (§4) | — | — | — |
| 9 After the event | Wishes book as a PDF | Flag off | `WISHES_BOOK` (off) | — | I-22, D-060 |
| | Thank-you message and guest photos the host approves | Flag off (waits for the notice and the retention review) | `POST_EVENT_MEMORY` (off) | TS | I-21, D-070 |
| | Deletion with a restore window, then a purge job | Flag off (waits for the retention window) | `INVITATION_DELETION` (off) | TS, purge by Rust | B-031, D-063 |
| A Roles | Owner, co-host, usher; reseller workspace with manager and desk staff; the administrator console | Built; workspaces flag off | `WORKSPACES` (off) | TS | G-052, D-067 |
| B Charging the host | Server price, one order per checkout key, one settlement writer, activation with an outbox row | Built | — | TS + Rust | B-039, D-064 |
| | Mayar QRIS adapter | **Missing** | — | — | D-074, Phase D |
| | Manual QRIS confirmation; Stripe adapter (unverified, not launch) | Built | — | TS | LK-33 |
| | Receipts; coupons and affiliate attribution | Flag off; receipts need the jobs runner (LK-22) | `RECEIPTS`, `COUPONS` (off) | receipts by Rust | G-050, G-053, D-065, D-066 |
| Platform | Image variants | Built, but the runner that makes them is scheduled nowhere (LK-22) | `IMAGE_VARIANTS` (on) | Rust | B-019 |
| | Content-security policy | Built, report-only (LK-13) | `CSP_ENFORCE` | — | B-038, D-061 |
| | Template harness and five release-check jobs | Built; run by hand in the sandbox | — | — | B-012, B-020, ADR-O13 |

**Reading.** The feature surface is close to complete: of the nine subsystems only the taxonomy (1), capacity (5) and the automated payment (B) have missing parts. What is not done is elsewhere: 13 of 30 flags are off waiting for acceptance or a decision, every domain still has two writers, and nothing is deployed. That is why the build sequence in `06-backlog.md` is mostly about closing, cutting over and accepting, and only a little about new features.

## 3. No feature twice (ADR-O20)
Each row is one thing that exists, or is described, in more than one place. The right column is the single place it lives after the rebuild.
| # | The duplicate | Why it hurts | One home | Phase |
|---|---|---|---|---|
| 1 | Four lists of occasions (categories, internal event types, event-type pages, groups) | two leaks, wrong forms for seven occasions | the occasion registry | B, E |
| 2 | Two writers for each of six domains (TypeScript and Rust) | a rule added on one side only (the design lock) | the Rust engine; the TypeScript writer is deleted after cutover | C |
| 3 | Three payment paths (manual QRIS, Stripe, Mayar to come) | a visitor can reach an unconfigured rail | Mayar for launch; manual as rollback; Stripe unreachable | D |
| 4 | Arrival recorded by hand and by the scanner | none, if kept as now: one arrival record (`checkedInAt`), two ways to enter it | the roster writer | keep |
| 5 | Guests entered by hand, by import and by self-registration | none, if kept as now: three entries into one roster writer | the roster writer | keep |
| 6 | Tables planned in the manage centre and tables in the day-of logs | two table lists for one room | the day-of logs' tables; the manage centre shows them | F |
| 7 | Wishes, the "guest book", the wishes book | three names for one store | one wishes store; the book is an export of it | glossary |
| 8 | Follow-up lists, reminders, the digest, check-in counts each computing guest status | drift between screens | the guest-state model (D-082); every screen is a consumer | C |
| 9 | Co-host and usher grants, and workspace staff grants | two grant tables with the same rules | one grant mechanism with two scopes (an invitation, a workspace) | later |
| 10 | Theme, template, design family, palette used loosely | hosts and builders mean different things | fixed names in `13-appendix.md`: a template is a catalog theme; a family is a layout; a palette is its colours | glossary |
| 11 | "RSVP" as a feature page and as an occasion | a feature listed among occasions | RSVP is a feature (ADR-O15) | done |
| 12 | Four build orders and several registers | nobody knew which list to follow | the one sequence in `06-backlog.md` | done |
| 13 | Module defaults written as comparisons against event-type names across the editor | every new niche touches many files | the profile's `defaults` in the registry | E |
| 14 | The design lock in a route and (to come) in the shared path | the gap LK-20 | the shared write path, with vectors both writers run | B |
| 15 | The "planned stack" in the agent router and the architecture chapter | a builder could plan Redis and an unofficial WhatsApp gateway | chapter 09 is the only source; the router was corrected (LK-34) | done |

**Rule for new work.** Before a module is added, its row is added to §2; if a row already covers the need, the existing module is extended. A second store, a second writer or a second list for the same thing is refused in review.

## 4. Gaps against the reference set, and what the plan does with each
| Capability at competitors | Who | Decision | Why |
|---|---|---|---|
| One taxonomy driving catalog, forms and pages | EVT, PBW, RSV, IDI | **Build** (Phase B) | the root of today's confusion |
| Occasion-true forms and default modules | EVT, IDI | **Build** (Phase E, profiles) | seven occasions use another occasion's form |
| An automated payment | all | **Build** (Phase D, Mayar QRIS) | launch needs it |
| Capacity limit and waiting list | RSV, PPO, LMA | **Build** (Phase E) for the Organisation and Community profiles | an open event without a limit cannot be offered honestly |
| Reminders that follow the guest's state, sent automatically | EVT, PTF, LMA, JOY | **Later**; today the host sends from lists with one tap | needs an official WhatsApp or e-mail channel (Q-O18) |
| Per-guest delivery state (scheduled, delivered) | PPO, JOY | **Later**, with the channel above; "sent" is recorded today when the host taps | same dependency |
| Polls and sign-up lists on the invitation | EVT, PBW | **Later**; custom reply questions cover simple polls today | low value against cost before launch |
| A shared guest album | EVT, PTF | **Built**, flag off (D-070) | waits for the photo notice |
| Thank-you cards | EVT, PBW, JOY | **Built** as the post-event message (D-070) | — |
| Seating that fills itself from replies | JOY | **Later**; manual tables exist (D-058) | — |
| Check-in application with badges | RSV | **Partly built** (pass, scanner, greeting); badges not planned | — |
| Upload your own design | EVT, PBW, PPO | **Refused for now** | it bypasses the template contract and the harness gates; revisit as a separate product decision |
| Registry, cash funds, ticketing, donations | JOY, LMA, RSV, EVT | **Refused before a legal review** | holding or routing guests' money needs a licensed partner (`10-data-privacy-security-payments.md` §7) |
| Customer-system sync, automation connectors | RSV, LMA | **Refused for now** | no customer asks for it yet; exports exist |
| A custom domain per invitation | SMO, STM | **Later** | operational work, no engine change |
| Done-for-you building | IDI, SMO, STM, IVT | **Owner decision**, not software | a service business; the co-host role already lets staff work on a customer's invitation |
| Reseller packs and credits | WEV, INV, SMO | **Later**; the ledger's mechanics exist (D-067) | needs the automated payment first |
| Advertising, unofficial WhatsApp sending, a coin currency, real customers as samples | several | **Refused** | trust and policy |

## 5. The November matrix (research record, unchanged)
- 187 rows; 633 of 2,805 competitor cells known; `build-matrix.py --check` exits 0.
- Table stakes at nine Indonesian vendors with evidence: music 9 of 9, cover 8, countdown 8, add to calendar 8, gallery depth 7, QR scanner 7, video 6, QR pass 6, link-preview image 6.
- The Invitesion column was last curated at commit `2a6015f` (session 26: 59 full, 24 partial, 104 none). It is **stale**: almost every table-stakes row has been built since (§2). Re-curating the column is research work, not launch work, and is done after Phase F's acceptance so the cells can cite accepted behaviour.
- Lab leads measured in November stay as stated in `invitation-research/06-gap-analysis/where-we-lead.md`, with their limits.

## 6. From gaps to the build sequence
| Source | Becomes |
|---|---|
| §2's missing rows | Phase B (registry, robots and sitemap), Phase D (Mayar), Phase E (capacity) |
| §2's flag-off rows | Phase F's flag matrix: each flag gets a launch value after its acceptance |
| §3's duplicates | the phases named in each row |
| §4's "later" rows | "After launch" in `06-backlog.md` §9 |
| The upgrade map's 68 gaps | unchanged ids; their states are in `06-backlog.md` §4 |

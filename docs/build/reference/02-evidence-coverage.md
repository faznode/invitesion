<!-- SUMMARY (first 7 lines — greppable) -->
# 02-evidence-coverage.md — what this plan rests on, and how far each conclusion can be trusted
> WHAT: The bodies of evidence behind masterplan v2, the confidence of each kind of conclusion, the limits that were honoured, and what is not established. Read this before quoting any number from the other chapters.
> STATUS: v2, 2026-12-05. Adds the system-and-sync research pass of 2026-12-05 (17 platforms) and this session's runs on the product. The November research gates are unchanged and summarised in §6; their full record is `invitation-research/09-masterplan/_archive/v1-2026-12-04/02-evidence-coverage.md`.
> OWNER: Research agent
> DEPS: invitation-research/_evidence-index.md, competitor-systems-study.md, invitation-research/03-teardowns/tier-b-profiles.md, invitation-research/04-template-benchmarks/{captures-summary.csv,benchmark-exclusions.csv,protocol.md,benchmark-pack.md}, backend-audit-2026-12-04.md, invitation-research/raw/invitesion/discovery-leak-sweep-2026-12-05.json, ../decisions.md
> GREP: evidence, confidence, coverage, observed, claimed, code, fixture, sandbox, production, limits, exclusions, gates, not established
> UPDATED: 2026-12-05
> CARRIED 2026-12-05 from `invitation-research/09-masterplan/02-evidence-coverage.md`, which is frozen. **This copy is the maintained one.** A path that starts with `invitation-research/` points into the research archive; the owner may remove that folder, and such a path is then history, not a dependency.

## 1. Evidence words used in every chapter
| About competitors | Meaning |
|---|---|
| OBSERVED | seen on a public page or in a capture made by this research |
| CLAIMED | the vendor's own description; not verified from inside the product |
| INFERRED | derived from a bundle or a pattern; low confidence unless stated |
| UNKNOWN | not found; never filled in from memory |

| About Invitesion | Meaning |
|---|---|
| CODE | read in the repository |
| FIXTURE | run locally with labelled fictional data |
| SANDBOX | run against a provider's test environment |
| PRODUCTION | observed in the live service |

Nothing in this plan has SANDBOX or PRODUCTION evidence. No real Clerk, Mayar, Stripe or object-storage account has answered, and the repository records no production rollout.

## 2. The four bodies of evidence
| Body | Date | What it is | What it supports |
|---|---|---|---|
| **The code and this session's runs** | 2026-12-05 | `develop` plus this session's changes: unit suite 947 of 947 pass after the two admin pins were repaired (E-108); `pnpm typecheck` exit 0; the discovery leak sweep over 175 public pages in each language (P-INV-011); the reference checker and the commit guard | chapters 04, 08, 09, 14 |
| **The backend audit** | 2026-12-04 | `backend-audit-2026-12-04.md`: every backend domain traced from entry point to persistence; 16 register rows (BA-001 to BA-016); migrations, seeds, the database checks and the production build run on disposable copies | chapters 04, 06, 09, 10, 14 |
| **The November research** | 2026-10-28 to 2026-11-20 | 15 Tier-A dossiers, 21 Tier-B profiles, the 187-row feature matrix, the benchmark pack of guest-page captures, the flow library, 56 sessions of implementation records | chapters 03, 05, 07, 11 |
| **The system-and-sync pass** | 2026-12-05 | `competitor-systems-study.md`: 17 platforms read at their public pages, nine homepages captured with REA 6.8.0 (re-verified in this sandbox, V-REA-008) | chapters 03, 05, 07, 08 |

## 3. Evidence per competitor
| Code | Vendor | November evidence | Added 2026-12-05 | Confidence for product facts | Confidence for guest-page speed |
|---|---|---|---|---|---|
| WEV | Wevitation | dossier A/B, 6 valid guest-page captures | home and price pages (S-WEV-006) | medium-high | medium-high |
| ENV | Enviory | dossier A; 13 captures, provisional (D-031, Q-O09) | home and catalog (S-ENV-006) | medium-high for marketing facts | provisional |
| INV | INVI.ID | dossier B, 6 captures | home, catalog, wedding section (S-INV-005) | medium-high | medium-high |
| KAT | Katsudoto | dossier B, 6 captures | home (S-KAT-006) | medium | medium |
| IVT | Invitato | dossier B, 4 captures | home unreadable (S-IVT-006) | medium (November only) | medium |
| VID | Viding | dossier B, 6 captures | home and designs (S-VID-008), C-VID-001 | medium-high | medium-high |
| IDI | Indoinvite | dossier C, no valid demo | home, prices, themes (S-IDI-009) | low-medium (claims) | not measured |
| SMO | Satu Momen | dossier C, no valid demo | home, themes, prices (S-SMO-008), C-SMO-001 | low-medium (claims) | not measured |
| PLO | PALEO | dossier C, app only | home (S-PLO-006), C-PLO-001 | low | not measured |
| STM | Sitemu | dossier C | home and products (S-STM-011), C-STM-001 | low-medium (claims) | not measured |
| PPO | Paperless Post | dossier C | home, features, design services (S-PPO-005), C-PPO-001 | low-medium (claims) | not measured |
| RSV | RSVPify | dossier C; pages blocked | its robots.txt fact sheet only (S-RSV-007) | low-medium (one vendor document) | not measured |
| JOY | Joy | dossier C | home and two product pages (S-JOY-004) | low-medium (claims) | not measured |
| PTF | Partiful | dossier C | home (S-PTF-005), C-PTF-001 | low-medium (claims) | not measured |
| BRN | Barunson | dossier B, 3 captures | — | medium | medium |
| EVT | Evite | Tier-B profile (S-EVT-001) | home, upload-your-own and features pages (S-EVT-003), C-EVT-001 | low-medium (claims; the richest feature page of the set) | not measured |
| PBW | Punchbowl | longlist entry only | home and two category pages (S-PBW-001), C-PBW-001 | low-medium (claims) | not measured |
| LMA | Luma | none; added to the longlist on 2026-12-05 | home and pricing (S-LMA-001), C-LMA-001 | low-medium (claims) | not measured |
| 21 Tier-B vendors | | one-page profiles; 13 substantive | — | low (claims) | not measured |

Evite, Punchbowl and Luma are **system references**: they were read to understand how multi-niche platforms are organised. They have no curated column in the feature matrix, and none of the matrix's counts changed.

## 4. Confidence per kind of conclusion
| Conclusion | Confidence | Why |
|---|---|---|
| What Invitesion's code does | high | read at the current tree, with the unit suite green and the audit's traces |
| That a flagged or engine-side feature works in production | **not established** | built and tested in the sandbox only; no signed-in acceptance with a real identity provider (DA-01), no deployment |
| Excluded categories do not appear in any public list | high for the 175 pages crawled in fixture mode | P-INV-011; signed-in screens were not crawled (LK-03 is from code) |
| How competitors' systems are organised (subsystems, sync rules, process families) | medium | consistent across 17 vendors' own descriptions; nothing seen from inside an account |
| How competitors cover many niches | medium-high | the taxonomies are public pages (OBSERVED) |
| Competitor prices and packaging | high on the day read | public pages, dated; re-read before any pricing decision |
| Guest-page speed against Indonesian competitors | medium, lab only | November captures; our own figures predate later work and are a separate population |
| Marketing-homepage weight and third parties (2026-12-05) | low, single loads | not benchmarks; never pooled with guest-page captures |
| Market size, traffic, conversion, revenue | **not established** | no analytics access; nothing is invented (ADR-O06) |
| Mayar's behaviour | documentation only | every point its pages do not state is PENDING in `10-data-privacy-security-payments.md` §4 |
| Backend capacity | medium for relative comparison, low for absolute numbers | the session-9 spike on one two-core host with fictional data |

## 5. Limits and exclusions honoured
- **Robots and access controls.** robots.txt is read before any page of an origin; a 403 or a challenge stops that origin and no other client is tried (D-030). RSVPify's pages and four Tier-B vendors remain unread for this reason.
- **No accounts, no forms, no payments** at any competitor. Editors and dashboards are therefore unseen.
- **No real customers.** Demo pages that show real people are not captured (D-008). On 2026-12-05 the read tool was changed to drop customers' result-page addresses at collection; four more addresses were removed by hand, and a second reading removed 42 further addresses (client-named theme previews and one possible customer event) before the commit (LK-40, D-078; one residual in the workspace's own snapshot history, LK-41).
- **Benchmark exclusions** stay as listed in `invitation-research/04-template-benchmarks/benchmark-exclusions.csv` (26 rows); the 2026-12-05 captures are marketing pages and enter no aggregate.
- **Originality.** Structure and measurements are learned from competitors; no competitor markup, style, image, font, audio or copy enters the repository.
- **Fictional data only** in every local run; credentials never enter a commit or a report.

## 6. The November research gates (unchanged; summary)
| Gate | Result |
|---|---|
| Tier-A dossiers | 15 of 15 |
| Profile coverage (at least 12 Indonesian and 10 international substantive profiles) | met: 17 and 11 |
| Strict demo coverage for the top Indonesian vendors | not met; qualified by availability by the owner (ADR-O10; RQ-DEMO-01) |
| Tier-B profiles | 13 of 21 substantive; the rest exhausted or blocked (RQ-COMP-04) |
| Public complaints per vendor | partial; blocked on tooling that returns no source addresses (RQ-COMP-05) |
| Masterplan completion gate | passed as qualified on 2026-11-06 (ADR-O12) |
| Our own guest page against our older builds | measured on one host: first paint and transfer established, largest paint not (RQ-OWN-02) |

Research planning proceeded with lower confidence where a vendor has no safe public demo (ADR-W1). That limit still applies to every guest-page statement about IDI, SMO and PLO.

## 7. Assumptions, each with the event that reopens it
| Assumption | Reopen when |
|---|---|
| Hosting is in Singapore beside the database (ADR-O06) | the owner states regions and plans |
| A price read on one date is current | before any pricing decision: re-read the page |
| A feature a vendor describes exists as described | an account-level review is ever authorised |
| Mayar behaves as its public documentation says | the sandbox answers (Q-O14) |
| The engine's sandbox results carry to a deployment | the first domain passes its cutover gate on staging (chapter 09 §4) |

## 8. Open research items
| Item | State |
|---|---|
| In-app browsers, audio playback and field responsiveness on real devices | external: needs a device lab or field data |
| Guest-page captures for IDI, SMO, PLO | external: only if a vendor publishes a placeholder demo |
| Enviory's guest-page evidence | provisional until the owner answers Q-O09 |
| Complaint themes per vendor | blocked on tooling (RQ-COMP-05) |
| A feature-matrix column for Evite, Punchbowl and Luma | not planned: they are system references; a column would need account-level evidence this research does not gather |

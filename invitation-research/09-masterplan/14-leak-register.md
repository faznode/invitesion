<!-- SUMMARY (first 7 lines — greppable) -->
# 14-leak-register.md — every known leak (LK-NN), what causes it, and the build phase that closes it
> WHAT: One register of leaks in five classes: hidden categories showing up in public, personal data exposed, entitlement and money, scope and duplication, repository and evidence. Each row has its evidence, its fix, its phase in `06-backlog.md` and its acceptance check.
> STATUS: OPEN register, written 2026-12-05 (masterplan v2). Class A was measured on the running application with `../_tools/safety/discovery-leak-sweep.ts` (175 public pages in each language); classes B to E are carried from `../_handoff/backend-audit-20261204.md` and re-read against code. LK-40 was fixed in this session; nothing else here is fixed yet (the owner asked for leaks to be recorded now and resolved during the rebuild).
> OWNER: Architect role; the product owner decides the rows marked OWNER
> DEPS: 06-backlog.md, 08-template-system-and-harness.md, 10-data-privacy-security-payments.md, 12-decision-log.md, ../_handoff/backend-audit-20261204.md, ../_tools/safety/discovery-leak-sweep.ts, ../raw/invitesion/discovery-leak-sweep-2026-12-05.json, ../00-setup/privacy-hygiene.md
> GREP: leak, LK-01, hidden categories, aqiqah, holiday, syukuran, tahlilan, discovery, sweep, privacy, entitlement, design lock, duplicate, gitignore, showcase
> UPDATED: 2026-12-05

## 1. How to read this
- **A leak** is anything that reaches a place it was decided it should not reach: a category removed from discovery that a visitor still meets, personal data visible to someone who should not see it, a paid thing obtainable without paying, a duplicate that lets one rule be skipped, a private file that could be pushed.
- **Severity:** P1 must close before public launch; P2 can follow launch; REVIEW needs the owner's reading before it is called a leak.
- **State:** OPEN, FIXED (with the date), or OWNER (waits for a decision).
- **Phase** names the step of the one build sequence (`06-backlog.md`) that closes the row. A row closes only when its acceptance check passes.
- Ids are stable. `BA-NNN`, `B-NNN`, `QA-NNN` and `W2.2` are the older ids of the same finding and stay valid.

## 2. Class A — hidden categories that still show up
The owner's rule (ADR-O15): `aqiqah-khitanan`, `tahlilan`, `holiday-gathering` and `syukuran` stay out of public discovery; their stored templates, issued invitations and direct links keep working; their pages stay out of indexing.

**Measured 2026-12-05** (evidence P-INV-011; fixture mode, fictional data; both languages served and confirmed from each page's `lang`):
| Check | Result |
|---|---|
| Pages crawled | 175 per language: the home page, the five group pages, the catalog with every single filter, all 53 discoverable template pages, 47 event-type pages, 29 feature pages, 18 resource pages, pricing, `/rsvp` |
| Links to a hidden template page, a hidden event-type page or a hidden catalog filter | **0** |
| Visible text naming a hidden category by its label, or one of its 11 templates by name | **0** |
| Hidden slugs or names shipped in page source (catalog data, structured data, attributes) | **0** for templates and categories |
| The 15 hidden pages (11 templates, 4 event types) | all answer 200 and all send `noindex`, in both languages |
| `robots.txt`, `sitemap.xml` | neither exists (404), so nothing is listed and nothing is declared private |
| Words that denote a hidden category in visible text | **4 word groups on 10 pages** (rows LK-01, LK-02, LK-05) |

So the shared rule in `lib/catalog/discovery.ts` holds everywhere a **list** is rendered. Every finding below is in something the rule cannot see: an editorial piece, an auto-generated page, free text, or a signed-in screen.

| ID | Sev. | State | What leaks | Where (evidence) | Why the rule missed it | Fix | Phase | Acceptance |
|---|---|---|---|---|---|---|---|---|
| LK-01 | P1 | OPEN | The Family & Private Events page presents an **aqiqah invitation** as its showcase piece: the lead sentence, the sample greeting ("tasyakuran aqiqah …"), the cover kicker and the gift note | `app/family/page.tsx` line 46; `components/worlds/family/greeting.tsx`, `components/worlds/family/birth-card.tsx`, `components/worlds/family/savings-book.tsx`; sweep: `/family` and its two filter views, both languages | A showcase piece is hand-written content, not a catalog list | Rebuild the piece around a discoverable occasion (a baby shower or a birth announcement). Every showcase piece declares the occasion it portrays, and a piece for a hidden occasion fails the build | B | The sweep reports no hidden-category word on any group page; a test fails when a piece declares a hidden occasion |
| LK-02 | P1 | OWNER (Q-O16) | `/event-types/holiday-parties` is listed on the event-types index and is indexable | `app/marketing-registry.ts` line 559 (a title in the business list; its address is generated from the title); sweep: `/event-types`, `/event-types/holiday-parties` | The rule looks an event-type page up in a hand-kept table of 27 addresses; this page is one of 23 that have no entry, and a page without an entry counts as discoverable | Until the owner answers: treat it as part of `holiday-gathering` (hidden, `noindex`). Structurally: every event-type page belongs to an occasion in the registry, and a page without one fails the build (`08-template-system-and-harness.md` §2) | B | The page is absent from the index and sends `noindex`, or the owner has recorded that company holiday parties are in scope |
| LK-03 | P1 | OPEN | The editor's theme tab offers hidden-category themes: a baby-shower invitation is offered 19 themes, 8 of them hidden (= BA-006) | `lib/invitation/theme-switch.ts`; `lib/invitation/template-event-types.ts` | 27 catalog categories collapse into 6 internal event types, and `tasyakuran` is shared by baby showers, graduations, anniversaries and three hidden categories | Now: the switcher filters through the discovery rule and keeps the invitation's own theme. Root fix: occasion profiles replace the six event types (`08-template-system-and-harness.md` §3) | B | A discoverable invitation is offered no hidden theme; a hidden-category invitation keeps its own |
| LK-04 | P2 | OPEN | Unused marketing copy still names aqiqah in four strings (two per language) | `app/marketing-copy.ts` lines 16, 51, 164, 195; the module is still imported by the pricing sheets, the four strings are rendered nowhere today | Free text | Delete the four strings | B | No occurrence in the file; sweep unchanged |
| LK-05 | REVIEW | OWNER (Q-O16) | The word "syukuran" as an ordinary word: "agenda syukuran" in the wedding-anniversary page's summary, and "Syukuran Hari Jadi" as the sample event on four anniversary template previews | `app/marketing-registry.ts` line 72; `app/templates/[slug]/preview-client.tsx` line 56 | Free text; the category is hidden, the word is not banned by any rule | The owner decides whether the word may appear. Separate defect found with it: that summary is Indonesian on the English page | B | The owner's answer is recorded; the English page has English copy |
| LK-06 | P1 | OPEN | No `robots.txt` and no sitemap (= W2.2). Nothing leaks through them today; nothing protects the guest, dashboard, API, admin, creation, join and registration paths either. The catalog also gives its cards to a client component, so the server HTML holds **no link to any template page** | 404 on both addresses; `/templates` source holds the cards as data, with no anchor | Not built | A new `app/robots.ts` and a new `app/sitemap.ts` generated from the occasion registry; server-rendered links on catalog cards | B | The sitemap lists every discoverable page and no hidden or private one; the sweep's LISTING count is 0 |
| LK-07 | REVIEW | OWNER (Q-O16) | An audience page for religious organizations is public and marked available | `/event-types/religious-organizations` (one of the 23 audience pages taken from the reference site map, LK-31) | Not covered by any decision | The owner confirms whether it stays | B | The owner's answer is recorded |
| LK-08 | P2 | FIXED 2026-12-05 (documents) | Documents still presented hidden categories as targets: the product line in `AGENTS.md` (which named aqiqah), the niche recommendations in `../05-feature-matrix/niche-coverage.md` §6 and `../06-gap-analysis/template-catalog-roadmap.md` | those files | Written before ADR-O15 | `AGENTS.md` corrected; both research files carry a dated note that ADR-O15 supersedes those recommendations | — | Done |

**Prevention (Phase B):** the sweep becomes a release check. Its LINK, TEXT, PAYLOAD, INDEXING and LISTING counts must be 0; its WORD list is reviewed once and then pinned, so a new word fails the check.

## 3. Class B — personal data
| ID | Sev. | State | What is exposed | Where | Fix | Phase | Acceptance |
|---|---|---|---|---|---|---|---|
| LK-10 | P1 | OWNER | A guest's personal page is reached by a guessable address (invitation slug plus name slug). Opaque links exist behind `FLAG_OPAQUE_GUEST_LINKS`, off by the owner's earlier choice (QA-003) | `lib/flags.ts`; the guest route | Decide the launch value in the flag matrix. Recommended: on for new invitations, old links keep working | F | The decision is written in the flag matrix; with the flag on, a guessed name answers 404 |
| LK-11 | P1 | OPEN | Gift account details are limited to personal links only on new invitations; invitations created before that change still show them on the general link (D-047) | the gift block's audience rule | Decide the backfill (switch stored invitations, or notify their owners) | F | No published invitation shows account details on its general link without its owner's explicit choice |
| LK-12 | P1 | OWNER, external | Opens are tracked per guest without a notice to the guest (QA-023; B-021 waits for approved legal text) | view tracking | The guest notice and the host disclosure, with owner-approved wording | F | The notice renders on every guest page; legal review recorded |
| LK-13 | P1 | OPEN | The content-security policy only reports; it does not block (B-038 is built, its rollout is not done) | `proxy.ts`, `CSP_ENFORCE` | Enforce after a clean report-only period on staging | F | Enforced on every route with no violation in the staging run |
| LK-14 | P1 | OPEN | A production start without object storage only warns and writes uploads to the local disk (= BA-013) | `lib/storage/index.ts` | Fail closed in production | B | A production start without storage settings is refused |
| LK-15 | P2 | OPEN, limit | Children's photos: bytes served before the access contract cannot be recalled, a forwarded personal link works for whoever holds it, and the migration has not run in a real environment (D-040, DA-02) | protected media | Run the migration per environment after confirming the bucket has no public reads | F | DA-02 recorded as run |
| LK-16 | P2 | OWNER | Old commits of the research history still contain identifying demo addresses and demo-couple names (`../00-setup/privacy-hygiene.md` §4, ADR-O07) | git history of the original repository | Only the owner can rewrite history. The workspace repository pushed from v0 starts fresh and does not carry those commits | — | The owner's decision on Q-O07 |
| LK-17 | P2 | OPEN | The customer's e-mail goes to the payment provider when a payment request is created; no notice says so yet | `10-data-privacy-security-payments.md` §4 | Name the processor in the privacy notice (with LK-12) | F | The notice names it |

## 4. Class C — entitlement and money
| ID | Sev. | State | What can go wrong | Where | Fix | Phase | Acceptance |
|---|---|---|---|---|---|---|---|
| LK-20 | P1 | OPEN | The design lock is checked in one route, not in the shared write path: any other caller, and the Rust content writer, would store a changed design (= BA-007) | `app/api/invitations/[id]/detail/route.ts`; `lib/invitation/content.ts` | Move the check into the shared path with contract vectors that both writers run. **Must close before any writer cutover** | B | A locked field is refused through every caller and through both writers |
| LK-21 | P1 | OWNER (Q-O13) | An English-language visitor is quoted USD and sent to the Stripe rail, which is deferred and unconfigured (= BA-011) | `lib/payment/types.ts` | A launch switch that keeps every checkout in IDR | B | No checkout reaches a rail other than QRIS |
| LK-22 | P1 | OPEN | Receipts, image variants and purges are written only by the jobs runner, which runs nowhere: a paid order would have no receipt (= BA-012) | `services/api/src/bin/jobs.rs` | Schedule the runner with the engine | C | A paid sandbox order has its receipt |
| LK-23 | P1 | OPEN | A pending order never expires by itself and keeps holding its coupon redemption (= BA-014) | the order's expiry column | The expiry sweep of the payment plan | D | An unpaid order past its window is closed and its coupon is free again |

## 5. Class D — scope and duplication
Duplicates are leaks waiting to happen: LK-03 and LK-20 both exist because a rule lives in one of two places.
| ID | Sev. | State | The duplicate | Consequence seen | Fix | Phase |
|---|---|---|---|---|---|---|
| LK-30 | P1 | OPEN | Four taxonomies of the same thing: 27 catalog categories, 6 internal event types, 50 event-type pages joined to categories by a hand-kept table, 5 groups | LK-02, LK-03 | One occasion registry that everything else is derived from | B |
| LK-31 | P2 | OPEN | The event-type pages follow a reference site's map: 23 audience pages (industries and use cases), every one marked available, for audiences the product has no dedicated capability for | LK-02, LK-07; claims the product cannot back | Keep an audience page only when an occasion profile backs it; derive the rest from the registry | B, E |
| LK-32 | P1 | OPEN | Two writers for each of six domains (TypeScript and Rust), selected by a flag | LK-20: a rule added on one side only | Cut each domain over to the engine and delete the TypeScript writer (`09-backend-and-frontend-architecture.md` §4) | C |
| LK-33 | P2 | OPEN | Three payment paths in code (manual QRIS, Stripe, and Mayar to come) while one is the launch path | LK-21 | Mayar is the launch path; manual stays as the rollback; Stripe is unreachable until the owner decides | D |
| LK-34 | P2 | FIXED 2026-12-05 (document) | `AGENTS.md` listed Redis with BullMQ and an unofficial WhatsApp gateway as planned, against the architecture (a PostgreSQL job table with the Rust runner; official WhatsApp only) | A builder reading the router would have planned the wrong stack | The line now states the built job system and names WhatsApp sending as an owner decision (Q-O18) | — |
| LK-35 | P2 | OPEN | Several build orders (the 90-day sprints, U1–U7, L1–L6, the supervisor's waves) and several registers | Nobody could tell which list to follow | This masterplan: one sequence in `06-backlog.md`; the older orders are mapped to it and archived | done here |

## 6. Class E — repository and evidence
| ID | Sev. | State | What could leak | Evidence | Fix | Acceptance |
|---|---|---|---|---|---|---|
| LK-40 | P1 | **FIXED 2026-12-05** | The research read tool recorded the addresses of customers' own pages: a homepage read listed 15 result-page addresses of one vendor (26 occurrences) among its internal paths, and four more addresses of customers' events on two other homepages | found before any commit, in this session's read output | The addresses were removed and only counts kept; `../_tools/discovery/profile-reads.py` now drops result-page addresses at collection (test added); `../_tools/safety/redact-discovery.py` and therefore the commit guard cover the read outputs. The four other addresses match no general rule and were removed by reading the lists: that reading is now a written step (`../00-setup/privacy-hygiene.md` §6) | The guard exits 0; the tool's 29 tests pass |
| LK-41 | P1 | OPEN, standing risk | The hosting sandbox has replaced `.gitignore` with its own template twice (2026-10-29, and through the December design merge, BA-016). With the project now at the workspace root, the sandbox's own snapshot commit takes every file that is not ignored | `../_tools/safety/commit-guard.sh` checks the four rules that matter | Run the guard before every push. Checked after the move on 2026-12-05: the rules are present | The guard exits 0 on the tree that is pushed |
| LK-42 | P2 | OPEN, limit | The repository with the project's real history lives outside the project folder in the sandbox and is lost when the sandbox is recycled (BA-015) | — | Every session ends with a bundle and a patch for the owner | The bundle verifies and the patch applies to the stated base |

## 7. Reproduce
```bash
pnpm dev                                                                  # fixture mode, fictional data
npx tsx invitation-research/_tools/safety/discovery-leak-sweep.ts --out /tmp/sweep.json
bash invitation-research/_tools/safety/commit-guard.sh                    # class E
```
The sweep refuses any host that is not this machine. It exits 1 while any LINK, TEXT, PAYLOAD, INDEXING or LISTING finding exists; WORD matches alone exit 0 because each needs a person's reading.

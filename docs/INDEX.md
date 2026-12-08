<!-- SUMMARY (first 7 lines — greppable) -->
# INDEX.md — Peta Semua Docs
> WHAT: Daftar isi semua dokumentasi project. Cari doc dari sini.
> STATUS: LIVE
> OWNER: Architect
> DEPS: semua doc
> GREP: index, toc, daftar, docs, map
> UPDATED: 2026-12-06 (Session 13 review: audit mendalam Joy 4-track 27/27 REA 6.8.0 + HAR 5.464 di `account-deep-2026-12-06-s13-joy.json`, rekonsiliasi bukti RSVPify/Paperless Post/Evite, audit overlap `marketing-registry.ts` & 5 defect kode baru `AR-45`–`AR-49`, `CW-34`–`CW-36`, `D-101`, dan worklog review sesi 13)

## Build guide (start here)
The single maintained guide. `invitation-research/` is its frozen predecessor: nothing reads it and the owner removes it by hand.

| Doc | Isi |
|---|---|
| `docs/build/README.md` | **Entry point:** where the product is, the one build sequence, decisions in force |
| `docs/build/phases.md` | **The one build order**, Phases A–F step by step: what to change, where, prerequisites, verification, rollback, through production |
| `docs/build/audit-register.md` | **The one list of open findings**, by workflow: severity, evidence, fix, owning step, acceptance check |
| `docs/build/verification-register.md` | What was checked on which tree, and what was not |
| `docs/build/engineer-handoff-prompt.md` | The prompt to paste into a fresh engineer session: start commit, first step, blockers, commands, how to resume |
| `docs/build/progress.md` | **The live progress ledger, read first when resuming:** the checkpoint, the task in flight with what is left of it, every step's state and proof, the next eligible steps; updated when a task starts and when it ends |
| `docs/build/acceptance-gates.md` | Evidence levels, release checks, the gate of each phase |
| `docs/build/contracts.md` | Next.js, Rust engine and PostgreSQL; the frontend and theme contract; the payment and guest-state contracts; the category, template and active-period contracts (§9 to §11) |
| `docs/build/design-system.md` | Tokens, type, wordmark, components, the pattern and the states of every surface tied to their backend answers, and where the owner's final design plugs in |
| `docs/build/navigation-map.md` | Canonical site, host workspace, public guest, and admin console route map, dead ends, and navigation reconciliation (`B.14`–`B.16`) |
| `docs/build/category-crosswalk.md` | Canonical multi-niche category crosswalk mapping RSVPify, Joy, Paperless Post, and Evite onto Invitesion's 23 active categories, 5 target profiles, catalog aliases (`B.1`), event formats (`E.3`), `app/marketing-registry.ts` overlap audit (§3.1, `AR-49`), and 4 exclusions (`ADR-O22`) |
| `docs/build/comparison-matrix.md` | Complete 16-workflow comparison matrix + Session 13 & review decision register (`CW-26`–`CW-36`) across Invitesion (code-verified, `AR-43`–`AR-49`) and all 12 owner-authorized competitors (REA 6.8.0 verified; 7 signed in & inspected incl. RSVPify 20/20 & Joy 4-track 27/27) |
| `docs/build/production-runbook.md` | Clean setup to production, rehearsals, go or no-go, smoke checks, monitoring, rollback |
| `docs/build/decisions.md`, `docs/build/open-questions.md`, `docs/build/leak-register.md` | Decisions (`ADR-O01`–`O24`, `D-076`–`D-101`), owner questions, leaks |
| `docs/build/competitor-workflows.md` | Competitor workflows traced with REA 6.8.0 (12/12 owner-authorized platforms incl. Session 13 RSVPify non-wedding 20/20 & Joy 4-track 27/27 deep audit §15.5), the vendors' own documentation, our own fixture chain (`FX-01`–`FX-04`), the coverage matrix, adopted findings (`CW-01`–`CW-36`) |
| `docs/build/evidence/` | The leak sweep's report after step B.12 (`discovery-leak-sweep-2026-12-07.json`: own fixture, both languages; `leak-register.md` §2). Sanitized trace records: public & authenticated REA 6.8.0 competitor records (`flow-traces`, `account-flows`, `account-deep` s8–s13 + `s13-joy`) and all four own-fixture chains `FX-01`–`FX-04` (A.8 closed; B.8 English-locale checkout open) |
| `docs/build/reference/` | The carried chapters behind the plan: flows, niche model, architecture, privacy and payments, the item register, the systems study, the backend audit |
| `tools/research/` | The flow tracers (`flow-trace`, `account-deep-s10/s11/s12/s13`, `account-deep-s13-joy`, `fixture-flow`), their plans, the evidence export, and the REA HAR smoke |

## Root
- `README.md` — ringkasan repo: produk, stack, cara menjalankan, peta folder
- `AGENTS.md` — router utama (baca pertama)
- `AGENT_WORKFLOW.md` — alur kerja baku tiap sesi
- `archive/README.md` — file pensiun (README starter template, tokens brand lama); tidak dipakai kode

## Docs inti
- `docs/PROJECT_OVERVIEW.md` — keputusan terkunci + OPEN ITEMS + arsitektur 3 panel
- `docs/DATABASE_SCHEMA.md` — skema DB (Drizzle; ORM decision 2026-07-15)
- `docs/AUDIT-2026-07-27.md` — audit keamanan/performa/deployment, severity + skenario serangan
- `docs/specs/REBUILD-HANDOFF-A-Z.md` — spesifikasi rebuild A–Z (dipindah dari root, 2026-10-29)
- `docs/specs/invitation-detail-backend-v1.md` — spesifikasi backend detail undangan v1

## Sistem (baca sesuai task)
- `docs/systems/payment.md` — rail QRIS dan Stripe yang ada di kode, webhook idempotent, gate bayar. **Untuk launch: Mayar QRIS** (keputusan owner; rencana di `docs/build/phases.md` Fase D); gateway lain ditunda. Midtrans dibatalkan 2026-07-27
- `docs/systems/wa-delivery.md` — pengiriman WhatsApp. Yang berlaku: tautan `wa.me` yang dikirim host sendiri; pengiriman otomatis menunggu keputusan owner (Q-O18) dan hanya lewat platform resmi
- `docs/systems/ai-agents.md` — Design Agent + Revisi Agent, tool-calling, versioning
- `docs/systems/design-agent.md` — spec lengkap Design Agent (intake+assembler, slot-filling, schema per acara)
- `docs/systems/template-catalog.md` — katalog & filter template (customer-driven)
- `docs/systems/customer-memory.md` — memori per-customer (rolling summary), fondasi after-sales
- `docs/systems/guest-management.md` — guest, slug anti-collision, RSVP, import CSV
- `docs/systems/auth.md` — **Clerk** + identitas lokal, JIT provisioning, role tetap di database

## Review & proses
- `docs/review/review-personas.md` — persona review Guardian
- `docs/worklog/_TEMPLATE.md` — template worksheet sesi
- `docs/worklog/2026-12-07-session-16-progress-ledger-b7-b3-a10-records.md` — Session 16 of 2026-12-07 (English): the third implementation session. The live progress ledger `docs/build/progress.md` (written when a task starts and when it ends, so a next session starts from a page and not from a transcript); steps B.7, B.3 and A.10, whose code session 15 left without a record, verified on the merged tree and recorded.
- `docs/worklog/2026-12-07-session-17-b5-robots-sitemap.md` — Session 17 of 2026-12-07 (English): the fourth implementation session. Step B.5, first part: `/robots.txt` and `/sitemap.xml` generated from the registries the pages are built from (`app/public-pages.ts`); in its later turns the catalog cards' server-rendered links (B.5 DONE), step B.14 (the first-run path and the readiness strip) and steps A.14 and A.15.
- `docs/worklog/2026-12-08-session-21-jobs-on-merged-tree-and-m1.md` — Session 21 of 2026-12-08 (English): the eighth implementation session. Its second turn is in the same file: AR-57 fixed in code, the shared rule for the settled transaction's id, and a machine replaced during the turn. It ran the two jobs the session before left open, `app` and `rust`, so that steps B.8 (the currency by the visitor's country) and B.18 (the quote at the market rate) could close and the Mayar acquirer had a production build behind it, and it built step M1: migration 0032 gives the order columns of its own for the provider's request, its transaction and its hosted page, so a view of the checkout asks Mayar nothing.
- `docs/worklog/2026-12-08-session-20-b17-dashboard-and-currency.md` — Session 20 of 2026-12-08 (English): the seventh implementation session. It proved the production build the session before left open (job `app` on tree `ae8e803`), translated 15 of the 16 dashboard files that session had put back, each with the test that quotes it (step B.17, surface 1, tree `320d1f7`), and found and closed AR-56: the tool that keeps the English half had collapsed the choice that names the checkout's currency. Next: step B.8.
- `docs/worklog/2026-12-08-session-19-b15-cleanup-and-b16.md` — Session 19 of 2026-12-08 (English): the sixth implementation session. It removed the retired all-guests list's action file, the one clean-up step B.15 left (the three database checks that drove it drive the roster's actions; two count floors moved with it), and started step B.16 in four parts, building part 1: the `Belum dikirim` / `Sudah dikirim` filter on the roster. The live state is `docs/build/progress.md`.
- `docs/worklog/2026-12-08-session-18-leftovers-and-b15-part-1.md` — Session 18 of 2026-12-08 (English): the fifth implementation session. Its third turn, the last section of the same file, built B.15 part 3 (the editor's two date pickers and the `/dashboard/guests` chooser, tree `3566a34`). Its second turn built B.15 part 2 (the Manage Center's four lifecycle groups, tree `fde2d9c`) and, of part 3, the pair of pure functions for the date pickers and the pin of manual Mark as sent. The seventeenth session's three leftovers closed (jobs `app` and `rust` on the merged tree `d2ad30e`; the first-run host on `/preview-access`), and step B.15 taken in three parts, part 1 built: the strict-schema traps of the Manage Center and the editor (AR-43, AR-45, AR-47), `expectedVersion` on every inline panel save, the check-in opt-in on the scanner's page (AR-46).
- `docs/worklog/2026-12-07-session-15-b6-design-lock.md` — Session 15 of 2026-12-07 (English): the second implementation session. Step B.6, the design lock in the shared write path (AR-11, LK-20): one rule on the two whole configs in both writers, lock cases in the shared vectors, the facade's refusal before a writer is chosen, `422 DESIGN_LOCKED` for every caller.
- `docs/worklog/2026-12-06-session-14-b11-category-enforcement.md` — fourteenth session of 2026-12-06 to 2026-12-07 (English), the first implementation session: `develop` restored twice (a stock scaffold, then the platform's snapshot between two turns), step B.11 (a new invitation cannot start from an excluded category) closed on tree `a8993c1` through both writers, and the steps that follow it, each with its record
- `docs/worklog/2026-12-06-session-13-review-joy-deep-audit-and-masterplan-reconciliation.md` — Session 13 review of 2026-12-06 (English): complete 4-track Joy REA 6.8.0 deep audit (`27/27` `rea=0` + `3/3` HAR `5,464` `exit 0` in `evidence/account-deep-2026-12-06-s13-joy.json`), forensic cross-check of RSVPify/Paperless Post/Evite evidence & Invitesion codebase (reconciling `s13.json`, `category-crosswalk.md`, `contracts.md` §10.3 quote tab, adding `AR-45`–`AR-49` & `CW-34`–`CW-36`), updated masterplan & handoff (`D-101`), keeping `B.11` first and product code byte-identical to `097aa89` and `51706b3`
- `docs/worklog/2026-12-06-session-13-rsvpify-multi-niche-rea-audit.md` — thirteenth session of 2026-12-06 (English): RSVPify-led non-wedding REA 6.8.0 deep audit (unlocked RSVPify via owner-supplied cookies: `20/20` `rea=0` + HAR `1,673` `exit 0` + 6-screen wizard) & Joy/Paperless Post/Evite multi-niche comparison (`31/31` s13 screens `rea=0`, `6/6` HAR `exit 0` / `4,213` entries), canonical `docs/build/category-crosswalk.md`, code defects `AR-43` & `AR-44`, masterplan & handoff update (`D-100`), keeping `B.11` first and product code byte-identical to `097aa89` and `51706b3`
- `docs/worklog/2026-12-05-session-12-priority1-rea-and-final-handoff.md` — twelfth session of 2026-12-05 (English): human-like browser retries + official REA 6.8.0 `inspect-web-page` + HAR verification across all 4 remaining Priority-1 platforms (**12/12 platforms REA-verified**), Punchbowl pre-sign-in creation workflow (`8/8 rea=0`, HAR 1,050 `exit 0`) & `/upgrade` pricing unlocked, SatuMomen/RSVPify/Greenvelope Cloudflare 403 stops REA-verified, `D-099` and `engineer-handoff-prompt.md` finalized with product code byte-identical to `097aa89` and `51706b3`
- `docs/worklog/2026-12-05-session-11-rea-closures-and-masterplan-reconciliation.md` — eleventh session of 2026-12-05 (English): closed both Priority-2 REA 6.8.0 gaps (Evite `/my-events` & Joy `/:slug/edit/guests` → 100% REA page + HAR across all 8 signed-in targets), rechecked 4 Priority-1 anti-bot stops, reconciled three masterplan gaps (`D-098`: `B.15 → B.16 → C6`, `F.10 → F.11 → F.9`, historical research status), upgraded `navigation-map.md` §5 and `design-system.md` §8–§9
- `docs/worklog/2026-12-05-session-10-authenticated-rea-pass.md` — tenth session of 2026-12-05 (English): authenticated browser + official REA 6.8.0 pass across 12 owner-authorized targets (Zola out of scope); unlocked Paperless Post (12/12 `rea=0`), deepened Wevitation, Sitemu, Indoinvite, Katsudoto, Viding, Joy, Evite, added `CW-23`–`CW-25` and `D-097`
- `docs/worklog/2026-12-05-masterplan-reconciliation-and-handoff.md` — ninth session of 2026-12-05 (English): reconciled A.8/AUD-28/AR-34, fixed 13-account coverage count, ran s9 REA resume pass, reconciled `B.14`–`B.16` and `F.6`–`F.12`, finalized engineer handoff prompt
- `docs/worklog/2026-12-05-signed-in-research-and-priorities.md` — seventh and eighth sessions of 2026-12-05 (English): initial & deep signed-in REA walkthroughs across competitor accounts, `FX-02` & `FX-03` fixture completion (closing A.8 in `id-ID` manual QRIS mode), `B.14`–`B.16` and `F.10 → F.11 → F.9 → F.12` ordering
- `docs/worklog/2026-12-05-owner-decisions-rea-pass-and-baseline.md` — fifth and sixth sessions of 2026-12-05 (English): the owner's decisions ADR-O22 to ADR-O24 applied (no hidden categories, the mocks, the active period), the third REA pass (46 flows), the own-fixture chains, the design system written down, step A.5 closed on tree `50f4bd7`, the older "hidden" wording reconciled, the engineer's prompt rewritten around B.11
- `docs/worklog/2026-12-05-audit-register-and-engineer-handoff.md` — fourth session of 2026-12-05 (English): one audit register, the build sequence completed through production, job `rust` reconciled with the tree, the first engineer prompt
- `docs/worklog/2026-12-05-recovery-pin-and-folder-independence.md` — second session of 2026-12-05 (English): history rebuilt after the platform replaced `.git` (proof by tree id), pnpm pinned (A.2), release checks without the research folder (A.6), all 20 flow traces recorded; next action A.4 and A.5
- `docs/worklog/2026-12-05-build-guide-and-workflow-traces.md` — first session of 2026-12-05 (English): checkout recovered, audit on the real tree, A.3 fixed, workflow traces with REA, the build guide under `docs/build`
- `docs/worklog/2026-12-05-masterplan-v2.md` — masterplan v2 (English): the project at the workspace root, a system-level study of 17 competitors, chapters 00–14 rebuilt with one build sequence (Phases A–F), the leak register, and the unit suite green again
- `docs/worklog/2026-12-04-backend-audit-cleanup-masterplan.md` — backend audit of `develop` = `18604d5` (English): baseline and what was run, defect and build-gap register (`invitation-research/_handoff/backend-audit-20261204.md`), religious-text corpus and unused UI primitives archived, masterplan 00–13 reviewed with the launch build sequence L1–L6 and the Mayar QRIS plan; next action L1.1
- `docs/worklog/2026-12-01-ui-rebuild-foundation.md` — UI rebuild session 1 (English): fixture-mode proxy, catalog discovery groups and URL filters, new site design system, rebuilt homepage; open gates and next action
- `docs/worklog/2026-12-02-design-pass-2.md` — design pass 2 (English): issued-invitation styles restored after the import, fixture pool fix, legacy public pages moved onto the site system, Syukuran leaks, English canonical routes
- `docs/worklog/2026-12-03-pass-5-console-tables-guest-filters.md` — pass 5 (English): console invitations, customers and templates searchable with live-count filters, Activity rebuilt as a timeline from stored rows, shared search + RSVP filters and labelled pills on both guest lists; payment rails untouched by owner instruction
- `docs/worklog/2026-12-02-pass-4-checkout-journey.md` — pass 4 (English): checkout rebuilt around the draft → order → payment → live flow; `checkoutJourney` activation panel from stored state, server quote before an order, honest pending/ended/paid/live states, fixture loop verified as host and admin
- `docs/worklog/2026-12-02-pass-3-recovery-and-gates.md` — pass 3 (English): pass-2 work restored after a sandbox reset, the four contract failures fixed (fixture seed on the creation rule, B-015, B-018, roster guard), design lock extended to version restore, typecheck + full suite + build green
- `docs/worklog/2026-12-02-site-and-dashboards-pass-2.md` — site and dashboards pass 2 (English): RSVP folded into features, calmer Occasions tray, Family window hero, testimonial postcards (placeholders), 404s for site, workspace and console, rebuilt customer and admin overviews; PARTIAL
- `docs/worklog/2026-12-02-dashboards-pass-1.md` — dashboards pass 1 (English): template design lock in the editor and save handler (422 DESIGN_LOCKED), console Activity menu and grouped navigation, sections lit on detail pages; PARTIAL with next actions
- `docs/worklog/2026-07-26-bug-audit-and-public-renderer.md` — audit bug admin+customer, jalur create invitation, renderer publik `/i/`, + OPEN ITEMS harga & event-blueprint
- `docs/worklog/2026-07-27-audit-build-repair-and-publish-path.md` — compile blocker (`lib/storage/uploads` hilang), `AUTH_SECRET` tanpa validasi, XSS upload SVG, jalur publish/unpublish
- `docs/worklog/2026-07-27-storage-drivers-tests-and-ui-unification.md` — driver storage lokal+S3 (SigV4 diuji vektor AWS), 30 test pertama, rate limit sign-in, palet `brand-*`, dark mode di-scope
- `docs/worklog/2026-07-27-payment-qris-stripe.md` — Midtrans dibatalkan; QRIS + Stripe, settlement idempotent 2 lapis, gate bayar di domain, CSP nonce
- `docs/worklog/2026-07-27-clerk-auth-migration.md` — auth pindah ke Clerk; identitas tetap lokal via `clerk_user_id`, role tetap di database, JIT provisioning

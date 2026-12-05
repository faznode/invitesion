<!-- SUMMARY (first 7 lines — greppable) -->
# INDEX.md — Peta Semua Docs
> WHAT: Daftar isi semua dokumentasi project. Cari doc dari sini.
> STATUS: LIVE
> OWNER: Architect
> DEPS: semua doc
> GREP: index, toc, daftar, docs, map
> UPDATED: 2026-12-05 (panduan build `docs/build/` jadi satu-satunya pintu masuk; baris pembayaran dan WhatsApp disesuaikan dengan keputusan owner)

## Build guide (start here)
The single maintained guide. `invitation-research/` is its frozen predecessor: nothing reads it and the owner removes it by hand.

| Doc | Isi |
|---|---|
| `docs/build/README.md` | **Entry point:** where the product is, the one build sequence, decisions in force |
| `docs/build/phases.md` | **The one build order**, Phases A–F step by step: what to change, where, prerequisites, verification, rollback, through production |
| `docs/build/audit-register.md` | **The one list of open findings**, by workflow: severity, evidence, fix, owning step, acceptance check |
| `docs/build/verification-register.md` | What was checked on which tree, and what was not |
| `docs/build/engineer-handoff-prompt.md` | The prompt to paste into a fresh engineer session: start commit, first step, blockers, commands, how to resume |
| `docs/build/acceptance-gates.md` | Evidence levels, release checks, the gate of each phase |
| `docs/build/contracts.md` | Next.js, Rust engine and PostgreSQL; the frontend and theme contract; the payment and guest-state contracts; the category, template and active-period contracts (§9 to §11) |
| `docs/build/design-system.md` | Tokens, type, wordmark, components, the pattern and the states of every surface tied to their backend answers, and where the owner's final design plugs in |
| `docs/build/production-runbook.md` | Clean setup to production, rehearsals, go or no-go, smoke checks, monitoring, rollback |
| `docs/build/decisions.md`, `docs/build/open-questions.md`, `docs/build/leak-register.md` | Decisions, owner questions, leaks |
| `docs/build/competitor-workflows.md` | Competitor workflows traced with REA, the vendors' own documentation, our own fixture chain, the coverage matrix, adopted findings |
| `docs/build/evidence/` | Sanitized trace records: competitor flows and three flows of our own fixture (the `FX-` fixture flows are step A.8 and not recorded yet) |
| `docs/build/reference/` | The carried chapters behind the plan: flows, niche model, architecture, privacy and payments, the item register, the systems study, the backend audit |
| `tools/research/` | The flow tracers, their plans, the evidence export, the REA smoke |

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

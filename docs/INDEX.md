<!-- SUMMARY (first 7 lines — greppable) -->
# INDEX.md — Peta Semua Docs
> WHAT: Daftar isi semua dokumentasi project. Cari doc dari sini.
> STATUS: LIVE
> OWNER: Architect
> DEPS: semua doc
> GREP: index, toc, daftar, docs, map
> UPDATED: 2026-07-14

## Build guide (start here)
| Doc | Isi |
|---|---|
| `docs/build/README.md` | Entry point: where the product is, the one build sequence, decisions in force |
| `docs/build/phases.md` | Phases A–F step by step: prerequisites, files, verification, exit, rollback |
| `docs/build/verification-register.md` | What was checked on the current tree and what was not |
| `docs/build/acceptance-gates.md` | Evidence levels, release checks, the gate of each phase |
| `docs/build/contracts.md` | Next.js, Rust engine and PostgreSQL; the frontend and theme contract |
| `docs/build/production-runbook.md` | Clean setup to production, go or no-go, rollback |
| `docs/build/decisions.md`, `docs/build/open-questions.md`, `docs/build/leak-register.md` | Decisions, owner questions, leaks |
| `docs/build/competitor-workflows.md` | Competitor workflows traced with REA, coverage matrix, adopted findings |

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
- `docs/systems/payment.md` — **QRIS (lokal) + Stripe (internasional)**, webhook idempotent, gate bayar. Midtrans dibatalkan 2026-07-27
- `docs/systems/wa-delivery.md` — Fonnte, blast, provider abstraction
- `docs/systems/ai-agents.md` — Design Agent + Revisi Agent, tool-calling, versioning
- `docs/systems/design-agent.md` — spec lengkap Design Agent (intake+assembler, slot-filling, schema per acara)
- `docs/systems/template-catalog.md` — katalog & filter template (customer-driven)
- `docs/systems/customer-memory.md` — memori per-customer (rolling summary), fondasi after-sales
- `docs/systems/guest-management.md` — guest, slug anti-collision, RSVP, import CSV
- `docs/systems/auth.md` — **Clerk** + identitas lokal, JIT provisioning, role tetap di database

## Review & proses
- `docs/review/review-personas.md` — persona review Guardian
- `docs/worklog/_TEMPLATE.md` — template worksheet sesi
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

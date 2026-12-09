# invitesion-progress.md — Supervisor companion: master progress checklist, wave tracker (§18) and naming tracker (§19), S6 edition

> WHAT: What is done, partial, ready, blocked, held and unverified across the platform (§1–§13 mirror S1 §7.1–§7.13), the decision, deferred, external and gated registers (§14–§17), the wave tracker with one line per item (§18), the English naming tracker and the supervisor path map (§19), and the change logs. Reconciled on 2026-11-22 against `develop` `19ad905` / tree `a400897d` while drafting Supervisor prompt S6.
> STATUS: ACTIVE, S6 edition (2026-11-22). Supersedes the s56 edition tracked under the capitalised supervisor folder, which stays in Git history. W0 and W1 closed; W2.0 and W2.1 closed; first eligible item SUP-1, then W2.0b. Nothing was implemented in the drafting session.
> OWNER: Supervisor. Reconciled by the drafting agent of the owner's session 59; later sessions edit it in place and keep corrections visible.
> DEPS: supervisor/invitesion-prompt-s6.md, supervisor/invitesion-auditmap.md, invitation-research/_handoff/LATEST.md, invitation-research/_handoff/IMPLEMENTATION-LOG.md, invitation-research/_handoff/sessions/session-56-20261120-0034.md, invitation-research/09-masterplan/06-backlog.md; S1 and the session 54 and 55 reports are tracked at the baseline under the capitalised folder and move with SUP-1
> GREP: supervisor, progress, companion, wave tracker, naming tracker, §0, §18, §19, s6, SUP-1, W2.0b, F5.0a, F5.0b, W2.6, W2.2, W2.3, W2.4, W2.5, F5, W7, F6, W3, W4, W5, W6, NM-01, NM-12, AM-062, AM-064, AM-065, AM-066, AM-067, AM-068, AM-069, OD-18, OD-19, 19ad905
> UPDATED: 2026-11-22 (S6 edition: baseline `19ad905` re-verified; publication of W2.0 and W2.1 recorded; priorities assigned; SUP-1, W7, F5.0a / F5.0b, W4.8–W4.10, W5.8, W5.9 added; W2.5's scope recovered; the session 54–56 history carried forward; revision 1 the same day: workspace placement corrected, this file restored at the root of the project directory, SUP-1's acceptance tracked line by line in §18, no status or priority changed)

---

## How this file was made
- **s56 edition (2026-11-20):** reconstructed by the Operator of the owner's session 57 (its files say session 56) from repository evidence, because the original companion was never stored in the repository. Its sources: the code at `14c450f`, S1 §7–§8, Part B of the session 54 and 55 reports with the Post-F4 addendum, S4 §2, `LATEST.md`, `IMPLEMENTATION-LOG.md` and the session 54–56 worksheets. It is tracked at `19ad905` under the capitalised folder (blob `8adeb1a2a9`, 18,761 bytes).
- **S6 edition (2026-11-22, this file):** written in the owner's session 59 while drafting prompt S6, from a fresh clone of `develop` at `19ad905`. It carries the s56 edition's history (W0–W2.1 receipts and change-log lines) and corrects what the repository now contradicts: the publication of W2.0 and W2.1, the baseline, W2.5's scope, the item list and the next ids. Lines marked **OBS-S6** were observed by a command in that session; **SRC** = read in the source at `19ad905`; **REC** = recorded in repository records and not re-run.
- **Location:** this edition was written in the lowercase supervisor folder beside the still-tracked capitalised folder. SUP-1 (§18) completes the directory migration. Until then two files with this basename exist.
- **Revision 1 (2026-11-22):** the first pass wrote the three S6 documents inside a clone nested in the platform's project directory. The owner could not see them there, and a platform rebuild then emptied that clone. They were rebuilt from the session record, matched the sha256 digests recorded before the loss, and now sit in the lowercase supervisor folder at the root of the project directory beside the `19ad905` snapshot (prompt S6 §4.1; R-X17, R-X18). Lines marked **OBS-S6 r1** were observed in that pass.
- **Status symbols:** ✅ completed or confirmed within the stated scope, with evidence · 🟢 ready to execute · 🟡 partially completed · 🚧 blocked by an identified prerequisite or dependency · 🔍 unverified · ⏸️ explicitly held by the owner · ⏭️ moved to another milestone or scope. `✓` prerequisite satisfied, `✗` outstanding. One primary status per item; priority is separate.
- **Priority:** Critical, High, Medium, Low as defined in prompt S6 §1.3. Recorded audit severities (HIGH, MEDIUM, LOW, n/r) and masterplan priorities (P0, P1, P2) are kept beside them in the audit map.
- **Sandbox is not production.** ✅ on a build item means sandbox evidence. Real-Clerk, real-provider, device and production acceptance are separate rows (§16).

## §0 Checkpoint and mapping summary (2026-11-22, S6)

| Fact | Value |
|---|---|
| Baseline | `develop` `19ad905ef1518b4fad233e6a5ba3950f83c161b6`, tree `a400897d31ad9b8ff47120dc50aa7890d5b6094b`, 2,354 paths, 21 symlinks, 3 executables, 11 tracked g018 files (OBS-S6) |
| Publication | W2.0 and W2.1 published as `37216b7` (`agent/s57-w2`), merged as `19ad905`; both trees `a400897d` (OBS-S6) |
| Latest completed milestone | W2.1 (AM-010; E-106, D-073), sandbox |
| First eligible item | SUP-1 (Medium), then W2.0b (Medium) |
| Next free ids | E-107, D-074, AM-070; next build session 60 |
| Supervisor directory | capitalised folder tracked (5 files); lowercase folder holds the S6 prompt and both S6 companions (untracked against `develop`); both folders side by side at the project root (OBS-S6 r1); SUP-1 🟢, not started, 0 of 8 acceptance lines met (§18) |
| Workspace (revision 1) | the `19ad905` snapshot at the root of the platform's project directory; the research Git metadata and the source clone outside it; a scratch index over the 2,354 tracked paths wrote tree `a400897d`; status lists only the three S6 documents (OBS-S6 r1; prompt S6 §4.1) |
| Gates on the published tree | research 10 / 10 (S5's review; OBS-S6 on the clean clone, 2026-11-22T13:31:39Z–13:31:47Z, exit 0, scratch log; OBS-S6 r1 through `local.sh` at the project root, 2026-11-22T14:17:08Z–14:17:16Z, exit 0, scratch log). App, database, rust, product-gates and served: not run on `a400897d` |

| Wave | Items | ✅ | Ready or partial (🟢 🟡) | Blocked, unverified or held (🚧 🔍 ⏸️) | Freeze |
|---|---|---|---|---|---|
| W0 Baseline, records | 5 | 5 | — | — | F3 ✅ local `8485cc8` / `36fd47a`; published `4e36e20` / `c4d20cc` |
| W1 Security and correctness | 6 | 6 (sandbox) | — | — | F4 ✅ local `0ef8c7d` / `3c2b287`; published `ba0049c` / `14c450f` |
| SUP-1 Lowercase supervisor directory | 1 | 0 | SUP-1 🟢 | — | — |
| W2 Customer and guest UX | 8 (W2.0, W2.0b, W2.1–W2.6) plus F5.0a, F5.0b | 2 (W2.0, W2.1) | W2.0b 🟡; W2.2, W2.3, W2.4, W2.5, W2.6 🟢; F5.0a 🟢 | F5.0b 🚧 | F5 🚧 |
| W7 English naming | 10 (W7.0–W7.9) | 0 | W7.0 🟢 | W7.1–W7.9 🚧 | F6 🚧 |
| W3 Admin console | 7 (W3.0–W3.6) | 0 | — | 7 🚧 | F7 🚧 |
| W4 Hygiene | 10 (W4.1–W4.10) | 0 | W4.1, W4.2, W4.5, W4.7, W4.10 🟢; W4.3 🟡 | W4.4, W4.6 🚧; W4.8, W4.9 🔍 | F8 🚧 |
| W5 Release-readiness preparation | 9 (W5.1–W5.9) | 0 | W5.1, W5.2, W5.3, W5.6, W5.7 🟢 | W5.4, W5.5, W5.8, W5.9 🚧 | F9 🚧 |
| W6 Decision-gated scope | 4 | 0 | — | W6.1, W6.2, W6.3 🚧; W6.4 🔍 | — |
| External acceptance (§16) | 13 rows | 0 | — | 11 🚧; 2 ⏸️ | — |

- **Order (prompt S6 §5.0):** SUP-1 → W2.0b → F5.0a → W2.6 → W2.2 → W2.3 → W2.4 → W2.5 → F5.0b → F5 → W7 → F6 → W3 → F7 → W4 → F8 → W5 preparation → F9; W6 after owner decisions. Independent W4 items and W5.1 may run around blocked work; W7.0 may run any time after SUP-1.
- **Open findings by priority:** Critical: none confirmed. High: AM-062, AM-009, the freezes, and the external rows AM-040, AM-042, AM-043, AM-045, AM-046, AM-048, production operations (prepared by W5.7) and the privacy notice (W5.8). Medium: AM-067, AM-065, AM-064, AM-055, AM-066, AM-007, AM-008, W3.3, W3.4, AM-005, AM-047, AM-033, AM-052, AM-053, W5.9. Low: the rest.

## §1 Marketing, catalog and wizard (S1 §7.1)
- ✅ S1 §7.1 "Built": homepage ID / EN, `/pricing`, the catalog of 64 themes, the programmatic pages, the help centre, the wizard behind `FLAG_CREATION_WIZARD` (off).
- 🟢 Low — robots and sitemap (W2.2, AM-011). OBS-S6: neither route exists.
- 🟢 Low — English copy for programmatic index and detail pages (W2.4, B-022).
- 🚧 Medium — the wizard's Indonesian route names (`/create/…`) and thirteen catalog theme slugs (W7.1, W7.7; NM-01, NM-09).
- 🚧 — pricing claims after the owner's B-040 decision (W6.2, OD-05).

## §2 Guest experience (S1 §7.2)
- ✅ S1 §7.2 "Built".
- ✅ (sandbox) since S1: limits on the default RSVP and wish writers, flag `GUEST_WRITE_LIMITS` on by default (W1.1, AM-001, E-100, D-071); form-key replay before the limiter with one transaction for key, write and analytics (W1.2, AM-002, E-101, D-072). B-013 is done in the sandbox.
- 🟢 Medium — a retry outcome for database failures on the default writers (W2.6, AM-064). SRC: errors propagate today.
- 🟢 Low — backfill of image derivatives for uploads stored before B-019 (W2.3, AM-037).
- 🚧 Medium — the post-event memory routes' Indonesian segment and its position beside guest slugs (W7.4; NM-04; AM-068 🔍); Low — query names, notice values and fragments (W7.5; NM-05, NM-06); generated slug fallbacks (W7.6; NM-07).
- 🚧 High — guest privacy notice copy (B-021, QA-023; W5.8, OD-07) before `FLAG_SELF_REGISTRATION` and `FLAG_POST_EVENT_MEMORY`.
- 🚧 Medium — B-009 devices and licensed audio (AM-033; W5.6, OD-11); decisions D-041 and Q-D17 (OD-08).
- 🔍 Low — render cost (B-014, G-008; W6.4).
- 🟡 Medium — guest shell 636.5 KiB decoded of 640 since W2.1 (AM-053; 635.5 KiB on `14c450f`; the root error file adds 1.0 KiB to every page). Re-measure at F5 and before any guest client change.

## §3 Customer dashboard (S1 §7.3)
- ✅ S1 §7.3 "Built".
- ✅ (sandbox) since S1: E-099 served, recorded and frozen (W0.3–W0.5, AM-024); "+ Buat event" reaches `/dashboard/templates` and the local-only picker is retired (W1.5, AM-006, OD-12's default, E-105).
- ✅ (sandbox) W2.1: error boundaries and loading states (AM-010, E-106, D-073): a bilingual dashboard boundary inside the shell, a root `app/global-error.tsx`, and a loading state for the invitation pages below a layout that takes the access decision first. Published in `19ad905`.
- 🟡 Medium — the D-073 gate is not yet described in `docs/systems/auth.md` (W2.0b, AM-065).
- 🟢 Medium — dashboard analytics reads not measured on ≥ 10,000 rows (W2.5, AM-055, B-017).
- 🚧 Low — download filenames in Indonesian (W7.6; NM-08).
- ⏸️ High — real-Clerk acceptance before each dark flag turns on (DA-01; AM-045).

## §4 Team and reseller workspaces (S1 §7.4)
- ✅ behind flags that are off: S1 §7.4 "Built" (G-044, G-052 / I-25).
- 🚧 Medium — the join routes' Indonesian names (`/join/…`) (W7.2; NM-02).
- 🚧 Medium — commercial terms (W6.2, AM-052, OD-05).
- ⏸️ High — DA-01 items 8 and 13.

## §5 Admin console (S1 §7.5)
- ✅ S1 §7.5 "Built".
- ✅ (sandbox) since S1: page-level `assertAuthorizedAdmin` on `/activity` and `/general` (W1.3, AM-003, AM-057, E-102); the overview's "Lihat semua" links carry the private entry (W1.6, AM-054, E-103).
- 🚧 High — audit log (W3.1, AM-009). 🚧 Medium — customers and invitations with pagination, search and detail pages (W3.2, AM-007, AM-008); orders search, filters, CSV export and payment timeline (W3.3); moderation (W3.4, OD-13). 🚧 Low — error and loading states (W3.0, AM-063); the art-review recording surface (W3.5); the corpus approval workflow (W3.6, OD-09).
- 🚧 — refunds once a PJP and Stripe are live (external).

## §6 Next.js server layer (S1 §7.6)
- ✅ S1 §7.6 "Built".
- ✅ (sandbox) since S1: limiter and form keys on the default writers (W1.1, W1.2); `/api/user` removed (W1.4, AM-004, E-104).
- 🟢 Low — starter remnants (W4.1, AM-012–AM-014). OBS-S6: `bcryptjs` and `jose` are in `dependencies`; `ActivityType` is still in `lib/db/schema.ts`.
- 🟢 Low — recorded small debt (W4.10; QA-025, QA-026, QA-027).

## §7 Rust domain API and jobs (S1 §7.7)
- ✅ (sandbox): Rust writers for views, RSVP, wishes, roster, content and creation, and payment, plus the jobs binary. REC s56 on `14c450f`: rust 23 / 23, cargo 163 (service 146, feasibility 17), RSVP 41 / 41 and wishes 44 / 44 through both writers. OBS-S6: 22 OpenAPI paths; six selectors, all default `next`.
- 🟢 Medium — the default writers lack the Rust path's retry outcome (W2.6, AM-064): close it before any RSVP or wishes rollout.
- 🚧 Medium — per-domain rollout: preview, load, seven days, TypeScript writer removal (AM-047; runbook W5.1 🟢); traces at a collector (G-020); a jobs scheduler (W5.7).

## §8 Data model (S1 §7.8)
- ✅ 35 tables, migrations `0000`–`0031` (OBS-S6).
- 🚧 Low — dropping legacy `users.password_hash` needs an owner-approved data check (AM-014, OD-15; W4.1 plans it and does not run it).
- 🚧 High — an additive admin audit table (W3.1).

## §9 Commerce (S1 §7.9)
- ✅ (sandbox; receipts, coupons and the credit ledger are off): S1 §7.9 "Built".
- 🚧 High — PJP or QRIS acquirer adapter and a Stripe test-mode run (W5.4, AM-042, AM-043; OD-06); the seller's legal identity and tax documents.
- 🚧 Medium — pricing and entry tier (W6.2, B-040, AM-052; OD-05). 🚧 Low — account auto-creation from payment (W6.3, AM-044, OD-16).

## §10 Trust, privacy, security and compliance (S1 §7.10)
- ✅ S1 §7.10 "Built"; limits and idempotency on the default writers (W1.1, W1.2, sandbox).
- 🚧 High — CSP enforcement after a real-traffic window (AM-048; runbook W5.2 🟢); the B-021 notice (W5.8); DA-02 (AM-046, ⏸️); the bucket policy and a real bucket cycle (AM-040; runbook W5.3 🟢).
- 🚧 Medium — retention values and policy (W5.9; D-063 Q1–Q5); the HSTS `includeSubDomains` scope (AM-005; SRC: `next.config.ts` sends `max-age=63072000; includeSubDomains`).

## §11 Template system and catalog (S1 §7.11)
- ✅ S1 §7.11 "Built". REC s56: family manifests (4) and catalog manifests (64 / 0) validated in the app job.
- 🚧 Low — one art pool and three harness samples carry Indonesian names (W7.8; NM-10, NM-11).
- 🚧 — the owner's art review (147 files), corpus entries, Q-D17 and D-041 (OD-08, OD-09).
- 🔍 Low — harness samples not loadable by the product renderer (W4.8, AM-049); custom `invitesion-*` skills (W4.9, AM-050): one exists, `invitesion-template-harness`.

## §12 AI and WhatsApp layer (S1 §7.12)
- 🚧 Low — schema only, no code. Nothing starts until the owner records OD-01 to OD-04 and the G-067 privacy posture (W6.1, AM-027).

## §13 Platform operations (S1 §7.13)
- ✅ (sandbox): the five gates; security headers; flags and writer selection; storage drivers; the Rust service and worker as artefacts.
- 🟢 High — tracked served-regression tooling (F5.0a; AM-062). 🟢 Low — package-manager pin (W4.2, AM-017); documentation (W4.5, AM-025–AM-028, AM-069). 🟡 Low — `.env.example` (W4.3, AM-018). 🚧 Low — tracked fixtures (W4.4, AM-016); linter (W4.6, AM-019, OD-15).
- 🟢 Medium — the lowercase supervisor directory (SUP-1, AM-067).
- 🚧 High — production environment, migrations, scheduler, telemetry, backups and alerting (external; runbooks W5.7 🟢).

## §14 Owner decisions
S1 §11 is the register for OD-01 to OD-17. Applied so far: OD-12's default in W1.5 (E-105). S6 proposes two more; their defaults apply until the owner answers.
- **OD-18:** naming classifications — (a) design-family names and culture-specific terms stay; (b) thirteen catalog theme slugs move to English while theme names stay; (c) download filenames become English. Default: as classified in prompt S6 Appendix D; (b) and (c) proceed unless vetoed.
- **OD-19:** whether any deployment issued links under the Indonesian paths, and how long legacy paths redirect. Default: legacy GET paths redirect permanently; removal needs the owner's written confirmation.

## §15 Deferred acceptance
DA-01 (20 items) and DA-02 stay deferred by the owner (s25) and NOT RUN: ⏸️ High (AM-045, AM-046). W5.5 prepares the DA-01 script for a real Clerk instance and the DA-02 runbook, after W7 (the script names URLs).

## §16 External work
The agent prepares runbooks and scripts (W5); the owner executes against real services. Rows and their status: prompt S6 §6.4 — AM-045 ⏸️, AM-046 ⏸️, AM-040 🚧, AM-042 🚧, AM-043 🚧, AM-048 🚧, AM-047 🚧, AM-033 🚧, production operations (W5.7) 🚧, legal review with the notice and retention values (B-021, B-031) 🚧, art review and corpus (OD-09) 🚧, an independent research review (RQ-VER-03) 🚧, publication of each handoff 🚧.

## §17 Gated work
W6 (in §18), W3.4 (OD-13), W3.5's publishing and W3.6 (OD-09), W4.6 (OD-15), W5.4's adapter (OD-06), W5.8 and W5.9 (OD-07). Nothing gated starts without the owner's recorded decision.

## §18 Wave tracker

### W0 — Baseline, records and the F3 freeze (session 54): 5 / 5 ✅
- [x] ✅ **W0.1** Workspace recovered and proven: tree `ae46904…`, 2,335 paths, MATCH; frozen install with pnpm 10.34.9.
- [x] ✅ **W0.2** Five jobs on `9359d2d`: research 10 / 10; app 886 / 886; database 15 / 15; rust 23 / 23 (service 142, feasibility 17); product-gates 18 / 18 in 645 s.
- [x] ✅ **W0.3** E-099 served re-check (AM-024): run 2 **104 / 104** on build `rZDrFWPzlupGM4sUNm0mi`; full axe on 12 page × width runs, 0 violations.
- [x] ✅ **W0.4** E-099 records; checkpoint T1.
- [x] ✅ **W0.5** F3 = `8485cc8` / `36fd47a`: five jobs exit 0 (product-gates 18 / 18 in 640 s with every sub-count); records-only T2 `86edb6c` / `31bcef9`.

### W1 — Security and correctness (session 55): 6 / 6 ✅ (sandbox), F4 ✅
- [x] ✅ **W1.1** (AM-001 HIGH, B-013) limits on the default RSVP and wish writers; flag `GUEST_WRITE_LIMITS` on by default. E-100, D-071; `2ad2729` / `7c11942`.
- [x] ✅ **W1.2** (AM-002 MEDIUM, D-044) form-key replay before the limiter; one transaction for key, write and analytics. E-101, D-072; `d593afc` / `ee92375`.
- [x] ✅ **W1.3** (AM-003, AM-057) page-level `assertAuthorizedAdmin` on `/activity` and `/general`. E-102; `61473f1` / `eed1805`.
- [x] ✅ **W1.6** (AM-054) the overview's "Lihat semua" links carry the private entry. E-103; `588071e` / `5b72cd9`.
- [x] ✅ **W1.4** (AM-004) `/api/user` removed. E-104; `cc2bb00` / `9f1c4fd`.
- [x] ✅ **W1.5** (AM-006, OD-12 default) "+ Buat event" reaches `/dashboard/templates`; the picker retired. E-105; `0ef8c7d` / `3c2b287`.
- [x] ✅ **F4** on `0ef8c7d` / `3c2b287`: research 10 / 10; app 909 / 909 (r2 build `wRMT9uTQVauJNW70Axymu`); database 15 / 15; rust 23 / 23; product-gates 18 / 18 in 614 s; served **159 / 159** on build `gmO6gGhSBbpwF7YWMCyhg` (session 55 report, Post-F4 addendum).

### SUP-1 — Lowercase supervisor directory (new in S6)
- [ ] 🟢 Medium **SUP-1** (AM-067, NM-12; closes AM-028's supervisor line) Move the five tracked documents from the capitalised folder to the lowercase folder through an intermediate rename; store the S6 prompt and both S6 companions there; index holds lowercase paths only (six documents); historical editions byte-identical; no two paths differ only by case; `docs/INDEX.md` lists the folder; research 10 / 10. Two commits: a pure rename, then the S6 documents. Steps: prompt S6 §5 Step 1. OBS-S6: no code, script, test or configuration names the folder.
  - **Acceptance tracker.** Check a line only on the Operator's own evidence. Met on 2026-11-22 (revision 1): 0 of 8. Revision 1 restored files at the project root and migrated nothing.
  - [ ] 1. The index lists lowercase paths only: six documents under the lowercase folder, none under the capitalised folder.
  - [ ] 2. The five historical documents are byte-identical after the move: blob ids equal the inventory, and the rename commit shows `R100` five times.
  - [ ] 3. No two tracked paths differ only by case.
  - [ ] 4. The S6 prompt and both S6 companions are tracked at the lowercase paths with verified digests.
  - [ ] 5. Active references are updated: `docs/INDEX.md` lists the folder and its six documents (AM-028), and the LATEST resume point uses the lowercase paths.
  - [ ] 6. References to the capitalised path are limited to the documented historical set (§19) and to the S6 documents' own path maps and migration commands.
  - [ ] 7. Research is 10 / 10 on the final records, and a clean extraction of the second commit passes the tree proof.
  - [ ] 8. The result and the rollback are recorded: the worksheet, this tracker with both commit and tree ids, and the audit map (AM-067, AM-028).

### W2 — Customer and guest UX completion
- [x] ✅ **W2.0** Re-anchor on `14c450f` (S4), owner's session 57 (files say session 56). (a) Clone proof MATCH: 2,346 paths, 21 symlinks, 3 executables, 11 g018 files. (b) On the proven `git archive ba0049c` extraction, input MATCH before and after every job: research **exit 1** on one unresolved reference, the W2.1 sentence written into `LATEST.md` after F4 (AM-061), explained and fixed at the cause in `2a3e289`, then research 10 / 10 on the fixed tree; app 909 / 909, build `ThmxEFUpCYYs4r1HBCYh0`; database 15 / 15; rust 23 / 23 in 323 s (cargo 163, RSVP 41 / 41, wishes 44 / 44); product-gates 18 / 18 in 610 s, build `CCcuvqBrRpYmaGrFilqMl`: gift privacy 57 / 57, design 198 / 198, cover fold 90 / 90, contrast 9 / 9, F-02 6 / 6, cover gate 69 / 69, gallery 253 / 253, guest shell 635.5 KiB decoded (225.4 KiB transfer), 0 OOM lines. (c) Post-F4 addendum in the session 55 report (AM-060), commit `2a3e289`. (d) The s56 editions of this file and the audit map reconstructed from evidence (owner instruction, 2026-11-20). **Visible deviation, kept:** S4 asks for F4's served harness on `14c450f` when any result differs from F4. Research differed, but the owner's instruction of 2026-11-20 was to record product-gates, write the companions and continue at W2.1, so that re-run moved to F5's served regression on the final W2 tree (⏭️). It is NOT RUN in W2.0, never passed. The basis: the only difference is one records sentence that no test, script, build input or served page reads, and the other four jobs match F4 count for count.
- [x] ✅ **W2.1** (AM-010) error boundaries and loading states: a new dashboard `error.tsx` (bilingual, retry, inside the shell), a new root `global-error.tsx`, `loading.tsx` on heavy dashboard routes without a second `main`; no guest budget regression; served check with a forced error in a scratch copy. **Closed (s56):** code `1702f5c` / `c655d18`; app 913 / 913 (build `J48Hkh4y5L27daqk2oJcm`); served 27 / 27 (build `HAaJjUoEQ1MBZ70Tnv8VG`). The loading state sits below an access-deciding layout for the invitation pages so that real 404s and redirects survive streaming; `retry()` replaces S4's `reset()`. Product-gates 18 / 18 in 609 s (build `QRXxRD_heg8E2WK_vgzuK`), every pass count equal to W2.0's; guest shell 636.5 KiB decoded, 16 resources (+1.0 KiB; AM-053 headroom 3.5 KiB). E-106, D-073. **Published:** `37216b7` / `a400897d`, merged as `19ad905` (OBS-S6). The local tree `c655d18` is unavailable, so byte identity with the publication is unproven (W2.0b).
- [ ] 🟡 Medium **W2.0b** (AM-065) Re-anchor on the published tree and document D-073 in `docs/systems/auth.md`. Done: the publication proof (trees equal, 13 paths; OBS-S6); research 10 / 10 on `19ad905` observed three times. Remaining: a clean-extraction proof of the baseline; the app job on it (historical comparison 913 / 913); a written carry-or-run decision for database, rust, product-gates and served; the LATEST resume point with the publication map; the auth document's three points (sign-in decision before streaming, administrator routing through the private path, other-account refusal through the role-neutral access check); research on the final records.
- [ ] 🟢 High **F5.0a** (AM-062, part 1) Tracked served stack and runner under a new `invitation-research/_tools/served/`: result contract, scratch stack, runner, one smoke section with a mutation control; rerunnable from a clean extraction. OBS-S6: nothing tracked yet beyond the g018 pieces.
- [ ] 🟢 Medium **W2.6** (AM-064) Retry outcomes for database failures in the default RSVP and wish writers: the existing retry notice with the attempt's active key; exactly-once through both writers; nine test groups (prompt S6 §5 Step 4).
- [ ] 🟢 Low **W2.2** (AM-011) Robots and sitemap; crawl rules in one exported registry so that W7 edits one place.
- [ ] 🟢 Low **W2.3** (AM-037, B-019) Image-variant backfill tool: dry run, idempotent apply, runbook (the production run is external).
- [ ] 🟢 Low **W2.4** (B-022) English copy for programmatic pages; lexicon test extended.
- [ ] 🟢 Medium **W2.5** (AM-055, B-017) Dashboard analytics reads measured on ≥ 10,000 seeded rows with `EXPLAIN ANALYZE`; a correction only if the measurement confirms one. Scope recovered by S5 from the owner's retained S2.
- [ ] 🚧 High **F5.0b** (AM-062, part 2; ✗ F5.0a) F4's and W2.1's served sections rebuilt in the tracked tooling; counts reconciled with 159 (148 + 11) and 27.
- [ ] 🚧 High **F5** (✗ W2.0b, W2.6, W2.2, W2.3, W2.4, W2.5, F5.0b) Exact-tree freeze of the final W2 tree: five jobs plus the served regression, including the sections W2.0 moved here; guest shell within 640 KiB.

### W7 — English naming and canonical URL vocabulary (new in S6; AM-066)
- [ ] 🟢 Medium **W7.0** Record the naming convention, the retained classes (NM-A1–NM-A8) and the compatibility policy as a decision; reproduce the inventory on the current baseline; put OD-18 and OD-19 to the owner. No application code. Runs any time after SUP-1 (order only).
- [ ] 🚧 Medium **W7.1** (NM-01; ✗ F5, W7.0) Creation wizard routes: `/create/…` → `/create/…`.
- [ ] 🚧 Medium **W7.2** (NM-02; ✗ F5, W7.0) Join routes: `/join/…` → `/join/…`.
- [ ] 🚧 Medium **W7.3** (NM-03; ✗ F5, W7.0) Self-registration route: `/register/[token]` → `/register/[token]`; API contract regenerated.
- [ ] 🚧 Medium **W7.4** (NM-04, AM-068; ✗ F5, W7.0) Post-event memory routes: `kenangan` → `memories`, and the invitation-level photo route to a dotted segment; reproduce the shadowing first.
- [ ] 🚧 Low **W7.5** (NM-05, NM-06; ✗ W7.1–W7.4) Query names, notice values and fragment identifiers.
- [ ] 🚧 Low **W7.6** (NM-07, NM-08; ✗ F5, W7.0) Generated slug fallbacks (both writers and the shared vector together) and download filenames.
- [ ] 🚧 Medium **W7.7** (NM-09; ✗ W7.1; OD-18 may veto) Thirteen catalog theme slugs with a legacy slug map; theme names and ids unchanged.
- [ ] 🚧 Low **W7.8** (NM-10, NM-11; ✗ F5, W7.0) The `sawah` art pool and three harness sample names.
- [ ] 🚧 Low **W7.9** (✗ W7.1–W7.8) Naming guard and final naming audit.
- [ ] 🚧 High **F6** (✗ W7.1–W7.9) Exact-tree freeze of the naming wave, with the legacy-link served section.

### W3 — Admin console completion (after F6 by wave order; independent of W7)
- [ ] 🚧 Low **W3.0** (AM-063) bilingual, accessible admin error and loading states.
- [ ] 🚧 High **W3.1** (AM-009) admin audit log in the same transaction as every admin mutation.
- [ ] 🚧 Medium **W3.2** (AM-007, AM-008) customers and invitations: keyset pagination, search, detail pages.
- [ ] 🚧 Medium **W3.3** orders: search, filters, formula-safe CSV export, payment-event timeline.
- [ ] 🚧 Medium **W3.4** invitation moderation (✗ OD-13).
- [ ] 🚧 Low **W3.5** G-062 step 2 recording surface; reviewed publishing ✗ OD-09.
- [ ] 🚧 Low **W3.6** corpus approval workflow (✗ OD-09; I-11).
- [ ] 🚧 High **F7** Exact-tree freeze of W3.

### W4 — Platform and repository hygiene
- [ ] 🟢 Low **W4.1** (AM-012–AM-014) dependency and starter cleanup; plan, do not run, the `password_hash` drop.
- [ ] 🟢 Low **W4.2** (AM-017) `packageManager`, `engines.node`, `onlyBuiltDependencies`.
- [ ] 🟡 Low **W4.3** (AM-018) `.env.example` completeness. Done in W1.1: the RSVP and wish limits and `GUEST_WRITE_LIMITS`. Remaining (OBS-S6): 7 `FLAG_` lines for 30 flags; `ADMIN_SEED_EMAIL`, `CUSTOMER_SEED_EMAIL`, `RATE_LIMIT_GUEST_PHOTO` absent.
- [ ] 🚧 Low **W4.4** (AM-016; ✗ F5.0a decides where the g018 pieces live) tracked-but-ignored fixtures.
- [ ] 🟢 Low **W4.5** (AM-025–AM-028, AM-069) documentation refresh; reference check extended to the living supervisor documents; the `AGENTS.md` part needs owner approval.
- [ ] 🚧 Low **W4.6** (AM-019; ✗ OD-15) linter and formatter: the owner picks; report-only first.
- [ ] 🟢 Low **W4.7** (AM-015) format minified files when touched.
- [ ] 🔍 Low **W4.8** (AM-049) establish whether harness samples must load in the product renderer.
- [ ] 🔍 Low **W4.9** (AM-050) establish the intended custom skills with the owner.
- [ ] 🟢 Low **W4.10** (QA-025, QA-026, QA-027) small recorded debt.
- [ ] 🚧 High **F8** Exact-tree freeze of W4.

### W5 — Release-readiness preparation (the agent prepares; the owner executes, §16)
- [ ] 🟢 Medium **W5.1** Rust rollout runbook per domain (AM-047).
- [ ] 🟢 High **W5.2** CSP window, then enforcement (AM-048).
- [ ] 🟢 High **W5.3** bucket cycle and policy (AM-040).
- [ ] 🚧 High **W5.4** PJP / QRIS adapter and Stripe test run (AM-042, AM-043; ✗ OD-06 for the adapter).
- [ ] 🚧 High **W5.5** DA-01 script and DA-02 runbook (AM-045, AM-046; ✗ W7.1–W7.4).
- [ ] 🟢 Medium **W5.6** device matrix (AM-033).
- [ ] 🟢 High **W5.7** production environment, migrations, scheduler, telemetry, backups, alerting.
- [ ] 🚧 High **W5.8** guest privacy notice and host disclosure (B-021, QA-023; ✗ OD-07).
- [ ] 🚧 Medium **W5.9** retention values and policy (B-031, D-063 Q1–Q5; ✗ OD-07).
- [ ] 🚧 High **F9** Release-candidate freeze.

### W6 — Decision-gated scope
- [ ] 🚧 Low **W6.1** AI / WhatsApp direction (AM-027; OD-01 to OD-04; G-038, G-056 / I-23).
- [ ] 🚧 Medium **W6.2** pricing, entry tier, workspace terms (B-040, AM-052, OD-05; I-09).
- [ ] 🚧 Low **W6.3** account auto-creation from payment (AM-044, OD-16).
- [ ] 🔍 Low **W6.4** investigate items when evidence appears (G-008 remainder, G-048, G-054, G-063 / I-19, I-12, I-14, I-26, I-32; design gaps R1 and M3).

## §19 Naming migration tracker and supervisor path map

The complete map (references, compatibility, verification, rollback, file-level mappings) is prompt S6 Appendix D. Nothing is migrated yet.

| ID | Core function | Current | English destination | Status | Priority | Item |
|---|---|---|---|---|---|---|
| NM-01 | Creation wizard | `app/create/` → `/create/[slug]`, `/create/preview`, `/create/save` | `app/create/` → `/create/[slug]`, `/create/preview`, `/create/save` | 🚧 | Medium | W7.1 |
| NM-02 | Team and workspace join | `app/join/` → `/join/[token]`, `/join/accept`, `/join/workspace/[token]`, `/join/workspace/accept` | `app/join/` → `/join/[token]`, `/join/accept`, `/join/workspace/[token]`, `/join/workspace/accept` | 🚧 | Medium | W7.2 |
| NM-03 | Self-registration link | `app/register/[token]/` → `/register/[token]`; `?result=` | `app/register/[token]/` → `/register/[token]`; `?registration=` | 🚧 | Medium | W7.3 |
| NM-04 | Post-event memory | `kenangan` segments under the dashboard, the personal link and the invitation link | `memories` under the dashboard and the personal link; `/i/[slug]/memory-photo.img/[photoId]` | 🚧 | Medium | W7.4 |
| NM-05 | Query names and notice values | `tema`, `sebelum`, `keluar`, `bergabung`, `kode` / `menit` (`salah`, `tunggu`), `foto` (six values) | `theme`, `before`, `left`, `joined`, `passcode` / `minutes` (`wrong`, `wait`), `photo` (English keys) | 🚧 | Low | W7.5 |
| NM-06 | Fragment identifiers | `#sampul`, `#kenangan`, `#pendaftaran`, `#pratinjau`, `#cara-kerja`, `#tamu`, `#meja`, `#kado`, `#mempelai`, `#acara`, `#galeri` | `#cover`, `#memories`, `#registration`, `#preview`, `#how-it-works`, `#guests`, `#tables`, `#gifts`, `#couple`, `#events`, `#gallery` | 🚧 | Low | W7.5 |
| NM-07 | Generated slug fallbacks | `undangan`; `tamu` | `invitation`; `guest` | 🚧 | Low | W7.6 |
| NM-08 | Download filenames | `undangan-<slug>.ics`, `<slug>-belum-membuka.csv`, `<slug>-belum-menjawab.csv`, `<slug>-meja-suvenir.csv`, `<slug>-kado.csv`, `<slug>-kartu.png`, `buku-ucapan-<slug>.pdf` | `invitation-<slug>.ics`, `<slug>-unopened.csv`, `<slug>-unanswered.csv`, `<slug>-seating-souvenirs.csv`, `<slug>-gifts.csv`, `<slug>-card.png`, `wishes-book-<slug>.pdf` | 🚧 | Low | W7.6 |
| NM-09 | Catalog theme slugs | thirteen slugs mirroring Indonesian theme names (`melati-suci` … `kampung-fest`) | thirteen English slugs (`sacred-jasmine` … `village-fest`); names and ids unchanged | 🚧 | Medium | W7.7 |
| NM-10 | Template art pool | pool `sawah`; eight `public/theme-art/sawah-…` files | pool `paddy`; `public/theme-art/paddy-…` | 🚧 | Low | W7.8 |
| NM-11 | Harness sample names | `basic-wedding-melati`, `premium-islamic-zamrud`, `signature-cincin-3d` | `basic-wedding-jasmine`, `premium-islamic-emerald`, `signature-rings-3d` | 🚧 | Low | W7.8 |
| NM-12 | Supervisor directory | capitalised folder, five tracked documents | lowercase folder, six documents | 🟢 | Medium | SUP-1 |
| NM-A1 | Design-family identifiers (`gapura`, `kartu`, `riang`, `lontar`) | retained as product names and persisted identifiers | — | 🚧 (OD-18; default: retain) | Low | W7.0 |
| NM-A2 | Culture-specific ceremony and religious terms | retained as domain terms | — | 🚧 (OD-18; default: retain) | Low | W7.0 |
| NM-A3 | Loanwords and place names | retained | — | ✅ classified | Low | — |
| NM-A4 | Opaque and abbreviated segments | retained | — | ✅ classified | Low | — |
| NM-A5 | Proper names | retained | — | ✅ classified | Low | — |
| NM-A6 | Framework-, tool- and history-determined names | retained | — | ✅ classified | Low | — |
| NM-A7 | Code identifiers and DOM ids outside URLs | align with NM-06 where paired; verify the homepage section ids | — | 🔍 | Low | W7.5 |
| NM-A8 | Document language | out of scope; noted for the owner | — | ✅ classified | Low | — |

**Supervisor path map (SUP-1).** The first column names retired paths on purpose.

| Old path | Canonical path | State on 2026-11-22 |
|---|---|---|
| `Supervisor/invitesion-prompt-s1.md` | `supervisor/invitesion-prompt-s1.md` | tracked at the old path (blob `2f4f161619`, 55,328 bytes); moves unchanged |
| `Supervisor/invitesion-session-54-report.md` | `supervisor/invitesion-session-54-report.md` | tracked at the old path (blob `7aaf7910b3`, 9,671 bytes); moves unchanged |
| `Supervisor/invitesion-session-55-report.md` | `supervisor/invitesion-session-55-report.md` | tracked at the old path (blob `9d1750ef82`, 12,199 bytes); moves unchanged |
| `Supervisor/invitesion-progress.md` | `supervisor/invitesion-progress.md` | the s56 edition is tracked at the old path (blob `8adeb1a2a9`); this S6 edition supersedes it |
| `Supervisor/invitesion-auditmap.md` | `supervisor/invitesion-auditmap.md` | the s56 edition is tracked at the old path (blob `06973117a3`); the S6 edition supersedes it |
| — | `supervisor/invitesion-prompt-s6.md` | new in S6 |

References to the capitalised path that stay as history: S1 (9 lines), the session 54 report (2 lines), the session 54 worksheet (4 lines), the session 56 worksheet (7 lines). No code, script, test or configuration names either folder (OBS-S6).

**SUP-1 state (2026-11-22, revision 1):** 🟢, not started. Both folders exist side by side at the project root. Nothing has been renamed, committed or re-referenced. The acceptance tracker is in §18.

## Edition change log (S5 → S6)
The full table with reasons and evidence is prompt S6 §7.6. In short: baseline re-verified, unchanged; SUP-1 added (🟢 Medium, first); W2.0b 🟡 Medium; AM-062 from LOW (proposed) to High, split into F5.0a (moved ahead of the items it verifies) and F5.0b; W2.6 Medium and ahead of W2.2 (Low); W2.3 and W2.4 Low; W2.5 from UNRESOLVED to 🟢 Medium; W7 and F6 added; AM-068 🔍 Low and AM-069 🟢 Low added; W3 starts after F6 (the owner may direct it first); W3.1 High; W3.2 and W3.3 Medium; W3.0 Low; W4.8–W4.10, W5.8 and W5.9 restored to the checklist; W5 items carry their own status and external execution is tracked in §16; AM-005 🚧 Medium; AM-053 🟡 Medium; next build session 60.

## Change log
- s54 (2026-11-17): W0 done: the five jobs exit 0 on `9359d2d`; E-099 served run 2 104 / 104; F3 = `8485cc8` / `36fd47a`; records-only T2 `86edb6c`. The companions were not in the sandbox, so the changes came as the session 54 report.
- s55 (2026-11-18): W1.1–W1.6 closed in the sandbox (E-100–E-105, D-071, D-072); F4 on `0ef8c7d` / `3c2b287` with served 159 / 159. Changes came as the session 55 report; F4's completion is in its Post-F4 addendum.
- s56 (2026-11-20; the owner's session 57): the s56 edition reconstructed from evidence by the owner's instruction, with the s54 and s55 report changes merged; W2.0 closed (four jobs match F4 on `14c450f`; the research failure is explained and fixed, AM-061; the addendum closes AM-060). The served re-run moves to F5 by the owner's instruction. W2.1 started, then closed (E-106, D-073; product-gates 18 / 18 with the guest shell at 636.5 KiB). The session ended before W2.2 by the owner's instruction. Its statement that the push failed and nothing was published was true when written and is superseded below.
- Owner (2026-11-20): published session 57's work as `37216b7` on `agent/s57-w2` and merged it into `develop` as `19ad905` (tree `a400897d`).
- Owner's session 58 (2026-11-22): reviewed the publication and drafted S5 (not stored in the repository): W2.0b, W2.6, F5.0, W3.0 defined; AM-063, AM-064, AM-065 assigned; W2.5 recovered from the owner's retained S2.
- Owner's session 59 (2026-11-22): S6 drafted with this edition and the S6 audit map, from a fresh clone of `19ad905`. Observed: the publication proof; research 10 / 10 on the clean clone; the code facts marked OBS-S6. Added: SUP-1, W7.0–W7.9, F5.0a / F5.0b, F6–F9, W4.8–W4.10, W5.8, W5.9, AM-066–AM-069, NM-01–NM-12, NM-A1–NM-A8, OD-18, OD-19. No application code, test, configuration or migration changed; nothing committed.
- Owner's session 59, revision 1 (2026-11-22): workspace placement corrected at the owner's request. The first pass's nested clone was invisible to the owner and was emptied by a platform rebuild. The three S6 documents were rebuilt from the session record with matching sha256 digests and restored at the root of the project directory beside the `19ad905` snapshot (tracked-path tree proof `a400897d`; status: only the three documents; research 10 / 10 through `local.sh`). Prompt S6 corrected: the workspace procedure (§4.1), R-X16, the new R-X17 and R-X18, nine order-only prerequisite marks, and the label of the production-operations row in §6.4. SUP-1's acceptance is now tracked line by line (§18). No status, priority or order changed; no application code, test, configuration or migration changed; nothing committed.

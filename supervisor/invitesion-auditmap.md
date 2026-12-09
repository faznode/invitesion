# invitesion-auditmap.md — Supervisor companion: master audit map of bugs, source defects, errors and risks (AM-NNN), S6 edition

> WHAT: One row per audit id AM-001 to AM-069 with title, recorded severity, S6 priority, status, slot and evidence; the reconciliation of the codebase audit (QA-001–QA-027) and the July audit's open items against the current code; the English naming findings (NM-01–NM-12, NM-A1–NM-A8); environment notes (R-X). Reconciled on 2026-11-22 against `develop` `19ad905` / tree `a400897d` while drafting Supervisor prompt S6.
> STATUS: ACTIVE, S6 edition (2026-11-22). Supersedes the s56 edition tracked under the capitalised supervisor folder, which stays in Git history. Of 69 rows: ✅ 12; 🟢 14; 🟡 3; 🚧 22; 🔍 16; ⏸️ 2. Of the 57 open rows: High 8, Medium 12, Low 24, Low (provisional, no definition) 13; no confirmed Critical finding. Next free id: AM-070.
> OWNER: Supervisor. Reconciled by the drafting agent of the owner's session 59; later sessions edit it in place and keep corrections visible.
> DEPS: supervisor/invitesion-prompt-s6.md, supervisor/invitesion-progress.md, invitation-research/01-codebase-audit/quality-audit.md, invitation-research/01-codebase-audit/revalidation-s10.md, invitation-research/_handoff/IMPLEMENTATION-LOG.md, invitation-research/_handoff/LATEST.md, invitation-research/09-masterplan/06-backlog.md, docs/AUDIT-2026-07-27.md
> GREP: supervisor, auditmap, audit map, s6, AM-001, AM-009, AM-011, AM-021, AM-053, AM-055, AM-058, AM-059, AM-062, AM-063, AM-064, AM-065, AM-066, AM-067, AM-068, AM-069, QA-001, QA-027, NM-01, NM-12, R-X2, R-X13, R-X15, R-X16, R-X17, R-X18, unresolved, priority
> UPDATED: 2026-11-22 (S6 edition: every row given one status symbol and a priority; AM-063–AM-065 from S5 and AM-066–AM-069 from S6 added; AM-055 resolved to W2.5's recovered scope; AM-062 raised to High as a prerequisite; QA-001–QA-027 reconciled against `19ad905`; naming findings added; revision 1 the same day: no row changed status or priority, AM-017 and R-X16 corrected for the pnpm observation, AM-067's evidence extended, R-X17 and R-X18 added)

---

## How this file was made
- **s56 edition (2026-11-20):** reconstructed by the Operator of the owner's session 57 (its files say session 56) from repository evidence; the original companion was never stored in the repository. Titles are short paraphrases reconstructed from S1 §2–§11, S4 §2, Part B of the session 54 and 55 reports and the s56 worksheet; where a title rests on the order of a range it says "inferred". It is tracked at `19ad905` under the capitalised folder (blob `06973117a3`, 14,881 bytes).
- **S6 edition (2026-11-22, this file):** written in the owner's session 59 while drafting prompt S6, from a fresh clone of `develop` at `19ad905`. It keeps every s56 row and its evidence, adds the ids assigned since, and replaces the status words with the S6 legend. **OBS-S6** = observed by a command in that session; **SRC** = read in the source at `19ad905`; **REC** = recorded in repository records, not re-run; **s56 check** = verified by session 56 against `14c450f`; **OBS-S6 r1** = observed in the same session's revision pass, after the workspace relocation (prompt S6 §4.1).
- **Recorded severity** is kept as written (HIGH, MEDIUM, LOW from S4 §2.1 and the session 55 report; n/r = no repository record gives one). **S6 priority** uses prompt S6 §1.3: Critical, High, Medium, Low. Where the two differ, prompt S6 §7.6 gives the evidence.
- **Status symbols:** ✅ completed or confirmed within the stated scope · 🟢 ready to execute · 🟡 partially completed · 🚧 blocked by an identified prerequisite or dependency · 🔍 unverified · ⏸️ explicitly held by the owner · ⏭️ moved. ✅ on a build item means sandbox evidence, never production acceptance.
- **Ids without a definition** (🔍): no repository file gives their text. They stay 🔍 until the owner supplies it, carry a provisional Low priority, and are never reused.

## Rows

| ID | Title (reconstructed unless new) | Recorded sev. | S6 priority | Status | Slot | Evidence and next action |
|---|---|---|---|---|---|---|
| AM-001 | No rate limit on the default (`next`) RSVP and wish writers | HIGH | High (closed) | ✅ | W1.1 | E-100, D-071; `2ad2729` / `7c11942`; served burst 6 / 6 in F4; s56 on `14c450f`: rust 23 / 23, RSVP 41 / 41 and wishes 44 / 44 through both writers. Re-run in F5's served sections |
| AM-002 | No form-key idempotency on the default wish writer; duplicate RSVP analytics rows on resubmission | MEDIUM | Medium (closed) | ✅ | W1.2 | E-101, D-072; `d593afc` / `ee92375`; database 15 / 15 |
| AM-003 | `/activity` lacks the page-level `assertAuthorizedAdmin` | LOW | Low (closed) | ✅ | W1.3 | E-102; `61473f1` / `eed1805`; served 7 / 7 in F4 |
| AM-004 | Dead `/api/user` endpoint | LOW | Low (closed) | ✅ | W1.4 | E-104; `cc2bb00` / `9f1c4fd`; served 404 3 / 3 in F4 |
| AM-005 | HSTS `includeSubDomains` scope not confirmed | n/r | Medium | 🚧 | S1 §7.10; launch criterion | SRC: `next.config.ts` sends `max-age=63072000; includeSubDomains`. Unblocked by the owner confirming that every subdomain serves HTTPS |
| AM-006 | "+ Buat event" dead end (local-only blueprint picker) | MEDIUM | Medium (closed) | ✅ | W1.5 | E-105, OD-12's default; `0ef8c7d` / `3c2b287`; served 22 / 22 in F4 |
| AM-007 | Admin customers list: no pagination, search or detail page | n/r | Medium | 🚧 | W3.2 | SRC: no pagination or search in the list page. Unblocked by F6 (wave order) and W3.1 |
| AM-008 | Admin invitations list: no pagination, search or detail page | n/r | Medium | 🚧 | W3.2 | as AM-007 |
| AM-009 | No admin audit log (the unused `ActivityType` is to be replaced) | n/r | High | 🚧 | W3.1 | SRC: no audit table among 35 tables; six admin server actions (coupon create, activate, disable; order confirm, close; profile update). Unblocked by F6 (wave order) |
| AM-010 | No customer dashboard error boundary, no global error file, no loading states on heavy dashboard routes | n/r | Medium (closed) | ✅ | W2.1 | E-106, D-073; code `1702f5c` / `c655d18`; app 913 / 913; served 27 / 27; product-gates 18 / 18. Published in `37216b7`, merged as `19ad905` (OBS-S6). Evidence on the published tree: W2.0b |
| AM-011 | No `robots.txt` or sitemap | n/r | Low | 🟢 | W2.2 | OBS-S6: neither route exists under `app/`. Guest pages are `noindex`; private pages are protected at the resource |
| AM-012 | Unused `bcryptjs` dependency (starter remnant; inferred from S1 W4.1's order) | n/r | Low | 🟢 | W4.1 | OBS-S6: `bcryptjs` in `dependencies` |
| AM-013 | `jose` and build-only packages in `dependencies` (inferred from S1 W4.1's order) | n/r | Low | 🟢 | W4.1 | OBS-S6: `jose` in `dependencies`. Check its imports before moving it |
| AM-014 | Legacy `users.password_hash` column; the unused `ActivityType` (the second part is inferred) | n/r | Low | 🟢 | W4.1 | OBS-S6: both present in `lib/db/schema.ts`. The column drop is planned only and needs OD-15 |
| AM-015 | Minified files in the tree are unformatted (format when touched) | n/r | Low | 🟢 | W4.7 | opportunistic |
| AM-016 | 11 tracked-but-ignored `g018` fixtures | n/r | Low | 🚧 | W4.4 | OBS-S6: 11 files under `tools/template-harness/.out/g018/`. Unblocked by F5.0a deciding where the reused pieces live |
| AM-017 | No `packageManager` or `engines` pin; the install prints the ignored-build-scripts warning | n/r | Low | 🟢 | W4.2 | OBS-S6: `package.json` has no `packageManager`, `engines` or `onlyBuiltDependencies`; lockfile version 9.0. OBS-S6 r1: the sandbox's pnpm is 10.34.3 where no pin applies, which includes the project root; the 12.3.4 reported by the first pass was the platform starter's `packageManager` pin reaching the nested clone (R-X16) |
| AM-018 | `.env.example` incomplete | n/r | Low | 🟡 | W4.3 | Done (W1.1): `RATE_LIMIT_RSVP_*`, `RATE_LIMIT_WISH_*`, `GUEST_WRITE_LIMITS`. Remaining (OBS-S6): 7 `FLAG_` lines for 30 flags; `ADMIN_SEED_EMAIL`, `CUSTOMER_SEED_EMAIL`, `RATE_LIMIT_GUEST_PHOTO` absent |
| AM-019 | No linter or formatter | n/r | Low | 🚧 | W4.6 | s56 check: no ESLint, Biome or Prettier configuration at the root. Unblocked by OD-15 |
| AM-020 | — | — | Low (provisional) | 🔍 | — | named by no repository file |
| AM-021 | The platform rewrites `.gitignore` at turn boundaries (R-X2) | n/r (platform) | Low | 🚧 | prompt S6 §4.3 guard | REC recurrences, each restored from HEAD before any commit: s54 17:20Z; s55 18:42Z; s56 00:53:18Z. The cause is the platform; the guard (diff against HEAD before every commit; the commit guard) stays in force |
| AM-022 | — | — | Low (provisional) | 🔍 | — | named by no repository file |
| AM-023 | — | — | Low (provisional) | 🔍 | — | named by no repository file |
| AM-024 | E-099 needed its served verification, records and the F3 freeze | n/r | Medium (closed) | ✅ | W0.3–W0.5 | served run 2 104 / 104; `### E-099` in the implementation log; F3 `8485cc8` / `36fd47a` |
| AM-025 | `README.md` stale | n/r | Low | 🟢 | W4.5 | S1 §2; README is inside the reference check |
| AM-026 | AGENTS.md stack block out of date; the file is LOCKED (inferred from S1 W4.5's range and order) | n/r | Low | 🚧 | W4.5 | Unblocked by owner approval. S6 adds a proposed English-naming rule to the text handed to the owner |
| AM-027 | `docs/PROJECT_OVERVIEW.md` and `docs/specs/REBUILD-HANDOFF-A-Z.md` older and partly superseded; the AI / WhatsApp vision undecided | n/r | Low | 🚧 | W4.5, W6.1 | Unblocked by OD-01 |
| AM-028 | `docs/INDEX.md` does not cover the supervisor folder (inferred from S1 W4.5's range and order) | n/r | Low | 🟢 | SUP-1; W4.5 | OBS-S6: `docs/INDEX.md` does not name the folder. SUP-1 adds the lowercase folder and its six documents; W4.5 completes the rest of the index |
| AM-029 | LICENSE copyright line | n/r | Low | 🚧 | W4 | OBS-S6: "Copyright (c) 2025 Vercel". Unblocked by OD-15 |
| AM-030 | Branch flow undefined | n/r | Low | 🚧 | process | OBS-S6: `develop` = `19ad905`, `main` = `4e36e20`, `staging` = `9359d2d`. Unblocked by OD-14 |
| AM-031 | Stale remote branches | n/r | Low | 🚧 | process | OBS-S6 heads: `develop`, `main`, `staging`, `invitesion-design`, `feat/template-catalog`, `v0/faznode-3b993736`, `v0/research-harness-update`, `agent/s57-w2`. Unblocked by OD-14 |
| AM-032 | — | — | Low (provisional) | 🔍 | — | named by no repository file |
| AM-033 | Device matrix not run: B-009 audio, B-024 scanner, printed cards (DA-01 item 17) | n/r | Medium | 🚧 | external; W5.6 prepares | Unblocked by OD-11 (devices, licensed audio, a print run) |
| AM-034 | — | — | Low (provisional) | 🔍 | — | named by no repository file |
| AM-035 | — | — | Low (provisional) | 🔍 | — | named by no repository file |
| AM-036 | — | — | Low (provisional) | 🔍 | — | named by no repository file |
| AM-037 | Uploads stored before B-019 have no derivatives and there is no backfill tool | n/r | Low | 🟢 | W2.3 | OBS-S6: no backfill script under `scripts/`. No production upload exists yet |
| AM-038 | — | — | Low (provisional) | 🔍 | — | named by no repository file |
| AM-039 | — | — | Low (provisional) | 🔍 | — | named by no repository file |
| AM-040 | No real S3 bucket cycle; bucket policy unverified | n/r | High | 🚧 | external; W5.3 prepares | Children's photos depend on a bucket without public reads (D-040). Unblocked by the owner's storage account |
| AM-041 | — | — | Low (provisional) | 🔍 | — | named by no repository file |
| AM-042 | No licensed QRIS acquirer or PJP adapter (split from AM-043 inferred from S1 W5.4's order) | n/r | High | 🚧 | external; W5.4 | Unblocked by OD-06 (ADR-O03) |
| AM-043 | No real Stripe run (inferred as above) | n/r | High | 🚧 | external; W5.4 prepares | Unblocked by the owner's Stripe account |
| AM-044 | Account auto-creation from payment undecided | n/r | Low | 🚧 | W6.3 | Unblocked by OD-16 |
| AM-045 | DA-01 (20 items) needs a real Clerk instance | n/r | High | ⏸️ | external; W5.5 prepares | Deferred by the owner (s25); NOT RUN. Resumes when the owner lifts the deferral (OD-10) |
| AM-046 | DA-02 needs its runbook and a real environment | n/r | High | ⏸️ | external; W5.5 prepares | Deferred by the owner (s25); NOT RUN. Resumes with OD-10 and a bucket without public reads |
| AM-047 | Rust writers not rolled out (preview, load, 7 days, TypeScript writer removal) | n/r | Medium | 🚧 | external; W5.1 prepares | OBS-S6: six selectors default `next`. RSVP and wishes need W2.6 first. Unblocked by the owner's deployment |
| AM-048 | CSP in report-only mode; enforcement waits for a real-traffic window | n/r | High | 🚧 | external; W5.2 prepares | Unblocked by the owner staging `CSP_ENFORCE` |
| AM-049 | Harness samples are not loadable by the product renderer | n/r | Low | 🔍 | W4.8 | Unscheduled since the audit. First establish from masterplan 08 §6–§7 whether this is a requirement |
| AM-050 | Custom `invitesion-*` skills incomplete | n/r | Low | 🔍 | W4.9 | REC: one skill exists (`invitesion-template-harness`); `invitesion-motion-system`, `invitesion-style-dna`, `invitesion-rust-backend` were planned and never written. The intended set is the owner's |
| AM-051 | — | — | Low (provisional) | 🔍 | — | named by no repository file |
| AM-052 | Pricing, entry tier and workspace commercial terms undecided | n/r | Medium | 🚧 | W6.2 | Unblocked by OD-05 |
| AM-053 | Guest shell budget headroom is small | n/r | Medium | 🟡 | product-gates; F5 | REC: 635.5 KiB decoded on `14c450f`; W2.1 (`1702f5c`): 636.5 KiB decoded, 227 KiB transfer, 16 resources; headroom 3.5 KiB of 640. Remaining: re-measure at F5; a byte plan before any guest client change (W7.5) |
| AM-054 | Admin overview "Lihat semua" links resolve outside the private entry and land on the 404 | LOW | Low (closed) | ✅ | W1.6 | was AM-s54-1; E-103; `588071e` / `5b72cd9`; served clicks 7 / 7 in F4 |
| AM-055 | Dashboard analytics reads not measured on ≥ 10,000 rows (S2's W2.5 item; B-017) | LOW (provisional) | Medium | 🟢 | W2.5 | Scope recovered by S5 from the owner's retained S2; the original S2 text is still unavailable. REC: B-017 is PARTIAL ("the dashboard's analytics queries were not re-measured") |
| AM-056 | LATEST lacked the map from local checkpoints to published commits | LOW | Low (closed) | ✅ | — | LATEST's Session 55 resume point opens with the map (s55) |
| AM-057 | `/general` lacks the page-level `assertAuthorizedAdmin` | LOW | Low (closed) | ✅ | W1.3 | E-102 |
| AM-058 | Environment item; its text is not in the repository | — | Low (provisional) | 🔍 | — | S4 §2.3; lost with S2. Keep unresolved until its definition is recovered |
| AM-059 | Environment item; its text is not in the repository | — | Low (provisional) | 🔍 | — | as AM-058 |
| AM-060 | The session 55 report still said F4 was running; F4's completion was unrecorded there | n/r | Low (closed) | ✅ | W2.0 (c) | the Post-F4 addendum in the session 55 report, commit `2a3e289` |
| AM-061 | `local.sh research` fails on the published tree `14c450f`: records written after F4 were never covered by a research run | n/r | Medium (closed) | ✅ | W2.0 | fixed at the cause in `2a3e289`; research 10 / 10 on the fixed tree. S4's served re-run moved to F5 (⏭️) by the owner's instruction of 2026-11-20 and is NOT RUN |
| AM-062 | The served regression cannot be re-run from the repository: F4's harness and its stack scripts lived only in scratch | LOW (proposed, s56) | High | 🟢 | F5.0a, F5.0b | OBS-S6: no served tooling is tracked; only the g018 pieces. High as a prerequisite of every freeze and visible-behaviour acceptance; W2.1's scratch harness is gone as well |
| AM-063 | Admin console error and loading states are Indonesian only and below the accessibility standard (new in S5) | n/r | Low | 🚧 | W3.0 | SRC: the console's `error.tsx` has an `h2` and no `h1`, calls `reset()`, logs a fixed string; `activity/loading.tsx` has no status role. Unblocked by F6 (wave order) |
| AM-064 | The default RSVP and wish writers let database failures propagate instead of returning the retry outcome (new in S5) | n/r | Medium | 🟢 | W2.6 | SRC `app/i/[slug]/actions.ts`: errors from the lookup, the idempotency lookup, the limiter, the transaction and the post-transaction lookup are not caught in the `next` branches; the Rust path returns the retry notice with the key. No failure receipt yet: reproduce first |
| AM-065 | `docs/systems/auth.md` does not describe D-073's invitation-layout gate; the published tree lacks its own evidence (new in S5) | n/r | Medium | 🟡 | W2.0b | Done: publication proof and research 10 / 10 on `19ad905` (OBS-S6). OBS-S6: the document does not mention D-073. Remaining: prompt S6 §5 Step 2 |
| AM-066 | Repository-owned names and canonical URL vocabulary contain Indonesian vocabulary (new in S6; the owner's English naming requirement) | — | Medium | 🚧 | W7.0–W7.9 | OBS-S6, SRC: four route groups, URL parameters, fragments, slug fallbacks, download filenames, thirteen theme slugs, one art pool, three harness samples (NM-01–NM-11 below). W7.0 is 🟢; the migrations are unblocked by F5 and W7.0 |
| AM-067 | Supervisor documents are tracked under a capitalised directory; the canonical directory is lowercase (new in S6) | — | Medium | 🟢 | SUP-1 | OBS-S6: five documents tracked under the capitalised folder; the S6 documents were written in the lowercase folder, so two casings and two overlapping basenames exist until SUP-1. No code, script, test or configuration names the folder. OBS-S6 r1: after the workspace relocation both folders sit at the root of the project directory; SUP-1 is not started and none of its eight acceptance lines is met (progress §18) |
| AM-068 | A static `kenangan` segment sits where a guest slug can be, without a dot or a reserved-slug rule (new in S6) | — | Low | 🔍 | W7.4 | SRC: `lib/invitation/public-path.ts` requires side routes beside a guest page to contain a dot; `app/i/[slug]/memories/[photoId]/route.ts` does not; no reserved-slug list exists. A guest whose slug is `kenangan` would lose the sub-routes the static segment captures. Unverified by execution: reproduce on a served build first |
| AM-069 | Supervisor documents are outside the reference checker's file lists (new in S6) | — | Low | 🟢 | W4.5 | SRC `invitation-research/_tools/safety/check-references.py`: `LIVING` and `ROOT_DOCS` do not include them, so the "supervisor records → research" verification checks nothing inside them. Extend the check to the living trackers and the current prompt |

**Counts, recomputed from the table (69 rows):**
- ✅ 12: AM-001, 002, 003, 004, 006, 010, 024, 054, 056, 057, 060, 061.
- 🟢 14: AM-011, 012, 013, 014, 015, 017, 025, 028, 037, 055, 062, 064, 067, 069.
- 🟡 3: AM-018, 053, 065.
- 🚧 22: AM-005, 007, 008, 009, 016, 019, 021, 026, 027, 029, 030, 031, 033, 040, 042, 043, 044, 047, 048, 052, 063, 066.
- 🔍 16: AM-020, 022, 023, 032, 034, 035, 036, 038, 039, 041, 049, 050, 051, 058, 059, 068. Thirteen of them have no definition (eleven never named; AM-058 and AM-059 named without text).
- ⏸️ 2: AM-045, 046.
- Open rows by S6 priority (57): High 8 (AM-009, 040, 042, 043, 045, 046, 048, 062); Medium 12 (AM-005, 007, 008, 033, 047, 052, 053, 055, 064, 065, 066, 067); Low 24; Low (provisional) 13. Critical: none confirmed.

## Codebase audit reconciliation (QA-001–QA-027, quality audit of 2026-10-29)

Determinations: **fixed** = fixed and verified in the sandbox; **incomplete** = implemented with incomplete verification; **present** = still present; **superseded** = superseded by an approved design or implementation; **external** = waiting on external evidence; **uncertain** = needs further inspection. Source finding ids are preserved.

| QA | Finding (short) | Determination | Status | Priority | Evidence | Carried as |
|---|---|---|---|---|---|---|
| QA-001 | Catalog preset discarded | fixed | ✅ | closed | E-001; SRC `lib/invitation/template-defaults.ts` | — |
| QA-002 | Event times in the server zone | fixed | ✅ | closed | E-004 | — |
| QA-003 | Guessable guest slug is the credential; unknown guests answered 200 | superseded | ✅ | closed | real 404 (E-011); opaque links behind a flag that is off by the owner's decision; optional passcode (G-047, D-069) | the owner's slug decision |
| QA-004 | No rate limiting; moderation flag unread | fixed | ✅ | closed | E-059, E-060, E-100, E-101; D-071, D-072 | — |
| QA-005 | RSVP overwrote the allowance | fixed | ✅ | closed | E-007 | — |
| QA-006 | Guest page uncacheable; loader ran twice | superseded | 🔍 | Low | one loader call (E-013); the cached shell rejected (D-039); the CPU target not met | W6.4 (G-008) |
| QA-007 | clerk-js on guest pages | fixed | ✅ | closed | E-042; real-Clerk acceptance deferred | AM-045 |
| QA-008 | Contrast failures | incomplete | 🚧 | Low | E-015, E-019; two legacy pages stay INCOMPLETE by D-041 | OD-08 |
| QA-009 | No per-invitation share card | fixed | ✅ | closed | E-010 (Latin-script names) | — |
| QA-010 | Missing indexes | incomplete | 🟢 | Medium | migration 0017 and the view-dedupe index; dashboard reads unmeasured | W2.5 (AM-055) |
| QA-011 | Editor preview 404; theme tab unreachable | fixed | ✅ | closed | E-005 | — |
| QA-012 | CSV formula injection | fixed | ✅ | closed | E-006 | — |
| QA-013 | wa.me without normalisation | fixed | ✅ | closed | E-066 | — |
| QA-014 | Theme art hot-linked | fixed | ✅ | closed | E-088: 64 / 64 self-hosted; three template-less pools keep remote ids as the recorded boundary | — |
| QA-015 | Unverified religious text | fixed | ✅ | closed | E-003; corpus empty | W3.6 (OD-09) |
| QA-016 | No image pipeline | incomplete | 🟢 | Low | E-067; backfill not built | W2.3 (AM-037) |
| QA-017 | Guest UI hard-coded Indonesian | fixed | ✅ | closed | E-092 on the four families; the classic layout stays Indonesian (D-041) | — |
| QA-018 | Few tests; no CI | fixed | ✅ | closed | E-055; OBS-S6: 105 test files; sandbox gates (ADR-O13) | — |
| QA-019 | No error tracking, tracing or uptime | present | 🚧 | High | Rust JSON logs exist; no trace export or alerting | W5.7 (G-020) |
| QA-020 | Next.js canary; build needs a database | fixed | ✅ | closed | E-056; the app job builds without a database (REC) | — |
| QA-021 | Development Clerk keys bounce first visits | external | ⏸️ | High | needs a real Clerk development instance | AM-045 |
| QA-022 | Gift accounts visible without a guest link | fixed | ✅ | closed | E-063, D-047 | — |
| QA-023 | Open tracking without a guest notice | present | 🚧 | High | no notice exists | W5.8 (B-021; OD-07) |
| QA-024 | Marketing over-claims | fixed | ✅ | closed | E-080, D-062 | W2.4 for English |
| QA-025 | Duplicate slug logic; stale tokens | present | 🟢 | Low | SRC: slug logic in `lib/invitation/slug.ts`, `lib/invitation/roster-rules.ts`, `app/marketing-registry.ts`; 11 `orange-` occurrences in `app/globals.css` | W4.10; NM-07 |
| QA-026 | Editor advertises SVG uploads | present | 🟢 | Low | SRC: `image/svg+xml` in the editor's `accept`; storage rejects SVG. (The "QA-026 (s09)" theme-entitlement defect is B-041, fixed in E-054) | W4.10 |
| QA-027 | Unused deadline, `linkSlug`, `revision_count` | superseded in part | 🚧 | Low | the deadline is enforced (B-027); `settings.linkSlug` stored only; `revision_count` unused | OD-17, OD-01; W4.10 records the reason |

**Other audit documents** (`architecture.md`, `data-model.md`, `module-map.md`, `flows.md`, `template-system.md`, `style-observations.md`, `niche-coverage.md`, `feature-inventory.csv`) describe `22ed99e` with later notes; their open points map to the backlog items above. Recorded design gaps that remain: R1 (the frozen legacy layout does not isolate bidirectional names; accepted under D-041) and M3 (an open design decision in Kartu and Lontar): 🔍 Low, W6.4.

**July audit (`docs/AUDIT-2026-07-27.md`), items it left open:** B1 full CSP → B-038 done in the sandbox, enforcement AM-048; B2 real bucket → AM-040; B3 a dependency's `TimeoutNegativeWarning` → 🔍 Low, unverified at the checkpoint, W4.10; B4 the `middleware` convention → fixed (F-01, E-056); B5 QRIS acquirer → AM-042; B6 Stripe account → AM-043; B7 account auto-creation → AM-044; B8 price conflict → fixed (B-002), with B-040 open (AM-052). SRC: the header comment of `next.config.ts` still cites "B6" for the CSP, which that audit now lists as B1 (stale comment; W4.10).

## English naming findings (AM-066, AM-067, AM-068)

The complete map is prompt S6 Appendix D; the tracker is progress §19. Statuses and priorities here must equal both.

| ID | Finding | Status | Priority (migration risk) | Item |
|---|---|---|---|---|
| NM-01 | Creation wizard routes `/create/…` → `/create/…` | 🚧 | Medium (medium) | W7.1 |
| NM-02 | Join routes `/join/…` → `/join/…` | 🚧 | Medium (medium to high) | W7.2 |
| NM-03 | Self-registration route `/register/[token]` → `/register/[token]` | 🚧 | Medium (medium) | W7.3 |
| NM-04 | Post-event memory routes `kenangan` → `memories`, and a dotted invitation-level photo segment | 🚧 | Medium (medium) | W7.4 |
| NM-05 | Query parameter names and notice values | 🚧 | Low (low) | W7.5 |
| NM-06 | Fragment identifiers | 🚧 | Low (medium for `#sampul`) | W7.5 |
| NM-07 | Generated slug fallbacks `undangan`, `tamu` | 🚧 | Low (medium) | W7.6 |
| NM-08 | Download filenames | 🚧 | Low (low) | W7.6 |
| NM-09 | Thirteen catalog theme slugs | 🚧 | Medium (medium) | W7.7 |
| NM-10 | Template art pool `sawah` | 🚧 | Low (low to medium) | W7.8 |
| NM-11 | Harness sample names | 🚧 | Low (low) | W7.8 |
| NM-12 | Supervisor directory casing | 🟢 | Medium (low; medium on a case-insensitive filesystem) | SUP-1 |
| NM-A1 | Design-family identifiers retained | 🚧 (OD-18; default: retain) | Low | W7.0 |
| NM-A2 | Culture-specific terms retained | 🚧 (OD-18; default: retain) | Low | W7.0 |
| NM-A3 | Loanwords and place names retained | ✅ classified | Low | — |
| NM-A4 | Opaque and abbreviated segments retained | ✅ classified | Low | — |
| NM-A5 | Proper names retained | ✅ classified | Low | — |
| NM-A6 | Framework-, tool- and history-determined names retained | ✅ classified | Low | — |
| NM-A7 | Code identifiers and DOM ids outside URLs | 🔍 | Low | W7.5 |
| NM-A8 | Document language out of scope | ✅ classified | Low | — |

## Environment notes (R-X; sandbox behaviour, not product defects)
- **R-X2 (AM-021):** `.gitignore` rewritten at turn boundaries; diff against HEAD and restore before every commit.
- **R-X13:** one production build at a time (2 CPUs, about 4 GB, no swap; OBS-S6: 4,284 MB, 2 CPUs).
- **R-X14:** records can be test inputs: research after records changes; app when `06-backlog.md` changes.
- **R-X15:** a tool call is capped at 600 s; product-gates (610–775 s) runs detached (`setsid -f`, log on disk).
- **R-X16 (new, OBS-S6; corrected in revision 1):** the drafting sandbox has Node 24.16.0 and no Rust toolchain or Postgres client; verified installs used pnpm 10.34.9. Its pnpm is 10.34.3 where no pin applies and 12.3.4 inside the platform starter or a directory nested in it, because the starter pins `pnpm@12.3.4` (OBS-S6 r1). Check the version in the directory you install from, and use the verified major until W4.2 pins it.
- **Case sensitivity (new, OBS-S6):** the drafting sandbox is case-sensitive with `core.ignorecase` unset; a tree with two paths differing only by case must never be committed (SUP-1).
- **R-X17 (new, OBS-S6 r1):** the platform's project directory can be the platform's own Git repository. Plain `git` there is not the research repository, and a nested clone is recorded as a commit pointer: invisible to the owner and not persisted. Keep clones and Git metadata outside the project directory and name the research metadata on every Git command (prompt S6 §4.1).
- **R-X18 (new, OBS-S6 r1):** a rebuild keeps only the files the platform's repository tracks. Scratch outside the project directory, including local commits under `$WORK`, is lost. Paths the repository ignores (the 11 tracked g018 files) are outside the platform repository's view, so restore them from Git after a rebuild. Store handoff artifacts in the project directory at a path the repository does not ignore.
- **Turn timeouts:** turns end near 27 minutes. Commit each closed item and its records before a long wait (AM-060 is what happens otherwise).

## Change log
- s54 (2026-11-17): AM-024 proposed closed; AM-s54-1 opened (became AM-054); AM-021 recurred; AM-053 unchanged; AM-017 open. Delivered as the session 54 report.
- s55 (2026-11-18): AM-001, AM-002, AM-003, AM-004, AM-006, AM-054 and AM-057 closed in the sandbox; AM-056 closed; AM-021 recurred; AM-017 open; AM-055 unchanged. Delivered as the session 55 report.
- s56 (2026-11-20; the owner's session 57): the s56 edition reconstructed from evidence by the owner's instruction, with the s54 and s55 changes merged; AM-060 and AM-061 closed; AM-021 recurred (00:53:18Z); AM-062 opened; 14 ids recorded as UNRESOLVED: 11 that no repository file names (AM-026 appears only inside S1's range "AM-025 to AM-028" and keeps an inferred title) and AM-055, AM-058 and AM-059, which were named without their text.
- s56 (2026-11-20), W2.1 closure: AM-010 closed (E-106, D-073); AM-053 stays on watch at 636.5 KiB (headroom 3.5 KiB); counts then: open 35, closed 12, WATCH 1, UNRESOLVED 14.
- Owner's session 58 (2026-11-22, S5): AM-063 (admin boundary), AM-064 (retry handling) and AM-065 (authentication documentation) assigned; AM-055 resolved to W2.5's recovered scope.
- Owner's session 59 (2026-11-22, S6): this edition. Every row given one status symbol and an S6 priority; AM-066 (English naming), AM-067 (supervisor directory casing), AM-068 (route shadowing, unverified) and AM-069 (reference-check scope) opened; AM-062 raised from LOW (proposed) to High as a prerequisite; AM-005 and AM-053 given Medium; QA-001–QA-027 and the July audit's open items reconciled against `19ad905`; naming findings NM-01–NM-12 and classifications NM-A1–NM-A8 added. Nothing was fixed or closed in this session.
- Owner's session 59, revision 1 (2026-11-22): no row changed status or priority; the counts stand (69 rows). AM-017 and R-X16 corrected: pnpm 12.3.4 was the platform starter's pin seen from a nested clone, and the default is 10.34.3. AM-067's evidence extended after the workspace relocation: both folders at the project root, SUP-1 not started. R-X17 (the platform's Git repository in the project directory; nested clones) and R-X18 (a rebuild keeps only what the platform's repository tracks) added.

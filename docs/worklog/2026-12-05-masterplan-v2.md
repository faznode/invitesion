<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-05 — project at the workspace root, competitor systems research, masterplan v2
> WHAT: Worksheet of the masterplan v2 pass: the move of the project to the workspace root, REA re-verified and used on nine competitor homepages, a system-and-sync study of 17 platforms, the re-audit and rebuild of masterplan chapters 00 to 14, the leak register, and Phase A's first step (the unit suite green again).
> STATUS: DONE for the move, the research pass, the rebuilt plan and step A.1; the plan's Phases A (rest) to F are open and several wait for owner answers (see "Blockers and notes")
> OWNER: Operator (v0 agent)
> DEPS: invitation-research/09-masterplan/00-README.md, invitation-research/09-masterplan/06-backlog.md, invitation-research/09-masterplan/14-leak-register.md, invitation-research/03-teardowns/_systems/README.md, invitation-research/_handoff/LATEST.md, invitation-research/_open-questions.md
> GREP: worklog, masterplan v2, workspace root, REA, evite, rsvpify, systems study, occasion registry, profiles, engine first, leak register, phase a, BA-001, BA-002
> UPDATED: 2026-12-05

## Session goal
Owner brief of 2026-12-05: move the Invitesion project into the root workspace so the owner can push it by hand; re-audit the full masterplan and rebuild it; before the rebuild, use REA to study how competitors' systems work, how their invitation process is set up and how their systems sync, across several niches; record every leak in the plan so it is resolved during the rebuild; keep Rust as the foundation of the backend, built to scale; use Evite, RSVPify and others internationally and the Indonesian top ten; produce one cohesive plan with no duplicate feature. Previously hidden categories stay excluded.

## Fase / task
1. Move the project to the workspace root; keep the real history.
2. Re-verify REA; plan a system-level research pass that stays inside the research rules.
3. Read and capture; find and close anything the tooling itself leaks.
4. Measure hidden-category leaks on the running application.
5. Rebuild the masterplan as version 2; archive version 1.
6. Phase A step A.1; verify; records; hand off.

## Progress log
- [x] Project files at `/vercel/share/v0-project`; the repository with the real history outside it with the root as its work tree; the platform's scaffold moved to a backup folder; same commit, same tree and a clean status after the move (D-076).
- [x] REA 6.8.0 re-verified against our own home page in fixture mode (V-REA-008); pinned (D-077).
- [x] Page reads for 17 platforms after each robots.txt; RSVPify by its robots.txt fact sheet only; nine marketing homepages captured with REA (no lab metrics).
- [x] The read tool recorded customers' result-page addresses: removed before any commit, the tool changed and tested, the guard extended, a manual reading step written down (LK-40, D-078). A second reading before the commit removed 41 client-named theme-preview addresses and one more possible customer event address; the tool now counts previews without recording them. The workspace's own snapshot commit of the earlier turn holds those 42 (LK-41: the owner's choice when pushing).
- [x] `discovery-leak-sweep.ts` written and run: 175 public pages per language (P-INV-011).
- [x] `03-teardowns/_systems/README.md`: nine subsystems, thirteen sync rules, five process families, how niches are served, money, twelve directives.
- [x] Masterplan v2: chapters 00 to 14; version 1 in `invitation-research/09-masterplan/_archive/v1-2026-12-04/`.
- [x] A.1: the administrator catch-all page checks the role itself; the overview pin names the rebuilt page (E-108).
- [x] Records: decision log, progress, open questions, evidence index, `LATEST.md`, `AGENTS.md`, both READMEs.

## Found (short; full rows in the plan)
- **Competitors:** every multi-niche platform is one engine with one taxonomy; a niche selects designs, fields and default modules only. Their modules stay in sync through one record of each guest's state.
- **Our confusion has one root:** four lists describe the occasions (27 categories, 6 internal event types, 50 event-type pages, 5 groups). Two leaks and seven wrong forms come from the gaps between them.
- **Leaks:** 29 rows in five classes; 4 closed, 25 open. No hidden template or occasion is linked, named or indexable on any public page; the open class-A rows are editorial (a showcase piece, one generated page, a few words) and the editor's theme tab.
- **Architecture:** with Rust confirmed as the foundation, the cheapest moment to end the duplicate writers is before launch (engine first, D-081, proposed). The owner's design preview has no engine, so the TypeScript writers stay as a preview-only stand-in.

## Files changed
- **Product code:** `app/(admin)/admin/[entry]/(console)/[...missing]/page.tsx`; `tests/w16-admin-overview-links.test.ts`.
- **Research tools:** `invitation-research/_tools/safety/discovery-leak-sweep.ts` (new); `invitation-research/_tools/discovery/profile-reads.py` and its test; `invitation-research/_tools/safety/redact-discovery.py`; `invitation-research/_tools/safety/check-references.py`.
- **Research evidence:** nine capture summaries under `invitation-research/raw/`; `invitation-research/raw/_captures.csv`; the read metadata and targets under `invitation-research/raw/_discovery/`; the sweep result; the REA smoke summary; `invitation-research/04-template-benchmarks/captures-summary.csv` (regenerated) and the capture queue.
- **Plan and records:** `invitation-research/09-masterplan/` (00 to 14 and the archive); `invitation-research/03-teardowns/_systems/README.md`; `_progress.md`, `_open-questions.md`, `_evidence-index.md`, `_handoff/LATEST.md`, `_handoff/IMPLEMENTATION-LOG.md`, `_handoff/backend-audit-20261204.md`; `00-setup/rea-verification.md`, `00-setup/privacy-hygiene.md`; the longlist and the shortlist; two dated notes in `05-feature-matrix/niche-coverage.md` and `06-gap-analysis/template-catalog-roadmap.md`.
- **Routers:** `AGENTS.md` (niche scope, Rust as the foundation, the job system, the build sequence), `README.md`, `invitation-research/README.md`, `docs/INDEX.md`.

## Test dijalanin
| Check | Result |
|---|---|
| `pnpm typecheck` | exit 0 |
| `pnpm test` | 947 tests, 947 pass (943 before A.1) |
| `python3 -B invitation-research/_tools/safety/check-references.py` | exit 0 |
| `bash invitation-research/_tools/safety/commit-guard.sh` | exit 0 |
| Feature matrix, idea ranking, dispositions, benchmark pack (`--check`) | all reproduce |
| Research tool tests | 99 pass (`test_profile_reads.py` 30) |
| Discovery leak sweep | exit 1 by design: one word in one page's source (LK-05) |
| Not run | the Rust suite, the database job, the product gates, the production build (last run 2026-12-04); anything with real credentials |

## Blockers and notes
- **Owner answers** gate the phases: Q-O12 (A.2), Q-O16 and Q-O13 (B), Q-O17 and Q-O15 (C), Q-O14 (D), the legal texts (F). Each has a recommended default in `invitation-research/09-masterplan/06-backlog.md` §6.
- **D-080 to D-083 are proposals**, not decisions, until the owner answers.
- **Evidence level:** code and fixture runs only. No real identity, payment or storage account has answered; nothing is deployed.
- **The sandbox can be recycled:** the repository with the real history is outside the project folder. The commit, a bundle and a patch of this session are in the session's handoff message.
- **Competitor facts** are the vendors' own claims unless marked observed; nothing was read from inside an account.

## Next action for the next engineer
1. Phase A: A.2 (pin the package manager after Q-O12), A.3 (`scripts/verify-workspaces.ts`), A.4 (Rust toolchain and browser tools; run the two remaining jobs), A.5 (all five jobs on one recorded tree).
2. Phase B: start with B.1, the occasion registry, beside the old lists, with a test proving the derived values equal them; then B.3 and B.6.
3. Keep `invitation-research/_handoff/LATEST.md` as the first file a new session reads.

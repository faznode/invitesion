<!-- SUMMARY (first 7 lines — greppable) -->
# Worklog — 2026-12-12 — Session 71, dynamic theme adapter
> WHAT: Independent review of session 70 and an owner package adapter with a public projection.
> STATUS: HANDED OFF. Session 72 recovered the missing verification on the owner merge `45daa71` (8/8). See [the follow-up worksheet](2026-12-12-session-72-theme-review.md). The interrupted session 71 log itself was unavailable.
> OWNER: Session 71
> DEPS: ../build/progress.md, ../build/contracts.md, ../systems/template-catalog.md
> GREP: worklog, AR-107, AR-108, AR-109, public code, theme adapter, motion
> UPDATED: 2026-12-12 UTC

## Session goal
Keep the permanent register and template internals on the server. Prepare future moving designs without manufacturing assets or activating offers.

## Phase and task
F.5, F.10, F.14 evidence review; template contract §10, ADR-O46/48.

## Plan
1. Check the prior fixes and retained logs independently.
2. Adapt scoped configuration to a minimal public model and constrain the return path. Reuse the development fixture only.
3. Verify the package and browser boundaries, record evidence and update the queue.

## Progress log
- [x] At 16:07 UTC the clean platform branch pointed at `ad5e7f3` (session 69 with replaced ignore rules). Reflog retained `babaf19` / `d78ee7b805aa11184d5922362f59a06a2999ba4b`, exactly the last handoff. Switched to a new local branch `session-71-theme-config` from that commit and restored signing identities. No remote configured; the local origin/develop ref is not proof of remote state.
- [x] Reviewed AR-107–109 independently. `4e5328c` app 8/8, database 16/16. Both ordered 1,561-name digests matched the prior worksheet; each name occurs once per clock. F.5 correctly blocked, 32 rows, 30 pending, zero discrepancies.
- [x] Reproduced and fixed AR-110–112: comment-wrapped decision, repeated successful names on both clocks, read-only wishes without a submit. 16/16 targeted tests. Rechecked the real app receipt. Recovery using the retained session 69 disposable guest build (not a session 71 build): both profile modes, 60 issued links, 20 unknown, 20 file responses in total. Local restored payment and view checks exit 0. No real data or writes to a guest page.
- [x] Added scene validation, public display codes, `createThemeAdapter`, version-bound choice files, guarded compatibility action, client-safe projection and decorative motion. The 10 existing review assets are unchanged. All 32 combinations round trip with matching quotes. Focused adapter, mood and B.10 checks 19/19, harness moods PASS, typecheck passed after counting parsed register rows instead of raw JSON.
- [x] Chromium, `/theme-studio` at 1297×802 and 390×844, 2026-12-12: original selection playing, one CSS effect, no private identifiers in the document, all media paths public codes. A paid background and motion gave a 187,000 IDR sample total with a watermark. Pause removed both animations. Download contained only public selections, compatibility check, note and copy. Reopening locked the correct five choices. A modified file was refused without losing the selection. Reduced motion: zero effects, no video request, no horizontal overflow.
- [x] Narrowed public template previews, the workspace chooser, editor props and successful detail and restore responses. Existing public URL slugs stay valid; the public picker uses a unique displayed name. Normal writer validation and entitlements remain authoritative. Updated the writer comparison scenario and customer-facing tests. Targeted tests 51/51 and typecheck passed. The development public preview, fictional dashboard and editor showed no raw template ID in the document. A signed-out workspace request redirected to sign-in.

## Files changed
- `fb2ff7f`: F.5, F.10 and F.14 verifiers, their tests and audit notes. Prior review verdict: changes needed in the evidence controls, not a finding about live transactions. See [AR-110–112](../build/audit-register.md).
- `c067317`: `lib/invitation/theme-{scene,adapter,preview}.ts`, scoped register, bank and harness, two fixture JSON files, `app/theme-studio`, `components/theme-studio`, B.10 and adapter tests. No media bytes changed. Commercial and visual approval remain outside this review.
- `3965492`: public preview and host chooser/editor, `lib/invitation/theme-presentation.ts`, detail and restore routes, B-036 and G-035 tests and both-writer scenario. No database or engine schema change.
- `docs/build`, `docs/INDEX.md`, `docs/PROJECT_OVERVIEW.md` and system notes: contract and transfer evidence.

## Tests run
- Checked the fictional host in the browser. A switch from Sage Garden to Sand Minimal persisted, then switched back. Legacy numeric IDs were absent on the checked page, radio values and successful detail payload. Invalid design 400 and blocked premium 403, both without version changes. Customer choice uses an exact name. All 64 names are distinct.
- Code tree `3fb66c145f48f91c9839b313542b5619e3db5e50`: `CI_TREE` and `CI_WITHOUT_RESEARCH=1`, disposable local PostgreSQL, `database` 16/16 in 68 s, receipt verified. Includes both required payment and view scripts.
- Compared every ordinary source file in the three disposable copies to its Git blob: 2,207 matched in each, zero differences. Research excluded. Command inputs: `WORK=/vercel/share/work/ci71-app` for app, `WORK=/vercel/share/work/ci71-database` for database, and `/vercel/share/work/logs/ci-rust.log` for the filtered content run. Pin Rust 1.100.1; the last uses `CARGO_PROFILE_DEV_DEBUG=0` and `CI_ONLY='migrate|toolchain|api binary|content end to end'`, not a full Rust release job. Database names are isolated, with suffixes `s71_database` and `s71_content`.
- Both writer paths: the targeted Rust job exited 0 in 276 s, PARTIAL by design. `verify-content-api` passed all 125 checks. Both writers preserved the purchased theme, retained the versioned content, stored the right private design and palette from a public name, and refused unauthorized access and an unentitled upgrade.
- Exercised the adapter in memory for each of the 23 active category code pairs, one isolated register at a time, premium activation tier, all 32 binary combinations per fixture: 736 matching quotes and required-right counts. These are synthetic inputs only, not 23 approved visual families and not permission to reuse a wedding master across packages. Direct GET handler checks: ten private names rejected in each environment, each public code returned its exact reduced derivative only in development. No response matched a master hash. Production and test refused all ten public codes.
- The first `app` job failed 1,564/1,568 in 284 s. Four tests expected private props or the old location of family selection. `e099628` / `0c2be806ee1976a3c3ecc01e9bb77876f1d23310` changes tests only. New pins cover the public response on read, save and restore, layout fallback and every registered swatch. All four focused cases passed. The full retry uses `WORK=/vercel/share/work/ci71-app-public`. See the final job record in `../build/verification-register.md` §2.

## Blockers and notes
No change to authorization for sales, owner artwork, staging or deployment. No staging acceptance. Review of session 70: package scope, master identity, shared usage, quote deduplication and revision checks passed on the inspected fixtures. The older studio sent the entire private bank to the browser and used IDs as media paths. That is incompatible with ADR-O49 and is replaced here. Registration history and commercial licenses require human review. This is not approval to ship the existing study.

## Next action for the next engineer
Check the live ledger first. Independently review AR-110–112, then the public/private adapter, approved-code uniqueness, action and media boundaries, editor name resolution and the four moved assertions. Start real design integration only with reviewed owner material. Do not create more assets. Keep launch, staging and provider tasks on their existing gates.

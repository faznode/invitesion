<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-16 — Phase C & D prebuild and independent review
> WHAT: Session 80 worksheet recording the Phase C & D prebuild, independent Guardian review of AR-134, AR-55, and all prebuilt Phase C/D artifacts, plus full verification gate results.
> STATUS: DONE
> OWNER: Guardian (verifier-cd)
> DEPS: docs/build/progress.md, docs/build/audit-register.md, docs/build/phases.md, deploy/README.md, services/api/src/payment/mayar.rs, services/api/src/jobs.rs, lib/backend.ts
> GREP: worklog, session 80, phase c, phase d, mayar, qris, c7, ar-134, ar-55, independent review, guardian, prebuild
> UPDATED: 2026-12-16

## Session goal
1. Perform an independent code and security review of `AR-134` (Option B unified venue clock), `AR-55` (optional RSVP field clearing via `null`), and all newly prebuilt Phase C and Phase D files.
2. Run the full offline Rust, shell, English-only, documentation, launch-flag, TypeScript, unit-test, and Next.js production build verification gates.
3. Fix any real bugs or test regressions uncovered during verification and record the review sign-off in `docs/build/progress.md` and `docs/build/audit-register.md`.

## Phase and task
- **Independent review sign-off:** `AR-134` (Option B venue clock parity) and `AR-55` (clearable optional RSVP fields), closing the pending independent review noted in session 79.
- **Phase D prebuild (code ready; live Mayar sandbox acceptance still on owner hold):** Rust Mayar Headless V2 client (`mayar_client.rs`), Mayar QRIS acquirer (`mayar.rs`), defense-in-depth Q-O20 QRIS-only channel guard (`decision.rs`, `payment/http.rs`), optional fail-closed Mayar startup config (`config.rs`), and M5/M6/M7 order expiry sweep and reconciliation jobs (`jobs.rs`, `bin/jobs.rs`).
- **Phase C prebuild (code & ops kit ready; server deployment still on owner hold):** Step C7 production Rust-writer guard (`BACKEND_REQUIRE_RUST` in `lib/backend.ts` and `lib/deploy/preflight.ts`, tested by `tests/c7-production-writer-guard.test.ts`), Cloudflare Tunnel loopback-only proxy (`deploy/caddy/Caddyfile.tunnel`) + Authenticated Origin Pulls mTLS guidance (`deploy/caddy/Caddyfile.behind-cdn`), `invitesion.com` & ADR-O50 env templates (`deploy/env/web.env.example`, `deploy/env/engine.env.example`), and ops scripts (`deploy/scripts/backup.sh`, `deploy/scripts/restore-drill.sh`, `deploy/scripts/smoke-post-deploy.sh`).

## Independent review findings & sign-off
- **`AR-134` (Option B unified venue clock) — APPROVED:** `lib/invitation/event-time.ts`, `services/api/src/event_time.rs`, and `contracts/vectors/event-time-rules.json` enforce the identical precedence (matching foreign venue -> explicit Indonesian offset -> configured venue clock -> `Asia/Jakarta`). All shared vectors pass in both TypeScript and Rust (`services/api/tests/event_time_vectors.rs`, 4/4).
- **`AR-55` (optional RSVP field clearing) — APPROVED:** `lib/invitation/detail-config.ts` (`clearableOptional`, `mergeDetailConfig`, `stripClearedOptionalFields`) and `services/api/src/content/rules.rs` + `services/api/src/content/http.rs` (`merge_detail_config`, `strip_cleared_optional_fields`) agree on clearing `rsvp.deadline` and `rsvp.maxGuestsPerRsvp` via `null` without persisting `null`. Shared vectors pass in both TypeScript and Rust (`services/api/tests/content_vectors.rs`, 10/10).
- **Phase D & Phase C security audit — APPROVED:**
  - Zero `unwrap()`/`expect()` calls in newly added Rust production paths (the single `HmacSha256::new_from_slice` `.expect(...)` in `mayar.rs` is mathematically infallible for HMAC).
  - Constant-time webhook token authentication in `services/api/src/payment/mayar.rs` (`verify_webhook_token` via HMAC-SHA256 digest verification) runs before JSON parsing or any provider API call.
  - Fail-closed QRIS-only channel enforcement (Q-O20) at every layer: `QrisChannelPolicy::StrictQrisOnly` default in `mayar.rs`, settlement re-check in `evaluate_mayar_settlement`, defense-in-depth `mayar_qris_method_allowed` returning HTTP 409 `payment.method_mismatch` in `payment/http.rs`, and `MethodMismatchHold` (`permits_activation: false`) in `jobs.rs`. Non-QRIS methods never silently activate an invitation.
  - Zero real secrets in `deploy/` (all keys and tokens are blank placeholders or commented out).
  - Zero silent fallback to legacy TypeScript writers under `BACKEND_REQUIRE_RUST=true` in production (`lib/backend.ts` throws `ProductionRustWriterRequiredError`; `lib/deploy/preflight.ts` refuses any non-`rust` domain).
  - Zero changes to `lib/flags.ts` defaults; zero Indonesian words introduced.
- **Regression caught and fixed during full `pnpm test` gate:** Commit `89814df` (F.1) added the UU PDP footer privacy notice to `components/invitation/public-renderer.tsx` and the four design family layouts, causing 5 pre-F.1 byte-identical HTML digest assertions in `tests/b019-image-variants.test.ts`, `tests/b023-couple-profiles.test.ts`, and `tests/b026-gift-privacy.test.ts` to mismatch. Added `withoutLegalFooterNotice` to `tests/support/render-guest-page.ts` (following the existing `withoutSectionMarkers`/`withoutShareActions`/`withoutReadingToggle` pattern) and applied it in those 3 test files; all 33/33 tests in those files now pass against the original pre-F.1 digests, proving no other guest-page markup changed.

## Files changed (Guardian verification fix + session 80 records)
- `tests/support/render-guest-page.ts` — added `withoutLegalFooterNotice` helper for pre-F.1 HTML digest pins.
- `tests/b019-image-variants.test.ts`, `tests/b023-couple-profiles.test.ts`, `tests/b026-gift-privacy.test.ts` — applied `withoutLegalFooterNotice` to pre-F.1 byte-identical digest assertions.
- `docs/worklog/2026-12-16-session-80-phase-cd-prebuild.md` — this session worksheet.
- `docs/build/progress.md` — updated `STATUS:` and `§1. Checkpoint` for session 80.
- `docs/build/audit-register.md` — recorded independent review sign-off for `AR-134` and `AR-55`.

## Tests run
- `cd services/api && cargo fmt --check && SQLX_OFFLINE=true cargo clippy --all-targets -- -D warnings` — PASS (0 warnings).
- `cd services/api && SQLX_OFFLINE=true cargo test --lib` + all 15 offline integration/vector test targets (`active_period_vectors`, `content_vectors`, `event_time_vectors`, `payment_vectors`, `rsvp_capacity_vectors`, `rsvp_vectors`, `contract_vectors`, `creation_vectors`, `guest_pass_vectors`, `guest_write_hash_vectors`, `http_contract`, `member_roles_vectors`, `owner_auth`, `roster_vectors`, `wish_vectors`) — PASS (176/176 offline tests; DB-backed integration tests require `TEST_DATABASE_URL`).
- `bash -n deploy/scripts/*.sh` — PASS.
- `node scripts/check-english-only.mjs` — PASS (`133 lines in 35 files, 0 names`).
- `node scripts/check-docs-links.mjs` — PASS (`0 unresolved`).
- `node scripts/check-build-coverage.mjs` — PASS.
- `pnpm exec tsx scripts/verify-launch-flags.ts` (with ADR-O50 overrides) — PASS (`MATCH; 32 rows, 0 pending, 0 issues`).
- `pnpm typecheck` — PASS (exit 0).
- `pnpm test` — 1,725/1,727 passed (only the 2 pre-existing macOS `/private/var/folders` temp-dir symlink tests `tests/a14-transcript-replay-without-git.test.ts` and `tests/gallery-gate.test.ts` failed).
- `pnpm build` (with CI placeholder env) — PASS (104/104 static pages, exit 0).

## Blockers and notes
- Phase C (server deployment, live cutover C0–C7) and Phase D (live Mayar sandbox/production verification) remain on owner hold pending server provisioning and Mayar credentials.
- No `git commit` or `git push` performed by Guardian; coordinator commits the reviewed working tree.

## Next action for the next engineer
- Once the owner provisions the Linux server and Mayar sandbox credentials, execute Phase C (`deploy/README.md`) and Phase D sandbox verification using the prebuilt kit and Rust Mayar adapter.

<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-11 — session 63: profile forms and home page weight
> WHAT: Resume the merged session 62 tree. Apply the owner's four answers on E.3 (a) and E.7.
> STATUS: HANDED OFF. E.3 (a) and home weight verified. Job `app` 8/8, including the warning-free production build, refusal without storage and leak sweep. Browser check below.
> OWNER: Operator
> DEPS: docs/build/progress.md, docs/build/decisions.md, docs/build/phases.md, docs/build/verification-register.md
> GREP: worklog, session 63, ADR-O45, E.3, AR-38, E.7, product-gates
> UPDATED: 2026-12-11

## Start state
20:39 UTC. A fresh scaffold without Git history. Fetched GitHub's `develop` and set the local commit identities with `bash scripts/dev/commit-identity.sh`. After setting aside only the scaffold's untracked config and icons:

- `git rev-parse --abbrev-ref HEAD`: `develop`.
- `git rev-parse HEAD 'HEAD^{tree}'`: `9d3796a81db8394f65d45d42954262adb03cc6fb`, `9301579433fad47611e73b5134e457a7f7ca6791`.
- `git status --short`: empty. This is session 62's last tree (`d943067`); no restore commit needed. The old audit comparisons show 665 and 643 changed files respectively, as expected after implementation began.

## Plan and progress
- [x] E.3 (a) on `96fb0fe`, job `rust` unfiltered (20:54 to 20:58:42 UTC). `CI_COPY=/vercel/share/work/ci-rust CI_DB=invitesion_ci_rust bash scripts/ci/local.sh rust`: 24/24 steps passed. Engine 175/175; fmt, clippy, contract and offline data current. 62/62 creation checks with the default flag and 98/98 with both servers set to on. E.3's new check runs after the other API scenarios, on the same binary restarted with the flag.
- [x] E.7: measured `/` once with the original `product-bytes.ts` on the production measurement variant of `aeec869`. All 33 counted requests were 200. Decoded: document 152,050, scripts 625,966, styles 328,549, images 48,028, fonts 359,268 bytes. Total 1,513,861; transferred 714,009 bytes. The family comparison could not judge one page. Added D-159 and the separate `--site` mode (`e07a0ab`, tree `a9ab549`), including failure at one byte over either limit. 17/17 harness tests. Job `product-gates`, filtered through cover fold: 15/15 selected steps passed, including home (1,513,861 and 714,008 bytes), the three guest weights, design acceptance 198/198 and cover fold 90/90. Not run: the two contrast steps, music interaction and gallery.
- [x] D-158 (`108b73d`): seven missing field references across five facts before the change, none afterwards. E.1 and E.3 field checks: 12/12.
- [x] `2a0b9cd`, tree `42b39dd`: the server chooses the form for the catalog link, dashboard action, wizard page, preview, save and confirmation. The Rust and TypeScript decisions check their own server setting. The five facts require no change to that engine logic, API schema, database or shared vectors. The engine change is only the switch of creation form. Existing themes stay available for both storage forms. Turn the profiles flag off on both servers for rollback.
- [x] Engine creation test 6/6. Filtered `rust` on the working implementation: 62/62 default checks and 98/98 profile checks. A fresh key per writer and occasion proves both insert and return a draft, not one replaying the other. The stored version and rendered preview are checked too. `pnpm typecheck` passed. First standalone suite: 1,503/1,508; five source assertions still described the old signatures, three protected photo controls instead of four, or the old form selection. The six affected files passed 48/48 after updating the assertions. The whole suite is repeated by job `app`.
- [x] B.17. `56eea44` finishes `docs/INDEX.md`, 4,848 lines in 191 files. `e6b021b`: translated the paired inputs and expected output of `tests/b035-autosave.test.ts`, `tests/b029-programme.test.ts` and `tests/b023-couple-profiles.test.ts`. Before replacing the eight SHA-256 values, generated both sets of HTML in the same process. All eight old digests reproduced. All 22 pages (six legacy and sixteen family) matched byte for byte after replacing only the translated literals and their URL-encoded forms. 26/26 targeted tests passed; the English-only remainder is 4,813 lines in 188 files, 0 names.
- [x] Job `database` on `96fb0fe`: 16/16 steps in the isolated `ci-database` copy, including content entitlement and retention. The Rust purge runs separately in job `rust`.
- [x] The review of sessions 44–48, §11. Section 5's three requested items were already completed in §§6–10. Checked the migration on PostgreSQL, compared roster undo and followed the recorded reply through both writers. The waiting notices, host's lists, other callers and tests in §3 still need review.

## Repeating the focused checks
- With the preview stopped, `CI_WITHOUT_RESEARCH=1 CI_ONLY='^migrate|^seed|^fixture|^build|^serve on|^wrong links|^gift privacy|^site bytes|^product bytes|^design acceptance|^cover fold' bash scripts/ci/local.sh product-gates`. Use the job's own site report under `bytes-home` for the request list, not the family attribution.
- `pnpm exec tsx --test tests/e3-profile-creation.test.ts tests/e3-creation-for-every-active-occasion.test.ts tests/e3-editor-wording-per-profile.test.ts`: 13/13. `cargo test --locked --manifest-path services/api/Cargo.toml --test creation_vectors`: 6/6 using the pinned compiler and offline metadata.
- `CI_WITHOUT_RESEARCH=1 bash scripts/ci/local.sh app` on `a8ed2eb` (20:58:01 UTC). Typecheck, 1,508/1,508 on both clocks, family and catalog manifests passed.

## Browser and app result
At 21:02:55 UTC job `app` finished 8/8 with the production build, refused start and discovery sweep all green. Using the existing fixture host, not a sign-up, I saved an anniversary through the wizard with both flags on. The preview and editor showed the two names and years together, with no borrowed category selector. The stored type was `wedding`, the occasion `anniversary` and the note matched. The mock Silver Years cover still says “25TH ANNIVERSARY” independently of the years entered. That mock was not modified. The preview was restarted without either flag.

## Next action and limits
B.17: the wishes book's text-width and page-fit fixtures and the roster parser's compatibility inputs. E.7: F.4 needs staging and real OWNER accounts. C4 and F.5 govern the launch value, not this fixture run. No sign-up substitute, deployment, payment work, push or bundle. An independent review of this session's own changes is still needed.

<!-- SUMMARY (first 7 lines — greppable) -->
# Session 67 — Verifier review, asset configuration and launch readiness
> WHAT: Continue session 66 without repeating completed product work or turning examples into inventory.
> STATUS: IN PROGRESS
> OWNER: Operator; independent reviewer of the earlier session only
> DEPS: docs/build/progress.md, docs/build/phases.md, docs/build/verification-register.md, docs/build/open-questions.md
> GREP: session 67, AR-92, AR-93, Q-O30, ADR-O46, launch
> UPDATED: 2026-12-12 UTC

## Session goal and checkpoint

Started at 00:22 UTC. The sandbox opened on its own `master` snapshot `ae67e10`. `origin/develop` still ended at `8f50d82` and did not have session 66. In a separate index the snapshot with only the tracked project ignore file restored gave `5b70e720eed472fc57f6c7eb2e07568ff1a07951`, the prior handoff tree. Restored that tree on local `develop` as `293f1e6` after checking the staged hash. The original eight commits were not present as objects in the new checkout. No push or history rewrite.

## Planned checks

- [x] Reconcile the snapshot and launch holds against the latest ledger.
- [x] Review the two verification changes against their callers and exercise independent controls.
- [x] Confirm the requested asset configuration and distinguish it from live sales.
- [x] Prepare F.5 without changing the value or default of any feature.
- [ ] Record final local checks, the owner decision and remaining launch work.

## Independent review of session 66

**Scope:** `faeebd7` and `02dc4ac`, using the restored tree and the diff against `8f50d82`. The original regression suites were green before further changes: 15 wishes-book, five English and six asset tests. Both original fixes work for the inputs they cover. **Changes needed** for two follow-on coverage gaps; see AR-94 and AR-95. The new work needs a different reviewer, not a second signature from its author.

- **AR-92 → AR-94, P2 test coverage.** Checked the actual seeded markers and `pdfText` in `scripts/verify-wishes-book.ts`. The existing helper detected 640 placements (two synthetic national numbers, eight separators, ten split points and four representations), kept unlike channels separate, rejected word-separated fragments and accepted every one of the 86,400 second-resolution metadata pairs for 2026-12-12. An international spelling with an en or em dash was missed. A new failing test renders these marks with the real PDF writer and decodes them independently. `d5f30b5` handles these dashes in decoded text and their raw WinAnsi form. Near matches still pass the privacy check. No product disclosure was observed, and no export changed. This is a check for the known fixtures, not a general detector of personal information.
- **AR-93 → AR-95, P2 test coverage.** Normal writes rejected the previous test's file and folder examples, but a dotted segment, dot file, non-text name or extensionless name could disappear from consideration. A changed match could take another line's place under the same count. Reproduced before editing. The ordinary check and write now use one comparison of new names and per-file occurrence counts per SHA-256 digest. Moving an unchanged line or converting CRLF to LF is harmless. The negative cases leave the baseline byte-identical. The text reader is still limited to text files. No new skipped area, permission marker, dictionary change or growth override. Before the first write each digest was derived from `293f1e6` and checked against the working file. The same 133 original lines and 35 file counts remain. Both suites passed 22/22 after three failing controls. The literal exit is still not met.

**Q-O30 inventory check.** Read the detector words and surrounding context for each match. The 45 supervisor, 34 build and six worklog lines preserve original spellings and evidence. The 28 test lines include exclusion and claim checks, imports and older identifiers. The 15 library lines preserve historical parser, fixture and design inputs. Four script lines are exclusion or import tests; one business example contains two proper names. This matches session 66. `docs/build/open-questions.md` §D presents both choices without changing the exit.

## Asset configuration — no implementation change

The opt-in manifest, package license/type checks, strict slot/asset pairs, free or empty defaults, draft resolver, 9% non-interactive preview-only mark and discounted IDR quote exist. All 64 catalog records and three sample manifests were inspected; zero enrollments. A separate in-memory enumeration covered two activation tiers, three kinds and two slots per kind, each omitted, free or paid: 1,458 combinations. Independent expected totals, reductions, item counts, placement counts and watermark state agreed. No real design was used. `components/invitation/public-renderer.tsx` accepts the mark, not a placement renderer. The real editor and order creation do not consume the bank. Saved placements bound to a template version, actual rendering, server recomputation and item snapshots, verified rights and publication enforcement must precede sales. Leave examples, licenses, prices and launch switches alone.

## F.5 and local rehearsals

- `b00a145` / `619b329`: `docs/PROJECT_OVERVIEW.md`, `lib/flags.ts`, `scripts/verify-launch-flags.ts`, `tests/f5-launch-flags.test.ts`. All 32 existing defaults accounted for, 16 on and 16 off. ADR-O26 and ADR-O33 say to keep two off under current conditions. The CLI correctly returned 1 with 30 pending and zero configuration errors. A separate test matrix passes when supplied matching effective values. Four F.5 tests and 19 related rail, copy, country and flag controls passed. No owner approval was inferred. The check reads only the process it runs in, not the staging server or Rust settings.
- **Local fixtures only, not F.4 or F.13 acceptance.** `scripts/verify-child-photo-migration.ts` on the isolated database with scratch disk passed 23/23: dry run, copy and verify bytes, preserve shared references, handle missing objects, repeat, roll back and reapply. No real media or account used.
- PostgreSQL 16.16: took an in-memory custom-format dump of that disposable database (133,492 bytes, 0.105 s) and restored into a new empty database from template0 (0.242 s, single transaction, stop on error). A raw text schema comparison differed: six CHECK expressions moved the text cast from the array to each literal. Checked the exact expansion on each expression and all remaining schema lines, ignoring the randomized dump control tokens. Sequences need their state columns, not row conversion. Sorted row digests agreed for all 37 tables including migration history (128 rows); last value and called state agreed for 31 sequences. No data dump tracked. This was not the target snapshot, a server-disk backup, an off-host recovery, a production migration or a staging smoke test.

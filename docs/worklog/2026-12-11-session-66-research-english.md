<!-- SUMMARY (first 7 lines — greppable) -->
# Session 66 — English research references and independent checks
> WHAT: Resume B.17 from the session 63–65 merge, preserving research evidence and compatibility data.
> STATUS: HANDED OFF. The research translation and independent review are complete. B.17 remains open under Q-O30.
> OWNER: Operator
> DEPS: docs/build/progress.md, docs/build/phases.md, docs/build/verification-register.md, scripts/english-only-baseline.json
> GREP: session 66, B.17, research, classifier, verification, AR-92
> UPDATED: 2026-12-11

## Session goal and start state

At 23:10 UTC, `git rev-parse --abbrev-ref HEAD` returned `develop`. `git rev-parse HEAD 'HEAD^{tree}'` returned `8f50d828c3d287a2c2756b8ac1129031b5673221` and `9e40fe503596d89b4a34b58f6bf519dbbfee08e4`. `git status --short` printed nothing after isolating ten untracked starter files. This was a fresh checkout of GitHub's `develop`, not a reset of an older branch. The two historical comparisons against `51706b3` and `097aa89` list 714 and 685 changed files respectively, as expected after implementation began.

The pasted handoff matches the repository text after splitting on whitespace and omitting the file's summary comment. The three captured sessions end with an interrupted documentation update. `015d4cf` contains the six final record edits after `bd26466`; the merge has the same tree. Only docs and the language baseline differ from the app run on `1925728`. Do not reopen B.4, repeat the 19 product gates, or treat a fixture as staging.

## Phase and plan

- [x] Check the actual branch, previous proofs and detector: 1,327 lines in 45 files, zero paths.
- [x] B.17: `13be625` / `9f96cf3` translated the global and personal classifier studies (1,150 in 43 files). The original 72 case outcomes, JSON blocks, state machine, status categories, evaluation thresholds and route references match. P01–P14 retain their keys, module lists, transfer fields and matrix decisions. The proposal asks for bilingual test data; these are English paraphrases and P12 had no separate mixed example.
- [x] Compared all three July menu studies with their originals: 50 event, 28 feature and 21 utility entries. A line-indexed comparison preserved all 176 source URL occurrences, 128 quoted routes and action references, and each event's source codes. The 21 include the external Contact action; adding all three totals is not a count of internal pages. The old 51-event claim is recorded alongside its correction to 50.
- [x] `5ab4777` / `5c55e80` left 712 lines in 40 files. `b97b38f` / `d06f539` translated 10 corporate, 18 family, eight wedding and eight birthday concepts and the marketing similarity audit. The archived header citation was broken and is now a literal historical path. All nine studies together preserve 366 source URL occurrences, 276 quoted paths or mail actions, 369 table row widths, all 58 numbered classifier and concept headings, all 89 palette values and the three direction studies’ code spans. A broader path comparison caught one omitted mention of the mail protocol; restored it and reran the comparison. No change to the frozen archive, product or detector. 135 matches in 36 files remain, zero paths.
- [x] Independent AR-92 check on `d06f539`: the old tests covered the seeded local and ungrouped formats; 30 positive combinations and all 86,400 UTC timestamp strings for 2026-12-11 behaved as intended. A grouped international rendering did not match. This is a test coverage gap, not evidence of a disclosure in the PDF.
- [x] Independent writer review and rollback control: `docs/review/2026-12-11-review-of-sessions-44-to-48.md` §3. No change to the guest decision, transaction order or AR-87.
- [x] AR-93: in a temporary copy the ordinary check rejected a new path but an ordinary write accepted it. Confirmed failure before changing the guard. The test reuses an existing detector sample. No new allow markers, skipped areas, weaker terms or growth overrides.
- [x] `c593d5f` / `cb71673` reconciles AR-48’s outdated navigation note with the implementation and translates historical console labels. The current detector count is 133 lines in 35 files, zero paths. It is not a count of untranslated sentences.
- [x] Record test results, remaining work and owner holds in the build guide. `verification-register.md` §2 lists results per tree. The review log also records the independent 148-order permutation check.

## Residual inventory by purpose

A line-by-line triage of the remaining matches found no further block of free prose to translate. Use `node scripts/check-english-only.mjs --lines <path>` on a listed file to locate its exact current entries. The paths and counts live in `scripts/english-only-baseline.json`, not in a second manually maintained exception file.

| Area | Lines / files | Reason to preserve |
|---|---:|---|
| `supervisor/` | 45 / 3 | Historical comparisons of route segments, selectors, query values, CSS fragments, generated names and template identifiers. The proposed replacements are not current instructions. |
| `docs/build/` | 34 / 11 | Captured routes, field names, source pins, query spellings, the original owner quote, detector examples, negative searches and recorded alias or fixture values. Keep the historical record distinct from live links. |
| `docs/worklog/` | 6 / 3 | Original crosswalk evidence, earlier route spellings and the published excluded-category fixture. |
| `tests/` | 28 / 10 | Prohibited claim terms, holiday and memorial checks, legacy CSV headers, family-name parsing, existing template and fixture keys, language and export privacy checks. Removing the inputs would remove coverage. |
| `lib/` | 15 / 5 | Seven parser lines (five import and two family lines), six template records, one art key and one stored guest-link fixture. Mock names and the sample festival name stay with the owner's designs. |
| `scripts/` | 4 / 2 | Two exclusion-search lines and two real legacy import examples for both writers. |
| `components/` | 1 / 1 | The business illustration pairs a fictional personal name with a proper organization name. Two weak words happen to coincide. |

B.17 requires an empty baseline. Do not count these entries as a pass of that exit criterion. Ask how the owner wants exact historical and compatibility values accounted for; do not decide by deleting examples, respelling addresses, encoding literals, weakening the dictionary or adding allow markers. This does not preclude further review of text outside the detector’s vocabulary.

## Tests and checks

- Frozen install, local PostgreSQL 16.16. On the restored preview `/`, `/templates` and `/pricing` returned 200. Browser title and main heading checked at `http://localhost:3000/`.
- English and link checks on each research group. `pnpm exec tsx --test tests/english-only.test.ts`: 4/4 on the translation batches, then 5/5 on `02dc4ac` after AR-93. `--write` only lowered counts.
- `faeebd7` / `82d8d21`: the new grouped-number test initially failed on `d06f539` plus its test. Then 15/15 wishes-book tests, 48 marker substitutions and 86,400 timestamp strings passed. 83/83 on the E.4, AR-87 and writer tests. `CI_WITHOUT_RESEARCH=1 bash scripts/ci/local.sh database` passed 16/16 in 21 s (23:24:31–23:24:52 UTC); I-22 34/34. The job includes the payment and view deduplication scripts and the RSVP concurrency suite. No provider requests. The optional Rust purge is outside this job.
- The disposable database and application copies were compared against `faeebd7` and `02dc4ac` respectively. All 1,318 checked paths in the application, component, library, script, test, contract, engine, migration and documentation directories and the four root inputs matched their corresponding revisions.

- `02dc4ac` / `f1f2062`: `CI_WITHOUT_RESEARCH=1 bash scripts/ci/local.sh app` passed all eight steps in 282 seconds. Typecheck passed, 1,525 tests passed on each clock, both manifest checks passed, production built with proxy and no warnings (101 static pages), storage refusal passed and the fixture sweep had zero counted leaks. Later edits changed docs and the baseline only. No separate lint task in the package scripts. Restarted `pnpm run dev` at its original defaults. `/`, `/templates` and `/pricing` each returned 200 again after the job. The current summaries at the start of the handoff and progress ledger replace the long historical headers; their original text remains in folded history in the same files.

- After the final count and handoff edits: 12/12 focused tests across commit identity, English-only and AR-48. The build guide link check reported 43 relative links and 4,253 cited paths with no unresolved references. `git diff --check` passed. The browser showed the template catalog heading and reported no page errors after restart.

## Blockers and next action

Q-O30 is the unresolved B.17 exit question. A new session can independently review `faeebd7` and `02dc4ac` while awaiting that decision. Neither the engine nor its integration scripts changed. Do not repeat the old product gates as missing or treat the old Rust step log as a release-candidate exit receipt. Retain the July research as history, not an offer or a replacement for the launch registry. The owner controls the designs, licenses and prices, real E.7 sign-up on staging, the launch settings and Phases C and D. Do not change the frozen archive or any mock.

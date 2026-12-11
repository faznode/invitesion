<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-11 — session 62: job `rust` passes whole, the content route keeps ids that are a host's own words, and five test files speak English
> WHAT: Worksheet of the sixty-second session. The four things the sixty-first session owed: job `rust` whole on the engine change of commit `1ffdafe` (PASS, twice); one call of the content route with an event and a question named `__proto__` and `constructor`, through both writers, now a check of the end-to-end script; three slices of step B.17 (five test files and two documents); and Phase E, where nothing is buildable without the owner and one recorded open proof is corrected.
> STATUS: DONE (handed off; what is left is in "Not done" below and in `docs/build/progress.md` §4)
> OWNER: Operator (the engineer session)
> DEPS: docs/build/progress.md, docs/build/audit-register.md (AR-89, AR-90), docs/build/phases.md (B.17, E.7), docs/build/engineer-handoff-prompt.md (§1, §8), docs/build/verification-register.md (§2)
> GREP: worklog, session 62, job rust whole, 1ffdafe, content route, __proto__, constructor, verify-content-api, AR-89, AR-90, B.17, English-only remainder, question tests, Phase E, E.7, home page weight, product-gates, git reset, reflog
> UPDATED: 2026-12-11

## Goal of the session
The owner's words: continue where the sixty-first session stopped and finish what is not done or not proven; translate
the next B.17 slice; call the content route with a `__proto__` id; run job `rust` whole on `1ffdafe`; build a Phase E
step. Update the handoff, the progress page and the related records, and keep every commit one GitHub marks Verified,
with a title and a description that are easy to understand.

## Start state
- 18:03 UTC. The same machine as the sixty-first session (up 1 hour 28 minutes), and **the platform had moved
  `develop` back**: `git reflog` shows `reset: moving to d11ed3e` at 17:53:15 UTC, 63 seconds after that session's last
  commit (`c37f277`, 17:52:12 UTC). `d11ed3e` is the platform's own commit ("Initial commit from v0", made at
  17:03:48 UTC); it differs from the restore commit `5b49cf5` in `.gitignore` alone, so it held nothing newer.
- The sixty-first session's four commits were still objects. With the working files clean,
  `git reset --hard c37f277` restored them: tree `06ca2716545c38b9f53f8c63995d793c5ab7e7ee`, the tree id in that
  session's last message. Then `bash scripts/dev/commit-identity.sh` and its `--check`: 4 commits ahead of GitHub's
  `8862b3d`, 0 that GitHub would not mark Verified.
- PostgreSQL was running on port 5433, the pinned toolchain and its warm target folder were in the work folder, and
  the preview's server was running. It was stopped by its process ids at 18:05:23 UTC for the jobs.

## Progress log
- [x] **Job `rust` whole on the engine change of `1ffdafe`: PASS, 23 of 23 steps, 193 s, 18:05:28 to 18:08:41 UTC.**
  `CI_COPY=$WORK/ci-rust CI_DB=invitesion_ci_rust bash scripts/ci/local.sh rust`, one command, the build warm. It ran
  on tree `06ca271` (commit `c37f277`); `git diff --stat 1ffdafe c37f277` names six record files and nothing else, so
  the engine, the migrations and the end-to-end scripts are those of `1ffdafe`. The engine's suite 174 of 174; the
  RSVP check 47 of 47, the content check 121 of 121, the creation check 62 of 62, each through both writers.
- [x] **B.17, first slice (commit `45b3e5e`, tree `a3311df`).** `tests/b027-questions.test.ts`,
  `tests/b027-questions-repair.test.ts` and `tests/b027-question-authoring.test.ts`: the questions, options, answers
  and ids each test makes up for itself are English. An ordered list of exact replacements, applied by a script kept
  in the work folder: 92 rule applications in 318 places; the ids were renamed as whole words, so a line the checker
  did not flag changed with the lines that name the same id. 104 of the 105 flagged lines are clear. The three files:
  29 of 29. Remainder 4,920 lines in 195 files.
- [x] **The content route, called with ids that are a host's own words (commit `ed488b8`, tree `ec553c9`).**
  `scripts/verify-content-api.ts` has one more scenario, run for each writer (the TypeScript writer, and the engine's
  `POST /v1/invitations/{invitation}/content` behind the editor's real save): one save sends two events and two
  questions with the ids `__proto__` and `constructor`; the check reads the stored row and the editor's reload and asks
  for the same four ids in the order sent. **Both writers store and load back all four.** The script: 123 of 123
  checks (121 before). Run first alone with the steps it needs
  (`CI_ONLY='migrate|toolchain|api binary|content end to end'`, 18:08:58 to 18:09:04 UTC; the job says PARTIAL of
  such a run). **Control:** with a wrong expected id the new check failed for both writers by name and the job
  answered FAIL (1); the file was put back byte for byte (the same SHA-256 before and after).
- [x] **Job `rust` whole again, on the changed script: PASS, 23 of 23 steps, 151 s, 18:09:50 to 18:12:21 UTC,** on
  tree `ec553c9` (commit `ed488b8`), the working files clean. The engine's suite 174 of 174; the content check 123 of
  123. The log holds the word FAILED three times in both runs: it is an order's status inside three passing checks.
- [x] **B.17, second slice (commit `b730a1c`, tree `5ac79e0`).** `tests/e036-answer-summary.test.ts` (the same
  made-up questions, in the same English words) and `tests/b034-host-analytics.test.ts` (the generator's guest names
  and three guest groups; the three English group names were chosen to sort in the order the test already expects).
  The two files: 18 of 18. Remainder 4,894 lines in 194 files.
- [x] **Job `app` whole on tree `5ac79e0` (commit `b730a1c`), the preview's server stopped:** PASS, 8 of 8 steps, 327 s, 18:12:44 to 18:18:11 UTC: the type check, the unit suite on the real clock and on the skewed one (1502 of 1502 each), both manifest checks, the production build with the proxy, free of warnings, the refused start without object storage, and the leak sweep (the five counted classes 0).
- [x] **B.17, a slice of documents (commit `b73a190`, tree `56964b7`), after job `app`.** `AGENT_WORKFLOW.md` and `docs/review/review-personas.md` are in English, line by line, with no rule and no check changed: the same seven steps, four review points and three principles on the first page, the same six personas and review output on the second. One thing is flagged and not changed: the personas page names Midtrans, Prisma and Redis in its examples, none of them in the stack today: the translation keeps them as written and says so in a note; bringing them up to date is Guardian's. The three test files that read the checker and the records: 16 of 16. Remainder 4,870 lines in 192 files.
- [x] **Phase E: nothing was built, and one recorded open proof is corrected.** What the record says is left of
  Phase E without the owner is step E.7's "the home page's weight (job `product-gates`)". Read in
  `scripts/ci/product-gates.sh`: every step that requests a page builds its address under `/i/…` (the functions
  `bytes`, `design`, `fold`, `contrast`, `gate`, `gallery`), and the budgets it holds them to are
  `PRODUCT_PAGE_BUDGETS` in `tools/template-harness/policy.ts`, which name the guest page's shell, family and total.
  No step requests `/`, and no budget names a site page. **So job `product-gates` can show that the guest pages'
  shared shell did not grow after the quick start's change; it cannot weigh the home page.** Weighing the home page
  needs a budget first, and a budget is the owner's or the architect's to set. The job was not run: its tools are
  not on this machine (`bash scripts/dev/bootstrap-sandbox.sh tools`), and whole it takes about 620 s, more than one
  background command lasts.
- [x] **A rendered browser on a guest page whose question is named `constructor`.** on the preview (fixture mode, the TypeScript writer), 18:18:53 to 18:19:58 UTC. A hand-made save through the signed-in route stored a question named `constructor` on the fixture's anniversary invitation (200; the editor makes a question's id itself and never makes this one). In the browser the guest page shows the question with an empty field, no function text anywhere on the page and no console error; after the guest answers "Fish" and confirms, the page answers `?rsvp=saved` with its thank-you notice, and a fresh load renders the field with the stored answer. One design was read. The host's guests page was read in the same browser afterwards (18:20:30 to 18:20:54 UTC, the question stored again for the reading and the form put back after it): the question's summary says "Answered 1 · Not answered 10", the one answer stands in that guest's row, and no function text is on the page. The registration form was put back afterwards; that guest's reply stays in the fixture database until the next dev start recreates it.
- [x] **The preview:** `pnpm run dev` was started again at 18:18 UTC; `/`, `/templates` and `/pricing` answer 200 (18:19 UTC).

## What the two B.17 slices changed, and what they left
Only values a test made up for itself: question labels, options, answers, ids, generated guest names, guest groups.
Where a test states a value and then looks for it, both changed together. No product file changed.

Left as they are, on purpose:
- `tests/b027-questions.test.ts`, line 154: a comment that quotes a label as a screen showed it at the time.
- `tests/b034-host-analytics.test.ts`, three lines: a host's message template with an older placeholder for the
  guest's name. The test proves the product still fills a template stored that way, so it stays as a host stored it.

Listed and not translated in this session:
- `tests/i22-wishes-book.test.ts`, `tests/b029-programme.test.ts`, `tests/b023-couple-profiles.test.ts`,
  `tests/b035-autosave.test.ts`, `tests/b033-roster-rules.test.ts`. The first holds text measured for line breaks
  and a PDF's layout, so a translated word changes the expected lines, and its wishes carry religious wording, which
  is not rewritten from memory (AGENTS.md, religious text); the second pins which contact values become links. Each
  needs its expectations worked out again, one file at a time.
- `tests/b022-claims.test.ts`: its flagged lines are the patterns that hold marketing claims to features. They guard
  on purpose and are not made-up data.

## Not done
- **(Done after all, in the progress log above.) A rendered browser on an invitation whose question is named `constructor`.** Before this session the guest page was only rendered to HTML
  in `tests/ar90-…`, every layout; no browser read it. Read in this session: the editor makes a question's id itself
  (`newQuestionId` in `lib/invitation/question-authoring.ts`) and has no field for one, so such an id arrives only
  through a hand-made save. The reading therefore starts with that save through the signed-in preview (the route
  takes it: this session's scenario), and only then opens the guest page.
- **B.17's remainder: 4,857 lines in 192 files** (documents are most of it). Of `docs/INDEX.md` 13 short lines are translated (commit `a1e17ea`, the session's last change; `node scripts/check-docs-links.mjs` on the changed page: 0 unresolved); 9 flagged lines are left, the long ones, and each has to be read whole first.
- **Phase E:** no step was built. E.3 (a) is on hold on the owner's word (ADR-O45). Of E.7: what a real sign-up
  proves needs staging (F.4), the flag's launch value is the owner's (C4, F.5), and the home page's weight needs a
  budget before any job can judge it (above). Job `product-gates` was not run.
- **The review's §5:** nothing was read in this session.
- **Nothing is pushed.** A human pushes (AGENTS.md, Git).

## Blocked
- E.3 (a): the owner's hold (ADR-O45) and the place of the five unstored facts (D-120, reading 5).
- A budget for site pages: the owner's or the architect's.

## Next
1. `git reflog | head` first: if `develop` was moved back again, `git reset --hard` to this session's last commit and
   compare the tree with the id in the session's last message.
2. B.17: `docs/INDEX.md`, then the five listed test files, one at a time, each with its expectations worked out again; then scripts that
   no job step reads; documents last.
3. (Done in this session: the rendered browser on a question named `constructor`.)
4. The review's §5, what is listed after its first item.
5. Job `rust` whole after an engine file, a migration or an end-to-end script changes (warm: about 150 to 190 s, one
   command); job `app` whole after a product file or copy changes.

<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-08 — Session 21: the two open jobs on the merged tree, and step M1
> WHAT: Worksheet of the eighth engineer session. Restores `develop` in a fresh sandbox at the owner's merge of the twentieth session, reads the brief and that session's three transcripts in full, runs the two jobs that session left open (`app` and `rust`) so that steps B.8 and B.18 can close, and builds step M1: the order stores the provider's request and its hosted page in columns of their own (migration 0032).
> STATUS: HANDED OFF after the second turn (its section is at the end of this file): AR-57 is fixed in code and proven by its test, with the look in a browser left; the rule for the settled transaction's id exists on both sides on shared vectors, and neither settlement writer stores the column yet; the machine was replaced during the turn. As the first turn left it: HANDED OFF after the first turn. Steps B.8 and B.18 are DONE (jobs `app` and `rust` PASS); step M1 is DONE on tree `731c5d5` (commit `29ee5fd`), with all three jobs passing in full on that tree. Nothing is in flight; the live state is `docs/build/progress.md` §2.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/engineer-handoff-prompt.md, docs/build/phases.md, docs/build/verification-register.md, docs/build/audit-register.md, docs/build/decisions.md, docs/systems/payment.md, docs/DATABASE_SCHEMA.md, AGENTS.md
> GREP: worklog, session 21, B.8, B.18, M1, M2, migration 0032, provider_request_id, provider_checkout_url, provider_transaction_id, job app, job rust, job database, Mayar, hosted page, case 3
> UPDATED: 2026-12-08

## Session goal
The owner's instruction: read the brief and the previous session's transcripts in full, verify where that session stopped, continue the unfinished work in the brief's order, and write progress into the repository the moment a task starts and the moment it ends. Everything stays in the repository, each thing in its place; no bundle and no artifact is made. A failed memory write is a platform fault, not a blocker. No push, no deploy, no live payment, nothing sent to Mayar. Fictional data only. English in everything written into the repository (ADR-O25).

## Start state (recorded before any change)
- Sandbox: a stock scaffold with no repository (handoff §8, **case 3**). `git init -b develop`, a fetch of `origin/develop`, `git checkout -f -B develop origin/develop`; the ten untracked scaffold leftovers the handoff names were removed, each only after it was confirmed untracked.
- `git rev-parse --abbrev-ref HEAD`: `develop`
- `git rev-parse HEAD`: `c53724f76ae25e952f1259be4cd5df700ec06e4d`, the owner's merge of the twentieth session.
- `git rev-parse 'HEAD^{tree}'`: `f9b77ac19736de0a07538f714f0b3169eb084650`
- `git status --short` after the leftovers were removed: nothing.
- **The remote holds session 20 in full.** Tree `f9b77ac` is the tree that session's last commit (`1c2f47c`) ended at, so no bundle was needed.
- Tooling: `CI=true pnpm install --frozen-lockfile` exit 0 on pnpm 10.34.3 (12 s); PostgreSQL 16 on `127.0.0.1:5433`; the Rust toolchain under the session's work folder. The machine booted at 15:19 UTC; the turn started on it at 15:19 UTC.

## What the brief and the transcripts say, checked against the tree
- The pasted brief is the handoff prompt as it stood in the twentieth session; `docs/build/progress.md` in the repository is the live state and wins, as the brief itself says. The two agree.
- Session 20's three turns, read in full: 15 dashboard files in English and AR-56 (first turn); step B.8 with the owner's answer to Q-O13, the currency by the visitor's country (second turn, on a machine that was replaced); the Mayar QRIS acquirer as code and the quote at the market rate (third turn). Its last report matches the merged tree. It left, in this order: jobs `app` and `rust` on the newest tree (they close B.8 and B.18), step M1, the sandbox steps that wait for the owner's Mayar account, then `edit/editor.tsx` with B.16 part 4.

## Progress log
- [x] 15:19 to 15:21 UTC: `develop` restored at `c53724f`; installs started in the background; the brief, the ledger, the rules, the newest worklog and the three transcripts read in full.
- [x] 15:22:09 UTC: job `app` started on one export of tree `f9b77ac`, with no server on port 3000 (the restore stops the preview's server).
- [x] 15:24 UTC: the task written into `docs/build/progress.md` §2 as in flight, before the first change of product code.
- [x] 15:25:13 UTC: M1's test first, red: `tests/m1-order-provider-columns.test.ts` and the cases of `tests/mayar-adapter.test.ts` that follow, 7 of 26 failing.
- [x] 15:25:40 UTC: **job `app` PASS on tree `f9b77ac`** (211 s, 7 of 7 steps, the unit suite 1165 of 1165 on both clocks, 101 static pages, a production build free of warnings). This is the first production build of step B.8's code, of the Mayar acquirer and of the quote.
- [x] 15:25:41 UTC: job `rust`, first half, started cold on the same export.
- [x] 15:26 UTC: the three columns in `lib/db/schema.ts`; migration `0032_order_provider_columns.sql` generated by drizzle-kit (three `ADD COLUMN` statements, nothing else); the order writer, the acquirer and the checkout page follow.
- [x] 15:26:51 UTC: `pnpm typecheck` exit 0. 15:26:53 UTC: the two test files, 26 of 26.
- [x] 15:27:26 UTC: commit `29ee5fd`, tree `731c5d5` (M1's code, its tests, the ledger's in-flight entry, the schema document).
- [x] 15:28:53 UTC: **job `database` PASS on one export of tree `731c5d5`** (55 s beside job `rust`, 15 of 15): migrate from empty, no drift, and the order writer's checks. It ran with its own copy and its own database, so it could run beside the engine's compile.
- [x] 15:29:55 UTC: `pnpm test` whole in the repository on the files of commit `29ee5fd`: 1171 of 1171.
- [x] 15:31 to 15:33 UTC: the preview's server started with `QRIS_ACQUIRER=mayar` and fictional settings; the fixture database took migration 0032; one waiting order was seeded with a stored request and page. Both hosted-page states of the checkout were read with `curl` and seen in a browser: "Open the payment page" from the stored address, and "The payment page is still being prepared" with "Try again", which was not pressed. Nothing was sent to Mayar. The look found AR-57.
- [x] 15:32:45 UTC: **job `rust`, first half, PASS on tree `f9b77ac`** (423 s cold, 6 of 6 steps, the engine's suite 153 of 153).
- [x] 15:33:40 UTC: **job `rust`, second half, PASS on tree `731c5d5`** (54 s, 18 steps ok, payment and receipts end to end through both writers among them). With it steps B.8 and B.18 are DONE, and AR-21 and AR-56 are closed.
- [x] 15:37:13 UTC: **job `app` PASS on tree `731c5d5`** (211 s, 7 of 7 steps, 1171 of 1171 on both clocks, 101 static pages, no server on port 3000).
- [x] 15:38 UTC: the preview's server started again with its default settings (the manual QRIS driver), and the records were closed (commit `710c8c2`).
- [x] 15:40:33 UTC: **job `rust`, first half, PASS on tree `731c5d5` too** (101 s warm, the engine's suite 153 of 153, beside the preview's server), so all three jobs pass in full on M1's tree. The read-ahead for AR-57 was written into the ledger: its wording is in the checkout's activation panel, not in the journey's module.

## Decisions taken as the engineer (D-109; each is one place to change)
- **Three columns, one additive migration:** `provider_request_id varchar(200)`, `provider_transaction_id varchar(200)`, `provider_checkout_url text`, each nullable with no default.
- **`provider_payment_id` is written as before.** No reader and no check changes meaning: the request's id is stored there too while the order waits, and the settlement overwrites it with the transaction's id, as it did. `provider_request_id` keeps the request's id for good.
- **A view of the checkout page asks Mayar nothing.** It shows the page the order stores. The look at Mayar ("is the request closed, does it hold another amount") stays on a submit, which is a deliberate press; the settlement writer's comparison of the amount stays the last gate.
- **When Mayar cannot be asked on a submit, the stored page is the one offered**, where the page offered nothing before.
- **A stored address is handed out only over https and only beside a stored request.**
- **`provider_transaction_id` is written by neither settlement writer yet.** The Next.js writer and the engine's write the same columns; a column one fills and the other leaves empty would make an order depend on which writer settled it. It waits for a step that changes both, shared vectors first; `tests/m1-order-provider-columns.test.ts` holds "both or neither".
- **Both rails store their request and page in the same two columns**; the card rail is closed by its launch switch, so only the checks that open it for themselves write them today.

## Files changed
- New: `lib/db/migrations/0032_order_provider_columns.sql` with its snapshot and journal entry (generated), `tests/m1-order-provider-columns.test.ts`, this worklog.
- Changed: `lib/db/schema.ts`, `lib/payment/types.ts`, `lib/payment/mayar-acquirer.ts`, `lib/payment/service.ts`, the checkout page, `tests/mayar-adapter.test.ts`.
- Documents: the ledger, `docs/DATABASE_SCHEMA.md`, `docs/systems/payment.md`, `docs/INDEX.md`; the closing records are listed when the turn ends.

## Blockers and notes
- **No bundle was made**, as the owner asked. The commits are local on `develop`; what carries the work is the working files as they stand when the turn ends.
- **Nothing was sent to Mayar.** The adapter is still proven on labelled fictional answers only.
- **A tooling note that saved minutes:** `scripts/ci/local.sh` reads `CI_COPY` and `CI_DB`, so a light job can run beside a heavy one: `CI_COPY=$WORK/ci-b CI_DB=invitesion_ci_b bash scripts/ci/local.sh database`. Do not run two jobs that build (job `app`, the first half of job `rust`) at once: the machine has 4 GB.
- **Found by looking, not by a test (AR-57):** with an acquirer that hosts its page, the activation panel beside the pay panel still says "Scan the QR", and "Nothing to do yet" beside the retry. No money is at risk; the manual driver's wording is right.
- **Not proven:** anything against Mayar; a submit that resumes a stored request, driven end to end.
- **A memory write was tried once, at 15:41 UTC, and failed with a platform error.** It left nothing in the repository. Everything a next session needs is in `docs/build/progress.md` and in the handoff.

## Next action (for the next session)
1. Read `docs/build/progress.md` §2: nothing is in flight, and "Left to do" is the order.
2. When the owner's Mayar account answers: the setup in the handoff, then the sandbox steps M3 to M7.
3. Buildable before that: AR-57 (the activation panel's wording on an acquirer that hosts its page), then the transaction's id through both settlement writers (shared vectors first), then M8's shared vectors.
4. Then `edit/editor.tsx` together with B.16 part 4.

---

# Second turn (2026-12-08, started 15:46 UTC)

## Goal
The owner's instruction: continue, finish what is open, and leave the Mayar sandbox parked until the account is verified. So the turn took the first turn's buildable list in its order: AR-57, then the transaction's id through both settlement writers.

## Start state, and the machine that was replaced
- 15:46 UTC: `.git` was the platform's snapshot (handoff §8, case 2) on the first turn's machine; the working files were the first turn's end. `develop` fetched at `c53724f`; the first turn returned as one commit with tree `3c8dd8f`, the tree the first turn reported. Nothing lost.
- **Between 15:51:40 and 15:52:00 UTC the machine was replaced (case 5).** One command failed with "Failed to create terminal"; the next ran on a machine one minute old. The working files were the turn's start again; `/vercel/share/work` was gone (PostgreSQL, the Rust toolchain, the session's index, the two commits `d3b5860` and `fa2d2b6`). What was written after the replacement stayed.
- Recovery, about two minutes: every lost file written again from the turn's own transcript; `develop` fetched again (the platform's `origin` is its own bundle on the new machine, so the project's remote is `upstream` there); PostgreSQL installed again (28 s); the Rust toolchain installed again (18 s).

## Progress log
- [x] 15:47:45 UTC: the first turn returned as one commit; its tree equals the first turn's last tree.
- [x] 15:48 UTC: the task written into `docs/build/progress.md` §2 before the first change of product code.
- [x] 15:48:49 UTC: AR-57's test first, red (its module was absent). 15:49:34 UTC: 8 of 8. `pnpm typecheck` exit 0 at 15:50:02 UTC.
- [x] 15:52:19 UTC: the transaction's id, its vectors and test first, red (the function was absent).
- [x] 15:52:27 UTC: the replaced machine noticed (the work folder was missing). 15:53 to 15:54 UTC: everything written again.
- [x] 15:54:18 UTC: 60 of 60 across the five test files the two changes touch. 15:54:56 UTC: `pnpm typecheck` exit 0.
- [x] 15:54:52 UTC: `cargo fmt --check` exit 0; the engine's vector test started cold.
- [x] 15:55:43 UTC: the running preview read as the fixture customer with one seeded waiting order: 200, and the panel in its closed state, which is right on the default settings.
- [x] 15:56:01 UTC: `pnpm test` whole, 1185 of 1185. 15:56:23 UTC: one test added that renders the panel itself in each state, 9 of 9 in its file. 15:57:32 UTC: `pnpm typecheck` exit 0 on the last files.
- The lines after this one are in `docs/build/progress.md` §5: the second whole run and how the engine's test ended.

## Decisions taken as the engineer (each is one place to change)
- **The panel is told which pay panel the page shows, not the acquirer's name.** `qrisChargeShown` reads the page's own three values, in the page's order of precedence, so the two cannot drift apart silently: the test reads that order from the page.
- **The retry keeps `paymentOpen` false** (there is nothing to pay on) and gets its own words, since "Nothing to do yet" beside a "Try again" button was the finding.
- **The words name no acquirer.** "The payment page" is true of any acquirer that hosts its page.
- **The transaction's id: an event that hands back the order's own request names no transaction.** A confirmation by hand passes the id the order stores; under a plain "store what the event names" rule that would put a request's id into the transaction's column. Ids are compared exactly, and an empty id is no id.
- **Rule and vectors first, writers later, both in one commit.** The engine's writer needs its query metadata regenerated against a migrated database and the end-to-end job to prove it; on a machine replaced mid-turn, with the engine compiling cold, that did not fit, and one writer alone would break "both or neither". So no writer changed.
- **The preview was not restarted with the Mayar acquirer selected.** After a replaced machine, with minutes left, a turn that ended early would have left the owner's preview on fictional Mayar settings. The look is left to do, named in the ledger.

## Files changed in the second turn
- New: `lib/payment/activation-wording.ts`, `tests/ar57-activation-wording.test.ts`, `tests/m4-settlement-transaction-id.test.ts`.
- Changed: `app/(customer)/dashboard/invitations/[id]/checkout/checkout-progress.tsx`, the checkout page beside it, `lib/payment/settlement-decision.ts`, `contracts/vectors/payment-settlement.json`, `services/api/src/payment/decision.rs`, `services/api/tests/payment_vectors.rs`.
- Documents: the ledger, `docs/build/verification-register.md`, `docs/build/audit-register.md` (AR-57), `docs/build/phases.md` (M3, M4), `docs/systems/payment.md`, the handoff, `docs/INDEX.md`, this worklog.

## Blockers and notes
- **Job `database` PASSED on this turn's files (27 s, 15 of 15, 15:58:56 UTC) and the engine's vector test passed cold (3 of 3, 15:58:13 UTC). Jobs `app` and `rust` did not run as jobs.** Run job `app` first next turn, then job `rust` in both halves.
- **A memory write was tried once more, at 15:58 UTC, and failed with the same platform error.** Nothing depends on it.
- **One waiting order was seeded into the preview's fixture database** (fictional; it goes when the preview's server restarts).
- **Nothing was sent to Mayar. No bundle was made.** The commits are local; the working files carry the work.

## Next action (for the next session)
1. `docs/build/progress.md` §2, "Left to do", is the order: job `app` on the tree first; the look at AR-57's two hosted-page states; both settlement writers storing the transaction's id in one commit (the six edits are listed there); M8's shared vectors; `edit/editor.tsx` with B.16 part 4.
2. The Mayar sandbox steps stay parked until the owner says the account is verified.

---

# Third turn (2026-12-08, started 16:10 UTC)

## Goal
The owner's instruction: continue where the second turn stopped and finish what the brief leaves open, with the handoff, the ledger and the related files current before the turn ends. Taken from `docs/build/progress.md` §2, "Left to do": the jobs on the newest tree, and item 3, both settlement writers storing the transaction's id in one commit.

## Start state
- `git rev-parse --abbrev-ref HEAD`: `master` (the platform's branch, two commits; checked out by design). `develop`: `0e2f9a504eb32344f980c33d4b11c3ffb631ec5c`, tree `98fdb102b7e05817856e73cd2c61cde798fbb7ba`. The remote's `develop`: `c53724f`, unchanged.
- The working files equalled `develop` (the session's index listed nothing). The machine was the second turn's, booted 15:50:30 UTC, 21 minutes old: PostgreSQL's data, the Rust toolchain and the session's index were all still under `/vercel/share/work`.

## Progress log
- 16:12:55 UTC. The pin first, red: 3 of 8 in `tests/m4-settlement-transaction-id.test.ts`. The case "neither writer stores the column" is replaced by three: both writers call the shared rule in the statement that pays the order; the two checks on a database read the column; the engine's query metadata describes the two changed statements.
- 16:13 UTC. Both writers in one change. Next.js: `applySettlement` asks `settledTransactionId(event.providerPaymentId, order.providerRequestId)` and stores the answer in the update that sets PAID, with the stored column as the fallback. The engine: the locked read of the order also reads `provider_request_id`; `pay` takes it, asks `settled_transaction_id` and binds the answer as `$4` in `provider_transaction_id = coalesce($4, provider_transaction_id)`.
- 16:13:47 UTC. The preview's server stopped, to give the jobs its memory (about 1 GB).
- 16:14:24 UTC. Query metadata regenerated in 28 s on a database migrated by drizzle-kit: two descriptions replaced, the OpenAPI document and the client types unchanged. `pnpm typecheck` and `cargo fmt --check` exit 0.
- 16:14:34 UTC. The pin green, 34 of 34 with M1's pin and the adapter's tests. Commit `ac26d79`, tree `ef38a73`, exported once.
- 16:15:29 UTC. Job `database` PASS on the export, 15 of 15. 16:17:44 UTC. Job `rust`, first half, 6 of 6 steps ok, the engine's suite 154 of 154.
- 16:17:06 UTC. **Job `app` FAILED on the export: 1188 of 1189.** An older pin, `tests/b039-payment-writer.test.ts`, reads the engine's statements in order by their literal text, and the line break put inside `from orders where reference = $1 for update` broke its match. Fixed by moving the break (commit `0abd4fa`, tree `7afafea`); the SQL and the metadata are unchanged.
- 16:18 to 16:23 UTC. **All three jobs PASS in full on one export of tree `7afafea`:** `app` (195 s: 7 of 7 steps, 1189 of 1189 on both clocks, 101 static pages, a build free of warnings), `rust`'s second half (120 s: 18 steps ok, `payment end to end` with the three new cases through each writer and 19 scenarios compared), `database` (24 s, 15 of 15), `rust`'s first half (97 s: 6 of 6 steps, the engine's suite 154 of 154).
- 16:22 UTC. AR-57 on the real page, first try: the preview's server with the Mayar acquirer selected showed "QRIS payment isn’t open yet" in both states. The fictional webhook token had 30 characters and the acquirer refuses one under 32: the page was right.
- 16:24:36 UTC. **AR-57 confirmed on the real page in both hosted-page states**, with a 40-character token and a stored request shaped as a UUID: the retry state and the stored-page state each say one thing in the activation panel and the pay panel; the old words appear in neither. Read over HTTP as the fixture host; nothing pressed; nothing sent to Mayar.
- 16:25 UTC. The preview's server started again with the default settings; `/`, `/templates` and `/pricing` answer 200.
- 16:26:40 UTC. `pnpm test` whole in the repository on the turn's last files: 1189 of 1189.
- **A fictional Mayar setting must still be a valid one:** the webhook token needs 32 characters or more and a stored request must be a UUID, or the page rightly shows the rail as not configured, or the retry. The first try of AR-57's check lost two minutes to a 30-character token.

## Decisions taken as the engineer (each is one place to change)
- **The column is written in the statement that pays the order, not in a statement of its own.** The order moves to PAID and gets its transaction in one update, under the condition `status = 'PENDING'`, so a paid order without the column means "the event named no transaction", never "a second statement did not run".
- **An event on an order that is already final does not touch the column.** The decision ends before the paying statement, as before. A later event that names another transaction is kept as an event row and changes nothing on the order.
- **The engine's statement keeps the literal text an older pin reads.** The pin was not loosened: where the line breaks is free, the text it reads is not.

## Files changed in the third turn
- Changed: `lib/payment/service.ts`, `lib/payment/settlement-decision.ts` (a comment), `services/api/src/payment/http.rs`, `services/api/src/payment/decision.rs` (a comment), two files replaced under `services/api/.sqlx/`, `scripts/verify-payment.ts`, `scripts/verify-payment-api.ts`, `tests/m4-settlement-transaction-id.test.ts`.
- Documents: the ledger, `docs/build/verification-register.md`, `docs/build/phases.md` (M4), `docs/systems/payment.md`, `docs/DATABASE_SCHEMA.md`, the handoff, this worklog.

## Blockers and notes
- **Run `pnpm test` whole in the repository before a job, when a change touches text an older pin may read.** This turn skipped it to save 90 seconds and paid 131 seconds of a failed job. The job is the stronger proof; the suite is the cheaper warning.
- **Two jobs ran beside each other without trouble this turn** (job `app` in its typecheck and unit suite beside the engine's compile; 4 GB, the preview's server stopped): `CI_COPY`, `CI_DB` and `CI_OUT` give each its own copy, database and output. A production build beside a compile was not tried on purpose.
- **Nothing was sent to Mayar. No bundle was made.** The commits are local; the working files carry the work.

## Next action (for the next session)
1. `docs/build/progress.md` §2, "Left to do", is the order.
2. The Mayar sandbox steps stay parked until the owner says the account is verified.

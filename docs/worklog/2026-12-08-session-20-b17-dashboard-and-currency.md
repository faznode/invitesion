<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-08 — Session 20: the dashboard's last files in English, and the checkout's currency
> WHAT: Worksheet of the seventh engineer session. Restores `develop` in a fresh sandbox at the nineteenth session's last commit, reads the brief and that session's three transcripts in full, proves the production build that session left open, translates 15 of the 16 dashboard files it had put back, each with its test, and finds and closes AR-56 (the checkout action charged in USD for every visitor).
> STATUS: HANDED OFF after the second turn. Step B.8 is built and unit-proven on tree `413124d` (commit `29f5df7`); job `database` passes on it; jobs `rust` and `app` did not run, because the machine was replaced during the turn. As the first turn left it: HANDED OFF after the first turn. Step B.17, surface 1, is done except two files, on tree `320d1f7` (commit `6f7e7b2`). The next work is step B.8. The live state is `docs/build/progress.md` §2.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/engineer-handoff-prompt.md, docs/build/phases.md, docs/build/verification-register.md, docs/build/audit-register.md, docs/build/decisions.md, AGENTS.md
> GREP: worklog, session 20, B.17, english only, dashboard, keep-english-branch, translate-lines, AR-56, currency, currencyForLocale, checkout action, USD, IDR, B.8, case 3
> UPDATED: 2026-12-08

## Session goal
The owner's instruction: read the brief and the previous session's transcripts in full, verify where that session stopped, continue the unfinished work in the brief's order, and write progress into the repository the moment a task starts and the moment it ends. Everything stays in the repository, each thing in its place; no bundle and no artifact is made for the owner. A failed memory write is a platform fault, not a blocker. No push, no deploy, no live payment. Fictional data only. English in everything written into the repository (ADR-O25).

## Start state (recorded before any change)
- Sandbox: a stock scaffold with no repository (handoff §8, **case 3**). `git init -b develop`, a fetch of `origin/develop`, `git checkout -f -B develop origin/develop`; the ten untracked scaffold leftovers the handoff names were removed, each only after it was confirmed untracked.
- `git rev-parse --abbrev-ref HEAD`: `develop`
- `git rev-parse HEAD`: `d9c30a3c014a1f80754910c5f3f8e8838a675a67`
- `git rev-parse 'HEAD^{tree}'`: `ae8e803d3db36d8a3246cd6934be576ac638c439`
- `git status --short` after the leftovers were removed: nothing.
- **The remote holds session 19 in full.** `origin/develop` is `d9c30a3`, that session's own last commit, so no bundle was needed.
- Tooling: `CI=true pnpm install --frozen-lockfile` exit 0 on pnpm 10.34.3 (12 s); PostgreSQL 16 on `127.0.0.1:5433`; the Rust toolchain under the session's work folder. The machine booted at 13:21 UTC; the turn started on it at 13:21 UTC.

## What the brief and the transcripts say, checked against the tree
- The pasted brief is the handoff prompt as it stood before session 19; `docs/build/progress.md` in the repository is newer and wins, as the brief itself says.
- Session 19's three turns, read in full: B.15's clean-up and B.16 part 1 (first turn); the English-only rule ADR-O25 with its check, B.16 parts 2 and 3 and the roster in English (second turn); 40 of the dashboard's 61 files in English and three tools (third turn). Its last report matches the merged tree. It left three things open, in this order: job `app` on the translated tree, the 16 dashboard files it had put back, and `edit/editor.tsx` with B.16 part 4.

## Progress log
- [x] 13:22 UTC: `develop` restored at `d9c30a3`; installs started in the background.
- [x] 13:23 UTC: jobs `app` and `database` started on one export of tree `ae8e803`, with no server on port 3000 (the restore stops the preview's server).
- [x] 13:24 UTC: the task written into `docs/build/progress.md` §2 as in flight, before the first change of product code was committed.
- [x] 13:24 to 13:26 UTC: the seven files that still showed another language on screen, 79 lines with `scripts/dev/translate-lines.mjs`; their five tests failed on five quotes, then passed 54 of 54 after ten quotes followed. `pnpm typecheck` exit 0.
- [x] 13:27:55 UTC: **job `app` PASS on tree `ae8e803`** (7 of 7 steps, 1121 of 1121 on both clocks, 101 static pages). 13:28:26 UTC: job `database` PASS (15 of 15).
- [x] 13:28:36 UTC: `pnpm test` 1121 of 1121. Commit `629cbb1`, tree `765c9bf`.
- [x] 13:29 UTC: job `rust`, first half, started cold on the export of tree `ae8e803` (PASS at 13:35:11 UTC, 370 s, the engine's suite 153 of 153).
- [x] 13:28 to 13:31 UTC: `scripts/dev/keep-english-branch.mjs` on the nine files that held two languages. Reading its result: on the checkout page it had collapsed the choice that names the currency. **The checkout page was put back whole.** The other eight: the error page rewritten as one English copy, the quotes of five tests and six quotes of the help article followed.
- [x] 13:33:23 UTC: `pnpm test` 1121 of 1121. Commit `54ec31f`, tree `bdcb8eb`.
- [x] 13:33 UTC: **AR-56 found.** A read-only look at every caller of `currencyForLocale` showed the checkout action already read a fixed code on `develop` (since commit `6445b27`), and the theme list did after this session's run.
- [x] 13:34:14 UTC: the test first, red: `tests/b17-currency-follows-locale.test.ts`, 3 of 4 failing. Then the two lines put back and the tool's guard. 4 of 4; `pnpm typecheck` exit 0. Commit `6f7e7b2`, tree `320d1f7`.
- [x] 13:35 UTC: jobs `app`, `database` and `rust` (second half) started on one export of tree `320d1f7`.
- [x] 13:36 to 13:44 UTC: records, written while the jobs ran (commit `1cb5b14`), then closed with their results.
- [x] 13:38:41 UTC: **job `app` PASS on tree `320d1f7`** (202 s, 7 of 7 steps, 1125 of 1125 on both clocks, 101 static pages). 13:38:59 UTC: job `database` PASS (15 of 15). 13:40:26 UTC: job `rust`, second half, PASS (18 steps ok, payment end to end among them).
- [x] 13:39 UTC: the preview's server started again with `pnpm run dev`; it answers 200 on the six addresses.
- [x] 13:40 to 13:41 UTC: five translated pages read in a browser as the fixture host; none showed a word of the other language. The editor's panels were not seen.
- [x] 13:44:32 UTC: `pnpm test` whole in the repository on the turn's last files: 1125 of 1125.

## Decisions taken as the engineer (each is one place to change)
- **The checkout page is not translated in this session.** It waits for step B.8: translating it around a currency that follows the language would have to be done again once the currency no longer does.
- **AR-56 was closed by putting the rule back as it was written, not by deciding the currency.** Since D-106 the automatic language is English, so a visitor who never chose a language is quoted and charged in USD. That is step B.8 (Q-O13; the default the handoff names: rupiah for everyone), and it is now the first of the next steps.
- **One vocabulary for an answer on the dashboard's home and on the chooser, the roster's:** Confirmed, Maybe, No reply yet, Declined. The two pages had two different English sets.
- **The dashboard's error page is one English copy** and no longer follows the document's language; `tests/w21-error-boundaries.test.ts` pins that no second language stands beside it.
- **The tool leaves a choice between the two locale codes as written.** It still keeps the English half of a format tag for a date, which stands beside English words.

## Files changed
- Translated by hand: the two history files, the cards page, and the editor's card-export, language, share and appearance panels under `app/(customer)/dashboard/invitations/[id]/`; two comments of `lib/invitation/version-history.ts`.
- English half kept: `app/(customer)/dashboard/page.tsx`, the two list pages, the three workspace files, `app/(customer)/dashboard/templates/page.tsx`; `app/(customer)/dashboard/error.tsx` rewritten.
- AR-56: `app/(customer)/dashboard/invitations/[id]/checkout/actions.ts` (one line back), `app/(customer)/dashboard/templates/page.tsx` (two lines back), `scripts/dev/keep-english-branch.mjs` (`isLocaleCodeChoice`), `tests/b17-currency-follows-locale.test.ts` (new, 4 tests).
- Tests that follow their screens: `g018-guest-language`, `g035-invite-share`, `g041-theme-choices`, `g046-version-history`, `g055-print-card`, `b027-overview-counts`, `b14-first-run-readiness`, `w15-create-cta`, `w21-error-boundaries`, `g052-workspaces`; `lib/help/articles.ts` (six quotes).
- `scripts/english-only-baseline.json`: 6,885 lines in 353 files (7,110 in 369 at the start).
- Documents: the ledger, the verification register, the audit register (AR-56), the build order (B.17's and B.8's rows), the handoff prompt, the index, this worklog.

## Blockers and notes
- **No bundle was made**, as the owner asked. The commits are local on `develop`; what carries the work is the working files as they stand when the turn ends.
- **Not translated:** the checkout page and `edit/editor.tsx`; two lines of the workspace actions (a route's address and one fallback name).
- **Not driven:** no payment was taken through the checkout action in a browser; AR-56 is read in the code and pinned by tests. Read only, at 13:42 UTC: the checkout page of the fixture's draft quotes "$19.00" and names the card rail for a visitor with no language choice, which is step B.8's subject.
- **The commit AR-56 names is verified:** `git log -S` on the fixed code shows commit `6445b27` adding it to the checkout action and commit `6f7e7b2` removing it; in the theme list, commit `54ec31f` of this session added it and `6f7e7b2` removed it one minute later.
- **A memory write was tried once, at 13:43 UTC, and failed with a platform error.** It left nothing in the repository. Everything a next session needs is in `docs/build/progress.md` and in the handoff.

## Next action (for the next session)
1. Read `docs/build/progress.md` §2: it says what of this turn is finished and what is left.
2. **Step B.8**, with the default "rupiah for everyone": its row in `docs/build/phases.md` names its two files and its test.
3. Then the checkout page, then `edit/editor.tsx` together with B.16 part 4.
4. Read the diff of every run of `scripts/dev/keep-english-branch.mjs` for anything that is not a word.

## Second turn (2026-12-08, from 14:03 UTC): step B.8 with the owner's answer
The owner answered Q-O13 at the start of the turn (ADR-O26): the currency follows the country of the visitor's IP address. Indonesia is shown IDR and pays by QRIS through Mayar; every other country is shown USD, and card payment is added later. Every current design and price is a mock.

- [x] 14:03 UTC: the sandbox was the platform's snapshot (handoff §8, case 2) on a machine booted 14:02 UTC. The working files gave tree `e3e575f`, the first turn's end. `develop` restored on `d9c30a3` with the first turn as one commit.
- [x] 14:04 to 14:06 UTC: the brief's B.8, AR-21, AR-56 and every reader of the currency read against the tree.
- [x] 14:06 UTC: the task written into `docs/build/progress.md` §2 as in flight, before the first change of product code.
- [x] 14:07:42 UTC: the test first, red: `tests/b8-currency-follows-country.test.ts`, 4 of 9 failing.
- [x] **14:07:42 to 14:08:38 UTC: the machine was replaced (handoff §8, case 5).** Two edits answered with an error. The ledger entry, three new files and three edits were gone; the work folder with PostgreSQL, the Rust toolchain and the logs was gone. Everything lost was written again from the turn's own record by 14:10:55 UTC, and `develop` was restored again (commit `dcd3393`, tree `e3e575f`).
- [x] 14:08 to 14:10 UTC: the readers (the checkout action, the checkout page, the theme list), the public site's price call sites with one checked script (twenty files, every replacement counted), the launch switch, the checkout page in English with `keep-english-branch.mjs` (37 choices; its diff read: words only).
- [x] 14:11:10 UTC: B.8's test with six neighbours, 91 of 91. 14:11:33 UTC: `pnpm typecheck` exit 0.
- [x] 14:12 to 14:13 UTC: both views read from the preview's server with a country header: prices on four public pages and the theme list, and the checkout page of the fixture's draft.
- [x] 14:13:20 UTC: `pnpm test` 1128 of 1131: three pins had to follow (the English-only remainder, two quoted labels of the help article, the flag inventory). 14:15:19 UTC: **1131 of 1131**.
- [x] 14:15:20 UTC: commit `29f5df7`, tree `413124d`, 39 paths.
- [x] Records: ADR-O26, D-107, Q-O13, AR-21, AR-56, the build order, the verification register, the ledger, the handoff, this worklog.
- [x] 14:18:00 UTC: PostgreSQL installed again (37 s). 14:18:26 UTC: `pnpm test` with the records written, 1131 of 1131. 14:18:37 UTC: **job `database` PASS, 15 of 15**, `verify-checkout-key` among them.
- [ ] **Jobs `rust` and `app`: not run.** The Rust toolchain went with the machine, and the production build was not started on a machine that had just been replaced.

### Decisions taken as the engineer in the second turn (D-107)
- A visitor whose country is not known is quoted in IDR, the home market's currency and the one whose rail is open.
- USD comes from the price table, not from an exchange rate.
- While the card rail is closed, a visitor outside Indonesia is quoted in USD and cannot pay yet; QRIS in rupiah is not offered instead.
- The country is trusted only from the header the hosting edge sets; a production build on a host that sets none ignores a header a client sends.
- Static page descriptions quote the home currency.

### Next action after the second turn
1. Install the Rust toolchain again and run jobs `rust` and `app` on the newest tree; then set B.8 to DONE.
2. `edit/editor.tsx` together with B.16 part 4.
3. `docs/build/progress.md` §2 has the rest.

## Third turn (14:35 to 14:50 UTC): the Mayar QRIS acquirer as code, and the price in the other currency as a quote

### The owner's instruction
The Mayar account is fully usable in about two days: build the payment adapter now from Mayar's documentation. The price of a design is not raised; a visitor quoted in the other currency sees the price converted at the current market rate, in both directions (the example: USD 30 is about IDR 500,000). The card adapter for international payment comes later; this turn is Mayar for QRIS. Update the handoff, the progress page and the related files before the turn ends. Recorded as ADR-O27; the engineer's readings are D-108.

### Start state
`.git` intact: `master` (the platform's branch) checked out, `develop` at `d2f9f66` (tree `b815060`). The machine is the second turn's (booted 14:07 UTC). PostgreSQL's data folder is kept; the Rust toolchain is not installed. The preview's server answers.

### What was built (commit `9b72bd5`, tree `26bc086`, 18 paths)
- **`lib/payment/mayar-client.ts`:** Mayar's Headless API V2 over `fetch`: create a payment request restricted to QRIS, read it, read a transaction, close a request. A failure is one of four kinds by what the caller may do next (refused, not found, unavailable, outcome unknown). An id is written into an address only when it has the shape of an id.
- **`lib/payment/mayar-acquirer.ts`:** the acquirer behind `QrisAcquirer`. One payment request per order; the hosted page's address; a stored request is read back and never opened twice; a caller that stores nothing never opens one. A notification needs the token of the webhook's address and is only a hint: the settlement event is built from Mayar's answer to the server's key, with the order's reference read from Mayar's own record. `checkPaymentRequest` and `closePaymentRequest` exist for the sweep and the administrator's check; nothing calls them yet.
- **Wiring:** `QRIS_ACQUIRER=mayar` in `lib/payment/registry.ts` (three variables, each named when missing); the webhook route hands the address's token to the adapter and answers 500 when Mayar cannot be asked; `createOrder` hands a resumed order's stored charge to the provider; the checkout page shows the hosted page's button, or a retry while the page is not known.
- **`lib/fx/quote.ts`, `lib/fx/rate-source.ts`, `lib/pricing.ts`, `lib/pricing-server.ts`:** one price list in rupiah; the US dollar figure is its quote at a rate read hourly from a public source, with a pinned figure until one is read.

### Checks
`pnpm typecheck` exit 0 (14:43:33 UTC). The two new tests 34 of 34 (14:43:19 UTC), written with the code and green on their first run, so not red first. The whole suite first failed 2 of 1165 on two pins this turn's changes moved with reason; both follow. The whole suite on the turn's last files: 1165 of 1165 (14:47:30 to 14:48:47 UTC). Job `database` PASS on one export of the working files (15 of 15, 14:48:31 UTC), the checks that create orders among them. Two changes to the acquirer, each put back at once, make its tests fail (the token gate; an unpaid transaction counted as paid). Both price views read from the preview's server (`verification-register.md` §2). **Jobs `app` and `rust` did not run. Nothing was sent to Mayar.**

### What went wrong
- The turn's first note said `.git` was the platform's snapshot (case 2). It was read off the checked-out branch alone; `develop` was there all along. Corrected in `progress.md` §2. The message of commit `9b72bd5` repeats the mistake in one sentence and is left as written: history is not rewritten.
- A first filter for prices matched the framework's own markers; the second one read the figures.

### Next action after the third turn
1. Jobs `app` and `rust` on one export of the newest tree (`database` passed; the two close B.8 and are this turn's first production build).
2. Step M1 (the migration the acquirer waits for).
3. When the owner's Mayar account answers: the setup and the ten open points in `docs/systems/payment.md`, then the sandbox steps M3 to M7.
4. `docs/build/progress.md` §2 has the rest.

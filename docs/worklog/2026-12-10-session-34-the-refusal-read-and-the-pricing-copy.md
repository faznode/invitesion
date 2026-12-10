<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-10 — Session 34: the refusal read in a browser, the owed jobs, and the pricing copy
> WHAT: Worksheet of the twenty-first engineer session. Reads the refusal of an event's end in a rendered browser, runs the jobs the thirty-third session left open, teaches the English-only check 49 words and translates the one text they found on a screen, rewrites the pricing page's plan texts in the voice of ADR-O34, and records that most of `app/marketing-copy.ts` reaches no screen (AR-70).
> STATUS: HANDED OFF after the first turn. Step B.17 stays open. The live state is `docs/build/progress.md` §2; its "Left to do" is where the next session starts.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/phases.md, docs/build/verification-register.md, docs/build/engineer-handoff-prompt.md, docs/build/audit-register.md, AGENTS.md
> GREP: worklog, session 34, AR-68, AR-70, AR-71, AR-72, card rail, payment claim, co-hosts, team access, schedule refusal, rendered browser, English only, word list, marketing copy, pricing page, plan sheets, ADR-O34, B.17
> UPDATED: 2026-12-10

## Session goal
The owner's instruction: read the brief and the last agent's logs in full, verify what is done, pick up where the last agent stopped, and keep `progress.md`, the handoff and the related records current. No bundle and no artifact: everything lives in the repository.

## Start state (07:09 UTC, machine booted 07:07 UTC)
- Handoff §8, case 3: a stock scaffold with no repository. `git init`, the remote added, `develop` fetched and checked out over the scaffold; ten untracked scaffold leftovers removed.
- `git rev-parse --abbrev-ref HEAD`: `develop`. `git rev-parse HEAD 'HEAD^{tree}'`: `ccf78516332381f5ef1bd167441ddd332b220cf0`, `8f1efcd95e9963175c404de4aa711dd6bf3bea24`. `git status --short`: empty.
- `origin/develop` is the owner's merge of the thirty-third session. Its tree `8f1efcd` is the tree that session's third turn ended at (its last commit `e4e4f6f`), so nothing of that session is missing.
- `develop` is checked out directly; this repository has no platform branch, so a step is committed with `git commit` and the project's author.
- Tooling installed again: the dependencies (13 s), PostgreSQL 16 on port 5433, Rust 1.100.1 (minimal profile, rustfmt, clippy), Chrome 160 with its system libraries.

## Progress log
- [x] Read `progress.md` §5 first. Its newest line named what the last turn left open: job `app` on the last code, job `database`, the refusal in a rendered browser; and the second half of job `rust` had not run whole after one check was corrected.
- [x] **Job `rust` in both halves and job `database`, chained in one background command on one export of the merged tree**, started in the second minute.
- [x] **The refusal of an event that ends before it starts, read in a rendered browser** (AR-68): the note on the event's card, the status line after Save, and the save that follows the correction.
- [x] **The English-only check knows 49 more words.** One text a visitor reads was found: the creation wizard's hint beside a second name that may stay empty. It is English.
- [x] **The pricing page's plan texts are in the voice of ADR-O34**: five texts of `app/marketing-copy.ts`.
- [x] **Found by reading the readers (AR-70, open):** one component reads `app/marketing-copy.ts`, and it reads eight keys. The rest of the file reaches no screen. Two of the unread texts named an excluded occasion; they name an active one now.
- [x] **Found by reading the pricing page's own words, and closed (AR-71):** the homepage and the pricing page promised a card through Stripe while the card rail is closed. Both read one sentence now, `howYouPay` in `lib/marketing/payment-claim.ts`, which follows the rail; `tests/ar71-card-claim-follows-the-rail.test.ts` holds it.
- [x] **Found beside it, and closed (AR-72):** the homepage's answer for organisers promised co-hosts while team access is a limited trial by default. It follows `claimStatus(['teamAccess'])` now; `tests/ar72-co-host-claim-follows-team-access.test.ts` holds it. The homepage's other six answers hold as written.
- [x] Job `app` on the turn's code: `docs/build/progress.md` §5.
- [ ] Not done: the voice of the hand-written marketing copy in the marketing registry and in the pages' own texts; AR-70; the rest of the remainder; E.1 to E.3.

## What the browser showed
Signed in as the fixture host, invitation 2 (a birthday), section "Party details", "Add event", a start on 6 March 2027 at 16:00 and an end at 14:00:
- On the event's card, in red: "The end time is not after the start time, so this schedule is not saved. Change one of the two."
- After Save, in the top bar and beside the Save button: "Not saved yet: an event has to end after it starts. Check its end time."
- With the end moved to 18:00 and Save pressed again, the note is gone and both bars read "Saved at 07:15".

The two times were put in through each input's own value setter with an `input` event, because the browser tool's `fill` left both pickers empty. The pickers themselves were not operated; the Save button was pressed as a user presses it.

Seen and not changed: the note renders one row below the two time fields, under the Maps link, and the end field itself is not marked invalid. The picker's `note` and `invalid` serve an empty field only (`app/(customer)/dashboard/invitations/[id]/edit/editor-datetime.tsx`), so tying the note to the field is a change of the picker and of two pins in `tests/b15-editor-pickers.test.ts`.

## What the reading found that no list held (AR-70)
The last four lists named `app/marketing-copy.ts` as hand-written copy owed the voice of ADR-O34. Its readers say otherwise: `components/site/pricing/plan-sheets.tsx` is the only component that imports it, and it reads the draft plan's body and list and each tier's description, list and price. The hero slides, the features, the guest points, the roadmap, the call to action, the footer and the phone mock are read by `tests/b022-claims.test.ts` and `tests/p0-trust-fixes.test.ts` and by no page since the redesign. The voice is owed where a page reads its words: `app/marketing-registry.ts` and the texts written in the pages themselves.

## Files changed
- `app/marketing-copy.ts`, `app/create/[slug]/trial-wizard.tsx`.
- `lib/marketing/payment-claim.ts` (new), `components/site/home/sections.tsx`, `components/site/pricing/plan-sheets.tsx`, `tests/ar71-card-claim-follows-the-rail.test.ts` (new), `tests/ar72-co-host-claim-follows-team-access.test.ts` (new).
- `scripts/check-english-only.mjs`, `scripts/english-only-baseline.json`.
- Documents: `docs/build/progress.md`, `docs/build/audit-register.md`, `docs/build/phases.md`, `docs/build/verification-register.md`, `docs/build/engineer-handoff-prompt.md`, `docs/systems/payment.md`, `docs/INDEX.md`, this file.

## Checks run
`docs/build/verification-register.md` §2 has each check with its tree and result, and `docs/build/progress.md` §5 has the minute.

## Notes
- The memory note failed to save again, with the platform's error. Nothing of it is in the project.
- The preview's server was stopped for the restore, started for the browser at 07:11 UTC, stopped for job `app` at 07:18 UTC and answers again since 07:31:54 UTC.
- Job `app` ran whole twice: on tree `9511c52` (315 s) and on tree `02b7070`, the turn's last code (295 s); both pass, 8 of 8 steps. A first run on tree `d2de624` was stopped by hand after two steps.

## Next action
`docs/build/progress.md` §2, "Left to do".

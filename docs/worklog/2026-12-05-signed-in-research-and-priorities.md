<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-05 — signed-in competitor research with the owner's test accounts; comparison matrix and navigation map (seventh session)
> WHAT: What the seventh session did, in order: restored the checkout, verified REA on the own fixture, signed in to nine competitor accounts, recorded an incident on one of them, wrote the sanitized evidence, the comparison matrix and the navigation map, and fixed two defects of the plan.
> STATUS: HANDED OFF. Research coverage is thin (one workspace walked past its first screen). Several items of the owner's brief are NOT done: see "Not done".
> OWNER: Architect (v0 agent session)
> DEPS: ../build/competitor-workflows.md, ../build/comparison-matrix.md, ../build/navigation-map.md, ../build/phases.md, ../build/evidence/account-flows-2026-12-05.json, ../../tools/research/account-flow.mjs
> GREP: worklog, seventh session, signed-in, test accounts, REA, incident, affiliate, comparison matrix, navigation map, local.sh, F.9, F.11

## Start state
- Workspace root `/vercel/share/v0-project` held the stock scaffold and no repository (case 3 of the handoff's section 8). The scaffold's files were copied to `/tmp/scaffold-backup` and its leftovers moved aside, not deleted.
- Restored `develop` at `3dd47a690d1d5395c49d317b719651ff1d4f9962`, tree `1c892a2df5ea51ace7e88dae0e86c3247856f91b`, equal to `origin/develop`; `git status --short` empty.
- `CI=true pnpm install --frozen-lockfile`: exit 0 on pnpm 10.34.3, Node 24.16.0. Preview at `http://127.0.0.1:3000`: `/`, `/templates`, `/pricing`, `/rsvp` answered 200.

## What ran
- `bash scripts/dev/bootstrap-sandbox.sh tools`: Node 24.22.2, REA 6.8.0, Lighthouse 12.8.2, Chrome for Testing 159.0.8154.6.
- New tool `tools/research/account-flow.mjs` with the plan `tools/research/account-plan.json`. Own fixture first (flow A-INV-00): four screens, `rea inspect-web-page` exit 0 on each, `rea inspect-web-network-capture` exit 0 on 156 records. Run again after the tool was edited: the same result.
- Nine competitor accounts, one sign-in each, 15:40:37 to 15:41:39 UTC, the preview stopped meanwhile. Five sign-ins accepted (Indoinvite, Katsudoto, Viding, Wevitation, Joy); four stopped by the vendor (SatuMomen, RSVPify and Greenvelope at a 403 page before any form; Zola at submit). Details: `competitor-workflows.md` §10.

## Incident
On Indoinvite the walk followed a sidebar link labelled as joining the affiliate programme. The owner's test account was most likely enrolled by that visit; it is not confirmed and was not undone. Full account, and what changed in the tool: `competitor-workflows.md` §10.3. A second run that would have pressed navigation controls on two other platforms was prepared and **not** launched; its code was removed.

## Corrections made along the way
- The first evidence export still held a marketing heading and page-body button wording from a competitor's public pages. It was rewritten before anything was committed: public pages keep paths, statuses, field names, requests and counts only.
- A check of this session printed an empty section because the script had crashed, not because the result was clean; it was run again correctly before its result was used.

## Changes to the plan
- `phases.md`, `production-runbook.md`, `reference/13-appendix.md`: every example that passed several jobs to `scripts/ci/local.sh` now runs one job per call (the script reads its first argument only).
- `phases.md` and `production-runbook.md`: the live Mayar payment (F.9) follows the deployment (F.11). Order: F.10 → F.11 → F.9 → F.12. The split of F.11's smoke list around the payment is this session's wording: the owner should confirm it.
- No step was added. B.11 stays the first implementation step.

## Not done
- The per-action table (destination, role, data source, backend operation, states) and its acceptance walks.
- Updates to `design-system.md` and `contracts.md`; `audit-register.md`, `decisions.md`, `open-questions.md` and `verification-register.md` were not read or edited.
- Owning build steps for the three proposals (P-1 to P-3 in `comparison-matrix.md` §4).
- Any competitor screen behind a first-run form; Joy's landing; everything on the four stopped platforms.
- Jobs `app`, `database`, `rust`: not run in this session. Product code is unchanged.
- The previous sessions' log (596 KB) was not read line by line: the owner's messages, each final report and the passages on recovery and tooling were read; the rest was searched.

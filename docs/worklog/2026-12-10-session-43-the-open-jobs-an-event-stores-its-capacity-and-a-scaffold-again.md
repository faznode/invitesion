<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-10 — Session 43: the open jobs run, an event stores its capacity, and the sandbox comes back as a scaffold
> WHAT: Worksheet of the forty-third session. Jobs `rust` and `database` on the forty-second session's merged tree; step E.4's slice 2 (the capacity an event stores, in the strict schema and in both lenient reads, D-132); AR-78 found and closed; one unresolved citation corrected. The sandbox was replaced in the middle of job `app` and came back with no repository; this page says how the work was replayed and proven identical.
> STATUS: HANDED OFF. `develop` is local on GitHub's `8304b5e` (tree `9ee1f25`): the code commit `e45ac1c` (tree `81c79b6`) and the records commit. Nothing is pushed. Job `app` did not end on the new code; AR-76 is not read on a production build.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/decisions.md, docs/build/phases.md, docs/build/audit-register.md, docs/build/verification-register.md, docs/build/engineer-handoff-prompt.md, docs/build/contracts.md, docs/systems/guest-management.md
> GREP: worklog, session 43, E.4, slice 2, capacity, whenFull, stored, lenient read, read_events, deliveryMode, AR-78, D-132, job rust, job app, leak sweep, sandbox replaced, stock scaffold, replay, tree id, git identity, docs link check
> UPDATED: 2026-12-10

## Start state
- 18:30 UTC, a stock scaffold with no repository (handoff §8, case 3), on a machine two minutes old. Branch `develop`, restored from GitHub at `8304b5eb2218247db1dbda9fae2a307958b3a2be`, tree `9ee1f2506487bbb1566070404f338e726f5959a3`; `git status --short` printed nothing once the ten untracked scaffold leftovers were removed. The tree is the forty-second session's last tree (`cbcebd6`), so nothing of that session is missing.
- Tooling in two minutes: the dependencies, PostgreSQL 16.16 on port 5433, Rust 1.100.1, Chrome for Testing 159.0.8154.6 and Lighthouse 12.8.2, agent-browser's Chrome with its system libraries.

## The owner's word
- Read the brief and the previous agent's logs, find where it stopped, verify, redo nothing that is finished and verified, and continue the unfinished work.
- No bundle and no artifact: everything lives in the repository. A failed memory note is a platform issue, not a blocker.

## What was built
1. **Step E.4, slice 2 of 4** (commit `e45ac1c`, tree `81c79b6`; D-132): `lib/invitation/detail-config.ts`, `lib/invitation/rsvp-capacity.ts`, `lib/invitation/content-contract.ts`, `services/api/src/rsvp/content.rs`, `contracts/vectors/rsvp-capacity.json` (`stored`, 20 cases), `tests/e4-event-capacity-setting.test.ts`, `services/api/tests/rsvp_capacity_vectors.rs`, `tests/e4-rsvp-capacity.test.ts`. No reply writer follows the setting and no screen offers it.
2. **AR-78, found and closed in the same commit:** the engine's lenient read judges `events[].deliveryMode`, and a test fails when the schema gains a field of an event the engine's read does not name.
3. **One unresolved citation of the merged tree corrected** (`docs/build/verification-register.md`).

## What ran, and on which tree
| When | Tree | Result |
|---|---|---|
| Before the replacement, from an export of the commit | `9ee1f25`, the merged tree | Job `rust`, first half PASS, 6 of 6 steps (429 s), the engine's suite 163 of 163, `fmt`, `clippy` with warnings denied and the contract step among them; second half PASS, 18 of 18 steps (55 s); job `database` PASS (51 s) |
| Before the replacement | `d85fbb5`, slice 2 as first committed (`d35ff8a`) | The five targeted test files 28 of 28, `tsc --noEmit` exit 0, the English-only check OK, the whole unit suite 1376 of 1376; job `rust`, first half, PASS, 6 of 6 steps (104 s), the engine's suite 164 of 164 with the new `stored` list; **job `app` did not end: 7 of its 8 steps were ok (type check 25 s, unit suite 100 s, unit suite on a skewed clock 83 s, both manifest checks, production build 55 s, refused start) and the leak sweep was running when the machine went** |
| After the replacement, on the replayed files | `81c79b6` | The five targeted test files 28 of 28; `rustfmt --check` exit 0 on the two engine files; `tsc --noEmit` exit 0; the whole unit suite 1376 of 1376, exit 0 |
| After the replacement | the replayed files against the lost commit | With the one test as it first read and without the corrected citation, the replayed files hash to tree `d85fbb5`, the lost code commit's tree |

## The replacement (18:48 UTC)
- A tool call answered "Terminal not found"; the next ran on a machine up 0 minutes that held the platform's starter files only: no `.git`, no commit, no file of the session, no work folder. Job `app` was in its leak sweep; the AR-76 read, the second half of job `rust` and job `database` on slice 2 were queued behind it and never started.
- `develop` was restored from GitHub, the dependencies installed, and the session's replacement scripts run again: 80 seconds to a commit. The four commits made before (`d35ff8a`, `d90a2f4`, `f725f5e`, `a0db212`) no longer exist as objects; `e45ac1c` and the records commit hold their content.

## Not done, not proven
- Job `app` whole on the new code (7 of its 8 steps were ok; the leak sweep did not end); the second half of job `rust` and job `database` on it; job `product-gates`.
- AR-76 in a browser on a production build.
- Step E.4, slices 3 and 4; the items the sessions before left open (`progress.md` §2, forty-third session, items 6 and 7).

## For the next session
1. The tooling of handoff §3, then job `app` whole on the newest tree, first.
2. AR-76 on that job's production build.
3. Step E.4's slice 3: handoff §8, the forty-third session's paragraph, item 6.
4. Keep every change as a script of exact replacements, write each tree id into the conversation, and commit after every group of files.

<!-- SUMMARY (first 7 lines — greppable) -->
# Worklog — 2026-12-12 — Session 71, dynamic theme adapter
> WHAT: Independent review of session 70 and an owner package adapter with a public projection.
> STATUS: IN PROGRESS
> OWNER: Session 71
> DEPS: ../build/progress.md, ../build/contracts.md, ../systems/template-catalog.md
> GREP: worklog, AR-107, AR-108, AR-109, public code, theme adapter, motion
> UPDATED: 2026-12-12 UTC

## Session goal
Keep the permanent register and template internals on the server. Prepare future moving designs without manufacturing assets or activating offers.

## Phase and task
F.5, F.10, F.14 evidence review; template contract §10, ADR-O46/48.

## Plan
1. Check the prior fixes and retained logs independently.
2. Adapt scoped configuration to a minimal public model and constrain the return path. Reuse the development fixture only.
3. Verify the package and browser boundaries, record evidence and update the queue.

## Progress log
- [x] At 16:07 UTC the clean platform branch pointed at `ad5e7f3` (session 69 with replaced ignore rules). Reflog retained `babaf19` / `d78ee7b805aa11184d5922362f59a06a2999ba4b`, exactly the last handoff. Switched to a new local branch `session-71-theme-config` from that commit and restored signing identities. No remote configured; the local origin/develop ref is not proof of remote state.
- [ ] Review evidence and integrate the configuration.

## Files changed
See the current branch relative to `babaf19`.

## Tests run
Pending.

## Blockers and notes
No change to authorization for sales, owner artwork, staging or deployment.

## Next action for the next engineer
Check §2 of the live ledger if interrupted.

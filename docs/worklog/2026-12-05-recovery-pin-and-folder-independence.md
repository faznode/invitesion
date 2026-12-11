<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-05 (second session) — history rebuilt after the platform replaced .git, pnpm pinned, release checks without the research folder
> WHAT: Worksheet of the session that found the seven local commits gone, proved the working files still equal the checkpoint tree, rebuilt `develop`, closed steps A.2 and A.6, ran the release jobs in a copy without `invitation-research/`, and recorded all 20 planned flow traces.
> STATUS: DONE for the recovery, A.2, A.6 and the flow evidence. Job results, and the jobs that did not pass or did not run, are in `docs/build/verification-register.md` §2.
> OWNER: Operator (v0 agent)
> DEPS: docs/build/verification-register.md, docs/build/phases.md, docs/build/decisions.md, docs/build/competitor-workflows.md
> GREP: worklog, recovery, tree id, git bundle, D-084, D-085, D-086, pnpm 10.34.3, onlyBuiltDependencies, CI_WITHOUT_RESEARCH, flow-evidence

## Session goal
Owner brief (continuation): continue from checkpoint `158f70c` (tree `b3dc474`); decide the pnpm pin (A.2); run the app build, the Rust suite and the product gates as separate jobs and record what passes on one tree (A.4, A.5); make the build and the release checks independent of `invitation-research/` and prove it in a copy without the folder (A.6); continue the nine remaining flows; keep everything local.

## Progress log
- 22:33Z Found `.git` replaced by the platform: one commit on `master`, no remote. `158f70c` did not exist; no bundle or patch was on disk.
- 22:35Z Proof of content. The working files, with the base `.gitignore` and without the platform's `pnpm-workspace.yaml`, hash to `b3dc474`; minus the last worklog line, to `519fc66`; diffstat against `7f7dbec`: 48 files, +8,086, −167. `develop` rebuilt on `7f7dbec` (base fetched from the local mirror) as two commits; first bundle verified.
- 22:36Z Rust 1.100.1 installed with rustfmt and clippy under `$WORK/rust`.
- 22:38Z A.2 and A.6 committed (tree `4d4bc2f`). Dev server stopped so the production build has the memory.
- 22:39Z Release jobs started one after another in a new copy made with `CI_WITHOUT_RESEARCH=1`. F-SIT-02 traced. The tracer files of eight more flows were found on disk: the first session's run had finished them after its evidence export.
- 22:43Z `app` PASS (224 s; production build 79 s). Docs links in the copy: 0 unresolved. `database` PASS (35 s, 15 steps, the moved demo seed included).
- 22:44Z `rust` started: fmt ok. My own dependency pre-build held the build-directory lock for about half a minute, then ended.
- 22:48Z `rust` FAIL at `content end to end`, after format, lints, 146 of 146 tests, the contract check and eight end-to-end steps. 23 of 104 assertions fail, the same through both writers.
- 22:49Z The same step run in the workspace, folder present, on a scratch database: the same 23 fail. The folder is not the cause; the failure is in the merged checkpoint (AUD-25).
- 22:49Z `product-gates` FAIL at `product bytes: wedding` after nine steps: the shell is 899.5 KiB decoded against a budget of 640 (AUD-26). Eight steps behind it did not run.
- 22:52Z AUD-25 explained at code level: the save route refuses changes to locked design paths with 422 before either writer; the content check (2026-11-11) predates the design lock (2026-12-02, ADR-O16).
- 22:45Z The evidence file holds 20 flows; `flow-evidence.mjs --check` confirms the eleven earlier records under one rule. The leak sweep and the REA smoke copied out of the research folder.

## What went wrong, and the rule that follows
- The first session put the repository's `.git` inside the workspace root. The platform owns that path and replaced it after the session. Rule: D-086 (history outside the root, a verified bundle at the end of every session, tree ids compared at the start).
- The first session reported nine flows as not reached while the tracer was still finishing eight of them. Rule: export evidence after the tracer has exited. `flow-evidence.mjs` lists every planned flow that has no tracer file.
- One job launch was refused by the sandbox because the command contained a recursive delete. A new copy folder per run needs no delete.

## Next step
`docs/build/phases.md` A.4 and A.5 name the jobs still to pass on one tree; `verification-register.md` §2 has the exact state and the command.

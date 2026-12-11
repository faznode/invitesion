<!-- SUMMARY (first 7 lines — greppable) -->
# AGENT_WORKFLOW.md — The standard workflow
> WHAT: The standard flow of every working session of an agent in this project. Tag `@AGENT_WORKFLOW.md`.
> STATUS: LOCKED
> OWNER: Architect
> DEPS: AGENTS.md, docs/worklog/_TEMPLATE.md
> GREP: workflow, loop, review, worklog, milestone, checklist
> UPDATED: 2026-12-11 (sixty-second session: translated into English for step B.17, ADR-O25; no rule changed. Before: 2026-07-14)

## The loop of every session (mandatory, in this order)
1. **Orient** — read the router in AGENTS.md → open the system document that applies → check OPEN ITEMS in PROJECT_OVERVIEW.md.
2. **Worklog** — open a new session in `docs/worklog/` from `_TEMPLATE.md`. Fill in the goal and the plan.
3. **Implement** — write the code and its targeted tests together. Follow the system document.
4. **Run the app** — really RUN it. Test by hand and automatically. Fix until it is green.
5. **Self-heal docs** — update the system documents this session touched. Keep the seven-line summary accurate.
6. **Worklog close** — record the result, the files changed and the next action. Commit the worklog with the code.
7. **Milestone? → Guardian review** — if this is the end of a phase, ask for Guardian's review before going on.

## Four review points (across agents; the author is not the reviewer)
`research → plan → implementation → wrap-up`
At each point Guardian reviews with the personas in `docs/review/review-personas.md`.

## Principles
- The same approach failed twice → STOP, find the root cause, change the approach. Do not patch over it.
- A decision that is not final → do NOT guess. Raise it with the Architect, or check OPEN ITEMS.
- Every artifact (code, documents, worklog) is committed together, as one unit of work.

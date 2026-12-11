<!-- SUMMARY (first 7 lines — greppable) -->
# Worklog — 2026-07-17 — RSVPify feature expansion
> WHAT: Review public menu categories and plan invitation-scoped event operations.
> STATUS: IN PROGRESS at the July checkpoint
> OWNER: Architect
> DEPS: PROJECT_OVERVIEW.md, DATABASE_SCHEMA.md, detail-config.ts
> GREP: RSVPify, feature expansion, invitation-scoped
> UPDATED: 2026-12-11 (B.17 translation)

## Goal and plan
Map the public feature inventory to Invitesion's own architecture. Do not claim that unavailable features or providers are active. The sequence was inventory, architecture, control center, core operations, advanced operations and review.

Normalize the public menu and source URLs. Scope all customer operations to an explicit invitation ID, never an implicit latest invitation. Begin with an invitation-specific control center, then add one operation at a time with a real schema, endpoint and interface. Follow with a build, tests, live checks and Guardian review.

## Progress at that checkpoint
- [x] Reviewed the project, schema, editor, planner and guest baseline.
- [x] Found a scope problem on the global guests dashboard, which selected the first or most recent invitation.
- [ ] Complete the feature matrix and architecture.
- [ ] Build the control center.
- [ ] Implement the core operations.
- [ ] Implement advanced operations.
- [ ] Build, deploy, check live behavior and obtain review.

## Files and checks
This worksheet recorded the work. The public search and index review and the project schema, editor and dashboard review were completed. No authenticated access was used. The public site could limit access.

## Next action at that checkpoint
Write the feature matrix and plan, then implement the invitation-scoped control center. The global `/dashboard/guests` needed a migration or redirect for multi-invitation accounts. Keep one-time invitation purchases separate from any participant ticket payments.

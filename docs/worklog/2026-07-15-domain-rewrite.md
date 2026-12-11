<!-- SUMMARY (first 7 lines — greppable) -->
# Worklog — 2026-07-15 — Domain rewrite from starter to consumer invitations
> WHAT: Replace team subscriptions with customer-owned digital invitations and one-time purchases.
> STATUS: Historical implementation and local checks.
> OWNER: Engineering
> DEPS: lib/db/schema.ts, DATABASE_SCHEMA.md, 2026-07-15-backend-foundation.md
> GREP: B2C, Drizzle, domain rewrite, initial migration, account
> UPDATED: 2026-12-11 (B.17 translation of the July record)

## Work completed
1. Replaced `lib/db/schema.ts` and generated migration `0000_*.sql`. The fresh development schema had 17 tables: users, templates, invitations, invitation_versions, guests, guest_messages, orders, payments, conversations, messages, customer_memory, customer_session_summary, intake_session, agent_tasks, wa_log, media_assets and analytics_events.
2. Removed team and subscription assumptions from `actions.ts`, `middleware.ts` and `queries.ts`. The local flow supported sign-in, sign-up, password changes, soft deletion and account updates with `CUSTOMER` and `ADMIN` roles. The interface was localized at that time.
3. Removed `app/api/stripe`, `app/api/team`, `app/(dashboard)/pricing` and `lib/payments` from the starter.
4. Replaced the team settings, subscription and members panels with preliminary customer dashboard and activity pages. Navigation became Invitations, General, Activity and Security.
5. The historical default seed credential was removed on July 16. No default credential belongs in the project.

## Account response
The starter's browser-facing `/api/user` response was corrected to exclude the legacy password hash before JSON serialization. The July check verified the field was absent.

## Evidence
The migration and local admin seed completed. Next 15.6 canary with Turbopack was ready in 579 ms. Home, sign-in and sign-up returned 200. An anonymous dashboard visit redirected to sign-in (307). `/api/user` returned 200 with null for an anonymous visitor and returned the user without the password hash for the local signed-in test. This predates Clerk.

## Remaining at the time
Remove the unused starter payment dependency and replace subscription pricing with one-time checkout. Other work included agent chat, a configuration-driven renderer, messaging, public guest links, RSVP and three-layer customer memory. Only development settings existed. The later decisions on Clerk, Mayar and official messaging supersede the original proposed providers.

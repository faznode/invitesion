<!-- SUMMARY (first 7 lines — greppable) -->
# auth.md — Clerk authentication and local identity
> WHAT: Clerk manages credentials and sessions. The local users table identifies the owner of each domain record.
> STATUS: Implemented. Real Clerk acceptance is still outstanding.
> OWNER: Operator
> DEPS: lib/auth/clerk-user.ts, lib/auth/admin-access.ts, DATABASE_SCHEMA.md
> GREP: auth, Clerk, session, login, signup, admin, role, JIT, provisioning, team, co-host, usher, invitation_members, FLAG_TEAM_ACCESS, inv_join
> UPDATED: 2026-12-11 (B.17: translated; current source language and session check). Previously: AR-50 on 2026-12-10; B.10 on 2026-12-07; W1.3 on 2026-11-18; B-015, G-044, G-045, I-04 and I-22 on 2026-11-09.

## Why the project changed providers

On 2026-07-27 the owner chose Clerk in place of the original password implementation. The discussion began with the sign-in screen, but the reason to migrate was account recovery. The old system had no password reset, email verification, social sign-in or email service. A forgotten password locked the customer out. Building recovery and verification in-house would have meant a mail provider and two separate expiring-token flows, with MFA still to build.

## Responsibilities

| Clerk | Invitesion |
|---|---|
| Credentials, sessions and cookies | Local identity (`users.id`, integer) |
| Password reset and email verification | Roles and permissions |
| Social sign-in, MFA and bot protection where configured | Private admin entry path and optional email allowlist |
| Active sessions and revocation | Relations to invitations, orders and guests |

**Roles stay local.** Administrator status comes from `role = 'ADMIN'` on the local row, not a role asserted by the Clerk dashboard. The private entry path is an additional requirement. This separation does not remove the need for trusted identity verification.

**The console checks access twice.** The `(console)` layout checks the entry path and the administrator. Each content page calls `assertAuthorizedAdmin(await getUser())` before reading data, regardless of layout render order. This includes `/activity` and `/general`, which used to redirect only signed-out visitors. A customer and a signed-out visitor get the same private 404. `/profile` only redirects to `/general`. See W1.3, E-102 and `tests/w13-admin-page-asserts.test.ts`.

## The identity bridge

`lib/auth/clerk-user.ts` connects the provider identity to the domain identity. `invitations`, `orders`, `guests` and other records still reference integer `users.id` values. Mapping the external string into `clerk_user_id` avoided rewriting five foreign keys. The `getUser()` signature stayed the same: the original migration changed five files rather than all 39 callers.

### Just-in-time provisioning

The first request that needs a local identity provisions one. It does not wait for a `user.created` webhook, which might arrive after the first request and leave a signed-in customer without a local owner row.

`provision()` handles two cases:

1. A new customer gets a new local row.
2. An existing account from the password era can be linked to Clerk by matching its email. The match must be an unlinked, non-deleted row. Its local ID, orders and invitations stay together.

A returning customer registers with Clerk using the original email address. Without adoption, registration would present an empty dashboard while the original invitations remained on another row. Real-account adoption is a staging check, not a verified result of the fixture tests.

### Removed code

The migration removed `lib/auth/session.ts`, `lib/auth/middleware.ts`, `app/(login)/actions.ts`, `app/(login)/login.tsx`, `lib/auth/rate-limit*.ts` and their tests, and `lib/db/setup.ts`. `AUTH_SECRET` signed the former local session JWT. Its accessor was removed too: validating an unused setting would suggest that rotating it still protected sessions. Clerk now handles sign-in rate limiting and bot protection at its endpoints; the old limiter no longer ran there.

### What `pnpm db:seed` does

The seed prepares **local identity rows and roles**, not logins or password hashes. `ADMIN_SEED_EMAIL` and `CUSTOMER_SEED_EMAIL` name the rows. Use fictional addresses for local checks. A newly seeded row has no credential or Clerk binding. No one can sign in with a seed row alone.

When the corresponding person registers through `/sign-up`, the same adoption path can link that row. Preparing the admin role in advance avoids a separate promotion after the first sign-in. Repeating the seed updates the role rather than duplicating the row. Sign-up itself belongs to Clerk and requires the human account holder.

## Hosted forms and language

`components/auth/auth-provider.tsx` supplies the shared `ClerkProvider` appearance from `lib/auth/clerk-appearance.ts`. The provider uses Clerk's built-in English (ADR-O33). The older implementation supplied a localization dictionary. The owner controls the later translation system. `routing="hash"` keeps password reset, email-code and MFA steps within the styled page.

B-015 (s21) limits the provider to the `(login)`, `(customer)` and `(admin)` group layouts. Previously, every `/i/*` request serialized the appearance and localization dictionary, about 67 KB of a roughly 97 KB RSC payload. Server-side `auth()` and `currentUser()` from `@clerk/nextjs/server`, including the `/preview` call through `getUser`, do not need that client provider. `tests/b015-clerk-scope.test.ts` rejects imports of Clerk client components outside those groups. The July 27 migration worksheet records an anonymous form and route smoke check on a development instance. It does not establish that the later B-015 provider scope or the current signed-in flow works with real accounts (P-INV-010).

Clerk appearance variables cannot read CSS custom properties. When the `brand-*` scale changes, update the corresponding literals in `clerk-appearance.ts` as well.

## Invitation teams: co-hosts and ushers (G-044, D-057; s35)

`users` has two account roles: `CUSTOMER` and `ADMIN`. Separately, a host can grant access to one invitation through a single-use link (`invitation_members`, migration 0023). `FLAG_TEAM_ACCESS` defaults to off.

| Capability | Owner | Co-host | Usher |
|---|---|---|---|
| Check-in desk: scan or search by name | Yes | Yes | Yes |
| Roster, imports, RSVP overrides and registration | Yes | Yes | No |
| Moderate and reply to wishes | Yes | Yes | No |
| Statistics and guest export | Yes | Yes | No |
| Content, theme, settings, team, checkout and publication | Yes | No | No |
| Seating, souvenirs, gifts and their exports, including family side (G-045, D-058; I-04, D-059; `manage`) | Yes | No | No |
| Wishes PDF (I-22, D-060; `manage`) | Yes | No | No |

- `accessFor(userId, invitationId, capability)` in `lib/invitation/members-db.ts` checks the stored invitation and signed-in account. Access comes from ownership or, with the flag enabled, an active grant to a current customer whose invitation role has the capability. Member-facing pages, actions and routes check access first. Both writers check access again in their transactions. Moderating wishes does not confer PDF export rights.
- Administrators cannot join. A grant stops working if its holder becomes an administrator, the account is deleted, or the grant is revoked.
- For a signed-out join, the `inv_join` cookie holds the link secret for one hour (HttpOnly, SameSite=Lax, `Path=/join`, Secure over HTTPS). Clerk returns the user to `/join/accept` without the secret in the return URL.
- DA-01 item 8 is **not run** with real Clerk accounts. Session 35 used fixture sessions (E-075).

## Authorization coverage pin (step B.10, 2026-12-07)

`tests/b10-authorization-coverage.test.ts` enumerates route handlers and server actions from the file system and checks each file, including its local helpers, for the applicable guard:

- Administrator console: `assertAuthorizedAdmin`.
- Host dashboard and editor API: `getUser` and a scope. Use `accessFor`, `requireOwnedInvitation`, or the signed-in user ID passed to the ownership service or compared in the query. **A session alone is not a guard.**
- Guest routes under `/i/[slug]`: `guestAccessLocked`, `loadGuestGate` or `passcodeGateActive`, directly or through the serving function.
- Payment webhook: provider signature over the raw body.
- Deliberately public: the reviewed `PUBLIC_BY_DESIGN` list, including `/api/announcements` (ADR-O38). Each entry records why it is public and the calls that reason depends on (`docs/build/contracts.md` §4).

Give each new entry point its guard or document the reason for public access in the list. The pin checks for the guard's presence, not its correctness. Separate checks cover isolation (`scripts/verify-host-replay-isolation.ts`, `tests/g044-team-access.test.ts`).

## Session presence without resolving a local user (AR-50, 2026-12-10)

`hasSession()` in `lib/auth/clerk-user.ts` answers only whether someone is signed in, without reading the database. The creation wizard uses it to word the save step (`app/create/[slug]/page.tsx`). It grants no access. Writers still resolve the local user with `resolveLocalUser()` and verify ownership.

Fixture mode checks its role cookie first. Calling Clerk there would fail because the fixture has no Clerk middleware, the original cause of AR-50. Outside fixture mode Clerk supplies the answer. `tests/ar50-wizard-renders-in-fixture-mode.test.ts` checks that `app/` never imports Clerk's `auth` or `currentUser` directly.

## Accepted risks and outstanding checks

A Clerk outage can prevent dashboard sign-in but should not prevent guests from reading public invitation pages. Other costs are monthly-active-user pricing and possible gaps between new provider copy and its translations.

Builds with placeholder settings are not acceptance. On staging, verify sign-up, entry into the dashboard, creation of a local row with a Clerk binding, and adoption of a legacy account with the same email. Verify the invitation-team flow separately with real accounts.

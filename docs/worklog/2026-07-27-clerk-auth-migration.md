<!-- SUMMARY (first 7 lines — greppable) -->
# 2026-07-27 (4) — Moving authentication to Clerk while keeping local identity
> WHAT: Move credentials and sessions to Clerk, connecting local users through clerk_user_id.
> STATUS: Implemented. The form and anonymous routing were observed. Real sign-up and adoption were not run.
> OWNER: Operator and Architect
> DEPS: docs/systems/auth.md, DATABASE_SCHEMA.md, AGENTS.md
> GREP: Clerk, auth, sign-in, sign-up, reset password, JIT, provisioning, role, admin
> UPDATED: 2026-12-11 (B.17: English translation, reconcile the original header with the anonymous browser evidence below)

## Reason for the change
The owner requested better sign-in and registration screens. The original implementation also lacked password recovery, email verification, social login, MFA and an email provider. Building the missing pieces would require email delivery and two expiring-token workflows before MFA. Of three proposals, the owner chose Clerk plus local user records.

## Architecture
Clerk manages credentials. Local integer `users.id` values remain the domain identity for invitations, orders and other records. Mapping one unique `clerk_user_id` avoided rewriting five foreign keys. Keeping `getUser()` stable meant changing five files rather than all 39 callers.

Admin status stays on the local row, not in provider metadata. The private entry requirement remains. The first request that needs the local record provisions it instead of waiting for a `user.created` webhook. That avoids a period in which sign-in succeeds but no owner row exists. The matching legacy email path links an existing identity to retain invitation history instead of creating a second empty dashboard.

## Removed code and avoided regressions
The change removed the former session and middleware modules, login actions and form, local rate limiter and seven related tests, and `lib/db/setup.ts`. The old session setting no longer served a purpose. Provider controls replaced the sign-in limiter; unused code would have overstated protection.

The starter's root `SWRConfig` fallback resolved `/api/user` without any consumers. Leaving it in place would have added provider and database work to every page, including public guest requests. The fallback and then-unused SWR dependency were removed.

- React moved from 19.1.0 to 19.1.4 for Clerk peer compatibility. The build ran again.
- The database seed no longer created passwords. It prepared or promoted local identities.
- Clerk `UserProfile` replaced the console's custom password and account removal UI and offered verification, MFA enrollment and session management.

## Presentation
`AuthShell` used a form and branding at left, with a description of three product capabilities in a desktop-only panel at right. Hiding the second panel on phones kept the form in view. `clerk-appearance.ts` centralized the provider settings. Hash routing kept recovery, email-code and MFA steps on the styled page. The original localization default was Indonesian; the later English-source policy supersedes it. Clerk appearance variables required literal colors, so the brand scale and the appearance file had to change together.

## Evidence from July
`tsc --noEmit` exited zero. `pnpm test` passed 49 tests, down from 56 after removing seven obsolete tests. `pnpm build` generated 131 of 131 static pages. Migration 0006 made `clerk_user_id` unique and `password_hash` nullable.

The owner configured a development instance. The engineer observed the provider form rather than reading credentials. The form offered Apple, Facebook, Google and email with the product styling. This is evidence of a loaded form, not of a completed authentication flow.

| Surface | Observed result |
|---|---|
| Home, pricing, sign-in and sign-up | 200 |
| General and personal guest links | 200 without login |
| Anonymous dashboard | 307 to sign-in with port 3200 retained |
| Public and incorrect admin entries | 404 |
| Payment webhook | Not intercepted by Clerk. The unconfigured Stripe check returned 500, not a successful payment. |
| Other server errors | None reported in that run. |

## Follow-up and limits
The owner was asked to enable the Name field for email sign-up. The correct provider application name was already **Invitesion**, not the earlier working brand. The form title came from provider settings. Provider branding was left intact under the plan terms. The development indicator belongs to the development instance.

The engineer did not create an account or enter a password. Pending human acceptance: sign up and reach `/dashboard`; check the local provider binding and name; adopt a legacy customer and verify the original invitations; verify private admin access after promotion; test password recovery. Old password-only rows need a matching provider account before they can be linked. No real account identifiers are needed in this record.

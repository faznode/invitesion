<!-- SUMMARY (first 7 lines — greppable) -->
# Worklog — 2026-07-16 — Locale resolver and navigation audit
> WHAT: Request-based locale selection, private admin navigation repair and Guardian route audit.
> STATUS: DONE at the July checkpoint. The locale rule was later superseded by ADR-O25.
> OWNER: Architect
> DEPS: middleware.ts, lib/i18n.ts, dashboard and admin routes
> GREP: locale, navigation, admin-entry, 404
> UPDATED: 2026-12-11 (B.17 translation)

## Goal
Stop unexplained language changes, remove links and redirects to missing routes, and exercise the result in a running application.

## Progress and files
- [x] `middleware.ts`, `lib/i18n.ts` and `lib/locale-server.ts` used the trusted country header, then `Accept-Language`, then Indonesian as the fallback. Middleware forwarded `x-vienne-locale`. A cookie no longer overruled request signals.
- [x] The login group and private administrator login shared a resolver.
- [x] `app/(admin)/admin/[entry]/*` linked only to implemented routes. The legacy Profile entry redirected to Account.
- [x] `app/(customer)/dashboard/*` used `getPrivateAdminPath()` rather than the deliberately missing public `/admin`. Guardian found a preview link to `/i/[slug]` before its renderer existed. The link was removed pending implementation.
- [x] `app/page.tsx` and `app/not-found.tsx` supplied a working landing page and fallback instead of a redirect loop.

## Verification
`pnpm build` passed. `/` returned 200. `/dashboard/customer` and `/admin/nope` returned 404. The sign-in heading matched each requested locale (`id-ID` and `en-GB`). This did not prove complete dashboard localization.

## Outstanding at that checkpoint
Nginx lacked a production country signal, leaving browser language as the fallback. Customer and admin pages still needed consistent translation of copy, status and event-type labels. Event details, music, gallery, gifts, wishes and streaming had no real control center yet. Do not show fictitious menus. The original next steps were structured panel localization and a public invitation renderer before restoring the preview action.

<!-- SUMMARY (first 7 lines — greppable) -->
# Worklog — 2026-07-18 — Public navigation
> WHAT: Connect the entire mega menu to dedicated public pages from a registry.
> STATUS: DONE at the July checkpoint
> OWNER: Operator
> DEPS: app/marketing-header.tsx, app/marketing-registry.ts
> GREP: worklog, navigation, registry, public routes, 404
> UPDATED: 2026-12-11 (B.17 translation)

## Goal and scope
Complete marketing navigation after `b96e22c`. Each menu item should have a meaningful URL. A slug outside the registry should still return 404.

## Progress and files
- [x] Reviewed the workflow and old header. Centralized metadata, slugs and destinations in `app/marketing-registry.ts` for 92 detail pages: 50 event types, 28 features and 14 resource or company pages.
- [x] `app/marketing-header.tsx` read those destinations. Contact remained an email link. `app/marketing-public-page.tsx` provided the shared detail layout.
- [x] Built accessible index and detail pages under `/event-types`, `/features` and `/resources`, with dynamic parameters restricted to the registry.
- [x] Built production, checked live HTTP responses and captured desktop, mobile and detail screenshots.

## Verification
The production build generated 128 static pages. `next start` served port 3319. The HTTP audit returned 200 on 99 of 99 distinct internal routes. `/features/random-never-registered` and `/random-root-never-registered` returned 404. The July evidence paths were `docs/navigation-route-audit.json` and `docs/worklog/assets/2026-07-18-public-navigation/*.png`.

The original browser tool could not capture screenshots. Local Playwright Chromium captured the home page at 1440 and 390 pixels and a feature detail page at 1440. Existing browser-mapping and middleware deprecation warnings did not block the build. The next step at the time was Guardian review.

<!-- SUMMARY (first 7 lines — greppable) -->
# Worklog — 2026-07-18 — Production CSS rendering repair
> WHAT: Repair CSS tokens and remove obsolete marketing overrides.
> STATUS: DONE at the July checkpoint, browser verification still pending then
> OWNER: Operator
> DEPS: app/globals.css, app/home.module.css
> GREP: CSS tokens, dark mode, production QA
> UPDATED: 2026-12-11 (B.17 translation)

## Goal and plan
Restore production landing-page rendering. Replace nested color functions with direct valid values, remove the old dark theme and unused mobile selectors, then build and verify the runtime.

## Work completed
- [x] `app/globals.css` now had one light-only token contract and deterministic base styles, with no nested HSL functions.
- [x] `app/home.module.css` no longer contained dark blocks or mobile overrides for the removed `dashboardMock` and `themingCard` pieces.
- [x] The production build completed.

## Tests and remaining work
`npm run build` generated 128 static pages and compiled the routes. The CSS search found no `.dark` selector and only the mock selectors still in use. The remaining July task was a production browser check on port 3100: hydration, mega menu, detail route and screenshots at 1440, 390 and 320 pixels. That check required a browser attachment and was not claimed here.

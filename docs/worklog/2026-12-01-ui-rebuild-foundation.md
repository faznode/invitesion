<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-01 — UI rebuild: workspace, catalog discovery, design foundation, homepage
> WHAT: First session of the platform rebuild on `design/ui-rebuild`: checkout as the active project, fixture-mode proxy, catalog discovery rule with six groups, new design system and the rebuilt homepage.
> STATUS: HANDED OFF (overall rebuild PARTIAL)
> OWNER: Operator (agent session)
> DEPS: docs/systems/template-catalog.md, lib/catalog/discovery.ts, lib/dev/fixture-mode.ts, components/site/, invitation-research/09-masterplan/
> GREP: worklog, ui-rebuild, design system, homepage, catalog groups, hidden categories, fixture mode, wordmark, holler
> UPDATED: 2026-12-01

## Session goal
Start the rebuild described in the owner's brief: run the real checkout, read the plan, study the design reference, and land a verified first slice instead of a plan.

## Phase / task
Phase 0 (recon), Phase 1 (direction), Phase 2 (foundation) and section 6 of the brief (catalog change). Phases 3–7 are not started.

## What was read
- `AGENTS.md`, `AGENT_WORKFLOW.md`, `docs/INDEX.md`, `docs/systems/template-catalog.md`.
- Masterplan `00-README`, `01-executive-summary`, `04-current-state`, `07-canonical-flows` in full. Chapters 02, 03, 05, 06, 08–13 were **not** read this session.
- Code: `proxy.ts`, `lib/env.ts`, `lib/auth/*`, `lib/db/drizzle.ts`, root and group layouts, the legacy homepage, header, footer, catalog client, `lib/invitation/templates.ts`, `template-event-types.ts`, `lib/pricing.ts`, `lib/marketing/capabilities.ts`, `app/marketing-copy.ts` (English block).
- Reference: the live Holler site at 1440 px (seven viewports from hero to footer) and 390 px (two viewports), plus computed type and button styles.

## Progress log
- [x] Checkout made the active project at the workspace root; branch `design/ui-rebuild` from `invitesion-design` @ `4e36e20`.
- [x] `design/ui-rebuild` did not exist on the remote, so no earlier catalog work could be verified or reused; section 6 was implemented from scratch.
- [x] Fixture-mode guard and proxy path without Clerk (`lib/dev/fixture-mode.ts`, `proxy.ts`).
- [x] Catalog discovery rule, six groups, configurable placements, URL filters on `/templates`.
- [x] New design system scoped to `.shell` (`components/site/site.module.css`), fonts, header, footer, homepage.
- [x] Second design pass after the first render (headline, highlighter, deck layout, sticker, feature mocks, mobile deck).
- [ ] Fixture identities for customer and admin, disposable Postgres, owner entry page.
- [ ] Category worlds (`/weddings`, `/rsvp`, …), flagship invitations, customer and admin workspaces.
- [x] Hallmark's static linter (`.agents/skills/hallmark/scripts/sloplint.mjs`) run on the new site files after the build; its findings were applied (see "Hallmark findings").
- [ ] Hallmark's own flow (pre-flight, direction, Picks block, hero-first render tier, finish review) was **not** followed, and Taste Skill was **not** loaded. Both gates stay open.
- [ ] Lighthouse, accessibility audit, production build.

## Files changed
- `lib/dev/fixture-mode.ts`, `proxy.ts`, `tests/fixture-mode.test.ts` — guard that is always false in production; one shared request handler for the Clerk and fixture paths.
- `lib/catalog/discovery.ts`, `tests/catalog-discovery.test.ts` — eligibility, groups, placements, filter parsing and URLs.
- `app/templates/catalog-client.tsx`, `app/templates/page.tsx`, `app/templates/catalog-groups.module.css` — group tabs as links, filters read from the URL.
- `components/site/*`, `app/page.tsx` — design system, shell, header, footer, homepage sections and hero interaction.
- `components/brand/wordmark.tsx` — adds the `site` look with pinned typeface and colors; the existing `app` look is unchanged.
- `docs/systems/template-catalog.md` — discovery section.

## Hallmark findings
First static run: 19 FAIL, 2 REFLEX, 2 WARN. Applied: uppercase tracked labels (gate 67) became sentence case at a larger size; pure white (7a) became the paper token; the price gained tabular figures (F6); the footer heads gained `text-wrap: balance` (F3); one off-scale padding (24b) was fixed; mask literals moved to keywords.
Still reported after the fixes: 10 FAIL, 1 REFLEX.
- Gate 20, no Hallmark stamp on line 1 of the CSS: open, because the stamp records a flow that was not followed.
- Gate 48 × 9, color tokens declared on `.shell` instead of `:root`: deliberate, so the new palette cannot reach issued invitations; revisit once legacy surfaces are gone.
- Reflex 26b, no `:disabled` styling: the rebuilt pages have no disabled control yet.

## Tests run
- `pnpm typecheck` — 0 errors.
- `pnpm test` — 899 tests, 899 pass, including 9 new catalog tests and 4 new fixture tests. The first run failed `tests/b018-whatsapp.test.ts` because the homepage's fixed WhatsApp contact had been removed; the contact was restored rather than changing the test.
- Browser (agent-browser, 1440 / 1280 / 390 px): homepage render, occasion switch, RSVP demo, catalog group tabs, back button, hidden-template direct URLs.

## Blockers / notes
- No Docker daemon and no Postgres binary in the sandbox. Pages that query the database cannot render until a disposable local Postgres exists; `.env.development.local` (git-ignored) points at `127.0.0.1:54329` so module load succeeds.
- The root layout still preloads Manrope and Instrument Serif for every route (issued invitations need them), so rebuilt pages load more than three font files. Scope the legacy fonts once the remaining legacy surfaces are rebuilt.
- Two wordmark renderings already existed (marketing `.logo`: -0.03em; `Wordmark` component: -0.08em). Each is preserved where it was used; the owner should confirm which is canonical.
- `https://wa.me/6281234567890` on the homepage looks like a placeholder number. It is kept because `tests/b018-whatsapp.test.ts` asserts the contact; the owner should confirm the real number.
- `app/hero-rotator.tsx` and most of `app/home.module.css` are no longer used by the homepage; other legacy marketing pages still import `home.module.css`.

## Next action
Build the disposable fixture database (PGlite socket or embedded Postgres), make `getUser()` fixture-aware behind `isFixtureMode()`, and add the owner entry page that sets the role cookie. Then `/weddings` as the pilot world.

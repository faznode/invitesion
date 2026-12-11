<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-02 — Design pass 2: compatibility repairs, legacy page migration, Syukuran, English routes
> WHAT: Second design pass on `invitesion-design` @ `08fddb7`: repairs to the imported snapshot, migration of the remaining pre-redesign public pages into the site system, Syukuran discovery leaks, English canonical routes.
> STATUS: IN PROGRESS (overall redesign PARTIAL)
> OWNER: Operator (agent session)
> DEPS: docs/worklog/2026-12-01-ui-rebuild-foundation.md, lib/catalog/discovery.ts, components/site/, app/globals.css, app/platform.css
> GREP: worklog, design pass 2, globals.css, invitation styles, fixture pool, legacy pages, syukuran, create, join
> UPDATED: 2026-12-02

## Session goal
Continue the approved redesign as the only visual reference: repair what the import broke, move every active public page onto the site system, close the Syukuran discovery leaks and make `/create` and `/join` canonical with compatibility routing.

## Phase / task
Brief phases 0 (recon), 2 (foundation), 4 (legacy migration, English naming), 6 (QA) for the slices below. Category worlds were not reworked this session.

## Recon (Phase 0)
- Workspace was a blank v0 scaffold. Cloned `invitesion-design` (single branch), HEAD `08fddb742eac498b4026e7e7cf0c67ef58977e1f`, tree `452ecec5af53b913669c2c681a364ea2995ceec7` = the recorded import checkpoint. Made it the project root; removed 11 untracked scaffold leftovers (including a `next.config.mjs` that would have shadowed `next.config.ts`).
- Install: `pnpm install --frozen-lockfile` (pnpm 10.34.3, lockfile v9), no lockfile change. Dev: `pnpm dev` (runs `scripts/dev/ensure-preview-env.mjs`, then `next dev`), Next 16.4.5 Turbopack on :3000, fixture database seeded (64 templates, 6 users, 7 invitations, 71 guests, 5 orders).
- Baseline reproduced: `pnpm typecheck` exit 0; `pnpm test` 899 tests, 890 pass, 9 fail (same as the import review).
- Route sweep (old shell = `MarketingHeader`/`MarketingFooter`/`home.module.css`): `/templates`, `/pricing`, `/features`, `/event-types`, `/resources`, `/resources/help-center` were still pre-redesign while the new header and footer link to them. `/event-types` listed Syukuran and `/event-types/syukuran` was a public page.

## Progress log
- [x] Restored the issued-invitation rules the import's `globals.css` rewrite dropped (byte-identical from `4e36e20`): `inv-rise` + reduced motion (B-030), reading mode (G-036), the 13 icon masks in `@layer components` with forced colours (E-046), the no-JS cover gate (B-009).
- [x] Moved the platform's scroll offset and view-transition rules to `app/platform.css`, loaded by `SiteShell` only; scroll rules scoped to `html:has([data-site-shell])` so a guest page reached by client navigation keeps its own scrolling.
- [x] Fixture database: one pooled connection in fixture mode (`lib/db/drizzle.ts`). Every `/i/*` guest page answered 500 (`bind message supplies 3 parameters, but prepared statement "" requires 2`): parallel queries interleaved unnamed prepared statements inside the single PGlite session.
- [x] Syukuran (D3): `/event-types` listed the four hidden categories' pages. `EVENT_TYPE_CATEGORY` + `discoverableMarketingPages()` in `app/marketing-registry.ts` read the shared rule; hidden event-type pages and hidden `/templates/<slug>` previews keep their URLs but send `noindex`. Verified: home, menus, worlds, `/templates` (all groups), filters and counts carry no Syukuran; no sitemap route exists. The anniversary blurb's "agenda syukuran" is ordinary copy, not the category.
- [x] `/pricing`, `/templates`, not-found moved onto `SiteShell` (`components/site/page-hero.tsx`, `page.module.css`, `pricing/plan-sheets.tsx`, `WorldCatalog` layout `shelf`). Hallmark/Taste review on the render: three-line pricing head cut to two lines (secondary heads one step below the homepage scale), hero copy cut to one sentence, the invisible "Standard" tag on the shelf given the mist step.
- [ ] `/resources/help-center` (+ article), `/features`, `/event-types`, `/resources` (+ detail pages) still render `MarketingHeader`/`MarketingFooter`/`home.module.css`.
- [ ] Archive the legacy shell once nothing imports it: `app/marketing-header.tsx`, `marketing-footer.tsx`, `marketing-public-page.tsx`, `home.module.css`, `app/templates/catalog-client.tsx`, `templates.module.css`, `catalog-ui.module.css`, `catalog-groups.module.css`, `public/site/covers/syukuran.webp` (verify no importer first). Update `tests/b022-claims.test.ts` (reads the legacy header/footer) and `supportEmail.evidence` in `lib/marketing/capabilities.ts`.
- [ ] Original proposal: use English canonical paths for creation, joining, registration and memories, with redirects for old links, tokens and query values. See the later route decision before using this historical proposal.

## Files changed
- `app/globals.css`, `app/platform.css`, `components/site/site-shell.tsx` — invitation rules restored; platform motion moved and scoped.
- `lib/db/drizzle.ts`, `scripts/dev/ensure-preview-env.mjs` — fixture pool size.
- `app/marketing-registry.ts`, `app/event-types/page.tsx`, `app/templates/[slug]/page.tsx`, `tests/catalog-discovery.test.ts`, `tests/b022-claims.test.ts`, `docs/systems/template-catalog.md` — Syukuran / hidden categories.
- `app/pricing/page.tsx`, `app/templates/page.tsx`, `app/not-found.tsx`, `components/site/page-hero.tsx`, `components/site/page.module.css`, `components/site/pricing/plan-sheets.tsx`, `components/worlds/shared/world-catalog.tsx`, `components/worlds/shared/catalog.module.css` — legacy page migration.

## Tests run
- Stylesheet contracts (b009, b030, design-families, g036, s22-icons): 47 / 47 pass (5 of them failed at baseline).
- `catalog-discovery`, `b022-claims`, `g061-help-articles`, `p0-trust-fixes`: pass after each slice. `pnpm typecheck`: exit 0 after each slice.
- Browser (agent-browser): `/i/sari-and-raka` 500 → 200; `/templates?group=weddings` 21 designs, Floral → "9 of 21", URL `?group=weddings&style=floral`; `/pricing` head two lines at 1280 × 800 and 390 × 844; no dev-overlay issue after a fresh load.

## Blockers / notes
- Remaining baseline failures not yet addressed: B-015 (`components/auth/sign-out-button.tsx` imports Clerk outside the allowlist), B-018 (the homepage's placeholder WhatsApp contact was removed by the redesign), the roster-writer guard and F-02 (the dev-only fixture seed inserts guests and applies creation defaults directly).

## Next action
Move the help centre and the registry pages onto `PageHero` + `SiteShell` (registry copy is Indonesian only: render it with `lang="id"` and translate it as its own task), then archive the legacy shell and update the two tests named above, then the `/create` and `/join` renames.

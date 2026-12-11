<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-02 — dashboards pass 1 (customer + admin)
> WHAT: First pass of the customer and admin dashboard rebuild brief: template design lock in the editor and the save handler, console menus with a destination for every route, section highlighting on nested pages. PARTIAL.
> STATUS: HANDED OFF
> OWNER: Operator (v0 agent)
> DEPS: lib/invitation/design-lock.ts, app/api/invitations/[id]/detail/route.ts, app/(customer)/dashboard/customer-shell.tsx, app/(admin)/admin/[entry]/(console)/admin-shell.tsx, docs/systems/payment.md
> GREP: worklog, dashboards, design lock, DESIGN_LOCKED, admin console, activity menu, customer shell, fixture preview
> UPDATED: 2026-12-02

## Session goal
Owner brief "Invitesion — Customer & Admin Dashboard Rebuild": rebuild both dashboards on `invitesion-design`, keep the template's
layout, typography, colours and styling locked (editor and save handler), give every admin menu a working destination, keep Admin and
Customer permissions separate, commit verified work locally and report remaining gaps as PARTIAL.

## Phase and task
Workspace started as a blank v0 scaffold: cloned `invitesion-design` at `335146c` (the owner's merge of the public-site refinement),
moved its `.git` into the project, set the 11 untracked scaffold files aside in `/tmp/scaffold-leftovers`, installed from the lockfile
(`pnpm install --frozen-lockfile --config.confirmModulesPurge=false`) and restarted the dev server on the repo's own script (fixture mode).

## Plan
1. Design lock: one rule module, enforced by the detail save before it writes; the editor shows the design read-only.
2. Console and workspace navigation: a menu entry for every console route, sections lit on detail pages, a livelier active state.
3. Verify in the running app as host and as admin; commit each verified slice.

## Progress log
- [x] `lib/invitation/design-lock.ts`: `LOCKED_DESIGN_PATHS` (theme.familyId, theme.sectionOrder, theme.fontPairing, theme.paletteId,
  settings.fontFamily, gallery.layout) and `designLockViolations(stored, patch)`. Only values a patch sends are compared (the merge keeps
  omitted keys), unset equals unset, clearing is a change. A template switch (B-036) may bring the new template's own palette only.
- [x] `PATCH /api/invitations/[id]/detail` loads the editor content and answers `422 DESIGN_LOCKED` with `details.paths` before
  `saveInvitationContent` runs.
- [x] Editor theme panel: the layout-family select, section order / font pairing (`LayoutChoices`) and the palette card are replaced by
  `DesignLockNote` (layout name, palette id and swatch, one line on how to get another look). The template switch stays.
- [x] Admin console menu grouped (Operations, Catalog, System) and **Activity** added: the page existed with no way in.
- [x] Both shells: a detail page keeps its section lit (`startsWith`), ink active pill with butter icon (brand-600 / brand-100).
- [x] Browser (fixture mode, 1440 × 900): host overview, invitation 1 editor (lock note shows "Gapura" / "sage", no pickers, "My
  invitations" lit), admin Activity lit.
- [x] Live API as the host: design patch → 422 `DESIGN_LOCKED` [theme.fontPairing, theme.paletteId]; content patch → 200, palette still
  `sage`. Customer session on `/admin/<entry>/activity` → 404; admin session on the customer detail API → 403.
- [x] Host overview: the empty navy "Need help?" slab is a butter panel with two guide links; the "customise a theme" task reads "Pick
  your template". Phone (390 × 844): drawer takes focus, Escape hands it back, "My invitations" lit on the editor.
- [x] Host menu destinations answer 200; `/dashboard/invitations/1/checkin` answers 404 because `FLAG_GUEST_PASS` is off in fixture mode.
- [x] Admin menu destinations (Overview, Invitations, Customers, Orders, Coupons, Themes, Activity, Security, Account) all answer 200.

## Files changed
- `lib/invitation/design-lock.ts` — new: the lock rule.
- `app/api/invitations/[id]/detail/route.ts` — the lock check before the write.
- `app/(customer)/dashboard/invitations/[id]/edit/editor-design-lock.tsx` — new: the read-only design note.
- `app/(customer)/dashboard/invitations/[id]/edit/editor.tsx` — theme panel uses the note; design pickers removed.
- `app/(customer)/dashboard/customer-shell.tsx`, `app/(admin)/admin/[entry]/(console)/admin-shell.tsx` — navigation.
- `app/(customer)/dashboard/page.tsx` — help panel and the template task copy.
- `tests/design-lock.test.ts` — new (4 tests); `tests/f02-default-family.test.ts` — editor assertion moved to the locked contract.
- `docs/systems/payment.md` — design lock section; `docs/INDEX.md` — this worklog.

## Tests run
- `pnpm typecheck` → exit 0.
- `tsx --test` on the 16 files that read the editor or the detail route → 165 / 167; the 2 failures (F-02 caller list, G-018 not-found
  locale) fail identically on a stash without this session's changes (pre-existing, also in the design-pass-2 baseline).
- `tsx --test tests/design-lock.test.ts tests/s53-dashboard-a11y.test.ts tests/s52-main-landmark.test.ts tests/g050-receipts.test.ts`
  → 19 / 19.
- Full `pnpm test` → 904 / 909. The 5 failures are the known pre-existing ones (B-015 Clerk scope, B-018 WhatsApp builder, F-02
  caller list, G-018 not-found locale, roster-writer guard); none touches a file this session changed.
- `pnpm build` → **INCOMPLETE**: compiled (36.8 s) and passed TypeScript, then stopped collecting page data for `/_not-found` on
  `POSTGRES_URL is not set` (the build does not read the dev-only fixture env). Running it beside `next dev` also took the dev server
  down; it was restarted. Needs a production-like `POSTGRES_URL` to finish.

## Blockers and notes
- Version restore (`/api/invitations/[id]/versions/[versionNo]/restore`) can still bring back a pre-lock palette or font; decide whether
  a restore keeps the current design fields.
- `G-041` pickers (`LayoutChoices`, `PaletteChoice`) stay exported for their tests but are no longer rendered.
- The admin Activity page is empty in fixture mode ("No activity yet"); the fixture seed writes no activity rows.
- Host overview shows the newest invitation (a draft with zero guests) and a large empty "Need help?" panel.

## Next action for the next engineer
1. Run full `pnpm test` and `pnpm build`; fix anything new.
2. Seed believable activity rows and pick a published invitation for the host overview in fixture mode.
3. Rebuild the customer overview, invitations list, guests/RSVP and check-in screens on a lively palette with searchable tables.
4. Admin: searchable/filterable tables with detail drawers and confirmation dialogs for orders, coupons, customers, invitations.
5. Apply the design lock to version restore; translate the remaining Indonesian dashboard copy to concise English.

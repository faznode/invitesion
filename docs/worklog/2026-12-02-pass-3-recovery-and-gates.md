<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-02 — pass 3: recover pass 2, close the four contract failures, all gates green
> WHAT: Restored the pass-2 work lost in a sandbox reset, fixed the four long-standing test failures (B-015, B-018, roster guard, F-02), extended the design lock to version restore, and ran typecheck, the full suite and the production build to green.
> STATUS: DONE (overall redesign still PARTIAL, see "Open")
> OWNER: Operator (v0 agent)
> DEPS: docs/worklog/2026-12-02-site-and-dashboards-pass-2.md, lib/dev/fixture-seed.ts, tests/b015-clerk-scope.test.ts, tests/b018-whatsapp.test.ts, tests/b033-roster-writer.test.ts
> GREP: worklog, pass 3, recovery, sandbox reset, fixture seed, initialDraftConfig, B-015, B-018, roster guard, F-02, keepStoredDesign, version restore, build gate
> UPDATED: 2026-12-02

## Session goal
Continue the owner brief (dashboards, 404s, hero clean-up, testimonials, RSVP as a feature) from where pass 2 stopped, and finish the
gates AGENTS.md requires before anything is called done.

## What happened to pass 2
Pass 2 hit the session time limit before v0 took its snapshot, so the sandbox came back from the end-of-pass-1 snapshot: testimonials,
the Occasions tray, the Family window hero, the three 404s and both rebuilt overviews were gone from disk. Every Write/Edit of pass 2 was
replayed in order from the session transcript: 44 of 47 operations applied exactly; the 3 that did not were `docs/INDEX.md` edits that had
also failed in pass 2 (the entry they meant to add was already present). `pnpm typecheck` was clean on the restored tree.

## Contract failures fixed
- **F-02 (creation defaults)**: the dev fixture seed called `newInvitationConfig` directly. It now builds each fixture invitation with
  `initialDraftConfig(catalogDefaultConfig(tpl), eventType, null)`, the same rule real creation uses. Checked first on all 64 catalog
  templates: none throws and every resulting theme is identical to the old output. Code fix, no test change.
- **Roster guard (B-033)**: the seed inserts guests straight into the throwaway in-memory database before the app serves anything. The
  guard now skips exactly `lib/dev/fixture-seed.ts` and pins a new invariant: only `lib/dev/fixture-db.ts` loads the seed.
- **B-015 (Clerk scope)**: `components/auth/sign-out-button.tsx` (shared by the customer and admin shells) joined `auth-provider.tsx` as
  a shared signed-in component, and a new test asserts every importer of either file lives in a signed-in route group.
- **B-018 (WhatsApp builders)**: the redesign removed the homepage's placeholder business number. The test still allows only the guest
  builder plus an optional fixed homepage contact, but no longer demands one. A real business number is an owner decision; a placeholder
  number on a public page would send customers' messages to a stranger.

## Design lock now covers version restore
Pass 1 left a gap: restoring an old version could bring back a pre-lock palette, font or layout. `keepStoredDesign` (design-lock.ts)
keeps `RESTORE_KEEPS` (the template id plus every locked path) from today's config and clears a kept path today's config leaves unset;
the facade applies it right after `prepareRestoreWrite`, so both writers receive it, and re-checks the three design sections against
the strict schema. The G-046 source contract stays byte-identical. New test in `tests/design-lock.test.ts`.

## Verification
- `pnpm typecheck` → exit 0 (after the replay and again after the restore lock).
- `pnpm test` → **910 / 910 pass** (54 s) after the replay and contract fixes, the first fully green suite in this handoff (baseline
  890 / 899); restore-related files (design-lock, g046, b035) 25 / 25 after the restore lock; full suite re-run recorded in the report.
- Dev restart: `[fixture-db] … 64 templates, 6 users, 7 invitations, 71 guests, 5 orders`, so the seed boots on the creation rule.
- Browser at 1290 × 802: homepage testimonial postcards (all three stamps load), `/family` window hero with no hanging mobile, host
  overview, admin overview (WIB date, "needs a look" strip, KPIs), fixture sign-out and role switch, unknown route → 404.
- `pnpm build` → see "Build" below.

## Build
Run with the fixture database URL (`POSTGRES_URL` from `.env.development.local`) because the build collects page data and
`lib/db/drizzle.ts` refuses to load without a URL. **Exit 0**: compiled in 16.2 s, TypeScript 20.6 s, 110 / 110 static pages, the
dev server stayed up. Command: `POSTGRES_URL=… POSTGRES_POOL_MAX=… ADMIN_ENTRY_PATH=… pnpm build` with the values from
`.env.development.local`; a production deploy still needs its own `POSTGRES_URL`.

## Open (carried forward)
- Hero realism for the wedding, birthday, business and community worlds; only Family was reworked.
- Inner dashboard pages (lists, guests/RSVP, check-in, admin tables) keep their pass-1 state.
- Testimonials are labelled samples (`TESTIMONIALS_ARE_PLACEHOLDERS`) until real, consented quotes exist.
- A real WhatsApp business number for the homepage, if the owner wants one.

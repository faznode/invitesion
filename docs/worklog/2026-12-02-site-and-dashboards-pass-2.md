<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-02 — site and dashboards pass 2 (occasions, 404s, testimonials, overviews)
> WHAT: Owner brief 3: RSVP folded into features, calmer Occasions tray, Family hero without the dead mobile, testimonial postcards (placeholders), 404s for site, workspace and console, rebuilt customer and admin overviews. PARTIAL.
> STATUS: HANDED OFF
> OWNER: Operator (v0 agent)
> DEPS: lib/catalog/worlds.ts, lib/catalog/dna.ts, components/site/site-header.tsx, components/site/home/testimonials.tsx, lib/marketing/testimonials.ts, app/not-found.tsx, app/(customer)/dashboard/page.tsx, app/(admin)/admin/[entry]/(console)/page.tsx
> GREP: worklog, OCCASION_WORLDS, rsvp, occasions tray, testimonials, TESTIMONIALS_ARE_PLACEHOLDERS, not-found, catch-all, admin overview, customer overview, family hero
> UPDATED: 2026-12-02

## Goal sesi
Owner brief "new dashboard interface for customers and admins, no dead menus, a 404 page; revise dead hero animations (Baby Shower
ornaments first), a simpler Occasions header, no separate RSVP-first menu, a testimonial frame with placeholders, light scrolling,
casual copy".

## What changed
- **RSVP is a feature, not an occasion.** `OCCASION_WORLDS` (worlds.ts) drives `occasionIndex()`, so the header tray, phone sheet,
  homepage switcher and footer list five occasions. `/rsvp` still works (links preserved), is titled "RSVP and guest list" and is
  linked from the footer's Product column. `tests/category-dna.test.ts` now asserts the new rule.
- **Occasions tray** (site-header.tsx, header.module.css): one calm list (photo, name, blurb, count) that takes each occasion's
  colours only on hover/focus/current page; the aside offers round-robin category shortcuts ("Jump straight to"), style chips and one
  "See all N designs". The duplicate glyph, the per-column category lists and the repeated Pricing link are gone.
- **Family hero**: the Three.js nursery mobile (the hanging "ornaments") is replaced by the real family photograph under an arched
  window with daylight and sill shade; the procedural tree still grows round it. The unused `mobile` scene moved to
  `archive/components/three/scenes/mobile.tsx` and left the scene registry.
- **Testimonials**: postcard frame (postmark, perforated photo stamp, short quote, initials) on the homepage between the itinerary
  and pricing; swipeable row on phones. Copy lives in `lib/marketing/testimonials.ts`; `TESTIMONIALS_ARE_PLACEHOLDERS = true` makes
  the section say plainly that these are samples. Replace with real, consented quotes and flip the flag before launch.
- **404s**: the site 404 adds occasion tiles under the "Return to sender" hero and now picks its locale with `=== 'en'` (G-018 passes
  again). Unknown `/dashboard/*` and `/admin/<entry>/*` addresses hit catch-all routes that call `notFound()`, so the 404 renders
  inside the customer shell (after the usual sign-in check) or the console shell (after the layout's entry and admin checks).
- **Admin overview** rebuilt in English: date and greeting in WIB, a "needs a look" strip (orders waiting, drafts not live), KPIs
  over a rolling 30 days with honest trend chips, every card a link. Removed the dead "⋯" menu, the static "30 hari terakhir" chip,
  the handler-less "+ Tema" button and the unbacked "AI agent" card; fixed "Lihat semua" links that resolved to `/admin/invitations`.
- **Customer overview** rebuilt: the newest invitation with a four-step strip that deep-links its own pages (details, guests,
  preview, publish/manage) and marks what is done, replies only once there are guests, "your other invitations" with direct links,
  and a help card that fits a host who already has invitations.

## Verification
- `pnpm exec tsc --noEmit`: clean after every slice.
- `tsx --test`: category-dna, b022-claims, g018-guest-language (29/29), b031-retention (11/11), b027-overview-counts (3/3); full
  suite run at the end of the pass.
- Browser (1290x802): tray open, testimonials, /family hero, site 404, workspace 404 as host, console 404 as admin (links keep the
  private entry), both overviews.

## PARTIAL / next
- Hero realism for the other worlds (weddings, birthdays, business, community) was not reworked in this pass; only Family changed.
- Inner dashboard pages keep their pass-1 state; the overviews and 404s are new.
- Testimonials are placeholders until real quotes exist.

## Notes
v0 re-initialised the sandbox's `.git` after the previous pass (`d89770d Initial commit from v0` on `master`, no remote), which
dropped the local `invitesion-design` history. This pass then ran out of session time before v0's snapshot, so its files were
lost and restored in pass 3 (`docs/worklog/2026-12-02-pass-3-recovery-and-gates.md`); the patch artifact did not survive the reset.

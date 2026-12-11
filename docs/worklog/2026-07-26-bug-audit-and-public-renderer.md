<!-- SUMMARY (first 7 lines — greppable) -->
# 2026-07-26 — Bug audit, invitation creation and public renderer
> WHAT: Review admin and customer bugs, implement invitation creation and build the public `/i/` renderer.
> STATUS: DONE at the July checkpoint, with two open product decisions
> OWNER: Operator
> DEPS: docs/specs/REBUILD-HANDOFF-A-Z.md, docs/PROJECT_OVERVIEW.md, docs/systems/guest-management.md
> GREP: bug, audit, renderer, /i/, guest slug, metrics, upload, locale, pricing
> UPDATED: 2026-12-11 (B.17 translation of the 2026-07-26 record)

## Purpose and findings
The request covered admin and customer panels and a usability review. The engineer ran the application rather than relying on type checking alone.

There was no database-backed invitation creation. No code inserted an invitation, the catalog was empty, buttons lacked handlers, and the event blueprint only wrote to browser storage. Guests, RSVP, planning and analytics therefore had no invitation data. The public renderer was also missing, so shared links returned 404. Although the backend already generated unique guest slugs, `waUrl()` omitted the guest segment and sent everyone the same link.

## Changes
| Area | July change |
|---|---|
| Creation | Added `lib/invitation/create.ts`, a catalog action and the template seed. |
| Renderer | Added `app/i/[slug]/`, its `[guestSlug]` route and `components/invitation/public-renderer.tsx`. |
| Guest URLs | `lib/invitation/public-url.ts` supplied the guest path and removed a fixed production domain. |
| Admin overview | Replaced fixed growth figures (12.5, 8.2, 4.1 and 2.4 percent) and composition (35, 27 and 38 percent) with actual month-over-month queries and an explicit missing-baseline state. |
| Pending orders | Replaced the length of a four-row query with a separate count. |
| Avatars | Routed `saveAvatar()` through `UPLOAD_ROOT` and `/media` rather than writing to `public/` after startup. Resolved relative upload roots to absolute paths. |
| View tracking | Added a 30-minute deduplication window. Previously five visits had counted as seven opens. |
| Customer list | Restricted results to the `CUSTOMER` role. |
| Theme catalog | Used a server-action form and distinguished an empty catalog from one where all choices had been used. |
| Locale | `app/marketing-copy.ts` let the landing and pricing pages use the resolved locale. |
| Cleanup | Removed the server-action form encoding override, a dead conditional, an invalid font class and unused expressions. Restored admin checks on two pages. |

## Renderer checks reported then
Drafts and unknown guest links returned 404. Expired invitations kept their content and guest data but closed RSVP and the guestbook. A general link showed the page without an RSVP form. A personal link resolved the guest identity from the roster. Guest names did not enter invitation config. This worksheet predates the publication repair in the July 27 audit.

## Open questions at the time
1. The pricing page offered a free product while the catalog listed IDR 149,000 and 299,000. Prices were centralized in `lib/pricing.ts` pending the owner's decision. These are historical values only.
2. The blueprint and the functional catalog created two divergent paths. Connect the blueprint to `createInvitation` or retire it.

The WhatsApp sender choice also remained open and blocked the proposed device table.

## Usability observations
An empty catalog and an exhausted selection need different explanations. Sign-up did not request the name that profile editing required. Long single-line JSX obscured a form issue. The panel and invitation surfaces used inconsistent color systems. Roughly 240 header strings were not localized; many were intentionally English product taxonomy.

## Historical setup notes
The July machine required dependency installation, migration, template seeding and the development server. A missing seed left no usable invitations. Configuration came from the environment, not source control. The old starter's Stripe setup instructions were no longer applicable. The local password and account-seed instructions have since been replaced by Clerk. Use the current build guide for setup.

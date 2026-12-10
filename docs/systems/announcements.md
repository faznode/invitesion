<!-- SUMMARY (first 7 lines — greppable) -->
# announcements.md — Announcements the admin console manages (the header strip and the pop-up card)
> WHAT: How the public site announces anything: a discount, a new design, an urgent notice, plain information. Every announcement is a row the admin console manages; none is written in code. Two placements: a strip in the header area and a pop-up card a visitor closes.
> STATUS: LIVE (built 2026-12-10, thirty-seventh session; ADR-O38, D-126). Read in a rendered browser on the owner-review preview; not deployed.
> OWNER: Operator
> DEPS: docs/build/decisions.md (ADR-O38, D-126, D-124, D-123), docs/build/contracts.md (§4), docs/build/design-system.md, docs/systems/auth.md
> GREP: announcement, announcements, promotion, promo, banner, strip, pop-up, popup, header, console, admin, Black Friday, discount, urgent, emergency, site_announcements, ADR-O38, D-126, D-124
> UPDATED: 2026-12-10

## The rule in one paragraph

The owner (2026-12-10): the banner is managed by an admin from the console; nothing is permanent text; it is for general
content, not only promotions; light information goes in the header, a discount or a new theme in a pop-up a visitor
closes. So an announcement is a row of `site_announcements`, and the public site holds no announcement text at all.

## Where each part lives

| Part | File | What it does |
|---|---|---|
| The table | `lib/db/schema.ts` (`siteAnnouncements`), migration `lib/db/migrations/0034_site_announcements.sql` | One row per announcement |
| The rule | `lib/announcements/rules.ts` | Placements, tones, limits, the window, the occasion worlds, which one a placement shows, the form's faults, the version. No dependency: the console, the public read and the browser share it |
| The store | `lib/announcements/store.ts` | The one reader and writer of the table |
| The console | `app/(admin)/admin/[entry]/(console)/announcements/page.tsx` and `actions.ts` | The list, the form, and three actions (save, publish or switch off, delete), each behind `assertAuthorizedAdmin` |
| The public read | `app/api/announcements/route.ts` | `GET` only: published rows that have not ended; takes no input |
| The two placements | `components/site/announcements.tsx`, `components/site/announcements.module.css`, the strip's classes in `components/site/header.module.css` | The strip and the pop-up, placed by `components/site/site-shell.tsx` |
| The proof | `tests/announcements.test.ts`, and the public list of `tests/b10-authorization-coverage.test.ts` | The rule as units; the placement, the guards and the read-only public read as source pins |

## What an admin sets

- **Where it is shown.** `strip`: one line above the menu of every public page, for light information. `popup`: a card
  in the corner that a visitor closes, for a discount or a new design.
- **Kind of news** (the tone): information, a discount or offer, a new design or feature, an urgent notice. The tone
  sets the colours. An urgent notice is shown before any other.
- **The words.** A message (110 characters in a strip, 280 in a pop-up), a title for a pop-up (60), and one optional
  link: a label (28) and a path of this site. A link can never leave the site.
- **The pages.** No occasion ticked: every public page. Occasions ticked: their pages only, so a business visitor is not
  shown a wedding offer (D-123).
- **The period.** A start and an end, read as WIB; both optional. No start: from the moment it is published. No end:
  until it is switched off.
- **Whether a visitor can close the strip.** A pop-up can always be closed.

A new announcement is saved switched off; publishing it is a separate press. The list names each row's state: live
now, scheduled, ended, switched off.

## What a visitor sees

- **One announcement per placement at a time:** an urgent notice first, then the one that opened last.
- **The strip** is the first row of the site header, so it stays and hides with the bar. Ink ground for information and
  a new design, the janur field for an offer, a red field for an urgent notice.
- **The pop-up** is a card in the bottom-right corner on a wide screen and a sheet along the bottom edge on a phone. It
  is not a modal: the page behind it stays usable. It arrives 1.2 seconds after the page has loaded and closes with its
  button or with Escape. Following its link closes it too.
- **Closed once, it stays closed** in that browser (local storage, per announcement and version). When an admin changes
  the words, the version changes and the announcement is shown again. Publishing or switching off keeps the version.
- **Only the public site carries an announcement.** The dashboard, the admin console, the creation wizard and a guest's
  invitation page carry none: a guest page is the host's, not the platform's.

## How it reaches a page

A public page is rendered ahead of its visit and holds no announcement. The browser asks `/api/announcements` once per
page load, shared by both placements, and decides by its own clock which one is open. The answer may be kept by a
shared cache for a minute (`s-maxage=60`); a browser asks again at every page load (`max-age=0`). There is no
`stale-while-revalidate`: browsers honour it, and in the preview a browser showed the old answer in place of an urgent
notice until the directive was removed.

## Limits known today

- The strip arrives after the page has loaded and pushes the page down by its own height (44 px on a wide screen, up to
  three lines on a phone). Measured once in the development preview: 0.03 on `/templates` at 1280 px and 0.05 on `/pricing` at 390 px (0.1 is the limit of "good").
- The two first screens that size themselves to the window minus the bar's 76 px do not subtract the strip (as under
  D-124).
- A signed-in host in the dashboard sees no announcement, an urgent notice included. Adding a placement there is the
  owner's to ask for.
- The console keeps no history of a change and writes no line to the activity page.
- The Rust engine has no part in this table: the Next.js side is its only writer.
- An announcement never changes a price. A discount is a coupon or a change of `lib/pricing.ts`.

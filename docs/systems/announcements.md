<!-- SUMMARY (first 7 lines — greppable) -->
# announcements.md — Announcements the admin console manages (the header strip and the modal pop-up)
> WHAT: How the public site and the dashboard announce anything: a discount, a new design, an urgent notice, plain information. Every announcement is a row the admin console manages; none is written in code. Two placements: a strip in the header area and a modal pop-up a reader closes. Both are shown on the public site and inside the dashboard.
> STATUS: LIVE (built 2026-12-10, thirty-seventh session; ADR-O38, D-126). The pop-up is a modal and the dashboard shows both placements since the thirty-eighth session (ADR-O40, D-127). Every announcement is shown on both surfaces, with no audience switch, and the modal may open on the editor's pages, where the host closes it (owner, thirty-ninth session; ADR-O41, D-128; `tests/adr-o41-announcements-reach-the-editor.test.ts`). Read in a rendered browser on the owner-review preview; not deployed.
> OWNER: Operator
> DEPS: docs/build/decisions.md (ADR-O38, ADR-O40, D-126, D-127, D-124, D-123), docs/build/contracts.md (§4), docs/build/design-system.md, docs/systems/auth.md
> GREP: announcement, announcements, promotion, promo, banner, strip, pop-up, popup, modal, dialog, dashboard, header, console, admin, Black Friday, discount, urgent, emergency, site_announcements, ADR-O38, ADR-O40, D-126, D-127, D-124
> UPDATED: 2026-12-10

## The rule in one paragraph

The owner (2026-12-10): the banner is managed by an admin from the console; nothing is permanent text; it is for general
content, not only promotions; light information goes in the header, a discount or a new theme in a pop-up a visitor
closes. So an announcement is a row of `site_announcements`, and the public site holds no announcement text at all.
The owner's second word, the same day (ADR-O40): the pop-up is a modal popup, and a promotion is seen in the dashboard
too, where the user closes it as they want.

## Where each part lives

| Part | File | What it does |
|---|---|---|
| The table | `lib/db/schema.ts` (`siteAnnouncements`), migration `lib/db/migrations/0034_site_announcements.sql` | One row per announcement |
| The rule | `lib/announcements/rules.ts` | Placements, tones, limits, the window, the occasion worlds, which one a placement shows (and the dashboard's `everyOneCloses`), the form's faults, the version. No dependency: the console, the public read and the browser share it |
| The store | `lib/announcements/store.ts` | The one reader and writer of the table |
| The console | `app/(admin)/admin/[entry]/(console)/announcements/page.tsx` and `actions.ts` | The list, the form, and three actions (save, publish or switch off, delete), each behind `assertAuthorizedAdmin` |
| The public read | `app/api/announcements/route.ts` | `GET` only: published rows that have not ended; takes no input |
| The placements | `components/site/announcements.tsx`, `components/site/announcements.module.css`, the public strip's classes in `components/site/header.module.css` | `AnnouncementStrip` and `AnnouncementPopup`, placed by `components/site/site-shell.tsx`; `DashboardAnnouncementStrip` and the same `AnnouncementPopup`, placed by `app/(customer)/dashboard/customer-shell.tsx` |
| The proof | `tests/announcements.test.ts`, `tests/announcements-modal-and-dashboard.test.ts`, and the public list of `tests/b10-authorization-coverage.test.ts` | The rule as units; the placements, the modal, the guards and the read-only public read as source pins |

## What an admin sets

- **Where it is shown.** `strip`: one line above the menu of every public page and above every page of the dashboard,
  for light information. `popup`: a modal in the middle of the screen that a reader closes, for a discount or a new
  design.
- **Kind of news** (the tone): information, a discount or offer, a new design or feature, an urgent notice. The tone
  sets the colours. An urgent notice is shown before any other.
- **The words.** A message (110 characters in a strip, 280 in a pop-up), a title for a pop-up (60), and one optional
  link: a label (28) and a path of this site. A link can never leave the site.
- **The pages.** No occasion ticked: every public page, and the dashboard. Occasions ticked: their pages only, so a
  business visitor is not shown a wedding offer (D-123); the dashboard then does not show it.
- **The period.** A start and an end, read as WIB; both optional. No start: from the moment it is published. No end:
  until it is switched off.
- **Whether a visitor can close the strip** on the public site. In the dashboard a host can always close it. A pop-up
  can always be closed.

A new announcement is saved switched off; publishing it is a separate press. The list names each row's state: live
now, scheduled, ended, switched off.

## What a visitor sees

- **One announcement per placement at a time:** an urgent notice first, then the one that opened last.
- **The strip** is the first row of the site header, so it stays and hides with the bar. Ink ground for information and
  a new design, the janur field for an offer, a red field for an urgent notice.
- **The pop-up is a modal** (ADR-O40): a card in the middle of the screen, on every width, over a dimmed page. It is
  the browser's own modal dialog (`<dialog>` opened with `showModal()`), so the keyboard's focus moves into it and
  stays there, the page behind it is inert and does not scroll, and focus returns to where it was once it closes. It
  arrives 1.2 seconds after the page has loaded. A reader closes it with its close button, with "Close", with Escape,
  or with a press on the dimmed page; following its link closes it too. Every one of those is one path, so each is
  remembered.
- **Closed once, it stays closed** in that browser (local storage, per announcement and version), on the public site
  and in the dashboard alike. When an admin changes the words, the version changes and the announcement is shown
  again. Publishing or switching off keeps the version.

## What a host sees in the dashboard

- **The same strip**, as the first row of the dashboard's page area, above the page the host is working on, in the
  same three colourings. It always carries a close button: a strip an admin pinned for the public site can be closed
  here too (the owner: the user closes it as they want). Closing a pinned strip in the dashboard does not remove it
  from the public site.
- **The same modal.** A pop-up a host already closed on the public site in that browser does not open again in the
  dashboard, and the other way round.
- **What the dashboard shows** is what every public page shows: an announcement limited to occasion pages is not shown
  there.
- The admin console, the creation wizard, the editor's preview and a guest's invitation page carry no announcement: a
  guest page is the host's, not the platform's.

## How it reaches a page

A public page is rendered ahead of its visit and holds no announcement. The browser asks `/api/announcements` once per
page load, shared by every placement, and decides by its own clock which one is open. The answer may be kept by a
shared cache for a minute (`s-maxage=60`); a browser asks again at every page load (`max-age=0`). There is no
`stale-while-revalidate`: browsers honour it, and in the preview a browser showed the old answer in place of an urgent
notice until the directive was removed.

## Limits known today

- The strip arrives after the page has loaded and pushes the page down by its own height (44 px on a wide screen, up to
  three lines on a phone). Measured once in the development preview: 0.03 on `/templates` at 1280 px and 0.05 on `/pricing` at 390 px (0.1 is the limit of "good").
- The two first screens that size themselves to the window minus the bar's 76 px do not subtract the strip (as under
  D-124).
- An admin cannot choose the audience of one announcement: every announcement for all pages reaches the public site and
  the dashboard together. A switch per announcement (public site, dashboard, or both) would be a new column.
- The modal opens on every page of the dashboard, the editor included, once per browser and version.
- The dashboard's dark colours of the modal and of the strip are written for the class `dark` on the page. Nothing in
  the application sets that class today, so they were read once with the class added by hand.
- The console keeps no history of a change and writes no line to the activity page.
- The Rust engine has no part in this table: the Next.js side is its only writer.
- An announcement never changes a price. A discount is a coupon or a change of `lib/pricing.ts`.

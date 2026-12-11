<!-- SUMMARY (first 7 lines — greppable) -->
# Worklog — 2026-12-04 — Pass 8: restore pass 7, add sample pieces and repair status spacing
> WHAT: Record the recovered work, sample pieces by category, checks and unfinished build.
> STATUS: Sample work complete at that checkpoint. Production build did not finish.
> OWNER: v0
> DEPS: docs/worklog/2026-12-04-pass-7-reply-cards.md, components/worlds/shared/details.module.css, lib/marketing/capabilities.ts
> GREP: gallery rail, cassette, music, site plan, venue map, birth card, name meanings, save the date, ICS, photo stack, savings book, fine margin
> UPDATED: 2026-12-11 (B.17 translation of the December 4 record)

## Purpose and recovery
The owner requested the remaining category-page work in a full session. The next pieces were galleries and missing invitation elements, with no duplicate interaction within a category. The platform had reset the repository and part of the working tree. Pass 6 survived as files; pass 7 had been local only. The engineer restored history from `21bb36a`, recommitted pass 6 as `e61612f` and replayed the pass 7 edits without mismatches. The type check passed and the restoration was committed as `709c4c5`. A sample religious quotation was replaced with an ordinary greeting under the repository's approved-text rule.

## Recorded pieces and capability labels
- **Weddings:** `WeddingCouple` introduced a full-width `Spread` with framed partner portraits, names and family lines, followed by a snapping gallery with buttons, keyboard arrows and a position bar. About 2.4 photos were visible on desktop; a single-photo counter would have been misleading. Capabilities: `coupleProfiles` and `gallery`, included.
- **Birthdays:** `BirthdayMixtape` used a cassette whose reels turned only during playback. Web Audio generated a public-domain birthday melody with no recording. `BirthdayPhotoStack` moved the top print to the back on tap or a horizontal swipe over 40 pixels. `touch-action: pan-y` preserved vertical scrolling. Capabilities: `music`, `gallery`.
- **Community:** `CommunityVenueMap` illustrated the festival grounds using a CSS area grid, not geographic data. Its legend exposed pressed states, highlighted zones, announced descriptions and offered a maps link. `CommunityLivestream` used a dimmed festival poster and the same lineup times as the programme (16:00 and 19:30). A waiting state avoided a nonfunctional link. Capabilities: `mapLink`, `gallery`, `livestreamLink`.
- **Family:** `FamilyBirthCard` showed a birth announcement, a fictional name with word meanings and the date, time, weight and length. The sample discussed the Sanskrit roots for daughter and first. `FamilySavingsBook` offered copy controls for a fictional gift account and delivery address. Capabilities: `loveStory`, `gallery`, `giftAccounts` included; `cashlessCollection` unavailable.
- **Business:** `BusinessSaveDate` included a calendar tile, Google Calendar link, a client-generated `.ics` file, doors, parking, dress code and directions. Capabilities: `countdownCalendar` and `mapLink`.
- Nine generated sample photos were disclosed in the status lines and converted to WebP. The wedding set went from 8.5 MB of PNGs to 360 KB and the party set was about 280 KB. They lived in `public/site/worlds/`.

## Layout repairs and files
An unlayered `.fine` margin reset in `stories.module.css` overrode spacing utilities on 11 status lines. Removing it restored spacing. New elements used a flex column with a gap. On the community plan, the third row had only spanning elements and collapsed to zero, so rows received a 60-pixel floor with 128 pixels for the stage. The birthday `.makerHat` used automatic height to preserve its aspect ratio.

Files under `components/worlds/` included `shared/details.module.css`, `shared/spread.tsx`, `weddings/couple.tsx`, `birthdays/mixtape.tsx`, `birthdays/photo-stack.tsx`, `community/venue-map.tsx`, `family/birth-card.tsx`, `family/savings-book.tsx` and `business/save-date.tsx`. The five public pages alternated orientation where appropriate. The work also touched `shared/stories.module.css`, `weddings/reply.tsx` and the sample photos.

## Checks recorded on December 4
- Type checking exited zero after recovery and both batches. The claims test passed eight of eight; the suite passed 919 of 919.
- Advisory design lint across nine new files went from 16 failures to zero with 12 warnings. The engineer removed decorative shadows and rules and documented deliberate masks, reel detail, print depth and dotted lines. Warnings concerned borders and padded times.
- At 1335 pixels the gallery advanced from offset zero to 302, its indicator followed and the final Next button disabled. Cassette playback stopped after about 11 seconds. Selecting the stage changed the venue note. Selecting a name showed its meaning. The calendar download completed without an error. The stack reached photo two of four.
- At 390 pixels the seven sections had no page overflow. The partner portraits stacked and the site plan remained readable. Across five pages the report found no broken images, empty sections or placeholder, TODO, undefined or NaN text. Duplicate-key and hydration warnings did not recur on fresh loads or full scrolls.

## Limits and historical follow-up
Passes 6–8 were held locally on `invitesion-design`; the owner handles pushes. An older `THREE.Clock` warning remained. The production build ran next to the development server and exhausted the 4 GB sandbox, stopping both. After restart, all five routes returned 200. That was **not** a completed production build. The intended next attempt was on a larger machine or with the preview stopped. Other ideas were livestream cards, a wedding story distinct from the existing timeline, and the family cover's loading performance. None of these samples is a final owner design.

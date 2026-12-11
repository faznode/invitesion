<!-- SUMMARY (first 7 lines — greppable) -->
# Worklog — 2026-12-04 — Pass 7: reply cards, envelope focus and mobile flowers
> WHAT: Record the five interactive samples and distinguish the original observations from product availability.
> STATUS: DONE at the pass 7 checkpoint
> OWNER: v0
> DEPS: docs/worklog/2026-12-04-pass-6-hero-motion-and-rails.md, components/worlds/shared/reply.module.css, lib/catalog/dna.ts
> GREP: worklog, reply card, RSVP, greeting card, guest pass, sign-up sheet, gifts focus, bloom density
> UPDATED: 2026-12-11 (B.17 translation of the December 4 record)

## Goal and plan
The owner asked for representative invitation interactions by category without repeating the same element within a category. Carry over the mobile header investigation and wedding flower density work from pass 6. The short reference review covered SatuMomen and Katsudoto for custom replies, envelopes, wishes, galleries, countdowns and QR check-in; Evite and RSVPify for attendance and party sizes; and SignUpGenius for sign-up slots. These were original interactive examples, clearly labeled as samples that did not send anything.

## Progress at that checkpoint
- [x] Weddings: an arched attendance card, personal greeting, live countdown to June 12, 2027, three attendance choices, a guest limit and a local wish wall. The couple matched the Sari and Raka sample.
- [x] Birthdays: a tear-off party ticket with a stamped response, child and adult counts and allergy notes, plus a group greeting card with signed messages.
- [x] Community: a Kampung Fest volunteer clipboard with selectable slots and a fill indicator.
- [x] Family: a folding greeting with an arched photo and a messaging-style response. The original religious-event example was later replaced by an active birth announcement (LK-01). This record is historical, not an instruction to restore it.
- [x] Business: a sample pass with live name and company, a deliberately non-scannable code and a perforated edge. The simulated door scan moved the hero count from 87 to 88 of 112. Dates matched the hero.
- [x] Fixed the roughly 16,000-pixel automatic scroll to the envelope on `/weddings`. In Strict Mode a second mount effect bypassed the first-render guard, focused the seal and triggered smooth scrolling. Focus now moves only after a visitor toggles the card, with `preventScroll`. This also explained the reported mobile header mismatch: the capture was taken after a scroll.
- [x] Portrait phones used a minimum bloom unit of 0.62 instead of 0.42 and one additional companion flower per cluster.
- [x] `statusWord(...)` in `lib/marketing/capabilities.ts` supplied honest status lines. The final community sample did not enforce a registration capacity that was unavailable. The business pass omitted unsupported seat assignment and marked the pass and scan as limited trials behind `GUEST_PASS`. Automated WhatsApp responses were planned, not active. `maxGuests` did support a per-invitation limit.

## Files changed
`components/worlds/shared/reply.module.css` supplied common fields and category styling. The new pieces were `weddings/reply.tsx`, `birthdays/reply.tsx`, `birthdays/group-card.tsx`, `community/signup.tsx`, `family/greeting.tsx` and `business/pass.tsx` under `components/worlds/`. Their five public pages placed the pieces inside `Story`. `weddings/gifts.tsx` addressed focus and `components/ambient/painters/bloom.ts` adjusted portrait density.

## Checks recorded on December 4
- The type check exited zero after each slice. The suite passed 919 tests. The claims test ran again after the last status-line change. ESLint was not installed; `verify` comprised types, tests and build.
- The design lint went from 20 findings to 16 failures and four warnings after removing decorative rules and a clip gradient. Remaining findings included paper shadows, ticket perforation masks, ruled paper, date ornaments, input borders and padded countdown times. The existing world and story styles had 21 failures. This advisory lint was not a release gate.
- At 820 pixels none of the five pages overflowed horizontally. The community catalog had offscreen content inside its intentionally scrolling rail.
- The browser checks at 1280 and 390 pixels exercised the wedding seal and wish wall, party ticket and signature, volunteer response, greeting and simulated business scan. The initial volunteer sample locked a full slot before the claims correction above. No page overflow appeared at 390. On a fresh wedding page, `scrollY` stayed zero with no initial focus transfer. The capture showed the maroon header with cream wordmark and control.

## Limitations and historical follow-up
The local repository was restored from `21bb36a` and pass 6 recommitted after a platform reset. No push was recorded. Older missing-module messages for Zod, Drizzle and Clerk belonged to earlier startup logs. The business code was intentionally not scannable. The worksheet proposed additional visual checks, a wedding gallery and story and venue links. Any push remains the owner's responsibility, and these examples are not production templates.

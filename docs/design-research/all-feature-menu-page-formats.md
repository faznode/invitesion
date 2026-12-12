<!-- SUMMARY (first 7 lines — greppable) -->
# Page formats for the Features menu
> WHAT: Review all 28 historical feature destinations against patterns from event platforms and other software products.
> STATUS: Research complete. Coverage 28/28, not a statement of product availability.
> OWNER: Oracle
> DEPS: app/marketing-header.tsx, app/marketing-registry.ts
> GREP: feature menu, page archetype, integrations, references, mobile
> UPDATED: 2026-12-11 (English edition of the 2026-07-18 study)

## Method, evidence and design limits

The audit compared lines 36–42 of the original `marketing-header.tsx` with lines 63–92 of `marketing-registry.ts`. Both had **28 unique destinations** across six tabs and eight groups. `slugifyMarketingTitle()` lowercased the label, changed `&` to `and` and used `-` between words. Four searches covered official RSVPify, Eventbrite, Cvent, Stripe, HubSpot and Zapier pages. The search backend rejected `web_extract`. Only search titles and descriptions supported observations. The URLs remain for later visual review.

These are **proposed patterns**, not final designs, competitor copy or proof of working features. Even the example actions below are hypothetical. The July Vienne brief specified light surfaces, restrained pink accents, Manrope, a modern editorial style, 8–11 px corners and original product screenshots or mockups. Current owner decisions override it, including English-only copy and the payment hold.

### Shared section patterns

- **A — Capability/product page:** Nav/breadcrumb → hero outcome + UI → trust strip → problem/context → 3–4 capability bands → three-step workflow → scenario/use-case → proof → FAQ → final CTA.
- **B — Transaction page:** Nav → hero + checkout/ticket demo → trust/security → setup flow → controls → buyer experience → settlement/reporting → proof → FAQ → CTA.
- **C — Operational app page:** Nav → hero + device demo → reliability strip → before/during/after flow → core controls → edge/offline states → live insight → proof → FAQ → CTA.
- **D — Integration page:** Nav/breadcrumb → logo-pair hero → value outcomes → data flow diagram → setup steps → recipes/use cases → governance/error states → related integrations → FAQ/docs → CTA.

## Expected and reviewed destinations

| Tab | Group | Expected from source | Reviewed | Gap |
|---|---|---:|---:|---:|
| Forms, Registration & AI | Form & Registration | 4 | 4 | 0 |
| Ticketing & Payments | Ticketing & Payment | 4 | 4 | 0 |
| Guest Management | Guest Management | 5 | 5 | 0 |
| Websites & Invitations | Website & Invitation | 5 | 5 | 0 |
| Check-in & Insights | Check-in & Insights | 4 | 4 | 0 |
| Integrations | CRM & Sales | 2 | 2 | 0 |
| Integrations | Payments & Analytics | 2 | 2 | 0 |
| Integrations | Automation & Custom | 2 | 2 | 0 |
| **TOTAL** | **8 groups** | **28** | **28** | **0** |

---

## 1. Event registration
- **Historical URL:** `/features/event-registration`
- **Task:** Build a branded registration flow, gather relevant details and manage changes and capacity without spreadsheets.
- **Page archetype:** A — capability flagship.
- **Section order:** outcome and builder preview → trust strip → scattered data problem → build, publish and collect → conditional questions and capacity → confirmation and on-site handoff → use cases → testimonial or metric → FAQ → CTA.
- **Product demo:** split-screen editor/preview; field logic; capacity/waitlist state; registrant table; confirmation preview.
- **Evidence:** verified registration and event volumes, approved customer logos, operator testimonial, privacy and payment evidence. No figures before measurement.
- **Example actions:** “Create a registration form” and “See the steps”.
- **Inputs:** Vienne screenshots, sample question schema, anonymized event funnel, approved logo and verified testimonial.
- **Mobile adaptation:** swipeable preview cards, editor and preview toggle, guest cards instead of tables and a persistent bottom action.
- **Sources:** [RSVPify Registration](https://rsvpify.com/event-registration/) · [Cvent](https://www.cvent.com/) · [Cvent registration overview](https://www.cvent.com/en/blog/events/top-event-registration-options)
- **Adapt / avoid:** Connect registration to check-in. Avoid borrowed headlines, compositions and enterprise claims.

## 2. Online RSVPs
- **Historical URL:** `/features/online-rsvps`
- **Task:** Collect acceptances, declines, companion counts and follow-up answers with little effort.
- **Page archetype:** A — guest journey.
- **Section order:** guest RSVP → evidence → quick response → invite, search and reply → companions and households → reminders and changes → host dashboard → social proof → FAQ → CTA.
- **Product demo:** phone RSVP flow, invite lookup, plus-one stepper, confirmation, response dashboard.
- **Evidence:** Vienne completion rates if available, host testimonial, privacy note and device tests.
- **Example actions:** “Create an online RSVP” and “Try it as a guest”.
- **Inputs:** 15-second recording, example household, empty and error states and anonymized responses.
- **Mobile adaptation:** native-width demo, one question per screen, progress ring, reachable action and dashboard cards.
- **Sources:** [RSVPify](https://rsvpify.com/) · [RSVPify Features](https://rsvpify.com/features/) · [RSVPify Registration](https://rsvpify.com/event-registration/)
- **Adapt / avoid:** Show both guest and host views. An RSVP is not a ticket checkout. Don’t promise conversions.

## 3. Form builder
- **Historical URL:** `/features/form-builder`
- **Task:** Set up questions and conditional logic without code.
- **Page archetype:** A — builder/product-led.
- **Section order:** interactive editor → template proof → drag/configure/preview → field types → conditional logic → brand/theme → validation & response management → templates/use cases → proof → FAQ → CTA.
- **Product demo:** canvas editor, property drawer, conditional branch map, live preview, reusable block library.
- **Evidence:** accessibility checklist, autosave and version evidence, testimonial and verified template count.
- **Example actions:** “Start with a template” and “Build a blank form”.
- **Inputs:** interface states, field inventory, Vienne thumbnails, drag-and-drop GIF and WCAG results.
- **Mobile adaptation:** show the form as guests use it; offer a reorderable list with properties in a bottom sheet rather than the full editor.
- **Sources:** [RSVPify Registration](https://rsvpify.com/event-registration/) · [Cvent](https://www.cvent.com/) · [Cvent Features](https://www.cvent.com/en/event-management-software/features)
- **Adapt / avoid:** Preview changes and show controls as needed. Avoid dense desktop canvases on phones and borrowed designs.

## 4. Embeddable forms
- **Historical URL:** `/features/embeddable-forms`
- **Task:** Put registration or RSVP on the host’s own site while keeping its branding and tracking.
- **Page archetype:** A — technical capability.
- **Section order:** hero website+embed → compatibility strip → copy/paste flow → inline/modal options → responsive theming → tracking & security → CMS scenarios → proof → developer FAQ → CTA.
- **Product demo:** embed code, live site frame, width/theme controls, success callback, error/fallback preview.
- **Evidence:** domain and security notes, measured performance budget, browser and CMS compatibility and support link.
- **Example actions:** “Create an embedded form” and “Read the embedding guide”.
- **Inputs:** original snippet, demo domain, tested performance or Lighthouse results if available and licensed CMS icons.
- **Mobile adaptation:** scrollable code with copy button, full-width embed and a bottom sheet in place of a modal.
- **Sources:** [RSVPify Registration](https://rsvpify.com/event-registration/) · [Cvent](https://www.cvent.com/) · [Cvent Features](https://www.cvent.com/en/event-management-software/features)
- **Adapt / avoid:** Use a working example and documentation. Don’t promise universal support without a tested matrix.

## 5. Event ticketing
- **Historical URL:** `/features/event-ticketing`
- **Task:** Sell and manage multiple ticket types from publication to scanning at entry.
- **Page archetype:** B — transaction lifecycle.
- **Section order:** hero ticket storefront → payment/trust strip → create ticket tiers → checkout → promo/capacity → QR delivery → scan/day-of → sales reporting → organizer proof → fee FAQ → CTA.
- **Product demo:** tier editor, storefront, checkout, QR ticket, sales dashboard, sold-out state.
- **Evidence:** transparent fees, payment security, accurate payout times and organizer testimonial.
- **Example actions:** “Create a ticketed event” and “Try the buyer view”.
- **Inputs:** sample ticket categories, checkout recording, local fee table, QR demo and a clearly labeled sample dashboard.
- **Mobile adaptation:** ticket cards stacked; checkout one-column; wallet-friendly pass; sales KPI swipe cards.
- **Sources:** [Eventbrite Organizer](https://www.eventbrite.com/organizer/overview/) · [Eventbrite Pricing](https://www.eventbrite.com/organizer/pricing/) · [RSVPify](https://rsvpify.com/)
- **Adapt / avoid:** Show sales, admission, reporting and fees. Do not copy Eventbrite’s wording or pricing model.

## 6. Donations
- **Historical URL:** `/features/donations`
- **Task:** Allow transparent donations during registration.
- **Page archetype:** B — conversion/trust.
- **Section order:** hero donation checkout → trust/security → fixed/custom amount → suggested impact → donor fields/anonymity → receipt & confirmation → organizer reconciliation → nonprofit scenario → proof → FAQ → CTA.
- **Product demo:** amount selector, impact labels, anonymous toggle, receipt, donation ledger/export.
- **Evidence:** processor security, fee and refund disclosures, consent, privacy and beneficiary identity.
- **Example actions:** “Add donations” and “See the donor experience”.
- **Inputs:** checkout prototype, receipt sample, reviewed local tax and legal disclaimer and user-owned impact material.
- **Mobile adaptation:** two columns of amounts, native payment controls, persistent summary and ledger cards.
- **Sources:** [Eventbrite Organizer](https://www.eventbrite.com/organizer/overview/) · [Eventbrite charity gala](https://www.eventbrite.com/sell-tickets/charity-galas/) · [RSVPify](https://rsvpify.com/)
- **Adapt / avoid:** Explain payment and reconciliation near checkout. Never imply tax benefits or unproven impact.

## 7. Appointment scheduling
- **Historical URL:** `/features/appointment-scheduling`
- **Task:** Let attendees book an available time without conflicts or back-and-forth messages.
- **Page archetype:** A — workflow scheduler.
- **Section order:** hero slot picker → availability proof → define services/hosts → capacity & buffers → attendee booking → reminders/reschedule → calendar/admin view → scenarios → proof → FAQ → CTA.
- **Product demo:** slot picker, timezone indicator, host assignment, buffer rules, confirmation/reschedule.
- **Evidence:** clear time zones, tested conflict prevention, calendar privacy and testimonial.
- **Example actions:** “Set appointment times” and “Try choosing a slot”.
- **Inputs:** realistic calendar dataset, timezone cases, cancellation states, notification preview.
- **Mobile adaptation:** date carousel + slot list; filters bottom sheet; admin calendar agenda view.
- **Sources:** [Cvent Features](https://www.cvent.com/en/event-management-software/features) · [Cvent Event Management](https://www.cvent.com/en/event-marketing-management) · [RSVPify Features](https://rsvpify.com/features/)
- **Adapt / avoid:** Demonstrate the result and exceptions. Avoid shrinking desktop calendars or promising unavailable sync.

## 8. Payment processing
- **Historical URL:** `/features/payment-processing`
- **Task:** Collect event payments with secure checkout, clear payouts and easy reconciliation.
- **Page archetype:** B — trust-heavy fintech.
- **Section order:** hero checkout+payout → security/payment methods → payment flow → fees/payout/refund → fraud/failure states → reconciliation/report → use cases → compliance proof → FAQ → CTA.
- **Product demo:** checkout, method selector, payment status timeline, refund action, payout ledger.
- **Evidence:** processor identity, accurate PCI scope, fees, uptime and support. No fake badges.
- **Example actions:** “Enable payments” and “Review fees and payouts”.
- **Inputs:** local policy and fee matrix, approved payment logos, sample statuses and security review.
- **Mobile adaptation:** one-column checkout, numeric keyboard, sticky total, ledger compact cards.
- **Sources:** [Eventbrite Payment](https://www.eventbrite.com/organizer/features/event-payment/) · [Stripe](https://stripe.com/) · [Eventbrite Organizer](https://www.eventbrite.com/organizer/overview/)
- **Adapt / avoid:** Show who handles funds at each step. Avoid imitating Stripe or claiming certifications the product lacks.

## 9. Guest list management
- **Historical URL:** `/features/guest-list-management`
- **Task:** Keep guest identities, households, companions, statuses and notes together.
- **Page archetype:** A — data workspace.
- **Section order:** hero guest workspace → scale/trust → import/add/invite → household & plus-one → status/filter/tag → edit/audit → handoff seating/check-in → proof → FAQ → CTA.
- **Product demo:** table, guest drawer, household graph, bulk action, import mapping, duplicate resolution.
- **Evidence:** privacy and access roles, import accuracy tests, host testimonial, backup and export evidence.
- **Example actions:** “Import a guest list” and “Explore the workspace”.
- **Inputs:** CSV sample, anonymized guest dataset, bulk-state screens, permission matrix.
- **Mobile adaptation:** searchable guest cards; bulk action tray; drawer full-screen; quick add thumb-safe.
- **Sources:** [RSVPify Guest List](https://rsvpify.com/guest-list-management/) · [RSVPify Registration](https://rsvpify.com/event-registration/) · [Eventbrite Organizer](https://www.eventbrite.com/organizer/overview/)
- **Adapt / avoid:** Treat the list as the source of truth. Avoid unreadably small tables and real guest details.

## 10. Seating charts
- **Historical URL:** `/features/seating-charts`
- **Task:** Assign guests to tables or groups while checking conflicts and capacity.
- **Page archetype:** A — visual builder.
- **Section order:** hero seating canvas → drag/drop proof → create layout → assign/filter → capacity/conflict → collaborate/change → print/share → scenarios → proof → FAQ → CTA.
- **Product demo:** floor canvas, table objects, guest tray, capacity badge, conflict alert, print preview.
- **Evidence:** autosave, faithful printing and exports, planner testimonial and realistic scale testing.
- **Example actions:** “Make a seating chart” and “Try dragging a seat”.
- **Inputs:** original venue layouts, sample guests, animation and sample print PDF.
- **Mobile adaptation:** prioritize lookup and assignments with pan, zoom and a miniature overview. Recommend a larger screen for full editing.
- **Sources:** [RSVPify Seating Chart](https://rsvpify.com/seating-chart-maker/) · [RSVPify Guest List](https://rsvpify.com/guest-list-management/) · [RSVPify Features](https://rsvpify.com/features/)
- **Adapt / avoid:** Demonstrate direct manipulation and explain mobile limitations.

## 11. Menu & dietary
- **Historical URL:** `/features/menu-and-dietary`
- **Task:** Gather meal choices and allergies and give caterers a private summary.
- **Page archetype:** A — structured collection.
- **Section order:** hero meal choice → privacy note → configure menus → guest/household response → allergy detail → validation/change → caterer summary/export → scenario → proof → FAQ → CTA.
- **Product demo:** meal cards, allergy chips + free text, household matrix, count dashboard, export preview.
- **Evidence:** medical advice disclaimer, privacy and access rules, count accuracy test and caterer testimonial.
- **Example actions:** “Add meal choices” and “View the catering summary”.
- **Inputs:** local dietary categories, reviewed allergen labels, sample export and consent language.
- **Mobile adaptation:** selectable cards, expandable households and allergen review before submission.
- **Sources:** [RSVPify Registration](https://rsvpify.com/event-registration/) · [RSVPify Guest List](https://rsvpify.com/guest-list-management/) · [Cvent Features](https://www.cvent.com/en/event-management-software/features)
- **Adapt / avoid:** Show how structured answers become counts. Avoid safety guarantees and unclear allergy symbols.

## 12. Contact tagging
- **Historical URL:** `/features/contact-tagging`
- **Task:** Group guests to make filtering, messages and follow-up relevant.
- **Page archetype:** A — CRM micro-feature.
- **Section order:** hero tagged guest list → use-case chips → create/apply tags → bulk/automatic tagging → filter segments → send/export workflow → governance → proof → FAQ → CTA.
- **Product demo:** tag manager, bulk action, rule preview, segmented counts, guest profile timeline.
- **Evidence:** roles and access, audit trail if available, testimonial and duplicate handling.
- **Example actions:** “Organize contacts with tags” and “See a sample segment”.
- **Inputs:** sample taxonomy, before-and-after list, rules demo and anonymized data.
- **Mobile adaptation:** chips horizontal scroll; filter bottom sheet; bulk selection toolbar sticky.
- **Sources:** [RSVPify Guest List](https://rsvpify.com/guest-list-management/) · [Cvent for Marketers](https://www.cvent.com/en/platform/marketers) · [Cvent Essentials](https://www.cvent.com/en/event-marketing-management/cvent-essentials)
- **Adapt / avoid:** Show what each segment lets a host do. Don’t imply enterprise CRM capabilities.

## 13. Email communications
- **Historical URL:** `/features/email-communications`
- **Task:** Send invitations, reminders and updates to the intended group and track results.
- **Page archetype:** A — campaign workflow.
- **Section order:** hero composer+inbox → delivery/trust → compose/brand → segment/personalize → schedule → delivery states → engagement report → lifecycle recipes → proof → FAQ → CTA.
- **Product demo:** composer, token preview, recipient segment, schedule control, delivery/open dashboard, unsubscribe state.
- **Evidence:** consent/unsubscribe, sender/authentication transparency, metric definitions, privacy.
- **Example actions:** “Send an event update” and “See a sample sequence”.
- **Inputs:** original emails, inbox previews, real delivery measurements only and consent wording.
- **Mobile adaptation:** composer blocks stacked; preview toggle; stats cards; sticky test-send action.
- **Sources:** [Cvent for Marketers](https://www.cvent.com/en/platform/marketers) · [Cvent Event Marketing Platform](https://www.cvent.com/en/event-marketing-platform) · [RSVPify Features](https://rsvpify.com/features/)
- **Adapt / avoid:** Show the sequence and preview. Never copy templates or promise open rates.

## 14. Event website builder
- **Historical URL:** `/features/event-website-builder`
- **Task:** Publish a branded event site with practical information and a connected RSVP.
- **Page archetype:** A — visual builder flagship.
- **Section order:** hero editor+live site → template/device strip → choose/edit/publish → sections/content → brand controls → RSVP/domain/share → responsive/accessibility → gallery/use cases → proof → FAQ → CTA.
- **Product demo:** block editor, live preview, theme tokens, agenda/map/gallery, publish panel.
- **Evidence:** responsive and accessibility tests, hosting and security evidence, approved examples and testimonial.
- **Example actions:** “Create an event website” and “Browse templates”.
- **Inputs:** original Vienne templates, device captures, sample content and performance report.
- **Mobile adaptation:** show the published site, then a section list with a bottom sheet for editing rather than a tiny canvas.
- **Sources:** [Cvent](https://www.cvent.com/) · [Cvent Features](https://www.cvent.com/en/event-management-software/features) · [RSVPify](https://rsvpify.com/)
- **Adapt / avoid:** Show the editor, preview and publication steps. Avoid borrowed layouts and reliance on stock photography.

## 15. Online invitations
- **Historical URL:** `/features/online-invitations`
- **Task:** Design and share digital invitations that suit the occasion.
- **Page archetype:** A — inspiration-to-action.
- **Section order:** hero invitation reveal → template/social proof → choose/customize → recipient personalization → send/link share → RSVP connection → reminders → occasion gallery → proof → FAQ → CTA.
- **Product demo:** template carousel, personalization fields, inbox/link preview, send status, RSVP handoff.
- **Evidence:** approved examples, delivery and privacy details, testimonial, accessibility and readability.
- **Example actions:** “Make an invitation” and “See all styles”.
- **Inputs:** original invitation suite, typography/image licenses, sample personalization, device captures.
- **Mobile adaptation:** edge-to-edge invitation preview; carousel snap; customize via simple controls; native share sheet.
- **Sources:** [RSVPify](https://rsvpify.com/) · [RSVPify Features](https://rsvpify.com/features/) · [Cvent](https://www.cvent.com/)
- **Adapt / avoid:** Pair inspiration with a product example. Don’t copy competitors’ cards, words or assets.

## 16. QR code RSVPs
- **Historical URL:** `/features/qr-code-rsvps`
- **Task:** Take guests from printed material to a digital RSVP in one scan.
- **Page archetype:** A — bridge demo.
- **Section order:** hero scan-to-RSVP → compatibility → generate/customize → place on media → scan/landing → attribution/status → print guidance → scenarios → proof → FAQ → CTA.
- **Product demo:** QR generator, phone camera animation, RSVP landing, source tracking, print-safe preview.
- **Evidence:** scan testing matrix, contrast/quiet-zone guidance, privacy, fallback short URL.
- **Example actions:** “Make an RSVP QR code” and “Test a scan”.
- **Inputs:** scannable test code, original invitation and signage mockups and size versus distance tests.
- **Mobile adaptation:** demo scanner full width; download/share controls; print specs accordion.
- **Sources:** [RSVPify Check-in](https://rsvpify.com/event-check-in-app/) · [RSVPify Registration](https://rsvpify.com/event-registration/) · [Eventbrite Check-in](https://www.eventbrite.com/organizer/features/organizer-check-in-app/)
- **Adapt / avoid:** Demonstrate a reliable print-to-phone handoff. Avoid decorative codes that fail to scan.

## 17. Guest list app
- **Historical URL:** `/features/guest-list-app`
- **Task:** Read and update a guest list while moving around a venue.
- **Page archetype:** C — mobile operations.
- **Section order:** hero phone guest list → reliability → search/filter → guest profile/update → team sync → notes/issues → check-in handoff → proof → FAQ → CTA.
- **Product demo:** mobile search, guest card, status toggle, note, multi-device activity, empty/offline state.
- **Evidence:** tested sync behavior, permissions, privacy and operator testimonial.
- **Example actions:** “Open the guest list on this device” and “See it in use”.
- **Inputs:** device recording, latency/offline test result, permission matrix, sample list.
- **Mobile adaptation:** design for phones first. Reserve desktop for administration and reporting. Use targets of at least 44 px and high-contrast status labels.
- **Sources:** [RSVPify Guest List](https://rsvpify.com/guest-list-management/) · [Eventbrite Organizer](https://www.eventbrite.com/organizer/overview/) · [RSVPify Check-in](https://rsvpify.com/event-check-in-app/)
- **Adapt / avoid:** Prioritize phone tasks. Avoid desktop screenshots in the opening and untested offline claims.

## 18. Multi-language
- **Historical URL:** `/features/multi-language`
- **Task:** Offer guests a site or form in their language without duplicating events or losing responses.
- **Page archetype:** A — localization workflow.
- **Section order:** hero language switch → supported-language statement → add/translate → side-by-side review → guest detection/switch → shared responses → fallback/RTL limitations → scenarios → proof → FAQ → CTA.
- **Product demo:** locale switcher, translation matrix, missing-string warning, bilingual preview, shared dashboard.
- **Evidence:** human-review disclaimer, locale/date formatting tests, privacy, accessibility.
- **Example actions:** “Add a language” and “See a bilingual example”.
- **Inputs:** professionally reviewed Indonesian/English sample, locale matrix, long-text stress test.
- **Mobile adaptation:** make switching easy to find, use language names rather than flags alone and stack previews by locale.
- **Sources:** [Cvent Features](https://www.cvent.com/en/event-management-software/features) · [Cvent](https://www.cvent.com/) · [RSVPify Registration](https://rsvpify.com/event-registration/)
- **Adapt / avoid:** Review translations side by side against shared data. Don’t claim perfect translations or universal coverage.

## 19. Event check-in app
- **Historical URL:** `/features/event-check-in-app`
- **Task:** Speed up arrivals with scanning or search and share current attendance with staff.
- **Page archetype:** C — onsite flagship.
- **Section order:** hero scan animation → reliability proof → setup staff/devices → QR scan/search → exceptions/walk-ins → multi-device sync → live attendance → post-event export → proof → FAQ → CTA.
- **Product demo:** camera scanner, search fallback, duplicate warning, guest detail, live counter, device status.
- **Evidence:** scan speed only if measured, offline and network behavior, roles and operator testimonial.
- **Example actions:** “Set up check-in” and “Try scan mode”.
- **Inputs:** venue/device test, QR samples, exception states, accessibility for staff.
- **Mobile adaptation:** full-screen scanner; torch/haptic; large fallback search; status colors plus icons/text.
- **Sources:** [RSVPify Check-in](https://rsvpify.com/event-check-in-app/) · [Eventbrite Check-in](https://www.eventbrite.com/organizer/features/organizer-check-in-app/) · [RSVPify Registration](https://rsvpify.com/event-registration/)
- **Adapt / avoid:** Walk through scanning, search and counts. Never promise no queues or offline support without field tests.

## 20. Badge printing
- **Historical URL:** `/features/badge-printing`
- **Task:** Design and print badges at arrival using accurate registration details.
- **Page archetype:** C — hardware workflow.
- **Section order:** hero check-in→print → hardware/compatibility → design template → map fields → test print → onsite print/reprint → troubleshooting → use cases → proof → FAQ → CTA.
- **Product demo:** badge editor, field mapping, printer setup, print queue, reprint/audit state.
- **Evidence:** printer/label compatibility matrix, test protocol, integrated-data assurance, support path.
- **Example actions:** “Design a badge” and “Check compatible devices”.
- **Inputs:** original Vienne badge photographs, print templates, verified hardware list and setup video.
- **Mobile adaptation:** onsite control card + queue; design editor tablet/desktop; setup guide collapsible.
- **Sources:** [RSVPify Badge Printing](https://rsvpify.com/event-management-software/badge-printing/) · [RSVPify Check-in](https://rsvpify.com/event-check-in-app/) · [RSVPify Help](https://help.rsvpify.com/en/collections/2982740-event-check-in-badge-printing)
- **Adapt / avoid:** Show check-in through printing and prove compatibility. Avoid untested hardware marks or claims.

## 21. Live attendance
- **Historical URL:** `/features/live-attendance`
- **Task:** Show who arrived and when so the team can respond during the event.
- **Page archetype:** C — real-time insight.
- **Section order:** hero live counter → data freshness → check-in feed → KPI/trend → segment/session drilldown → operational alerts → share/export → proof → FAQ → CTA.
- **Product demo:** live counter, timeline, arrival feed, segment filter, capacity alert, last-sync indicator.
- **Evidence:** definition of live, refresh interval, authoritative source, access controls and operator evidence.
- **Example actions:** “Track attendance” and “Explore the sample dashboard”.
- **Inputs:** clearly labeled simulated data, latency measurements and chart accessibility requirements.
- **Mobile adaptation:** KPI cards first; compact feed; charts simplified; alert actions sticky.
- **Sources:** [Eventbrite Check-in](https://www.eventbrite.com/organizer/features/organizer-check-in-app/) · [RSVPify Check-in](https://rsvpify.com/event-check-in-app/) · [Eventbrite Organizer](https://www.eventbrite.com/organizer/overview/)
- **Adapt / avoid:** Give staff a useful next action. Avoid decorative dashboards, unlabeled sample data and instant-update promises.

## 22. Analytics & reporting
- **Historical URL:** `/features/analytics-and-reporting`
- **Task:** Turn registration, message, payment and attendance data into decisions and reports.
- **Page archetype:** A — insight narrative.
- **Section order:** hero dashboard → data sources/trust → funnel overview → audience/attendance → revenue/communication → filter/compare → export/share → decision scenarios → proof → FAQ → CTA.
- **Product demo:** funnel, KPI cards, filters, cohort/segment view, report builder, CSV/PDF export.
- **Evidence:** metric glossary, timestamps, privacy, reconciliation notes and verified customer outcomes only.
- **Example actions:** “View event insights” and “Download a sample report”.
- **Inputs:** sanitized demo dataset, metric definitions, accessible charts, sample export.
- **Mobile adaptation:** summary first; chart swipe; table→cards; filter bottom sheet; export via share sheet.
- **Sources:** [Cvent Features](https://www.cvent.com/en/event-management-software/features) · [Cvent Event Marketing Platform](https://www.cvent.com/en/event-marketing-platform) · [Eventbrite Organizer](https://www.eventbrite.com/organizer/overview/)
- **Adapt / avoid:** Explain metrics at each stage. Avoid vanity charts and ROI claims without a method.

## 23. Salesforce
- **Historical URL:** `/features/salesforce`
- **Task:** Sync events, registrations and attendance to the CRM so sales can follow up.
- **Page archetype:** D — named CRM integration.
- **Section order:** logo-pair hero → trust/availability → object/data flow → connect/authenticate → field mapping → trigger recipes → sales timeline/ROI → governance/errors → related integrations → FAQ/docs → CTA.
- **Product demo:** object map, connection wizard, field mapper, sync status/log, CRM activity preview.
- **Evidence:** actual sync direction and frequency, permissions, encryption, privacy, and available support or service levels.
- **Example actions:** “Connect Salesforce” and “Read the documentation”.
- **Inputs:** verified object matrix, OAuth scopes, setup screenshots, error catalog, approved logos.
- **Mobile adaptation:** vertical diagram and mapping cards, desktop setup and expandable documentation.
- **Sources:** [Cvent + Salesforce](https://www.cvent.com/en/event-management-software/cvent-and-salesforce-integration) · [Cvent Integrations](https://www.cvent.com/en/event-management-software/cvent-integrations) · [Cvent for Marketers](https://www.cvent.com/en/platform/marketers)
- **Adapt / avoid:** Specify the data flow and show examples. Don’t imply a native or real-time connection until verified.

## 24. HubSpot
- **Historical URL:** `/features/hubspot`
- **Task:** Send event engagement to HubSpot for segmentation, follow-up and handoffs.
- **Page archetype:** D — marketing CRM integration.
- **Section order:** logo-pair hero → availability → contacts/events data flow → connect/map → list/workflow recipes → activity timeline → attribution/reporting → governance/errors → related → FAQ/docs → CTA.
- **Product demo:** sync diagram, property mapping, workflow trigger cards, contact activity, sync health.
- **Evidence:** supported objects/tier, sync timing, scopes/privacy, verified support route.
- **Example actions:** “Connect HubSpot” and “See workflow examples”.
- **Inputs:** object/property matrix, OAuth scopes, recipe diagrams, approved marks.
- **Mobile adaptation:** vertical flow; recipe cards; mapping summary read-only; desktop deep-link for setup.
- **Sources:** [Cvent Integrations](https://www.cvent.com/en/event-management-software/cvent-integrations) · [Cvent for Marketers](https://www.cvent.com/en/platform/marketers) · [HubSpot Salesforce Integration](https://www.hubspot.com/products/salesforce)
- **Adapt / avoid:** Explain supported data and results. Avoid copying HubSpot’s interface or promising no-code setup without evidence.

## 25. Stripe
- **Historical URL:** `/features/stripe`
- **Task:** Connect a payment account for ticket sales and donations and track transactions.
- **Page archetype:** D — financial integration.
- **Section order:** logo-pair hero → security/availability → payment flow diagram → connect account → checkout → status/refund → payout/reconciliation → failure/dispute states → related → FAQ/docs → CTA.
- **Product demo:** connect flow, checkout, transaction status, refund, payout ledger, webhook/error status.
- **Evidence:** accurate PCI responsibilities, OAuth or API scopes, fees, currencies, regions and separation of processor and platform duties.
- **Example actions:** “Connect Stripe” and “See supported payments”.
- **Inputs:** verified country/currency matrix, fee responsibility, webhook states, approved Stripe mark.
- **Mobile adaptation:** payment journey stacked; status cards; setup may hand off to secure external flow; sticky docs CTA.
- **Sources:** [Stripe](https://stripe.com/) · [Eventbrite Payment](https://www.eventbrite.com/organizer/features/event-payment/) · [Cvent Integrations](https://www.cvent.com/en/event-management-software/cvent-integrations)
- **Adapt / avoid:** Explain security and payment stages. Don’t copy Stripe’s design or blur merchant and processor responsibilities.

## 26. Google Analytics
- **Historical URL:** `/features/google-analytics`
- **Task:** Send structured website and registration events to help marketers understand traffic and conversion.
- **Page archetype:** D — analytics integration.
- **Section order:** logo-pair hero → outcome/consent → tracked journey → connect measurement ID → event taxonomy → verify/debug → funnel examples → privacy/governance → related → FAQ/docs → CTA.
- **Product demo:** setup field, event stream, taxonomy table, debug/verification state, sample funnel.
- **Evidence:** consent behavior, exact events/parameters, data delay caveat, no-guarantee attribution note.
- **Example actions:** “Connect Google Analytics” and “See which events are sent”.
- **Inputs:** implementation spec, event dictionary, consent matrix, test screenshots, approved logo.
- **Mobile adaptation:** flow diagram vertical; taxonomy accordion; code/IDs copyable; charts simplified.
- **Sources:** [Cvent for Marketers](https://www.cvent.com/en/platform/marketers) · [Cvent Integrations](https://www.cvent.com/en/event-management-software/cvent-integrations) · [Cvent Event Marketing Platform](https://www.cvent.com/en/event-marketing-platform)
- **Adapt / avoid:** Document and verify the event taxonomy. Never promise perfect attribution or expose production data.

## 27. Zapier
- **Historical URL:** `/features/zapier`
- **Task:** Automate tasks across applications with event triggers and actions rather than custom connections.
- **Page archetype:** D — automation recipes.
- **Section order:** logo-pair hero → ecosystem proof → trigger/action diagram → connect account → popular recipes → build/test Zap → monitoring/replay limits → security → related → FAQ/docs → CTA.
- **Product demo:** trigger/action picker, recipe cards, test payload, run log, failure/retry state.
- **Evidence:** supported triggers/actions, task/data caveats, permissions, Zapier dependency/status.
- **Example actions:** “Use a Zap template” and “See all triggers and actions”.
- **Inputs:** verified trigger/action catalog, sample payload redacted, recipe templates, approved mark.
- **Mobile adaptation:** stacked recipes, illustrative builder preview, a setup link to Zapier and scrollable, copyable payloads.
- **Sources:** [Zapier](https://zapier.com/) · [Cvent Integrations](https://www.cvent.com/en/event-management-software/cvent-integrations) · [Cvent for Marketers](https://www.cvent.com/en/platform/marketers)
- **Adapt / avoid:** Show example recipes, tests and errors. Zapier’s catalog is not a list of native features.

## 28. API & export
- **Historical URL:** `/features/api-and-export`
- **Task:** Move event data safely to another system for custom analysis or workflows.
- **Page archetype:** D — developer/platform capability.
- **Section order:** hero code+export → developer trust → API resources/data model → auth/quickstart → endpoints/webhooks → CSV export flow → pagination/rate/error handling → security/versioning → examples/docs → FAQ → CTA.
- **Product demo:** code sample, API explorer, resource diagram, webhook log, export selector, job status/download.
- **Evidence:** version, uptime/status, rate limits, auth scopes, retention/privacy, changelog/support.
- **Example actions:** “Read the API documentation” and “Try a data export”.
- **Inputs:** real OpenAPI/docs, redacted payloads, schema/version policy, CSV sample, error codes.
- **Mobile adaptation:** scrollable code with copy buttons, expandable endpoints and stacked quickstart steps. Keep documentation readable even if the explorer works best on desktop.
- **Sources:** [Stripe](https://stripe.com/) · [Cvent Integrations](https://www.cvent.com/en/event-management-software/cvent-integrations) · [Cvent Features](https://www.cvent.com/en/event-management-software/features)
- **Adapt / avoid:** Lead with real documentation, schemas and failures. Avoid invented endpoints or examples and copies of Stripe’s docs or SDKs.

---

## Final audit and implementation limits

- **Expected 28, reviewed 28, missing 0.** Every entry, including six integrations, appears once.
- The “Vienne Workspace” callout and “See all features” link both led to `/features`. Neither counted as a feature detail page.
- One tab mentioned AI, but no separate AI entry existed. Do not infer a destination from the tab name.
- Verify integration availability, fields, objects, sync modes, fees, regions, hardware, offline behavior and security before design. Clearly mark anything unavailable as a waitlist or roadmap item. Never present a simulation as working functionality.
- References illustrate information patterns only. The historical brief required original Vienne wording, components, screenshots, illustrations, demo data and motion within the light, pink-accented editorial system described above.

## Official sources found

1. RSVPify: [Registration](https://rsvpify.com/event-registration/), [Check-in](https://rsvpify.com/event-check-in-app/), [Guest List](https://rsvpify.com/guest-list-management/), [Seating](https://rsvpify.com/seating-chart-maker/), [Badge Printing](https://rsvpify.com/event-management-software/badge-printing/), [Features](https://rsvpify.com/features/).
2. Eventbrite: [Organizer](https://www.eventbrite.com/organizer/overview/), [Payment](https://www.eventbrite.com/organizer/features/event-payment/), [Check-in](https://www.eventbrite.com/organizer/features/organizer-check-in-app/), [Pricing](https://www.eventbrite.com/organizer/pricing/).
3. Cvent: [Features](https://www.cvent.com/en/event-management-software/features), [Integrations](https://www.cvent.com/en/event-management-software/cvent-integrations), [Salesforce](https://www.cvent.com/en/event-management-software/cvent-and-salesforce-integration), [For Marketers](https://www.cvent.com/en/platform/marketers), [Event Marketing](https://www.cvent.com/en/event-marketing-platform).
4. Platform integration: [Stripe](https://stripe.com/), [HubSpot Salesforce integration](https://www.hubspot.com/products/salesforce), [Zapier](https://zapier.com/).

**Evidence limits:** Official search snippets connected RSVPify registration with QR check-in, badges, guests and seating. Eventbrite emphasized ticketing, secure payment, scanning and live attendance. Cvent covered registration, marketing, on-site work, analytics, Salesforce and HubSpot. Platform pages suggested integration and developer patterns. No page body was extracted. Anything beyond those snippets is a proposal requiring first-party assets and evidence, not an observation about a competitor.

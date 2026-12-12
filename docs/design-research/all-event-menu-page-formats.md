<!-- SUMMARY (first 7 lines — greppable)
WHAT: Page formats for all destinations in the historical Event Types menu.
STATUS: Research complete; neither final designs nor a list of available features.
DEPS: app/marketing-header.tsx + app/marketing-registry.ts.
COVERAGE: 50/50 items, 3/3 panels, 12/12 groups; no gaps.
GROUNDING: Eventbrite, Partiful, Cvent Visual Showcase, Swoogo/Growform.
BRAND GUARDRAIL: Historical Vienne brief: light only, pink accents, Manrope, modern editorial style, 8–11 px corners.
UPDATED: 2026-12-11 (English edition of the 2026-07-18 audit)
-->

# Page formats for the Event Types menu

## Method and limits
The July study compared `app/marketing-header.tsx` with `eventTypesTitles` and `slugifyMarketingTitle()` in `app/marketing-registry.ts`. Every menu link took the form `/event-types/{slug}` regardless of the legacy argument. The study used four searches. Two attempts at `web_extract` failed because only search was supported. The summaries and product listings below support general patterns, not detailed visual observations. The page sequences are proposals, not copies of competitor pages. Do not reuse their wording, brand, signature layouts or assets. These historical destinations do not override current exclusions, feature status or the owner’s design decisions.

## Coverage checklist
| Panel | Group | Expected | Researched |
|---|---|---:|---:|
| By Event Type | VIP & Brand | 5 | 5 |
| By Event Type | Corporate & Conferences | 5 | 5 |
| By Event Type | Marketing & Internal | 6 | 6 |
| By Event Type | Fundraising & Ticketed | 4 | 4 |
| By Industry | Business & Finance | 4 | 4 |
| By Industry | Mission-Driven | 4 | 4 |
| By Industry | Education & Faith | 4 | 4 |
| By Industry | Venues & Media | 4 | 4 |
| Personal Events | Weddings | 3 | 3 |
| Personal Events | Milestones | 4 | 4 |
| Personal Events | Faith & Cultural | 4 | 4 |
| Personal Events | Celebrations | 3 | 3 |
| **Total** | **12 groups / 3 panels** | **50** | **50** |

**Gap:** none. Callouts and utilities were not Event Types destinations and do not count.

## Source key
- **E1** Eventbrite, types of events: https://www.eventbrite.com/blog/types-of-events/ — conferences, workshops, trade shows, seminars, learning and networking.
- **E2** Eventbrite Organizer: https://www.eventbrite.com/organizer/overview/ — ticketing, payments, promotion, management and community growth.
- **E3** Eventbrite nonprofit: https://www.eventbrite.com/blog/nonprofit-event-planning/ — awareness, fundraising and nonprofit strategy.
- **P1** Partiful wedding: https://partiful.com/wedding-invitations — sharing by text, email or link and real-time RSVPs.
- **P2** Partiful invitations: https://partiful.com/invitations/free-invite-website — birthday, dinner, graduation and holiday templates.
- **P3** Partiful maker: https://partiful.com/free-invitation-maker — weddings, baby showers, reunions and other celebrations.
- **C1** Cvent Visual Showcase: https://visualshowcase.cvent.com/ — sector solutions for hospitality, finance, healthcare, associations and nonprofits.
- **C2** Cvent hospitality: https://visualshowcase.cvent.com/hospitality.html — hospitality solutions and custom themes.
- **C3** Cvent onsite: https://visualshowcase.cvent.com/on-site-solutions.html — on-site services and enterprise events.
- **S1** Swoogo examples: https://swoogo.events/blog/event-landing-page-examples/ — examples of real event landing pages.
- **G1** Growform examples: https://www.growform.co/landing-page-examples/event/ — one registration goal with few distractions for conferences, workshops, launches, networking and summits.

> Each entry cites two or three sources by the codes above.

## By Event Type

### VIP & BRAND

#### 1. Client & VIP events
- **URL:** `/event-types/client-and-vip-events`
- **Purpose:** Show how a host can handle private invitations, approvals and special guest services.
- **Archetype:** premium solution page organized around the guest experience.
- **Order:** hero and demo → trust and logos → VIP needs → invitation, RSVP and arrival → personalization and approval → concierge and privacy → sample experience → testimonial → FAQ → closing action.
- **Components:** personalized invitation mockup, RSVP status, access tier, host dashboard and testimonial; **inputs:** licensed hospitality photography, sample itinerary, roles, permissions and security evidence.
- **Mobile:** persistent action, swipeable journey cards, expandable tiers and portrait crops.
- **Sources:** C1, C2, E2.
- **Adapt:** Show the guest journey and operational evidence. **Avoid:** Black-and-gold clichés, unsupported security claims and borrowed logos or photos.

#### 2. Customer appreciation
- **URL:** `/event-types/customer-appreciation`
- **Purpose:** Help brands measure how appreciation affects retention and relationships.
- **Archetype:** campaign/use-case page.
- **Order:** outcome → experience types → invitation segments → registration → engagement and reminders → idea gallery → follow-up metrics → story → FAQ → closing action.
- **Components:** segment cards, invitation preview, reminder timeline and feedback/NPS card; **inputs:** customer profiles, event photos, sample survey and metric definitions.
- **Mobile:** scrolling segment filters, vertical timeline and two-column metrics.
- **Sources:** E2, G1, S1.
- **Adapt:** Choose one action and follow up with the community. **Avoid:** Guaranteed ROI, invented testimonials and aggressive discounts.

#### 3. Employee appreciation
- **URL:** `/event-types/employee-appreciation`
- **Purpose:** Make recognition inclusive across locations.
- **Archetype:** internal-experience solution page.
- **Order:** hero → cultural outcomes → format onsite/hybrid → nomination/RSVP journey → dietary/accessibility → recognition moments → admin/reporting → case proof → FAQ → footer CTA.
- **Components:** nomination form, household RSVP, awards agenda and accessibility controls; **inputs:** internal policy, award categories, venue access information and approved team images.
- **Mobile:** agenda accordion, form one-field-per-row, no hover dependencies.
- **Sources:** E1, E2, C3.
- **Adapt:** Offer flexible formats and support attendees. **Avoid:** Token imagery, humiliating rankings and exposed HR data.

#### 4. Brand activations
- **URL:** `/event-types/brand-activations`
- **Purpose:** Show how a brand can gather leads and keep a consistent experience through follow-up.
- **Archetype:** visual campaign landing page.
- **Order:** hero immersive → activation formats → branded registration → QR/on-site journey → engagement modules → lead consent/sync → analytics → activation examples → FAQ → footer CTA.
- **Components:** theme preview, QR pass, lead form, live metrics and integration logos; **inputs:** original campaign artwork, consent language, KPI definitions and device mockups.
- **Mobile:** respect reduced motion, keep the QR code large, support gallery swipes and keep the form short.
- **Sources:** E2, C3, S1.
- **Adapt:** Use a visual story and measurable steps. **Avoid:** Imitating famous campaigns, heavy autoplay and dark neon styling at odds with the brief.

#### 5. Product launches
- **URL:** `/event-types/product-launches`
- **Purpose:** Turn curiosity into registrations, attendance and product interest.
- **Archetype:** launch/event conversion page.
- **Order:** hero reveal + date → value/teaser → speaker/demo lineup → agenda → attendance modes → registration → reminder/content follow-up → social proof → FAQ → footer CTA.
- **Components:** optional countdown, speaker cards, agenda, stream or venue details and waitlist; **inputs:** approved product teaser, biographies, schedule and capacity.
- **Mobile:** countdown compact, speaker carousel accessible, agenda accordion, CTA sticky.
- **Sources:** G1, S1, E2.
- **Adapt:** Use one conversion goal and reveal details gradually. **Avoid:** Artificial scarcity or deadlines, unsupported claims and borrowed launch copy.

### CORPORATE & CONFERENCES

#### 6. Conferences
- **URL:** `/event-types/conferences`
- **Purpose:** Show how complex agendas and different attendee types could work.
- **Archetype:** flagship conference solution.
- **Order:** hero register/demo → proof scale → attendee journey → agenda/multi-track → speakers → ticket/tier → sponsors/exhibitors → app/check-in → analytics → case study → FAQ → footer CTA.
- **Components:** track filter, speaker grid, ticket comparison, sponsor slots, badge/check-in; **inputs:** structured agenda, bios/headshots, venue map, tiers, sponsor assets.
- **Mobile:** agenda by day, filter drawer, tier cards and a two-column speaker grid.
- **Sources:** E1, E2, G1.
- **Adapt:** Give registration priority and organize details by importance. **Avoid:** Shrinking a desktop agenda, unexplained logos and excessive motion.

#### 7. Summits & forums
- **URL:** `/event-types/summits-and-forums`
- **Purpose:** Present informed discussion and carefully arranged networking.
- **Archetype:** thought-leadership event page.
- **Order:** hero thesis → themes → conveners/speakers → discussion formats → agenda → audience/profile → networking → registration/application → past insights → FAQ → footer CTA.
- **Components:** theme cards, moderator bios, roundtable capacity, application form; **inputs:** editorial thesis, credentials, Chatham House/privacy rules, agenda.
- **Mobile:** summarize the main argument, collapse biographies and let applicants save progress.
- **Sources:** E1, G1, S1.
- **Adapt:** Organize credible editorial material by theme. **Avoid:** Empty jargon, unverified speaker credentials and treating private forums as public ticket sales.

#### 8. Tradeshows & expos
- **URL:** `/event-types/tradeshows-and-expos`
- **Purpose:** Let visitors, exhibitors and sponsors find their own paths.
- **Archetype:** marketplace/expo hub.
- **Order:** hero → audience paths → categories → exhibitor directory → floor plan → program/demos → ticket/register → exhibitor lead capture → sponsor proof → logistics → FAQ → footer CTA.
- **Components:** searchable directory, floor map, booth profile, meeting booking, QR scan; **inputs:** exhibitor records, categories, booth coordinates, sponsor tiers.
- **Mobile:** search sticky, map fullscreen/pinch, filters bottom sheet, saved booths.
- **Sources:** E1, E2, C3.
- **Adapt:** Branch by audience and make the directory easy to search. **Avoid:** Image-only floor plans, undisclosed paid ranking and scanning without consent.

#### 9. Sales kickoffs
- **URL:** `/event-types/sales-kickoffs`
- **Purpose:** Connect kickoff sessions with training, motivation and internal evaluation.
- **Archetype:** internal program solution.
- **Order:** hero outcomes → program pillars → personalized tracks → agenda → speakers/leaders → travel & RSVP → training resources → engagement → attendance/feedback → proof → FAQ → footer CTA.
- **Components:** role-based agenda, travel form, resource gate, poll, optional leaderboard; **inputs:** territories/roles, non-sensitive targets, logistics, leader media.
- **Mobile:** “my agenda” first, offline-ready essentials, push/reminder cards.
- **Sources:** E1, E2, C3.
- **Adapt:** Tailor the agenda to each role. **Avoid:** Exposing confidential figures, manipulative games and public dashboards.

#### 10. Workshops & classes
- **URL:** `/event-types/workshops-and-classes`
- **Purpose:** Help people choose a session and reserve a limited place.
- **Archetype:** class catalog + conversion page.
- **Order:** hero/search → learning outcomes → class catalog → instructor → schedule/capacity → prerequisites/materials → pricing/register → reminder/resources → reviews → FAQ → footer CTA.
- **Components:** date/level filter, seat count, instructor card, materials checklist; **inputs:** syllabus, levels, duration, capacity, cancellation policy.
- **Mobile:** filter drawer, class cards, calendar add, short checkout.
- **Sources:** E1, E2, G1.
- **Adapt:** State outcomes and prerequisites. **Avoid:** False urgency, hidden fees and unclear levels.

### MARKETING & INTERNAL

#### 11. Field marketing
- **URL:** `/event-types/field-marketing`
- **Purpose:** Show repeatable local campaigns with central attribution.
- **Archetype:** distributed campaign solution.
- **Order:** hero → campaign model → local page templating → lead routing → event journey → integrations → portfolio dashboard → ROI/reporting → story → FAQ → footer CTA.
- **Components:** multi-event map, locked brand blocks, UTM/source, CRM sync; **inputs:** regions, campaign taxonomy, consent, attribution rules.
- **Mobile:** map/list toggle, local CTA prominent, compact forms.
- **Sources:** E2, C1, G1.
- **Adapt:** Combine shared oversight with local flexibility. **Avoid:** Unexplained attribution, heavy maps and excessive lead forms.

#### 12. Networking events
- **URL:** `/event-types/networking-events`
- **Purpose:** Explain the value of the connections before registration.
- **Archetype:** community/network event page.
- **Order:** hero audience/value → who-you’ll-meet → format → agenda → host/facilitator → matching/preferences → RSVP → safety/code of conduct → past community proof → FAQ → footer CTA.
- **Components:** attendee archetypes, topic tags, matching form, code of conduct; **inputs:** aggregate audience profile, hosts, rules, venue.
- **Mobile:** preference chips, QR contact opt-in, agenda concise.
- **Sources:** E1, G1, P2.
- **Adapt:** Describe the community and how people meet. **Avoid:** Showing attendees without consent, vanity counts and forced contact sharing.

#### 13. Internal meetings & trainings
- **URL:** `/event-types/internal-meetings-and-trainings`
- **Purpose:** Give staff one place for attendance and learning.
- **Archetype:** authenticated/internal event hub.
- **Order:** hero/context → objectives → personalized agenda → facilitator/materials → RSVP/attendance mode → prework → day-of access → assessment/resources → reporting → support → footer CTA.
- **Components:** SSO/access, prework checklist, attendance, quiz/certificate; **inputs:** employee segments, curriculum, permissions, retention policy.
- **Mobile:** authenticated quick access, offline agenda, large check-in button.
- **Sources:** E1, E2, C3.
- **Adapt:** Organize the hub around staff tasks. **Avoid:** Public indexing, excess employee data and decorative marketing.

#### 14. Team building & offsites
- **URL:** `/event-types/team-building-and-offsites`
- **Purpose:** Simplify activities, travel choices and participant needs.
- **Archetype:** itinerary + participant logistics page.
- **Order:** hero → goals/theme → itinerary → activity choices → venue/travel → RSVP/preferences → accessibility/safety → facilitator → gallery/proof → FAQ → footer CTA.
- **Components:** itinerary, travel form, activity opt-in, emergency contact privacy; **inputs:** timings, transport, risk notes, dietary/accessibility.
- **Mobile:** day tabs, map deep links, emergency info pinned.
- **Sources:** E1, P2, C2.
- **Adapt:** Make the itinerary easy to follow. **Avoid:** Forced participation, public medical details and misleading destination imagery.

#### 15. Investor & shareholder
- **URL:** `/event-types/investor-and-shareholder`
- **Purpose:** Support verified registration, documents, voting, proxy rights and an audit trail.
- **Archetype:** secure stakeholder meeting portal.
- **Order:** formal hero → meeting notice → eligibility/access → agenda/resolutions → documents → registration/proxy → attendance instructions → governance/security → support → footer CTA.
- **Components:** identity verification, document versions, deadline, voting status; **inputs:** legal notice, record date, resolutions, privacy/security evidence.
- **Mobile:** secure session, documents readable/downloadable, deadlines prominent.
- **Sources:** C1, C3, E2.
- **Adapt:** Make actions clear, traceable and role-based. **Avoid:** Legal guarantees, investment hype and public access to sensitive documents.

#### 16. Holiday parties
- **URL:** `/event-types/holiday-parties`
- **Purpose:** Plan an organization’s celebration with replies, companions, meals and transport.
- **Archetype:** branded internal invitation.
- **Order:** festive hero → essentials → theme/experience → RSVP + plus-one → food/access needs → schedule → venue/transport → policy/safety → gallery → FAQ → footer CTA.
- **Components:** guest rules, menu selector, shuttle slots, dress guidance; **inputs:** original festive art, capacity, policies, venue map.
- **Mobile:** RSVP above fold, add-to-calendar/map, minimal animation.
- **Sources:** P2, P3, E2.
- **Adapt:** Use playful templates and timely reminders. **Avoid:** Default religious symbols, inaccessible motion and unclear guest limits.

### FUNDRAISING & TICKETED

#### 17. Galas & benefit dinners
- **URL:** `/event-types/galas-and-benefit-dinners`
- **Purpose:** Connect the mission with ticket, table and donation choices.
- **Archetype:** fundraising conversion page.
- **Order:** hero mission + donate/ticket → impact proof → evening program → honorees → ticket/table tiers → auction/donation → venue/menu → sponsors → transparency → FAQ → footer CTA.
- **Components:** impact metrics, table selector, donation amounts, sponsor wall; **inputs:** audited impact facts, beneficiary consent, tiers, tax wording.
- **Mobile:** distinguish the two actions, show pricing tiers as cards and offer a short donation checkout.
- **Sources:** E3, E2, C1.
- **Adapt:** Explain the mission before the mechanics and make choices clear. **Avoid:** Exploitative images, manipulative donation flows and false impact claims.

#### 18. Donor stewardship
- **URL:** `/event-types/donor-stewardship`
- **Purpose:** Strengthen donor relationships with personal invitations and impact reports.
- **Archetype:** invitation-only impact briefing.
- **Order:** hero thank-you → impact update → event purpose → program/speakers → personalized RSVP → access/preferences → host note → follow-up resources → privacy → footer CTA.
- **Components:** personalized salutation, impact cards, donor segment access, follow-up pack; **inputs:** verified outcomes, permissions, host message, segmentation rules.
- **Mobile:** personal RSVP immediate, impact cards concise, privacy visible.
- **Sources:** E3, C1, E2.
- **Adapt:** Pair gratitude with evidence. **Avoid:** Naming donors without permission, immediate upsells and guilt.

#### 19. Shows & performances
- **URL:** `/event-types/shows-and-performances`
- **Purpose:** Help people choose tickets by program, performer, time and seat.
- **Archetype:** performance ticketing page.
- **Order:** poster hero → synopsis → dates/showtimes → cast/artist → media teaser → tickets/seating → venue/accessibility → policies → reviews → FAQ → footer CTA.
- **Components:** showtime selector, seating map, trailer, age/access labels; **inputs:** licensed key art/media, cast credits, inventory, venue rules.
- **Mobile:** showtime sticky, seat map zoom/list alternative, wallet ticket.
- **Sources:** E1, E2, S1.
- **Adapt:** Lead with the program. **Avoid:** Unlicensed media, hidden fees and inaccessible seat maps.

#### 20. Community events
- **URL:** `/event-types/community-events`
- **Purpose:** Make a local event easy for everyone to find, trust and attend.
- **Archetype:** civic/community information page.
- **Order:** hero essentials → why join → activities → schedule → community partners → RSVP/free ticket → location/transit → accessibility/language/safety → updates → FAQ → footer CTA.
- **Components:** map, multilingual info, accessibility icons, partner cards, volunteer CTA; **inputs:** local photos with consent, transit, weather plan, contact.
- **Mobile:** essentials first, low-bandwidth images, tap-to-map/call, language switch.
- **Sources:** E1, E2, P2.
- **Adapt:** Give inclusive, practical details. **Avoid:** App-only access, insider jargon and missing contingency plans.

## By Industry

### BUSINESS & FINANCE

#### 21. Enterprise
- **URL:** `/event-types/enterprise`
- **Purpose:** Answer buyer questions about oversight, scale, integration and service.
- **Archetype:** enterprise solution page.
- **Order:** hero demo → customer proof → use cases → platform workflow → governance/security → integrations → scale/reporting → services → case study → FAQ/procurement → footer CTA.
- **Components:** architecture diagram, roles, SSO, integrations, SLA evidence; **inputs:** verified scale metrics, compliance docs, enterprise stories.
- **Mobile:** diagrams stacked, proof cards, demo form short.
- **Sources:** C1, C3, E2.
- **Adapt:** Layer evidence around the buyer’s concerns. **Avoid:** Unlicensed logos, unsupported enterprise claims and long feature lists.

#### 22. Businesses
- **URL:** `/event-types/businesses`
- **Purpose:** Show how one tool could support customer, team and partner events.
- **Archetype:** SMB/mid-market solution overview.
- **Order:** hero → jobs-to-be-done → use-case cards → setup workflow → core tools → templates → reporting → pricing path → story → FAQ → footer CTA.
- **Components:** use-case switcher, setup steps, template preview, dashboard; **inputs:** company-size scenarios, time-saving evidence, template assets.
- **Mobile:** use-case cards swipe, CTA persistent, comparison simplified.
- **Sources:** E2, G1, S1.
- **Adapt:** Explain speed and value plainly. **Avoid:** Universal claims, misleading prices and invented productivity numbers.

#### 23. Financial services
- **URL:** `/event-types/financial-services`
- **Purpose:** Connect the client experience to compliance and record keeping.
- **Archetype:** regulated-industry solution.
- **Order:** hero → event use cases → client journey → approvals/permissions → data/security → communications archive → analytics/integrations → proof → FAQ → footer CTA.
- **Components:** approval flow, role matrix, consent logs, audit/export; **inputs:** legally reviewed compliance mapping, security docs, use cases.
- **Mobile:** secure authentication, redacted previews, accessible documents.
- **Sources:** C1, C3, E2.
- **Adapt:** Lead with evidence about risks. **Avoid:** Unheld certifications, investment advice and decorative security badges.

#### 24. Agencies
- **URL:** `/event-types/agencies`
- **Purpose:** Show how agencies can reuse workflows across branded client projects.
- **Archetype:** agency operations solution.
- **Order:** hero → client challenges → workspace model → templates/brand control → approvals → campaign portfolio → reporting/export → collaboration → case proof → FAQ → footer CTA.
- **Components:** account switcher, client permissions, template library, report export; **inputs:** permission model, sample anonymized portfolio, workflow timings.
- **Mobile:** approvals/actions first, portfolio list, no dense dashboard.
- **Sources:** E2, C1, S1.
- **Adapt:** Illustrate each step of the workflow. **Avoid:** Unsupported white-label promises, unapproved client work and vanity metrics.

### MISSION-DRIVEN

#### 25. Nonprofits & foundations
- **URL:** `/event-types/nonprofits-and-foundations`
- **Purpose:** Connect awareness, community, ticketing, donors and impact.
- **Archetype:** mission-sector solution page.
- **Order:** hero → mission use cases → supporter journey → registration/donation → volunteer/communications → impact reporting → affordability/trust → story → FAQ → footer CTA.
- **Components:** donation/ticket flow, volunteer form, impact dashboard; **inputs:** verified impact, tax wording, donor consent, accessibility.
- **Mobile:** donate/register split CTA, lightweight story media.
- **Sources:** E3, C1, E2.
- **Adapt:** Let the mission guide the main action. **Avoid:** Exploitative imagery, inflated impact and preselected recurring donations.

#### 26. Healthcare
- **URL:** `/event-types/healthcare`
- **Purpose:** Support conferences, education and community outreach while protecting privacy.
- **Archetype:** regulated healthcare event solution.
- **Order:** hero → event scenarios → audience journeys → registration credentials → agenda/CME → accessibility → privacy/security → integrations/reporting → evidence → FAQ → footer CTA.
- **Components:** credential fields, session credits, consent, accessible format; **inputs:** accreditation facts, privacy review, speaker disclosures.
- **Mobile:** credentials resumable, agenda personal, never expose health data.
- **Sources:** C1, C3, E1.
- **Adapt:** Offer distinct routes by audience. **Avoid:** Medical claims, patient images without consent and unnecessary diagnoses.

#### 27. Associations & membership
- **URL:** `/event-types/associations-and-membership`
- **Purpose:** Help members participate, learn and see the value of renewal.
- **Archetype:** membership event ecosystem page.
- **Order:** hero → member value → event portfolio → member/nonmember registration → education/credits → networking → chapters → integrations/reporting → story → FAQ → footer CTA.
- **Components:** member lookup, pricing state, chapter filter, CE credits; **inputs:** member rules, chapter data, accreditation, CRM mapping.
- **Mobile:** member sign-in simple, chapter/location filter, wallet credentials.
- **Sources:** C1, E1, E2.
- **Adapt:** Show the member lifecycle and relevant segments. **Avoid:** Unclear eligibility, public member directories and manipulative renewal prompts.

#### 28. Government & NGO
- **URL:** `/event-types/government-and-ngo`
- **Purpose:** Support inclusive consultations, forums, training and events for multiple stakeholder groups.
- **Archetype:** public-sector solution page.
- **Order:** hero → scenarios → stakeholder journeys → multilingual registration → accessibility → communications → privacy/governance → reporting/export → deployment/support → FAQ → footer CTA.
- **Components:** language selector, public/private access, accessibility statement, audit export; **inputs:** procurement/security facts, locales, data residency facts if true.
- **Mobile:** low bandwidth, WCAG-first, printable/offline alternative.
- **Sources:** C1, C3, E1.
- **Adapt:** Show who can take part and how decisions are made. **Avoid:** Political endorsements, unsupported compliance claims and app-only participation.

### EDUCATION & FAITH

#### 29. Higher education
- **URL:** `/event-types/higher-education`
- **Purpose:** Organize recruitment, alumni, academic and campus events.
- **Archetype:** multi-audience education solution.
- **Order:** hero → audience/use-case selector → event portfolio → registration → campus logistics → communications → alumni/student data integration → analytics → campus story → FAQ → footer CTA.
- **Components:** audience paths, campus map, session booking, guardian/alumni fields; **inputs:** campus imagery, calendars, accessibility, FERPA/local privacy review.
- **Mobile:** audience chooser first, map deep links, schedule by day.
- **Sources:** E1, C1, E2.
- **Adapt:** Separate routes by audience. **Avoid:** Mixing prospect and student data, inaccessible maps and treating every event as graduation.

#### 30. K–12 schools
- **URL:** `/event-types/k-12-schools`
- **Purpose:** Make school events safe and clear for guardians, students and staff.
- **Archetype:** family-facing school event solution.
- **Order:** hero → event examples → guardian journey → household RSVP → permissions/payment → schedule/location → safety/accessibility → reminders → admin reporting → FAQ → footer CTA.
- **Components:** household form, guardian consent, pickup rules, payment/waiver; **inputs:** safeguarding policy, age rules, emergency contacts, translations.
- **Mobile:** guardian-first form, large tap targets, SMS-friendly links.
- **Sources:** E2, P2, C3.
- **Adapt:** Use households and clear practical instructions. **Avoid:** Child images or data without consent, public class lists and complex sign-up.

#### 31. Independent schools
- **URL:** `/event-types/independent-schools`
- **Purpose:** Support admissions, fundraising, alumni and community calendars under the school’s identity.
- **Archetype:** school advancement solution.
- **Order:** hero → admissions/advancement use cases → branded journey → event portfolio → RSVP/ticket/donation → household/alumni data → communications → reporting → story → FAQ → footer CTA.
- **Components:** use-case tabs, family RSVP, giving option, CRM export; **inputs:** school brand assets, privacy/consent, alumni segmentation.
- **Mobile:** use-case tabs dropdown, fast RSVP, payment wallet.
- **Sources:** C1, E3, E2.
- **Adapt:** Keep related journeys consistent. **Avoid:** Elitist clichés, exposed child data and donation pressure at required events.

#### 32. Religious organizations
- **URL:** `/event-types/religious-organizations`
- **Purpose:** Handle worship, gatherings, classes, volunteering and giving with care.
- **Archetype:** faith-community event solution.
- **Order:** inclusive hero → gathering types → community journey → household RSVP → schedule/ritual context → accessibility/childcare → volunteer/giving optional → communications → privacy → FAQ → footer CTA.
- **Components:** recurring schedule, household fields, childcare, optional donation; **inputs:** approved cultural imagery, ritual guidance, safeguarding, language.
- **Mobile:** recurring-date selector, map/contact, low-friction household RSVP.
- **Sources:** P2, P3, E2.
- **Adapt:** Respect local practice and explain logistics. **Avoid:** Assumed rituals, generic religious symbols and preselected gifts.

### VENUES & MEDIA

#### 33. Hospitality & venues
- **URL:** `/event-types/hospitality-and-venues`
- **Purpose:** Show the path from venue inquiry to the guest experience.
- **Archetype:** venue/hospitality B2B solution.
- **Order:** hero → venue outcomes → inquiry/proposal → event page/RSVP → room/meal needs → onsite → portfolio/calendar → integrations/reporting → proof → FAQ → footer CTA.
- **Components:** inquiry form, space cards, proposal preview, occupancy/calendar; **inputs:** venue photos/floorplans, capacity, packages, accessibility.
- **Mobile:** gallery optimized, compare spaces cards, click-to-contact.
- **Sources:** C2, C1, E2.
- **Adapt:** Pair venue images with operational steps. **Avoid:** Misleading wide-angle photos, unclear capacity and pricing for unavailable packages.

#### 34. Bars & restaurants
- **URL:** `/event-types/bars-and-restaurants`
- **Purpose:** Help visitors book private dining, tastings and ticketed experiences.
- **Archetype:** hospitality booking/event page.
- **Order:** hero food/space → event formats → menus/packages → dates/capacity → dietary/accessibility → booking/ticket flow → location → social proof → policies → footer CTA.
- **Components:** menu cards, space gallery, availability, deposit/ticket; **inputs:** current menus/prices, allergen process, licensed food photos, cancellation policy.
- **Mobile:** call/book CTA sticky, menus as HTML not PDF-only, map.
- **Sources:** C2, E2, P2.
- **Adapt:** Use original food photography and direct booking. **Avoid:** PDF-only menus, hidden minimum spend and unverified allergy guarantees.

#### 35. Real estate
- **URL:** `/event-types/real-estate`
- **Purpose:** Route inquiries for open houses, broker events, launches and investor meetings.
- **Archetype:** property event campaign page.
- **Order:** hero property/event → key facts → gallery/tour → date slots → host/agent → RSVP/qualification → map/parking → consent/follow-up → analytics/CRM → FAQ → footer CTA.
- **Components:** slot booking, property cards, map, lead consent; **inputs:** accurate listing facts, licensed photos, disclosures, availability.
- **Mobile:** swipe gallery, slot selection, tap-to-map/contact.
- **Sources:** E2, G1, C1.
- **Adapt:** Connect the property gallery to booking. **Avoid:** Misleading renders, discriminatory qualification and forced marketing consent.

#### 36. Media & publishing
- **URL:** `/event-types/media-and-publishing`
- **Purpose:** Invite readers to attend, subscribe or join the community.
- **Archetype:** editorial event portfolio solution.
- **Order:** hero → event franchises → topics → upcoming events → speakers/authors → registration/subscriber benefits → content archive → sponsors → audience analytics → FAQ → footer CTA.
- **Components:** editorial cards, topic filters, subscriber state, archive media; **inputs:** original covers/art, rights-cleared author media, subscription rules.
- **Mobile:** feed-like cards, filters, readable long-form, audio/video captions.
- **Sources:** S1, E2, G1.
- **Adapt:** Make events easy to find in editorial content and reuse approved material. **Avoid:** Copying a masthead, autoplay and unclear sponsorship.

## Personal Events

### WEDDINGS

#### 37. Weddings
- **URL:** `/event-types/weddings`
- **Purpose:** Help couples share their story and details and manage household replies.
- **Archetype:** personal wedding website + RSVP.
- **Order:** hero names/date → story → events/timeline → venue/travel → household RSVP → wedding party → gifts optional → gallery → FAQ/dress code → footer CTA.
- **Components:** multi-event RSVP, plus-one, meal, map, add-calendar; **inputs:** couple-approved photos, names/dates, venue, privacy and gift choices.
- **Mobile:** RSVP prominent, timeline vertical, images responsive, map/calendar actions.
- **Sources:** P1, P2, P3.
- **Adapt:** Offer quick sharing, live RSVP updates and personal stories. **Avoid:** Copying Partiful, assuming every layout must look bridal and public guest information.

#### 38. Wedding anniversaries
- **URL:** `/event-types/wedding-anniversaries`
- **Purpose:** Celebrate a marriage over time and welcome multiple generations.
- **Archetype:** commemorative story invitation.
- **Order:** hero milestone → then/now story → photo timeline → celebration details → household RSVP → tribute/messages → travel/accessibility → FAQ → footer CTA.
- **Components:** timeline, archival gallery, message collection, household RSVP; **inputs:** digitized photos with consent, dates, family names, venue.
- **Mobile:** timeline single column, photo compression, voice/message simple.
- **Sources:** P1, P2, P3.
- **Adapt:** Let memories guide the story. **Avoid:** Fabricated nostalgia, excessive photo effects and assumed gifts.

#### 39. Bridal showers
- **URL:** `/event-types/bridal-showers`
- **Purpose:** Explain the activities, hosts, optional registry and RSVP.
- **Archetype:** themed personal invitation.
- **Order:** hero honoree/date → host note → theme/activities → details → RSVP → menu/dietary → registry optional → travel/FAQ → footer CTA.
- **Components:** host card, RSVP, dietary, activity preview, optional registry; **inputs:** honoree-approved photos, host contacts, original theme artwork.
- **Mobile:** details/RSVP first, registry clearly optional, map action.
- **Sources:** P3, P2, P1.
- **Adapt:** Offer several approaches to the occasion. **Avoid:** Gender stereotypes, pressure to give and copied decorative assets.

### MILESTONES

#### 40. Birthdays
- **URL:** `/event-types/birthdays`
- **Purpose:** Make invitations expressive, quick to create and easy to answer.
- **Archetype:** playful invitation + RSVP.
- **Order:** hero celebrant/date → essential details → theme/activities → RSVP/plus-one → food/access → venue/map → photos/messages → FAQ → footer CTA.
- **Components:** age/privacy toggle, RSVP, reminders, playlist/photo prompt; **inputs:** approved portrait, theme, guardian details if minor.
- **Mobile:** one-screen essentials, large RSVP, share link, reduced motion.
- **Sources:** P2, P3, P1.
- **Adapt:** Keep setup short and the event page playful. **Avoid:** Public child age or location, visual overload and mandatory accounts.

#### 41. Anniversary parties
- **URL:** `/event-types/anniversary-parties`
- **Purpose:** Mark a relationship or organization milestone without assuming the context.
- **Archetype:** flexible milestone invitation.
- **Order:** hero milestone → story → program → details → RSVP → tributes/gallery → food/access → FAQ → footer CTA.
- **Components:** milestone label customizable, story blocks, message wall, RSVP; **inputs:** participant-approved story/photos, schedule, venue.
- **Mobile:** concise story, vertical gallery, message moderation.
- **Sources:** P2, P3, S1.
- **Adapt:** Use modular storytelling. **Avoid:** Wedding assumptions, unmoderated public messages and clichés.

#### 42. Reunions
- **URL:** `/event-types/reunions`
- **Purpose:** Reconnect a group, collect household and travel details and share updates.
- **Archetype:** reunion community hub.
- **Order:** hero group/year → why gather → itinerary → who’s attending opt-in → household RSVP → travel/stay → memory archive → updates/contact → FAQ → footer CTA.
- **Components:** cohort fields, attendee visibility consent, itinerary, upload moderation; **inputs:** archival photos, cohort list permission, lodging info.
- **Mobile:** invite-code access, attendee opt-in, easy upload, itinerary tabs.
- **Sources:** P2, P3, E1.
- **Adapt:** Support coordination within the community. **Avoid:** Exposing contacts, tagging faces and unmoderated archives.

#### 43. Graduations
- **URL:** `/event-types/graduations`
- **Purpose:** Celebrate the graduate while distinguishing the ceremony from the party.
- **Archetype:** milestone invitation with multi-event schedule.
- **Order:** hero graduate → achievement story → ceremony vs party → schedule/tickets → RSVP → venue/parking → gallery/messages → gifts optional → FAQ → footer CTA.
- **Components:** multi-event attendance, ticket allocation, message wall, map; **inputs:** graduate consent, school naming rules, ceremony ticket limits.
- **Mobile:** event switch clear, ticket info pinned, photo consent.
- **Sources:** P2, P3, P1.
- **Adapt:** Allow one invitation to describe several gatherings. **Avoid:** School trademark misuse, public student details and unclear ceremony admission.

### FAITH & CULTURAL

#### 44. Aqiqah & Khitanan
- **URL:** `/event-types/aqiqah-and-khitanan`
- **Purpose:** Explain a family thanksgiving with respect, personal detail and practical information.
- **Archetype:** culturally specific family invitation.
- **Order:** name and date → family introduction → meaning and occasion → schedule → location → household RSVP → food and access → prayers and wishes → FAQ → closing action.
- **Components:** choice of occasion, family name, map, RSVP and moderated wishes; **inputs:** reviewed family text, licensed photographs and local cultural or religious details.
- **Mobile:** details and map first, legible Arabic if used, short household form.
- **Sources:** P2, P3, E2 (invitation and RSVP patterns only; consult local Indonesian reviewers).
- **Adapt:** Reuse general RSVP and reminder patterns. **Avoid:** Treating aqiqah and khitanan as the same rite, stereotyped ornaments and child photos without consent.

#### 45. Syukuran
- **URL:** `/event-types/syukuran`
- **Purpose:** Offer a neutral format for families or communities to give thanks.
- **Archetype:** flexible intimate gathering invitation.
- **Order:** hero occasion/date → note from host → reason/context → schedule → location → RSVP → food/access → wishes → FAQ → footer CTA.
- **Components:** custom occasion label, host note, RSVP, map, wishes; **inputs:** host-approved wording, accurate schedule, cultural review.
- **Mobile:** short introduction, RSVP and map visible immediately, lightweight sharing.
- **Sources:** P2, P3, E2.
- **Adapt:** Keep the template flexible. **Avoid:** Imposed rituals, generic religious copy and heavy animation.

#### 46. Baby showers
- **URL:** `/event-types/baby-showers`
- **Purpose:** Plan activities, dietary choices and an optional registry while respecting family privacy.
- **Archetype:** intimate celebration invite.
- **Order:** hero parent(s)/date → host note → theme/activities → details → RSVP → dietary/access → registry optional → photo/privacy guidance → FAQ → footer CTA.
- **Components:** RSVP, activity poll, dietary, registry link optional; **inputs:** family-approved details, original theme art, host contact.
- **Mobile:** RSVP immediate, registry secondary, no auto-shared photos.
- **Sources:** P3, P2, P1.
- **Adapt:** Offer varied formats and immediate RSVP feedback. **Avoid:** Gender assumptions, gift pressure and pregnancy or health details.

#### 47. Gender reveals
- **URL:** `/event-types/gender-reveals`
- **Purpose:** Set clear expectations for the reveal, including privacy and safety.
- **Archetype:** suspense-led personal invitation.
- **Order:** hero date/teaser → host note → safe activity plan → schedule → RSVP → location → food/access → privacy/photo rules → FAQ → footer CTA.
- **Components:** countdown optional, RSVP, prediction poll optional, safety note; **inputs:** safe plan, venue permission, family-approved terminology.
- **Mobile:** motion minimal, safety info visible, RSVP simple.
- **Sources:** P3, P2, E2.
- **Adapt:** Build anticipation while making logistics easy. **Avoid:** Encouraging pyrotechnics, binary stereotypes and public child or pregnancy data.

### CELEBRATIONS

#### 48. Holiday gatherings
- **URL:** `/event-types/holiday-gatherings`
- **Purpose:** Bring family and friends together across traditions with meal planning, travel and RSVP.
- **Archetype:** seasonal gathering invite.
- **Order:** hero holiday-neutral → host note → details → activities/traditions → household RSVP → potluck/menu → travel/stay → accessibility → FAQ → footer CTA.
- **Components:** potluck signup, household RSVP, travel card, tradition customizer; **inputs:** original seasonal assets, food plan, host rules.
- **Mobile:** potluck list live, map, share link, reduced animation.
- **Sources:** P2, P3, P1.
- **Adapt:** Make room for different holidays. **Avoid:** Defaulting to one religion, duplicate dish reservations and borrowed artwork.

#### 49. Retirement parties
- **URL:** `/event-types/retirement-parties`
- **Purpose:** Honor a career and welcome colleagues and family.
- **Archetype:** tribute event invitation.
- **Order:** hero honoree → career story/timeline → host/program → details → RSVP → tribute submissions → venue/access → gift guidance optional → FAQ → footer CTA.
- **Components:** career timeline, moderated messages/video, RSVP segments; **inputs:** employer-approved facts/assets, honoree consent, archive media.
- **Mobile:** timeline single column, upload easy, moderation states.
- **Sources:** P2, P3, E2.
- **Adapt:** Build the story around tributes. **Avoid:** Confidential work history, jokes or assumptions about age and unmoderated public uploads.

#### 50. Celebrations of life
- **URL:** `/event-types/celebrations-of-life`
- **Purpose:** Share memorial details quietly and handle replies and memories with care.
- **Archetype:** restrained memorial information page.
- **Order:** quiet opening with name and date → family note → service and program → location or stream → optional RSVP → obituary and legacy → memories → flowers or donations → access and support → gentle closing action.
- **Components:** privacy controls, stream access, moderated memories, donation preference; **inputs:** family-approved portrait/text, service facts, consent, support contacts.
- **Mobile:** clear type, no celebratory motion, tap for directions or the stream, simple RSVP.
- **Sources:** P2, P3, E2 (invitation and RSVP mechanics only; the family must review the tone).
- **Adapt:** Explain logistics and allow private sharing. **Avoid:** Urgent marketing, games, automatic publication of memories and prominent sales prompts.

## Guidelines for a later design phase
1. The historical Vienne brief called for light surfaces, restrained pink accents, Manrope, modern editorial layouts and 8–11 px corners. Vary imagery and information architecture rather than brand identity.
2. Pick one primary action for the context: create, request a demo, register, reply, buy a ticket or donate. Do not compete for all of them at once.
3. Scale, ROI, security, compliance, impact, accreditation and accessibility claims require internal evidence.
4. Obtain rights and verify photographs, logos, quotes, numbers, speakers and stories. Label provisional material until then.
5. Ask local or subject experts to review cultural, faith, medical, legal, child safety and memorial content. A product reference is not a subject authority.
6. On mobile, prioritize essential information and the relevant action. Use vertical or expandable agendas, bottom-sheet filters, map and calendar links, single-column forms, lightweight media and reduced motion.
7. Borrow only general principles such as hierarchy, progressive disclosure, evidence and fewer steps. Do not copy competitors’ words, distinctive layouts, illustrations, icon sets, feature names or brand cues.

## Registry validation notes
- The historical header and registry each contained 50 items.
- Normalization replaced `&` with `and` and an en dash with `-`, as in `summits-and-forums`, `k-12-schools` and `aqiqah-and-khitanan`.
- Weddings, Birthdays, Aqiqah and Syukuran used the registry URL because `link()` ignored `_legacyHref`.
- No Event Types destination appeared twice.

## Limits of the sources
Search results supported broad patterns: Eventbrite covered ticketing, payments, promotion and management across conferences, workshops, trade shows and networking; Partiful showed multichannel sharing and real-time RSVPs for personal occasions; Cvent grouped enterprise, on-site and sector solutions; Growform emphasized a single action with few distractions. The failed extraction means the proposed layouts and section orders are not observations of the linked pages. Review sources visually before any final design and keep dated captures only where rights allow.

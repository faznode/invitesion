<!-- SUMMARY (first 7 lines — greppable) -->
# Corporate Invitation Directions & Reusable Template Taxonomy
> WHAT: Ten corporate concepts and a reusable taxonomy for the proposed Vienne invitation renderer.
> STATUS: Historical research and architectural suggestions. Neither final designs nor reproductions of reference sites.
> OWNER: Oracle
> DEPS: app/.../edit/editor.tsx, lib/invitation/detail-config.ts, app/marketing-registry.ts, template-catalog.md
> GREP: corporate, archetype, taxonomy, renderer, modules, visual-system, accessibility
> UPDATED: 2026-12-11 (English edition of the 2026-07-18 study)

## 0. How to read this study
The study looks at how guests find information, not at copying the arrangement, wording, art or identity of another site. It used four searches and a code review. The search service did not support page extraction. The links are starting points for observation, not evidence of any particular visual detail. They may have changed. These original proposals do not supersede the current template contract, launch categories or owner decisions.

**Principle:** changing color alone does not make a new template. A template combines `archetype + axes + module composition + content rules + tokens + motion policy`. Information order, opening treatment, density and core modules define the event before the palette does.

---

## 1. Ten corporate directions

### C01 — Signal Grid / Conference & Summit
- **Audience / outcome:** Professionals, press and sponsors need the theme, dates, speakers and tracks before registering.
- **Visual DNA:** Editorial technology style, 12 columns, oversized numerals and dates, fine rules and track labels. Dense but not a dashboard.
- **Palette roles:** `canvas` off-white, `ink` near-black, `brand-primary`, `track-accent` with 3–5 controlled colors, `surface`, `status`, `focus`. Reserve track colors for metadata, not body text.
- **Typography and licensing:** **Inter** for body and UI (SIL OFL 1.1) and **IBM Plex Sans Condensed** for display and data (OFL). Self-host and keep LICENSE.
- **Layout signature:** Split the opening 7/5 with persistent registration. Use a horizontal timetable on desktop and cards on mobile.
- **Section structure:** hero → credibility strip → themes/tracks → featured speakers → agenda → venue/stream → sponsors → FAQ → sticky CTA.
- **Hero/demo treatment:** Animated event mark or a current program snapshot. Never autoplay sound.
- **Media:** Consistent 4:5 speaker portraits, a 16:9 venue view and a track diagram. No stock handshakes.
- **Motion:** Reveal rules and filter tracks in 150–240 ms. Counters are optional. Use fades without transforms under `prefers-reduced-motion`.
- **Mobile:** Date and action on the first screen, expandable daily agendas and labeled scrolling track filters.
- **Accessibility:** Use a semantic agenda table or headings, text labels for track colors, WCAG AA contrast and targets ≥44 px.
- **Asset checklist:** logo/event mark SVG, 1 key visual, speaker headshots+alt, structured agenda, sponsor SVG, venue/map, timezone, CTA states, OG 1200×630.
- **References:** https://websummit.com/ · https://config.figma.com/ · https://conferences.ted.com/

### C02 — Product Stage / Launch & Reveal
- **Audience / outcome:** Customers, press and partners should see the benefit and be able to RSVP, watch or request a reminder.
- **Visual DNA:** Restrained cinematic treatment, one product, generous space and chapters.
- **Palette roles:** `void/canvas`, `product-neutral`, `brand-glow`, `spec-muted`, `success`, `focus`. One dominant glow per viewport at most.
- **Typography:** **Manrope** display and **Inter** body. Both were proposed as open-source OFL fonts; verify the license files when packaging.
- **Layout signature:** Full-width opening, alternating product and detail chapters, modular specifications and a small action dock.
- **Section structure:** reveal hero → promise → demo chapters → proof/spec → host/presenter → date/platform → FAQ → RSVP/watch CTA.
- **Hero/demo:** High-resolution still or poster with explicit play and a fallback image. Count down only to a confirmed date.
- **Media:** Transparent renders, close-ups, captioned demos and interface captures without personal data.
- **Motion:** Light parallax or crossfades, one moving focal point at a time and optional scrubbing.
- **Mobile:** Use portrait crops, drop heavy parallax and show the date and action before a long demo.
- **Accessibility:** Give viewers play and pause, captions and a transcript. Don’t rely on glow. Explain benefits before specifications.
- **Asset checklist:** product cutout WebP/AVIF, poster, demo MP4/WebM, captions VTT, presenter, logo SVG, date/timezone, fallback, OG.
- **References:** https://www.apple.com/apple-events/ · https://max.adobe.com/ · https://www.samsung.com/global/galaxy/events/

### C03 — Black-Tie Ledger / Gala & Awards
- **Audience / outcome:** VIPs, nominees and sponsors need a formal invitation, protocol, dress code, seating and RSVP.
- **Visual DNA:** High-contrast serif, fine rules, restrained digital foil and formal vertical spacing.
- **Palette roles:** `night`, `ivory`, `metal-accent` outside small text, `ruby/status`, `surface-raised`, bright `focus`.
- **Typography:** **Cormorant Garamond** display + **Source Sans 3** body (Google Fonts/OFL).
- **Layout signature:** Centered invitation with seal or monogram, nominee grid and a program set like a printed menu.
- **Section structure:** formal salutation → honoree/cause → date & venue → programme → awards/hosts → dress code → table/meal → partners → RSVP.
- **Hero/demo:** Typographic card with optional low-key venue image. Personalized guest names must not disrupt hierarchy.
- **Media:** Formal portraits, venue and place-setting details and monochrome sponsor marks. No looping glitter.
- **Motion:** 300 ms curtain fade and drawn rules; static immediately under reduced motion.
- **Mobile:** Let the card fill the width and group the dress code, location and RSVP.
- **Accessibility:** Keep gold out of body type, use a comfortable serif size, label meal and dietary controls and explain protocol plainly.
- **Asset checklist:** crest SVG, venue 3:2, honoree/host, award categories, programme, dress code, menu/diet, sponsor variants, RSVP deadline.
- **References:** https://www.metmuseum.org/press-releases/the-met-gala · https://www.oscars.org/oscars · https://www.canneslions.com/

### C04 — Inside Brief / Internal Town Hall & Offsite
- **Audience / outcome:** Staff across teams need the purpose, agenda, preparation and access rules before confirming attendance.
- **Visual DNA:** Warm memo, modular cards, honest team photographs and direct language.
- **Palette roles:** `company-primary`, `canvas-warm`, `ink`, `team-accent`, `notice`, `confidential`, `focus`.
- **Typography:** **Atkinson Hyperlegible Next** or **Inter** body and **IBM Plex Sans** display. Use licensed distributions and archive the licenses.
- **Layout signature:** Lead with a short brief, a preparation checklist and two columns for agenda and logistics.
- **Section structure:** purpose → at-a-glance → agenda → speakers/leads → travel/logistics → what-to-bring → policy/contact → RSVP.
- **Hero/demo:** Team collage or abstract company pattern. Show `Internal` and access state, not external advertising.
- **Media:** Consented candid team photography, floor plan and packing icons. No decorative gallery needed.
- **Motion:** Minimal; expand or collapse in 120–180 ms and give clear feedback on replies.
- **Mobile:** Make logistics, entry code, check-in details and emergency contacts easy to save offline or capture.
- **Accessibility:** Use plain language, keep confidential material out of alt text and social metadata, require authentication and noindex for internal events, and write out place and time zone.
- **Asset checklist:** logo, team photo, agenda, owner/PIC, venue/map, travel policy, checklist, access note, emergency contact, calendar file.
- **References:** https://www.atlassian.com/company/events · https://events.microsoft.com/ · https://www.salesforce.com/events/

### C05 — Connection Map / Networking & Matchmaking
- **Audience / outcome:** Founders, buyers and members should understand who might attend and arrange relevant introductions.
- **Visual DNA:** Connection lines, role labels and conversational cards. Energetic without copying a social network.
- **Palette roles:** `canvas`, `ink`, `network-primary`, limited `role-colors`, `match-highlight`, `privacy-muted`, `focus`.
- **Typography:** **Space Grotesk** display + **Inter** UI/body (OFL).
- **Layout signature:** Lead with who people will meet, then roles, industries, rounds and RSVP or profile action.
- **Section structure:** value proposition → attendee segments → format/how it works → hosts → schedule → venue → code of conduct/privacy → RSVP.
- **Hero/demo:** Deterministic node layout or approved portrait mosaic. Label example contacts as fictional.
- **Media:** Natural portraits, social areas and role icons. Do not publish attendees without permission.
- **Motion:** nodes connect once; hover/focus equivalent; no endless floating avatars.
- **Mobile:** Role filters and schedule cards. Any directory is optional and private by default.
- **Accessibility:** Use more than color for relationships, keyboard focus and a prominent conduct policy. Pronouns and name pronunciation are optional.
- **Asset checklist:** host/attendee-consent portraits, role taxonomy, format/rules, schedule, venue zones, privacy statement, conduct policy, CTA.
- **References:** https://websummit.com/what-to-expect/ · https://www.sxsw.com/ · https://www.meetup.com/

### C06 — Working Canvas / Workshop & Training
- **Audience / outcome:** Learners and practitioners need level, outcomes, tools and registration.
- **Visual DNA:** Annotations, graph paper and restrained sticky notes centered on what participants will make.
- **Palette roles:** `paper`, `ink`, `marker-primary`, `marker-secondary`, `exercise-surface`, `prerequisite-warning`, `focus`.
- **Typography:** **IBM Plex Mono** for labels and samples, **Source Sans 3** for body text (OFL).
- **Layout signature:** Large outcome checklist, curriculum steps and instructor credentials.
- **Section structure:** outcome → audience/level → artifacts you’ll make → curriculum → instructor → requirements → time/venue → capacity → register.
- **Hero/demo:** Show a worksheet, template or before-and-after example rather than generic classroom photography.
- **Media:** annotated screenshots, instructor portrait, downloadable sample, equipment icons.
- **Motion:** Brief annotation strokes and expandable curriculum. Never take over scrolling.
- **Mobile:** Show outcomes and requirements before the biography. State download size and format; keep the form short.
- **Accessibility:** Describe examples in text, state prerequisites and level, provide accessible worksheets and never put code only in an image.
- **Asset checklist:** artifact sample, curriculum data, instructor bio/photo, prerequisite/tools, capacity, certificate info, venue/stream, downloadable file.
- **References:** https://www.eventbrite.com/d/online/workshops/ · https://generalassemb.ly/education · https://www.interaction-design.org/master-classes

### C07 — Broadcast Control / Webinar & Hybrid
- **Audience / outcome:** Remote and on-site audiences need the time zone, access mode and session value before registering or watching.
- **Visual DNA:** broadcast frame, lower-third labels, live/status language, modular episode cards.
- **Palette roles:** `studio-dark/light`, `broadcast-primary`, `live-red` for status only, `platform-surface`, `caption-bg`, `focus`.
- **Typography:** **Roboto Flex** or **Inter** and **IBM Plex Mono** for time and status. Keep distribution licenses.
- **Layout signature:** 16:9 player or poster beside details, an `Online / Onsite` choice and the time zone next to each time.
- **Section structure:** hero/player → what you learn → speakers → run of show → mode/access instructions → tech check → FAQ → registration.
- **Hero/demo:** One player with explicit play. Before: countdown or reminder. Live: current status. After: recording and transcript. Use states, not separate templates.
- **Media:** Safely cropped presenter, slide preview, captioned recording and bitrate choices.
- **Motion:** Only a subtle live pulse, 150 ms transitions and user-controlled playback.
- **Mobile:** Avoid a persistent oversized player. Place the action after the summary and show local times alongside the source zone.
- **Accessibility:** Captions, transcript, audio description where relevant, keyboard playback, dial-in option and restrained `aria-live` updates.
- **Asset checklist:** poster, stream/meeting URL, scheduledAt/timezone, speakers, VTT/transcript, dial-in, tech requirements, platform fallback, recording policy.
- **References:** https://max.adobe.com/max-online/ · https://events.microsoft.com/ · https://www.apple.com/apple-events/event-stream/index.html

### C08 — Brand Playground / Activation & Pop-up
- **Audience / outcome:** Help customers, creators and media decide to attend, choose activities or times, save the location and share.
- **Visual DNA:** Expressive crops, modular zones and collectible stamps within one visual system.
- **Palette roles:** `brand-field`, `contrast-ink`, `campaign-accent`, up to three `zone-colors`, `utility-surface`, high-contrast `focus`.
- **Typography:** **Archivo Black** display and **Archivo** body (OFL). A custom font needs proof of web embedding rights.
- **Layout signature:** poster hero → activation map/zones → timed drops/slots → social proof → location CTA.
- **Section structure:** campaign hook → experiences → schedule/booking → creators/partners → map/access → UGC rules → RSVP/share.
- **Hero/demo:** Campaign still or short muted loop with poster fallback. Interactive stickers are optional.
- **Media:** Campaign photos, zone map, creator portraits and vertical crops with rights and usage metadata.
- **Motion:** Quick 180–260 ms sticker snaps. Use at most scale and slide. Provide a static poster for reduced motion.
- **Mobile:** Reachable booking, external map link and vertical media. Keep decoration clear of text.
- **Accessibility:** Preserve contrast, keep flashes below three per second, get submission consent and state locations and times in text.
- **Asset checklist:** campaign KV multi-crop, logo lockup, zone map, slot inventory, creator/partner assets, terms/age rule, UGC consent, directions.
- **References:** https://www.sxsw.com/ · https://www.canneslions.com/ · https://www.nike.com/experiences

### C09 — Impact Table / Fundraiser & Business Dinner
- **Audience / outcome:** Explain the cause or business purpose, evidence, hosts, giving, tickets and tables to donors, executives and clients.
- **Visual DNA:** Warm, formal editorial stories with measured outcomes and a distinctive impact receipt.
- **Palette roles:** `paper`, `ink`, `cause-primary`, `impact-accent`, `donation-surface`, `trust/status`, `focus`. Smaller amounts must not look disabled.
- **Typography:** **Newsreader** display + **Source Sans 3** body (OFL).
- **Layout signature:** Split story and results, display metrics, compare table or ticket tiers and include a host note.
- **Section structure:** cause/purpose → impact proof → host/honoree → evening programme → venue/menu → ticket/table/donation → transparency → FAQ/CTA.
- **Hero/demo:** Licensed documentary portrait or still and one verified outcome. Never exploit the subject.
- **Media:** Use consented contextual images, impact chart, host portrait and venue. Keep alt text factual.
- **Motion:** Show the final figure immediately even if a counter runs. Use subtle reveals and keep payment free of distracting motion.
- **Mobile:** Make tier cards comparable, list fees and benefits and keep the donation action from occupying the viewport.
- **Accessibility:** Readable amounts and benefits, specific payment errors, dietary and access needs, transparency link and no manipulative default donation.
- **Asset checklist:** cause statement, verified metrics/source, beneficiary consent, hosts, programme, venue/menu, tiers/tables, tax/receipt text, payment state, sponsor logos.
- **References:** https://www.unicefusa.org/events · https://www.redcross.org/donations/ways-to-donate/fundraising-ideas-and-resources.html · https://www.onecause.com/blog/fundraising-gala/

### C10 — Chapter Commons / Community & Professional Association
- **Audience / outcome:** Help prospective and current members see local relevance, professional value, agenda and how to attend or join.
- **Visual DNA:** Civic editorial layout, member perspectives, chapter badges, inclusive photography and moderate density.
- **Palette roles:** `community-canvas`, `institution-ink`, `chapter-primary`, `discipline-accent`, `member-surface`, `notice`, `focus`.
- **Typography:** **Public Sans** body/display + **Merriweather** quote/editorial (OFL).
- **Layout signature:** local chapter masthead; event facts card; member quote braid; related events.
- **Section structure:** local relevance → event facts → topic/outcome → speakers/committee → agenda → venue/access → member/nonmember rules → code of conduct → RSVP/join.
- **Hero/demo:** Group or venue image or a typographic chapter seal. Avoid token representation and interchangeable portraits.
- **Media:** Show the actual community with consent, committee portraits, accessible venue features and partner marks.
- **Motion:** Restrained fades. Prefer a grid for related events or supply carousel controls.
- **Mobile:** Facts first, then maps, transport, accessibility and explicit membership prices and rules.
- **Accessibility:** Include conduct policy, pronoun options and an accommodation contact. Use inclusive copy and avoid guessing identity in alt text.
- **Asset checklist:** chapter lockup, event image, topic, committee/speakers, agenda, membership rule, venue/access/transit, conduct policy, related events.
- **References:** https://www.meetup.com/ · https://www.acm.org/events · https://www.ieee.org/conferences/index.html

---

## 2. Combining traits across invitation types

### 2.1 Axes with controlled values
| Axis | Reusable values | Effect on rendering |
|---|---|---|
| **Tone** | `ceremonial`, `intimate`, `joyful`, `playful`, `editorial`, `professional`, `bold-campaign`, `spiritual`, `civic` | voice, radius, whitespace, contrast, image treatment |
| **Density** | `airy`, `balanced`, `informational`, `program-heavy` | maximum width, spacing scale, columns and agenda disclosure |
| **Media mode** | `typographic`, `single-portrait`, `dual-portrait`, `documentary`, `product-object`, `campaign-kv`, `video-broadcast`, `gallery-led`, `artifact-led` | hero primitive, crop contracts, preload budget |
| **Motif family** | `botanical`, `geometry-grid`, `line-ornament`, `paper-annotation`, `seal-crest`, `nodes`, `broadcast-frame`, `collage`, `gradient-field`, `none` | SVG or CSS decoration separate from content |
| **Typography class** | `humanist-sans`, `grotesk-sans`, `geometric-sans`, `editorial-serif`, `high-contrast-serif`, `mono-accent`, `display-poster` | font pairing, scale and tracking rather than literal family names |
| **Navigation mode** | `linear-scroll`, `sticky-anchor`, `chapter-snap`, `tabbed-program`, `cover-gate` | shell and navigation; cover gates suit personal invitations, not corporate defaults |
| **Transition level** | `none`, `functional`, `expressive`, `cinematic` | motion tokens and performance budget with a reduced-motion fallback |
| **Event-module compatibility** | `required`, `recommended`, `optional`, `forbidden`, plus `variant` | module composition and recipe validation |

**Proposed data model:**
```ts
type TemplateRecipe = {
  id: string; occasion: Occasion[]; archetype: string;
  axes: { tone: Tone; density: Density; mediaMode: MediaMode;
    motif: Motif; typography: TypeClass; navigation: NavMode; transition: MotionLevel };
  modules: Record<ModuleId, { compatibility: 'required'|'recommended'|'optional'|'forbidden'; variant?: string }>;
  tokens: { palette: PaletteRoles; typeScale: string; spacing: string; radius: string; motion: string };
  hero: { variant: string; requiredAssets: string[]; fallback: string };
  sectionOrder: ModuleId[]; constraints: string[]; schemaVersion: number;
};
```
Use an `InvitationShell`, a `HeroRenderer`, an independent module registry and a validated recipe. The content schema does not dictate appearance and the recipe does not store event content.

### 2.2 Event-module compatibility matrix
`R` required, `A` recommended, `O` optional, `F` forbidden/default hidden.

| Module canonical | Wedding | Birthday | Aqiqah/Khitanan | Tasyakuran | Corporate conf | Launch | Gala/dinner | Webinar | Workshop | Networking/community |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| identity/profile | R | R | R | R | R | R | R | R | R | R |
| event facts/location/timezone | R | R | R | R | R | R | R | R | R | R |
| RSVP/registration | A | A | A | A | R | A | R | R | R | R |
| agenda/sessions | O | O | A | A | R | A | R | R | R | A |
| speakers/hosts/honoree | O | F | F | O | R | R | R | R | R | A |
| gallery | A | A | A | O | O | O | O | F | O | O |
| story/testimony | R | O | O | A | O | O | A | O | O | A |
| streaming | O | O | O | O | A | A | O | R | A | O |
| ticket/donation/table | O | O | O | O | O | O | R | O | O | O |
| sponsor/partner | O | F | F | F | A | A | A | O | O | O |
| meal/diet/seating | A | O | A | O | O | O | R | F | O | O |
| access/logistics | A | A | A | A | R | A | R | R | R | R |
| gift | A | O | O | O | F | F | F* | F | F | F |
| guestbook/wishes | O | A | A | A | F | F | F | F | F | O |

`F*`: a fundraising gala uses donations or tickets, not a personal gift module.

### 2.3 Coherence rules for a validator
1. **Dominant mode:** one `mediaMode` leads the opening. Additional galleries and videos belong in supporting sections.
2. **Tone and type:** use `spiritual` only where appropriate. Do not use `playful` for serious fundraising or internal policy. Pair `ceremonial` and `display-poster` with neutral body type.
3. **Density and navigation:** `program-heavy` requires `sticky-anchor` or `tabbed-program`. A `cover-gate` must have a direct skip.
4. **Motifs:** one main motif and at most one secondary texture. Reject `botanical + nodes + seal`.
5. **Type:** two families and three roles at most. No `high-contrast-serif` for small body text. Reserve `mono-accent` for metadata.
6. **Color:** one primary, one accent, neutrals and semantic states. No more than five track or role colors, always reinforced by labels or shapes.
7. **Motion:** allow `cinematic` only with `single/product/campaign/video`, never with `program-heavy`. No automatic audio. Support reduced motion.
8. **Distinct modules:** a required agenda needs a dedicated variant. A wedding gallery, product demo and speaker roster should not be identical cards.
9. **Truthful openings:** countdowns require a date, time and zone. Live badges require state. Never put personalized information into public caches or social previews.
10. **Complete assets:** reject publication if required assets are missing. Specify fallbacks instead of random placeholders.
11. **Accessibility:** AA text, 200% zoom, keyboard access, visible focus, ordered headings, 44 px targets, captions or transcripts and reduced motion.
12. **Performance:** responsive opening image, poster before video, self-hosted font subsets and deferred decorative SVGs. Initial targets: ≤2 type families and ≤1 opening video.
13. **Culture:** only use religious or traditional motifs chosen for that event. Never mix them as generic ornament.
14. **Forbidden modules:** enabling a `forbidden` module invalidates a recipe. Hiding it with CSS is not sufficient.

---

## 3. Fields, modules and registries at the time of the audit

### 3.1 What the July snapshot contained
- `editor.tsx` defined 16 tabs: settings, couple/profile, theme, events, music, greetings, gift, RSVP, gallery, guestbook, eventPlanner, streaming, story, Instagram Story, quote and WhatsApp. Corporate hid `story`, `instagramStory`, `gift`, `music` and `greetings`. Theme needed an add-on. The planner was outside the editor.
- The corporate editor exposed `corporateProfile`: organizationName, eventName, category, dressCode, contact name/phone/email, logo and description. Enum: gathering, product_launch, seminar, conference, webinar, gala_award, RUPS, training, other.
- `detail-config.ts` supported more than the editor: corporate `agenda[]` and `speakers[]`, event endAt/address/note, streaming scheduledAt and gallery layout/assetIds.
- The schema included `registrationForm` with custom and conditional questions, meal preferences, communications and reminders, check-in, seating, secondary events, free/paid/donation ticketing and event operations.
- `manage/module-config-panel.tsx` handled some operations separately. The corporate blueprint recommended registration, agenda and speakers, check-in, communications and analytics.
- `marketing-registry.ts` listed topics, not components or templates. This study reported 52 event, 29 feature and 16 resource/company topics, broader than the occasion enum. Those figures are not the reconciled menu inventory of 50, 28 and 14.
- The `templates` table held only `name`, `category`, `defaultConfig`, `thumbnail`, `isPremium` and timestamps. It lacked axes, compatibility, preview, version, capability, license and asset requirements.
- `template-catalog.md` proposed occasion, style, color and format filters. These aid discovery, but `style` alone cannot keep rendering coherent.

### 3.2 Gaps and risks observed in July
1. **Schema and editor:** Zod supported a corporate agenda and speakers but `editor.tsx` lacked those controls, as well as end time, address and notes.
2. **Module vocabulary:** the editor used `events/rsvp`, blueprints used `agenda/registration` and management used other slugs. The proposal called for a canonical `ModuleId` and aliases.
3. **Generic corporate profile:** no separate handling for sponsors, tracks, honorees, impact, product demos, access, logistics, venue mode, hybrid delivery or primary action.
4. **Visibility versus compatibility:** `HIDDEN_MODULES_BY_TYPE` worked by occasion. Galas and webinars have different needs despite sharing one type.
5. **Template records:** no way to validate combinations of axes, modules and assets or migrate recipe versions.
6. **Media metadata:** missing focal point, crop, alt text, rights, consent, posters, captions, aspect variants and primary role.
7. **Accessibility:** upload previews had empty alt text and no fields for alternatives, captions, transcripts or motion preferences.
8. **Corporate categories:** networking, activations, fundraising dinners, internal offsites and professional communities lacked enum values.
9. **Payments:** the interface described ticketing and donation foundations, not a working payment integration. Do not promise transactions.

### 3.3 Proposed architecture, not current implementation instructions
- Propose one `module-registry.ts` with schema keys, public renderers, editor and management panels, supported occasions, data requirements and variants.
- Define `corporateSubtype` as `conference|launch|gala_awards|internal|networking|workshop|webinar_hybrid|brand_activation|fundraiser_dinner|community_professional|other` and explicitly map older enum values.
- Separate public `speakerRoster`, `agenda`, `sponsors`, `impact`, `productDemo` and `accessLogistics` from operational `checkIn`, `communications` and `seating`.
- Store validated, versioned recipes in a table or JSON rather than putting visual state into the content `defaultConfig`.
- Derive discovery tags from axes, keeping the full taxonomy internal and showing three or four plain filters.

---

## 4. Suggested shortlist and production order

### Four contrasting recipes with broad coverage
1. **Signal Grid / Conference** — reusable agenda, speakers, sponsors, tracks and persistent registration.
2. **Product Stage / Launch** — distinct product media, demo and chapter composition.
3. **Broadcast Control / Webinar-Hybrid** — before, live and after states, time zones, captions, poster and player.
4. **Black-Tie Ledger / Gala-Dinner** — formal typography, program, dress, meals, seating and ticket or donation variants.

### Proposed sequence
1. **Contract:** canonical ModuleId, corporateSubtype, Recipe Zod schema, alias/migration, compatibility validator.
2. **Primitives:** token roles, type loader+license manifest, responsive media/focal point, accessible CTA/facts, motion provider/reduced motion.
3. **Core modules:** identity, event facts/timezone, RSVP/registration, agenda variants, speakers/hosts, venue/access.
4. **Signal Grid:** test empty and dense agendas, 1 and 50 speakers, phones and keyboard use.
5. **Product Stage:** add product media, demonstration chapters, poster and fallback.
6. **Broadcast Control:** verify state transitions, captions and transcripts.
7. **Black-Tie Ledger:** program, dress code, meals, seating and ticket or donation variants. The proposal called for a beta label until payments worked.
8. **Catalog and editor:** preview each recipe, check required assets, show panels by subtype and expose the existing agenda and speaker fields.
9. **Checks:** visual regression by subtype, extreme ID/EN content, 320 px, 200% zoom, keyboard, screen reader, reduced motion, LCP and media budgets.
10. **Second wave:** Working Canvas → Connection Map → Impact Table → Inside Brief → Brand Playground → Chapter Commons.

**Completion criteria:** a strong opening is not enough. Provide empty, failure and loading states, a phone layout, all required modules, fallback assets, a font license manifest, accessibility and performance checks and snapshots with short and extreme content.

---

## 5. Sources and verification status

### Web references that appeared in search results
- Web Summit: https://websummit.com/ and https://websummit.com/what-to-expect/
- Figma Config: https://config.figma.com/
- Adobe MAX / MAX Online: https://max.adobe.com/ and https://max.adobe.com/max-online/
- Apple Events: https://www.apple.com/apple-events/ and its associated event stream
- SXSW: https://www.sxsw.com/
- TED Conferences: https://conferences.ted.com/
- OneCause fundraiser guide: https://www.onecause.com/blog/fundraising-gala/
- SIL Open Font License: https://openfontlicense.org/
- Google Fonts Manrope / IBM Plex Sans: https://fonts.google.com/specimen/Manrope · https://fonts.google.com/specimen/IBM+Plex+Sans
- Inter official/GitHub: https://rsms.me/inter/ · https://github.com/rsms/inter

### Repository sources audited
- `app/(customer)/dashboard/invitations/[id]/edit/editor.tsx`
- `lib/invitation/detail-config.ts`
- `app/marketing-registry.ts`
- `app/(customer)/dashboard/event-blueprint/picker.tsx`
- `app/(customer)/dashboard/invitations/[id]/manage/module-config-panel.tsx`
- `lib/db/schema.ts`
- `docs/systems/template-catalog.md`

### Research limitations
With extraction unavailable, additional links for each concept are **addresses for observation**, not proof that any specific element is visible today. Before settling a design, make a dated browser review, check redirects and geographic restrictions, and keep permitted internal screenshots with provenance. Check the license of each actual font file, not just the family name. None of these references grants permission to reuse assets, copy or layouts.

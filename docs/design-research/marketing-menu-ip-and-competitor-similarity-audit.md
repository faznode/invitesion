<!-- SUMMARY (first 7 lines — greppable)
WHAT: Product risk review of copyright, marks, competitor similarity and claims across the historical Vienne menu.
STATUS: 2026-07-18 research, translated 2026-12-11. Not a legal opinion or current release assessment.
SCOPE: 50 event types, 28 features, 14 resources, 13 tabs, groups, notes, callouts, utility actions and navigation structure.
HIGH: The menu followed RSVPify closely and implied five unverified branded integrations.
MEDIUM: Many features, resources, trust and commercial claims needed evidence.
ACTION: Organize independently, withhold unproven capabilities and identify third-party marks accurately.
SOURCES: Vienne code, official platform pages, US Copyright Office and WIPO Lex. Extraction limits below.
-->

# Intellectual property and similarity review of Vienne’s marketing menu

**Audit date:** 18 July 2026. Local labels and examples appear in English translation, not as verbatim captures.
**Scope:** a product risk assessment, **not legal advice**. LOW, MEDIUM and HIGH rank mitigation priorities. They do not establish infringement or legal certainty. Consult Indonesian counsel before launch. The supplier references, proposed navigation and historical category recommendations below do not override the current decisions for Invitesion.

## 1. Executive summary

| Risk | Priority | Finding | Recommended action |
|---|---:|---|---|
| Copyright and substantial copying | **HIGH** | Short labels are generally descriptive. The greater risk is the **selection and arrangement**: three event tabs `By Event Type → By Industry → Personal Events`, six feature tabs from `Forms & Registration → Ticketing...` to `Integrations`, and similar integration groups in the order `Salesforce, HubSpot, Stripe, Google Analytics, Zapier, API`. | **RESTRUCTURE** around the tasks of Indonesian users. Change groups, membership and sequence, remove irrelevant entries and derive notes and callouts from actual behavior. |
| Trademark and confusion | **HIGH** for integration links, **MEDIUM** for Vienne clearance | Salesforce, HubSpot, Stripe, Google Analytics and Zapier appeared as standalone features. Naming another product does not imply partnership or certification. The audit did not establish clearance or registration of **Vienne**. | **REMOVE-UNTIL-LIVE**. Once verified, use “Integration with …”, approved marks and a non-endorsement statement. Search DJKI and WIPO for VIENNE in relevant classes. |
| Misleading commercial claims | **HIGH** | The registry generated 28 generic feature pages. The July search found removal of an earlier Stripe layer and plans for Midtrans, not five working integrations. Many trust, feature and resource pages were catalog entries rather than verified services. | Require evidence before publication. **REMOVE-UNTIL-LIVE** for integrations and untested transactions, on-site tools or trust claims. Identify any waitlist or roadmap plainly. |

**Bottom line:** “Conferences”, “Online RSVPs”, “Help Center” and “Weddings” are ordinary short labels. The selection, groups, tab order and integration sequence together appeared too close to RSVPify to assume independent development. Copyright and trademark are distinct: a short phrase can still cause trademark or affiliation confusion even when copyright does not protect it.

## 2. Method and inventory

Local sources as cited in July:

- `app/marketing-header.tsx` (original relative citation: `../../app/marketing-header.tsx`), lines 15–65 and rendering lines 77–93. This historical file is absent from the current checkout.
- [`app/marketing-registry.ts`](../../app/marketing-registry.ts), original lists at lines 10–109 and generator at 111–127.

Source counts: **50 event types + 28 features + 14 resources = 92 unique destinations** and **13 tabs** (3 event, 6 feature and 4 resource). The audit also considered group headings, 28 feature notes, 14 resource notes, three event callouts, six feature callouts, one repeated resource callout, utility links, strapline and header actions.

The comparison used at most six searches of official domains. Exact matches came from the local source and official search snippets. The search-only backend rejected `web_extract`. Where page content could not be read, the evidence was a snippet or the URL alone.

## 3. Risk framework

- **Copyright:** the US Copyright Office lists names, titles, slogans and short phrases as unprotected, while Circular 33 distinguishes creative expression and compilations from mechanical lists. Indonesia’s Law No. 28/2014 supplies the local framework. Protection and substantial similarity depend on the facts.
- **Marks:** lack of copyright is **not** trademark permission. Indonesia’s Law No. 20/2016 covers trademarks and geographical indications. References should be truthful, proportionate and free of implied sponsorship.
- **Claims:** users may read a link to payment processing, privacy and security, app status or an integration as a commercial promise unless marked as a proposal or beta.

**LOW** means a generic term or typical functional overlap. **MEDIUM** means an arrangement, phrase or claim requires evidence or revision. **HIGH** means distinctive structural similarity, an unqualified mark or an important capability without evidence of availability.

## 4. Structural overlap and information architecture

### 4.1 Closest match: RSVPify — **HIGH / RESTRUCTURE**

| Historical Vienne element | Official evidence | Analysis | Recommendation |
|---|---|---|---|
| `By Event Type`, `By Industry`, `Personal Events`, in order | Official results included Enterprise, Financial Services and Summits & Forums within event, industry and feature navigation. | Combining and ordering the same three classification approaches matters more than any one word. | **RESTRUCTURE** around local needs such as business, personal celebrations, organizations and communities. |
| `Forms, Registration & AI` → `Ticketing & Payments` → `Guest Management` → `Websites & Invitations` → `Check-in & Insights` → `Integrations` | RSVPify Enterprise snippet: `Forms & Registration; Ticketing ... Native integrations with Salesforce, HubSpot, Zapier...`; Financial Services: `Integrations & API Salesforce, HubSpot, Zapier, API. CRM & Sales. Salesforce`. | “AI” and “Insights” make small changes to the same progression ending with integrations. | **RESTRUCTURE** around invitations and design, guests and replies, communications, event day, Indonesian payments, data and connections. Show actual features only. |
| `CRM & SALES` (Salesforce, HubSpot), `PAYMENTS & ANALYTICS` (Stripe, Google Analytics), `AUTOMATION & CUSTOM` (Zapier, API & export) | Official snippet: `Integrations & API Salesforce, HubSpot, Zapier, API. CRM & Sales. Salesforce`. | The most distinctive similarity was the combination of membership, grouping and order, not the names by themselves. | **RESTRUCTURE** and **REMOVE-UNTIL-LIVE**. Changing capitalization does not change the structure. |
| Examples: `Enterprise`, `Financial services`, `Summits & forums`, `Galas...` | RSVPify pages `/enterprise/`, `/financial-services/`, `/summits-forums/`, `/gala-guest-management/`. | Individual labels were mostly descriptive (LOW). The long collection and parallel generation raised aggregate risk. | **KEEP** categories with demonstrated customer demand and **RENAME/RESTRUCTURE** independently. |

### 4.2 Cvent, Eventbrite, Swoogo and Bizzabo — **LOW individual / MEDIUM aggregate**

- Cvent’s official feature snippet listed `registration, marketing, onsite, and analytics`. Vienne listed registration, ticketing, guests, invitations, check-in and insights. This suggests ordinary functional overlap, not identical expressive wording. **KEEP** useful concepts and **RESTRUCTURE** a borrowed sequence.
- Eventbrite emphasized ticketing, secure payment, seating, organizer check-in and attendance. Related terms were descriptive (**LOW copyright**) but claiming unavailable features would be **MEDIUM/HIGH** risk.
- Swoogo and Bizzabo results covered registration, integrations, event types and management features. No identical mega-menu was found. **LOW** reflects limited evidence, not clearance.

### 4.3 Partiful, Paperless Post, Greenvelope — **LOW copyright / MEDIUM positioning**

Exact official snippets:

- Partiful: `Free Online Invitations with RSVP Tracking`; “Invite guests… Text Blasts and automatic reminders.”
- Paperless Post: `Online Invitations With RSVP Tracking`; “Share via email, text, or link, and track RSVPs.”
- Greenvelope: `premium digital invitations ... built-in RSVP tracking ... weddings, parties, and corporate events`.

`Online invitations`, `Online RSVPs`, `Email communications`, weddings, birthdays and baby showers are common categories. No identical expressive Vienne sentence was found. **KEEP** generic labels and original local wording. Do not borrow distinctive phrases such as “stationery-inspired”, “animated envelopes”, “actually fun” or “ad-free” without evidence and independently written copy.

## 5. Inventory coverage

### 5.1 All 50 event types

**Cluster A — professional events and formats (20): MEDIUM aggregate, LOW individual copyright. RESTRUCTURE the taxonomy.**
`Client & VIP events`; `Customer appreciation`; `Employee appreciation`; `Brand activations`; `Product launches`; `Conferences`; `Summits & forums`; `Tradeshows & expos`; `Sales kickoffs`; `Workshops & classes`; `Field marketing`; `Networking events`; `Internal meetings & trainings`; `Team building & offsites`; `Investor & shareholder`; `Holiday parties`; `Galas & benefit dinners`; `Donor stewardship`; `Shows & performances`; `Community events`.

- Exact/structural evidence: RSVPify official pages confirm exact/near exact `Summits & Forums` and gala taxonomy; overall “By Event Type” selection parallels RSVPify.
- Recommendation: **KEEP** generic labels customers use, but **RESTRUCTURE** groups and order. **RENAME** `Investor & shareholder` to `Investor & shareholder events`. Validate local equivalents of “Exhibitions and expos” and “Product launches”.

**Cluster B — industries (16): HIGH structural with RSVPify; individual LOW copyright; RESTRUCTURE.**  
`Enterprise`; `Businesses`; `Financial services`; `Agencies`; `Nonprofits & foundations`; `Healthcare`; `Associations & membership`; `Government & NGO`; `Higher education`; `K–12 schools`; `Independent schools`; `Religious organizations`; `Hospitality & venues`; `Bars & restaurants`; `Real estate`; `Media & publishing`.

- Exact evidence: RSVPify has official `/enterprise/` and `/financial-services/`; “By Industry” and this broad B2B selection are structurally close.
- Recommendation: **RESTRUCTURE** around fewer supported sectors in Indonesia. **RENAME** the overly broad `Businesses` and clarify `Associations & membership` as associations and member communities. Separate school groups only with distinct evidence.

**Cluster C — personal (14): LOW individual, MEDIUM aggregate; KEEP + localize.**  
`Weddings`; `Wedding anniversaries`; `Bridal showers`; `Birthdays`; `Anniversary parties`; `Reunions`; `Graduations`; `Aqiqah & Khitanan`; `Syukuran`; `Baby showers`; `Gender reveals`; `Holiday gatherings`; `Retirement parties`; `Celebrations of life`.

- Evidence: Paperless Post official snippet lists birthday, wedding, baby shower, bridal shower; Greenvelope lists weddings/parties/corporate. These are ordinary event categories. `Aqiqah & Khitanan` and `Syukuran` are differentiating Indonesian choices.
- July recommendation: **KEEP** the generic terms, distinguish `Aqiqah` and `Khitanan` if the journeys differ, consider local terminology and avoid competitors’ ordering. Current launch exclusions supersede this proposal.

### 5.2 All 28 features

| Cluster/items (exact) | Copyright | Trademark | Claim readiness | Action |
|---|---:|---:|---:|---|
| Form: `Event registration`, `Online RSVPs`, `Form builder`, `Embeddable forms` | LOW labels / **HIGH aggregate IA** vs RSVPify | LOW | **MEDIUM**—notes promise custom flows and embedding | **KEEP** only if acceptance-tested; otherwise **REMOVE-UNTIL-LIVE**. Restructure tab. |
| Commerce: `Event ticketing`, `Donations`, `Appointment scheduling`, `Payment processing` | LOW | MEDIUM if payment provider implied | **HIGH**—money, checkout, slot booking are material | **REMOVE-UNTIL-LIVE** unless end-to-end production test, refund/fee/provider disclosure exist. The July audit reported that Stripe was removed and Midtrans planned. |
| Guests: `Guest list management`, `Seating charts`, `Menu & dietary`, `Contact tagging`, `Email communications` | LOW | LOW | **MEDIUM/HIGH**; notes promise plus-one, seating, allergy, segmentation, broadcast | **KEEP** verified core; otherwise **REMOVE-UNTIL-LIVE** per item. Add consent/deliverability language for email. |
| Invitation: `Event website builder`, `Online invitations`, `QR code RSVPs`, `Guest list app`, `Multi-language` | LOW | LOW | **MEDIUM**; “app”, real-time and localization are objective claims | **RENAME** `Guest list app` to `Guest list` unless actual app exists; **REMOVE-UNTIL-LIVE** QR/multilanguage if untested. |
| Onsite/data: `Event check-in app`, `Badge printing`, `Live attendance`, `Analytics & reporting` | LOW | LOW | **HIGH** for app/printing/live analytics | **REMOVE-UNTIL-LIVE** absent devices, print compatibility, telemetry and export evidence. |
| Integrations: `Salesforce`, `HubSpot`, `Stripe`, `Google Analytics`, `Zapier`, `API & export` | LOW copyright | **HIGH** | **HIGH**, no implementation proof found | **REMOVE-UNTIL-LIVE**. If live, **RENAME** `Integration with [Mark]`, publish supported objects/events/scopes, and add disclaimer. |

**Notes coverage (28):** the notes on lines 37–42 inherited the status of their parent items. Sensitive examples in translation: “Secure payments”, “Guests, companions and seating”, “Real-time guest list”, “Print on arrival”, “Who attended and when”, “Sync leads & ROI”, “Nurture and segmentation”, “Tickets and donations”, “Traffic and conversion” and “Cross-app workflows”. **HIGH / REMOVE-UNTIL-LIVE or DISCLAIMER**: substantiate security, timing, ROI, conversion, sync and interoperability. Other notes remain **MEDIUM** pending demos or fixtures.

### 5.3 All 14 resources

- **Evidence-dependent resources — HIGH:** `Case studies`, `Event spotlights`, `Reviews`, `Event ROI calculator`, `Help Center`, `Community forum`, `App status`, `Careers`, `Affiliates`. A generic registry page cannot substantiate these programs. **REMOVE-UNTIL-LIVE** or link to real material. Never invent reviews or cases.
- **Trust and legal — HIGH:** `Privacy & security`. **KEEP** only with real policies, accurate controls, contact details, retention and subprocessor disclosures. Never imply certification.
- **Operational — MEDIUM:** `Sales`, `Press & Blog`, `FAQ`, `Contact`. **KEEP** working channels with real content. Contact used mailto; verify all other routes and content.
- All 14 descriptive labels rated **LOW** individually. The SaaS grouping `Customer Stories`, `Tools & Trust`, `Sales & Support`, `Company` resembled enterprise navigation closely enough for **MEDIUM** selection and arrangement risk. **RESTRUCTURE** around guides, support, security and company information. Omit empty tabs.

## 6. Tabs, groups, callouts, notes and utility actions

| Element | Priority | Evidence and analysis | Recommendation |
|---|---:|---|---|
| 3 event tabs | **HIGH** | `By Event Type / By Industry / Personal Events` closely followed RSVPify. | **RESTRUCTURE** for local users. |
| 6 feature tabs and group order | **HIGH** | Official snippet: `Forms & Registration; Ticketing...` and integration grouping. | **RESTRUCTURE** beyond superficial renaming. |
| 4 resource tabs | MEDIUM | Ordinary SaaS labels extended the same enterprise structure. | **RESTRUCTURE** or consolidate. |
| Group headings (reported as 16 event, 8 feature, 4 resource) | MEDIUM/HIGH aggregate | Descriptive words, but aligned membership and tabs. The event format study counted 12 groups; the original 16 here is not a reconciled total. | Change membership and order based on local research. |
| 28 feature and 14 resource notes | LOW copyright / MEDIUM-HIGH claims | Local copy appeared original, with no exact competitor phrase found. Several notes made factual promises. | **KEEP** the voice and verify each note. A disclaimer does not create a missing feature. |
| Event callouts: “Design a complete experience”, “An event flow that fits your needs”, “Vienne, made personal” | LOW | Expressive local copy without exact overlap in the evidence. | **KEEP** and record authorship and drafts. |
| Feature callouts: “Ask only what you need”, “Manage access and payments”, “Know and serve each guest”, “One page for your story”, “Welcome guests with the information ready”, “One data source, one flow” | LOW copyright / MEDIUM claim | No exact match. The last example implied integrated data. | **KEEP** except the last: **DISCLAIMER/RENAME** pending actual integration. |
| Resource callout: “Plan more calmly with checklists, templates and guides” | LOW copyright / MEDIUM claim | Seemingly original but promises resources. | **KEEP** only when provided, otherwise **REMOVE-UNTIL-LIVE**. |
| Utilities: “For moments that matter”, “See all…”, “Open resources”, “Create an event”, “Sign in”, “Try for free”, “Pricing” | LOW copyright | Generic language without expressive overlap found. | **KEEP** except the **HIGH** claim risk of an untrue trial offer. **RENAME** to “Start creating” or disclose terms. |

## 7. Trademark / brand-confusion audit

| Mark | Priority | Concern | Recommended treatment |
|---|---:|---|---|
| Salesforce | **HIGH** | The name and `Sync leads & ROI` implied working sync and measurable ROI. | **REMOVE-UNTIL-LIVE**. Then say “Vienne integration with Salesforce”, use approved marks, disclose supported objects and sync, and obtain permission for any partner badge. |
| HubSpot | **HIGH** | The name implied working segmentation and follow-up. | Same conditions. Verify any marketplace or authorization claim and disclaim endorsement. |
| Stripe | **HIGH** | The ticket and donation claim conflicted with the historical removal of a subscription layer and a plan for Midtrans. | **REMOVE** unless strategy changes and the integration works. Do not use Stripe as a generic payment label. |
| Google Analytics | **HIGH** | Traffic and conversion claims implied telemetry and consent handling. | **REMOVE-UNTIL-LIVE**. Use the full name for identification, disclose events and consent, and follow brand rules. |
| Zapier | **HIGH** | Cross-app claims implied published, functioning triggers and actions. | **REMOVE-UNTIL-LIVE**. Explain dependencies and supported actions. Use approved names and logos. |
| Vienne / `vienne.` | **MEDIUM pending clearance** | The source established usage but not ownership, clearance, registration, class or conflicts. The French geographic association could affect distinctiveness. | Search DJKI PDKI and WIPO Global Brand Database for word and device variants in software, SaaS and event services. Record ownership, domains and social names. Consult counsel before spending. A `.id` domain is not trademark ownership. |

Suggested disclosure near verified integrations: **“Salesforce, HubSpot, Stripe, Google Analytics and Zapier are trademarks of their respective owners. A Vienne integration does not imply sponsorship or endorsement unless stated in writing.”** This addresses possible confusion, not permission to use logos, compatibility testing or evidence of functionality.

Check the owners’ current guidelines before design. The study could not extract the following pages and did not verify their detailed terms:

- Salesforce trademark guidelines: https://www.salesforce.com/company/legal/intellectual/trademark-guidelines/
- HubSpot trademarks: https://legal.hubspot.com/trademarks
- Stripe marks: https://stripe.com/legal/marks
- Google Brand Resource Center: https://about.google/brand-resource-center/guidance/
- Zapier brand: https://zapier.com/brand

## 8. Proposed evidence gate for claims

Before marking a menu item live, record (1) a production URL or screenshot, (2) acceptance test, (3) owner, (4) supported and unsupported cases, (5) pricing, fees and regional limitations, (6) privacy and security basis and (7) mark or logo approval where applicable. Without the first six:

- **P0 REMOVE-UNTIL-LIVE:** Salesforce, HubSpot, Stripe, Google Analytics, Zapier; payment processing, ticketing/donations, appointment scheduling; badge printing; live attendance; “app” claims; app status; community/affiliates/reviews/case studies when empty.
- **P1 VERIFY/RENAME:** seating, dietary, tagging, email broadcast, multi-language, analytics/reporting, API/export, ROI calculator, privacy/security, “Try for free”.
- **P2 KEEP:** ordinary event types and original callouts once navigation has been restructured and pages have meaningful content.

## 9. Example independent navigation, not a legal safe harbor

1. `Solutions` — invitations and design, guests and RSVP, communications, event day.
2. `Events` — weddings, family and traditions, community, business.
3. `Guides` — existing articles and templates only.
4. `Pricing`, `Sign in`, `Start creating`.
5. `Connections` only after verification. Order by customer usage, not a competitor’s sequence.

Change **classification, membership, number of tabs, grouping and order**, not just the language.

## 10. Sources

### Official intellectual property references

1. U.S. Copyright Office, Circular 33, *Works Not Protected by Copyright*: https://www.copyright.gov/circs/circ33.pdf
2. U.S. Copyright Office FAQ, names, titles, slogans, short phrases and possible trademark protection: https://www.copyright.gov/help/faq/faq-protect.html
3. WIPO Lex, Indonesia Law No. 28 of 2014 on Copyright: https://www.wipo.int/wipolex/en/legislation/details/15600
4. WIPO Lex, Indonesia Law No. 20 of 2016 on Trademarks and Geographical Indications: https://www.wipo.int/wipolex/en/legislation/details/16513

### Official competitor and platform pages

5. RSVPify Enterprise (snippet exact forms/registration, ticketing, native integrations): https://rsvpify.com/enterprise/
6. RSVPify Financial Services (snippet exact integrations/API, CRM & Sales): https://rsvpify.com/financial-services/
7. RSVPify Summits & Forums: https://rsvpify.com/summits-forums/
8. RSVPify Gala Guest Management: https://rsvpify.com/gala-guest-management/
9. Cvent Features: https://www.cvent.com/en/event-management-software/features
10. Cvent Event Management Software: https://www.cvent.com/en/event-management-software
11. Cvent Resources: https://www.cvent.com/en/resources
12. Eventbrite official: https://www.eventbrite.com/ ; organizer feature references: https://www.eventbrite.com/organizer/overview/
13. Swoogo official: https://swoogo.events/
14. Bizzabo official: https://www.bizzabo.com/
15. Partiful: https://partiful.com/
16. Paperless Post invitations: https://www.paperlesspost.com/cards/section/invitations
17. Greenvelope: https://www.greenvelope.com/

## 11. Limits

- This desk study is not a legal opinion, registration search, freedom-to-operate assessment, consumer-law opinion or ruling on substantial similarity.
- The study used at most **six web searches**. `web_extract` failed on the search-only backend. Official snippets and URLs are not dated menu captures.
- It did not inspect screenshots, archived versions, source history, user analytics, partnership contracts, registrations or production credentials.
- A repository search cannot rule out private branches or external services. Integrations remained **unverified** pending owner evidence.
- Generic landing pages for 92 entries were not evidence of operational features or resources.
- Check the house mark and permissions for the five third-party marks against current records and consult counsel. Trademark protection can apply to short phrases independently of copyright.
- Pages change. Retain dated captures where permitted and a comparison matrix for decisions or counsel.

## 12. Priorities as of July

1. **HIGH — RESTRUCTURE:** event and feature menus that follow the RSVPify taxonomy or ordering.
2. **HIGH — REMOVE-UNTIL-LIVE:** Salesforce, HubSpot, Stripe, Google Analytics, Zapier and associated claims.
3. **HIGH — REMOVE-UNTIL-LIVE:** unproven payments, tickets, donations, scheduling, on-site apps, badges, live metrics and resource programs.
4. **MEDIUM — VERIFY/RENAME:** factual notes, security, privacy, ROI, analytics, API, export, language support and trial actions.
5. **MEDIUM — CLEARANCE:** search for Vienne in relevant DJKI and WIPO classes.
6. **LOW — KEEP:** generic labels and original local callouts without observed exact overlap, after correcting structure and truthfulness.

<!-- SUMMARY (first 7 lines — greppable) -->
# Knowledge taxonomy and classifier — business, community and industry context
> WHAT: Separate the purpose of an event from the sector of its owner or organizer.
> STATUS: Research proposal, not implemented classification logic, active categories or an approved design.
> OWNER: Design research
> DEPS: app/marketing-header.tsx, app/marketing-registry.ts, docs/build/category-crosswalk.md
> GREP: classifier, event_type, industry_context, business, community, ambiguity, redirect, scoring
> UPDATED: 2026-12-11 (B.17 English edition; example intents expressed in English, preserving historical destination IDs)

`event_type` answers **what is happening and what outcome matters**. `industry_context` describes the organization or setting. An industry never replaces the primary event type.

## Audit and coverage

| Historical source | Expected | Found | Result |
|---|---:|---:|---|
| `app/marketing-header.tsx`, By Event Type | 20 | 20 | Business and community |
| `app/marketing-header.tsx`, By Industry | 16 | 16 | Industry and use case |
| `app/marketing-registry.ts`, event-type destinations | 50 | 50 | 20 business/community, 16 industry, 14 personal |
| Prior design research | 7 documents | 7 | Mostly page formats and design, not classifier rules |

The historical registry grouped 36 business and industry destinations into one array under `/event-types/<slug>`. Separate those dimensions internally without breaking existing links. Enterprise and Businesses are contexts. Client and VIP events describe a purpose. This research inventory must not override the active occasion registry or authorize a new destination.

## 1. Proposed classifier output

```ts
{
  event_type: CanonicalEventType | null,
  industry_context: IndustryContext[],
  confidence: number,
  evidence: string[],
  mixed_intents: string[],
  clarification_questions: string[],
  redirect: { target: string, confirmed: boolean } | null,
  transferable_fields: Record<string, unknown>
}
```

Prioritize explicit outcomes, then the relationship between host and audience, then format and programme. Industry comes last. A sponsor, speaker, RSVP, venue, ticket or donation is evidence about a feature, not enough to classify an event on its own. Preserve secondary intents such as conference plus fundraising or product launch plus brand activation. Ask which outcome comes first. A confirmed choice is required before suggesting a route change.

### Five kinds of input for each type

1. **Direct:** “We’re hosting a workshop to teach the new procedure.”
2. **Indirect:** The speaker describes a characteristic outcome or programme without naming the type.
3. **Contrast:** “This isn’t a conference. Everyone should leave with a working prototype.”
4. **Mixed:** Two objectives are equally strong. Ask which one matters most.
5. **Industry only:** The organization or sector is known but the event is not. Keep the context and ask about the format.

### Shared intake

Capture `event_name`, date, time, time zone, venue or online location, `organizer`, `event_owner`, audience, guest count, access, primary outcome, programme, registration or RSVP, ticket price or donation, presenters or performers, branding, language, accessibility, privacy, consent, check-in, follow-up and venue contact. The owner sets objectives and makes decisions. The organizer executes the plan. The venue supplies the location. When a venue or agency works for a client, the client normally owns the event.

## 2. Historical event taxonomy

The suggested starting modules were invitation site, registration or RSVP, guest list, communication, check-in and analytics. A required module is an intake need, not a claim of availability. Allowed modules are optional. A forbidden default must not be assumed or imposed. Validate actual availability separately.

### Twenty proposed event destinations

| Historical ID | Purpose and positive signals | Distinguishing boundary |
|---|---|---|
| `client-vip-events` | Retain important relationships through VIP hospitality or a client dinner. | Not necessarily an appreciation ceremony or a networking event. |
| `customer-appreciation` | Thank customers and reinforce loyalty. | Employee recognition is different. A product demonstration may point to a launch. |
| `employee-appreciation` | Recognize employees, sustain morale and retention. | Not training. Compare seasonal celebrations and internal meetings. |
| `brand-activations` | Build awareness and interaction through a public brand experience. | Distinguish a specific product launch or regional pipeline campaign. |
| `product-launches` | Unveil a product or feature and encourage adoption. | If the product is incidental and reach matters most, consider activation. |
| `conferences` | Share knowledge through an annual or multi-track programme for a broad audience. | Not a single practical class or an informal mixer. |
| `summits-forums` | Bring selected participants together for policy or strategy, often at executive level. | Not a mass conference. Compare investor and shareholder meetings. |
| `tradeshows-expos` | Bring multiple exhibitors and booths together for discovery and leads. | A single brand experience or unveiling is different. |
| `sales-kickoffs` | Align and motivate sales teams around annual targets or a new period. | Not simply a conference or retreat. |
| `workshops-classes` | Teach a skill or produce a result through guided practice. | A talk alone is insufficient. Internal audiences can still attend workshops. |
| `field-marketing` | Generate regional or channel demand through a local campaign or roadshow. | Experience-led events suggest activation; a knowledge agenda suggests conference. |
| `networking-events` | Help participants meet and make professional connections. | A speaker does not make a mixer a conference. |
| `internal-meetings-trainings` | Support decisions, onboarding, staff briefings and internal capability. | A practical class can be a workshop. An external location alone does not imply a retreat. |
| `team-building-offsites` | Use a retreat or shared activity to improve cohesion and alignment. | A work agenda or skill outcome suggests a meeting or training. |
| `investor-shareholder` | Communicate with investors through an annual meeting or investor day. | Distinguish public conferences and nonprofit fundraising. |
| `holiday-parties` | An organization's seasonal or year-end celebration. | If recognition is central, favor employee appreciation. This is a historical marketing destination, not permission to offer an excluded category. |
| `galas-benefit-dinners` | Formal evening programme, hospitality and stewardship. | A gala need not raise funds. A campaign with a primary donation goal is fundraising. |
| `donor-stewardship` | Thank donors, report impact and maintain trust. | Not necessarily a donation request. Compare other appreciation events. |
| `shows-performances` | Attract an audience for a concert, theater production or scheduled performance. | A speaker-led conference is not a performance. |
| `community-events` | Promote participation, identity and belonging. | Professional introductions suggest networking. Skill acquisition suggests a workshop. |

The proposed internal vocabulary also included `fundraising`, `appreciation`, `performance`, `internal_meeting_training`, `offsite`, `gala`, `brand_activation`, `product_launch`, `community_event`, `conference`, `workshop` and `networking`. Specialize appreciation by recipient: customer, employee or donor. A semantic ID does not guarantee an independent header destination. Never invent a URL for it.

### Proposed intake and section rules

Each sequence is a research suggestion for an invitation or landing page, not a template specification. The current owner provides the final designs.

| Event | Clarification and fields | Needs, options and inappropriate defaults | Suggested order and character |
|---|---|---|---|
| Client or VIP | Who are the VIPs and what relationship matters? Tier, host, seating. | Need RSVP and tags. Allow seating and dietary preferences. No public tickets by default. | Opening → host note → agenda → reply → hospitality. Premium editorial. |
| Customer appreciation | Which segment and reward? Loyalty tier, gift, redemption. | Need RSVP and tags. Coupon optional. No donation prompt. | Thanks → benefit → details → reply → follow-up. Warm and branded. |
| Employee appreciation | Who is being recognized? Award categories and manager. | Private access and RSVP. Seating optional. No public indexing. | Recognition → programme → reply → logistics. Celebratory. |
| Activation | Which interaction and metric? Activity, booth and consent. | Registration, check-in and analytics. Optional QR lead collection. No default donation request. | Promise → experience → schedule → location and reply → consent. Bold. |
| Launch | Which product, action and adoption goal? Demo, embargo and next action. | Site, RSVP and analytics. Optional ticket. No gala or donation default. | Reveal → value → demo → speakers → reply → action. Product-led. |
| Conference | Tracks, sessions and capacity? Speakers and deadlines. | Registration, agenda and check-in. Badges or tickets optional. Do not lead with seating. | Opening → value → speakers → agenda → tickets → FAQ → reply. Information-led. |
| Summit | Which decision or theme? Invitation restrictions, protocol and principals. | Private RSVP. Livestream optional. No default mixer. | Thesis → principals → agenda → reply → protocol. Authoritative. |
| Expo | Which exhibitors and booths? Floor plan and lead consent. | Registration, check-in and badges. Tickets optional. Avoid a single-speaker hierarchy. | Exhibitors → plan → agenda → tickets → logistics. Modular. |
| Sales kickoff | Which period, goal and internal teams? Recognition. | Private registration and agenda. Travel optional. No public indexing. | Rally → targets → agenda → logistics → private reply. Energetic. |
| Workshop | Which skill and level? Materials, instructor and capacity. | Registration and capacity. Optional payment or certificate. Not an unstructured mixer. | Outcome → instructor → materials → schedule → reply. Instructional. |
| Field marketing | Region, channel and pipeline metric? Territory, campaign and source. | Registration and analytics. Demo or ticket optional. Not internal-only by default. | Local promise → content → host → reply → follow-up. Regional. |
| Networking | Who should meet? Interests, matching and format. | RSVP, tags and check-in. Optional ticket. Avoid a long opening agenda. | People → purpose → format → reply → venue. Social. |
| Internal meeting | Decision or skill? Access group, preparation and outcome. | Private attendance. Recording optional. No public sharing. | Objective → agenda → preparation → reply → resources. Functional. |
| Offsite | Cohesion or work? Travel, rooms and emergency contact. | Private RSVP and logistics. Seating and dietary details optional. No public ticket. | Purpose → itinerary → travel → reply → safety. Experiential. |
| Investor meeting | Governance and disclosure needs? Verification and proxies. | Private RSVP and consent. Optional livestream. No open registration. | Notice → agenda → documents → attendance → contact. Formal. |
| Seasonal party | What is celebrated and how is everyone included? Dietary needs, companions and dress. | RSVP and dietary preferences. Optional seating. No work agenda by default. | Invitation → celebration → details → reply. Festive. |
| Gala | Formal dinner or fundraising? Table, attire and giving goal. | RSVP, seating and dietary details. Optional tickets or donations. Avoid a workshop format. | Cause or host → programme → tables or tickets → giving → logistics. Elegant. |
| Donor stewardship | Impact update or request? Donor tier, outcomes and next step. | Private RSVP and tags. Donations optional. No pressure in a thank-you event. | Gratitude → impact → programme → reply → next step. Trust-led. |
| Performance | What show and ticketing model? Lineup, duration and seat plan. | Tickets and check-in. Optional seating. Avoid long speaker biographies. | Artwork → lineup → schedule → tickets → venue and FAQ. Visual. |
| Community | Which community and shared goal? Membership, access and moderation. | RSVP, tags and check-in. Optional donations or tickets. No default corporate lead form. | Welcome → purpose → programme → reply → guidelines. Inclusive. |

## 3. Industry context: 16 historical destinations

| Destination | Signals and additional questions | Compatible events |
|---|---|---|
| `enterprise` | Company-wide operations, procurement or departments. Who approves the data policy? | All business events, especially conferences, internal events, launches and investor meetings. |
| `businesses` | Company size, customers, sales and B2B or B2C. | Appreciation, networking, launch, workshop, party. |
| `financial-services` | Bank, financial technology, investment or regulated data. What disclosures apply? | Investor, conference, workshop, VIP, launch. |
| `agencies` | Acting for a client. Who owns the brief and brand rules? | Any, especially field marketing, activation, launch and conference. |
| `nonprofits-foundations` | Mission, beneficiaries and donors. Are funds restricted? What impact reporting is due? | Fundraising, gala, stewardship, community, conference. |
| `healthcare` | Provider or hospital. Ask about patient privacy, accessibility and credentials. | Workshops, conferences, community, appreciation and training. |
| `associations-membership` | Members, dues and voting. How are membership and quorum verified? | Conference, summit, annual meeting, networking, workshop. |
| `government-ngo` | Public agency, protocol or procurement. What notice, language and access requirements apply? | Forum, conference, community, workshop, fundraiser. |
| `higher-education` | University, alumni or faculty. Is it student-only, public or graduation-related? | Conference, workshop, show, networking, community. |
| `k-12-schools` | School, parents or minors. Ask about consent, safeguarding and pickup. | Community, workshop, performance, appreciation. |
| `independent-schools` | Private school, admissions or alumni. Confirm brand and child safety requirements. | School uses plus launches and open houses. |
| `religious-organizations` | A congregation or place of worship. Ask about ritual, access norms and voluntary contributions. | Community, fundraising, show, workshop, appreciation. |
| `hospitality-venues` | Venue or hotel as host or supplier. Ask about capacity, floor plan and bookings. | Gala, performance, conference, networking, activation. |
| `bars-restaurants` | Food and drinks venue. Ask about menu, age restrictions, alcohol and seating. | Networking, gala, performance, appreciation, launch. |
| `real-estate` | Developer, agent or property. Confirm visits, leads and safety. | Launch, activation, networking, workshop, investor. |
| `media-publishing` | Publisher or newsroom. Confirm press access, embargo and accreditation. | Launch, conference, show, forum, networking. |

“We are a bank” or “We are a school” supplies context only. Return `event_type: null`, keep industry confidence and ask one question about the intended format or outcome. Industry can inform privacy, child safety, compliance and seating defaults. An event can have multiple contexts.

## 4. Resolving close alternatives

| Alternatives | Deciding question | Insufficient evidence by itself |
|---|---|---|
| Community or networking | Is belonging or professional connection the main outcome? | RSVP or a speaker |
| Conference or workshop | Will people explore multiple topics or practice a skill and produce something? | A presenter |
| Launch or activation | Should attendees adopt a particular new product or remember an experience with the brand? | A booth or demo |
| Gala or fundraiser | If donations were removed, would the dinner still take place? | Dress code or meal |
| Training or offsite | Is success measured by assessment or by stronger team alignment? | Location outside the office |
| Venue, organizer or owner | Who decides the objective, brand and budget? | Email domain or who filled out the form |
| Appreciation or seasonal celebration | Are particular people being recognized, or is the season the point? | Gifts or dinner |
| Stewardship or fundraising | Is there a donation target and is giving the primary action? | Nonprofit status |
| Field marketing or conference | Is the main metric local leads or knowledge transfer? | A roadshow or speaker |

## 5. Proposed scoring and mixed intent

Add five points for an explicit outcome, three for an explicit format, two for audience or relationship and one for vocabulary. Subtract four for an explicit rejection of that event type. Score industry separately. Classify only with at least eight points and a lead of at least two. Otherwise ask for clarification. Low confidence must never trigger a redirect.

Preserve evidence and secondary intent. Ask at most two high-value questions and do not ask again for an already supplied fact. A sponsor, speaker, RSVP, ticket, donation, venue or VIP is transferable information, not a sufficient label.

## 6. Confirmation and transferable fields

Generate the proposed destination with `slugifyMarketingTitle` and verify it exists. Historical examples were `/event-types/conferences`, `/event-types/workshops-and-classes`, `/event-types/community-events`, `/event-types/networking-events`, `/event-types/product-launches` and `/event-types/brand-activations`. If a concept has no page, explain the nearest supported mapping before the customer confirms. Do not redirect automatically.

Transfer the name, date, location, time zone, owner and organizer, audience, total guests, RSVP, ticket or donation details, agenda, presenters, branding, accessibility, privacy, seating, dietary requirements, check-in, consent, performance measure and industry context. Keep an incompatible detail optional rather than forcing it onto the new form.

## 7. Gaps and proposed acceptance

No external source established this vocabulary, scoring threshold or language coverage. The earlier research addressed navigation, page formats and design. These are hypotheses requiring product validation. A future registry would need an explicit dimension, canonical IDs, localized aliases, negative signals and a verified redirect target without breaking existing URLs. Generic fundraising had no separate header destination. Appreciation, performance, offsite, gala and internal meeting or training appeared partly under compound titles.

Before any release, review 20 event types and 16 industry contexts separately. Test the five input classes for each event type (100 examples), industry-only cases for all 16 contexts, all nine comparisons and human-reviewed mixed intents. Localized fixtures must follow the owner's translation policy. Check ownership distinctions, module needs, section order, confirmation, live links and documented gaps. This document records the proposal, not a passing implementation.

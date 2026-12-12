<!-- SUMMARY (first 7 lines — greppable)
WHAT: Page format study for every resource and utility destination in the historical marketing header.
STATUS: Research complete, 21/21 expected destinations, no gaps.
DEPS: app/marketing-header.tsx and app/marketing-registry.ts.
SCOPE: 14 resources, three indexes, pricing, sign-in, free sign-up and home.
RESEARCH: Four searches. Direct extraction failed on the search-only backend.
OUTPUT: Navigation and interaction proposals, not final designs or copy.
-->

# Resource and utility page formats

Audit: 18 July 2026. English edition: 11 December 2026.
Market: Indonesia. Invitations and events with one-time payment, not a subscription.
This study proposes **formats**, not final visuals, wireframes or marketing copy. The links, provider names and brand refer to the original snapshot, not current offers or launch decisions.

## 1. Method, sources and limits

- The audit read `app/marketing-header.tsx` for the menu, main links, actions, callouts and utilities, and `app/marketing-registry.ts` for the actual destinations and slugs.
- `link()` ignored `_legacyHref` and used `marketingHref()`. Contact opened `mailto:hello@vienne.id`; other resources followed `/resources/<slug>`.
- The four permitted searches covered SaaS resources, event platforms and case studies or ROI, support and company pages, and pricing, accounts and trust. References are limited to results and product URLs identified there.
- DuckDuckGo supported search only. Direct extraction failed and was not repeatedly retried. Titles and descriptions suggested hubs for articles, guides, cases, webinars, reports and templates; self-service help; and distinct general, support and sales contacts. Cvent highlighted case studies and attendee insights. TrustRadius showed verified reviews, ratings, pros and cons. Paddle linked security, privacy, status and pricing. Notion listed features by plan.
- **Adaptation rule:** the original Vienne brief emphasized Indonesian events. Do not copy pixel layouts or use claims, numbers, badges, quotes, certifications, uptime, jobs or partner logos without evidence and permission.

## 2. Inventory and coverage

### Unique click destinations at the time of the audit

| # | Label or entry point | Destination | Category |
|---:|---|---|---|
| 1 | Logo `vienne.` | `/` | company/home |
| 2 | See all event types | `/event-types` | index |
| 3 | See all features and all event or feature callouts | `/features` | index |
| 4 | Open the resource center and all resource callouts | `/resources` | editorial index |
| 5 | Case studies | `/resources/case-studies` | editorial/proof |
| 6 | Event spotlights | `/resources/event-spotlights` | editorial |
| 7 | Reviews | `/resources/reviews` | trust/proof |
| 8 | Privacy & security | `/resources/privacy-and-security` | trust/legal |
| 9 | Event ROI calculator | `/resources/event-roi-calculator` | calculator |
| 10 | Sales | `/resources/sales` | sales/form |
| 11 | Help Center | `/resources/help-center` | support |
| 12 | Community forum | `/resources/community-forum` | community |
| 13 | Press & Blog | `/resources/press-and-blog` | editorial/press |
| 14 | FAQ | `/resources/faq` | support |
| 15 | Contact | `mailto:hello@vienne.id` | company/contact action |
| 16 | App status | `/resources/app-status` | trust/operations |
| 17 | Careers | `/resources/careers` | company |
| 18 | Affiliates | `/resources/affiliates` | company/partner |
| 19 | Pricing | `/pricing` | pricing |
| 20 | Sign in | `/sign-in` | auth |
| 21 | Try free / Create event / personal event feature | `/sign-up` | auth |

**Expected 21, reviewed 21, missing 0.** Six feature and two event callouts pointed to `/features`, four resource callouts to `/resources`, and the utility and personal-event actions to `/sign-up`. Repeated clicks do not add destinations. Tabs, menu controls, backdrops and mobile toggles are not pages.

## 3. Formats by destination

### 1 — Home (`/`)
- **Purpose:** Introduce the brand and the complete workflow, then offer sign-up or exploration by use case.
- **Archetype:** company/product marketing home.
- **Section order:** Main action → verified trust signals → problem and value → workflow summary → use cases → feature evidence → pricing preview → short FAQ → footer action.
- **Components:** Navigation, invitation demo, cards, workflow illustration, approved testimonials or logos when available, and main action.
- **States:** No form. Provide a fallback if the demo fails. Omit empty logo or testimonial areas.
- **Inputs:** Actual screenshots, event taxonomy, feature status and current prices.
- **Mobile:** One column, optional persistent action, safe cropping and horizontal scrolling only when clearly signaled.
- **Sources:** https://www.cvent.com/ · https://www.bizzabo.com/event-management-software · https://www.sitebuilderreport.com/inspiration/saas-websites
- **Adapt / avoid:** Organize by user needs. Avoid enterprise jargon and invented customer numbers.

### 2 — Event Types index (`/event-types`)
- **Purpose:** Help visitors find the right event format. The original text said 51 child pages, but the event registry and audit agree on 50.
- **Archetype:** solution/use-case directory.
- **Section order:** Introduction → search and filters → event, industry and personal groups → common types → selection help → action.
- **Components:** Filter chips, search, outcome and feature summaries on cards, breadcrumbs.
- **States:** Suggest alternatives or reset when empty. Show a loading skeleton for dynamic data.
- **Inputs:** The 50 audited titles and slugs, menu groups and licensed representative images.
- **Mobile:** Keep search visible, put filters in a bottom sheet, use one column and announce result counts.
- **Sources:** https://www.cvent.com/ · https://www.bizzabo.com/event-management-software · https://www.vfairs.com/blog/best-event-registration-platforms/
- **Adapt / avoid:** Group by intent. Avoid a long unfiltered list or unsupported feature claims.

### 3 — Features index (`/features`)
- **Purpose:** Connect the 28 historical features and integrations to event outcomes.
- **Archetype:** product capability index.
- **Section order:** Overview → section links → six groups → integrations → shared workflows → availability key → action.
- **Components:** Anchors, feature cards, available/beta/planned badges, data flow diagram and short comparison.
- **States:** Mark unavailable integrations and waitlists, handle empty filters and provide fallback images.
- **Inputs:** 28 registry entries, verified status, screenshots by capability and approved integration marks.
- **Mobile:** Expandable categories, section picker and labeled screenshots with swipe controls.
- **Sources:** https://www.bizzabo.com/event-management-software · https://www.cvent.com/ · https://www.notion.com/pricing
- **Adapt / avoid:** Group related tasks. Never present roadmap work as live.

### 4 — Resources index (`/resources`)
- **Purpose:** Bring learning, evidence, help, trust and company information together.
- **Archetype:** editorial/resource directory.
- **Section order:** Search → featured guide → four registry groups → recent and featured material → support shortcuts → company and trust links → action.
- **Components:** Resource search, format and topic filters, featured card, metadata and popular links.
- **States:** Offer spelling help and reset, omit empty categories, show loading and allow retry after errors.
- **Inputs:** Taxonomy, author, date, reading time, thumbnails and 14 resource destinations.
- **Mobile:** Search first, filter sheet, single column and expandable categories.
- **Sources:** https://www.poweredbysearch.com/learn/best-saas-resource-pages/ · https://www.webstacks.com/blog/resource-page · https://razegrowth.com/blog/build-saas-resource-center
- **Adapt / avoid:** Use format and reader needs. Avoid uniform grids without search or metadata and excessive access gates.

### 5 — Case studies (`/resources/case-studies`)
- **Purpose:** Show results through verifiable customer accounts.
- **Archetype:** editorial proof library.
- **Section order:** Introduction → featured case → event, industry or outcome filter → cases → verified aggregate evidence → action.
- **Components:** Customer, problem, solution, outcome, details link and attributed quote.
- **States:** If no stories are available, say so and invite pilots instead of inventing logos. Allow filter reset.
- **Inputs:** Customer permission, logos, photographs, baseline, metrics, methodology and quote approval.
- **Mobile:** Filter sheet, brief metrics and single-column cards.
- **Sources:** https://www.cvent.com/en/success-stories · https://www.bizzabo.com/event-management-software · https://devsquad.com/blog/saas-case-studies
- **Adapt / avoid:** Link each challenge to what changed and the outcome. Avoid unsupported numbers, anonymous quotes and fabricated customers.

### 6 — Event spotlights (`/resources/event-spotlights`)
- **Purpose:** Explain how real events worked rather than just publishing endorsements.
- **Archetype:** editorial showcase.
- **Section order:** Featured story → latest spotlights → type, style or scale filter → galleries and stories → submission.
- **Components:** Visual cards, event facts, timeline, lessons and credits.
- **States:** Offer the editorial schedule or a submission route when empty. Retain credits on image fallback.
- **Inputs:** Licensed photos, approved date and location, vendor credits and alternative text.
- **Mobile:** Consistent image ratios, concise fact labels and a gallery with a position indicator.
- **Sources:** https://www.cvent.com/en/success-stories · https://www.eventbrite.com/blog/ · https://www.poweredbysearch.com/learn/best-saas-resource-pages/
- **Adapt / avoid:** Draw out lessons without revealing guest data or using unapproved photographs.

### 7 — Reviews (`/resources/reviews`)
- **Purpose:** Show transparent evidence and link to independent reviews.
- **Archetype:** trust/proof.
- **Section order:** Rating summary → sources and method → reviews and filters → strengths, drawbacks and themes → external profiles → submit review.
- **Components:** Rating distribution, valid source or verification marks, dates, use cases and moderation disclosure.
- **States:** Acknowledge missing reviews and invite feedback. Handle empty filters and review reports.
- **Inputs:** Consent, source URL, timestamp and verification and moderation policy.
- **Mobile:** Compact distribution, filter drawer and expandable reviews.
- **Sources:** https://www.trustradius.com/compare-products/bizzabo-vs-splash-event-platform · https://www.capterra.com/ · https://www.g2.com/
- **Adapt / avoid:** Include provenance and balanced feedback. Never manufacture badges, scores or volume.

### 8 — Privacy & security (`/resources/privacy-and-security`)
- **Purpose:** Explain how event and guest data are handled and supply auditable policy documents.
- **Archetype:** trust/legal center.
- **Section order:** Overview → data lifecycle → controls and roles → infrastructure and incidents → privacy rights → subprocessors and legal documents → security contact → status.
- **Components:** Plain summary, links and version dates, data flow diagram, FAQ and disclosure channel.
- **States:** Show missing document status and target date, request success or error, and an incident notice when relevant.
- **Inputs:** Real policies, retention, processing locations, subprocessors, privacy contact and actual certifications only.
- **Mobile:** Collapsible contents, subprocessor cards and downloadable legal PDFs.
- **Sources:** https://www.cloudflare.com/trust-hub/ · https://www.paddle.com/ · https://www.notion.com/security
- **Adapt / avoid:** Explain controls transparently. Avoid unverified SOC, ISO or encryption claims and legal text without explanation.

### 9 — Event ROI calculator (`/resources/event-roi-calculator`)
- **Purpose:** Estimate event costs and benefits using explicit assumptions, not promises.
- **Archetype:** interactive calculator.
- **Section order:** Scope and disclaimer → staged inputs → result → breakdown and assumptions → scenarios → method → save, share or contact.
- **Components:** IDR inputs for attendance, revenue, costs and time, validation, formula, chart, reset and export.
- **States:** Label sample values, mark invalid or missing inputs and handle division by zero. Treat zero and negative results neutrally. Show save progress and errors. Ask permission before email.
- **Inputs:** Validated formula, dated benchmark sources, IDR assumptions without conversion and a method owner.
- **Mobile:** One question per block, numeric keyboard, persistent result and accessible table alternative.
- **Sources:** https://www.cvent.com/ · https://www.nxcode.io/de/tools/saas-pricing-calculator · https://invitedesk.com/en-gb/blog/bizzabo-vs-cvent/
- **Adapt / avoid:** Explain the calculation. No unsourced benchmarks, lead form before results or false precision.

### 10 — Sales (`/resources/sales`)
- **Purpose:** Route complex sales inquiries to a person with enough context.
- **Archetype:** sales lead form.
- **Section order:** Expectations → fit → form → next step and actual response commitment → alternative support → privacy.
- **Components:** Name, email, organization, event type, date, size, needs and preferred contact. Reveal fields as needed and offer scheduling only when operational.
- **States:** Inline validation, pending state, receipt and reference, retry or email fallback and accessible spam controls.
- **Inputs:** Routing rules, responsible team, service commitment, consent, CRM fields, country and time zone.
- **Mobile:** One column, suitable keyboards, compact text area and saved draft.
- **Sources:** https://www.cvent.com/en/contact-sales · https://herothemes.com/blog/contact-us-page-examples/ · https://saaslandingpage.com/articles/15-beautiful-examples-of-help-center-support-pages/
- **Adapt / avoid:** Separate sales from support. Don’t ask unnecessary questions or invent a response deadline.

### 11 — Help Center (`/resources/help-center`)
- **Purpose:** Help people get started and solve problems themselves.
- **Archetype:** support knowledge base.
- **Section order:** Search → popular tasks → categories → known issues → escalation → feedback.
- **Components:** Suggestions, breadcrumbs, article version, related reading and a helpfulness question.
- **States:** Suggest queries and contacts for empty results, mark stale advice, allow retry and protect signed-out context.
- **Inputs:** Articles, product and version taxonomy, search analytics, ownership and review date.
- **Mobile:** Persistent search, expandable categories, clear contents and easy-to-tap steps.
- **Sources:** https://userpilot.com/blog/help-center-designs/ · https://help-desk-migration.com/saas-customer-support/ · https://saaslandingpage.com/articles/15-beautiful-examples-of-help-center-support-pages/
- **Adapt / avoid:** Connect search to human help. Avoid dead ends and title-only matching.

### 12 — Community forum (`/resources/community-forum`)
- **Purpose:** Let users exchange practices and find answers to unusual questions.
- **Archetype:** support/community.
- **Section order:** Search → categories → featured and solved → recent unanswered → guidelines → ask or join.
- **Components:** Tags, solved status, votes, author roles, reports, moderation and duplicate suggestions while composing.
- **States:** Start an empty forum with clearly attributed official guides. Handle no results, locked or deleted topics, sign-in and moderation pending.
- **Inputs:** Community policy, moderators, taxonomy, profiles and privacy controls.
- **Mobile:** One-column feed, full-screen composer, filter sheet and compact metadata.
- **Sources:** https://community.hubspot.com/ · https://bettermode.com/blog/saas-customer-support · https://help-desk-migration.com/saas-customer-support/
- **Adapt / avoid:** Differentiate staff replies and solved topics. Don’t fabricate participation or leave AI responses unlabeled.

### 13 — Press & Blog (`/resources/press-and-blog`)
- **Purpose:** Make company news and event advice easy to find but clearly distinct.
- **Archetype:** editorial + newsroom hybrid.
- **Section order:** Featured → topic and type filters → latest articles → releases → media kit and company facts → newsletter.
- **Components:** Cards with type, date and author, search, RSS, media downloads and pagination.
- **States:** No results, hidden empty press section, newsletter validation, success or failure and image fallback.
- **Inputs:** CMS, biographies, dates, canonical links, social images and approved company text and logos.
- **Mobile:** Compact feature area, filter sheet and accessible pagination or load more.
- **Sources:** https://www.eventbrite.com/blog/ · https://razegrowth.com/blog/build-saas-resource-center · https://www.poweredbysearch.com/learn/best-saas-resource-pages/
- **Adapt / avoid:** Label releases and guides separately. Never hide dates.

### 14 — FAQ (`/resources/faq`)
- **Purpose:** Answer common questions about purchase, product, payments, privacy and support.
- **Archetype:** support FAQ.
- **Section order:** Search → topics → frequent questions → grouped answers → escalation → related material.
- **Components:** Linkable expandable answers, open or close all where useful, update date and feedback.
- **States:** Suggest alternatives, route unresolved questions to Help or Sales and flag stale answers internally.
- **Inputs:** Approved answers, topic owners, review schedule and FAQ schema only where search policy permits.
- **Mobile:** Optional single-open behavior, anchor offsets and large targets.
- **Sources:** https://www.poweredbysearch.com/learn/best-saas-faq-pages/ · https://help-desk-migration.com/saas-customer-support/ · https://www.zendesk.com/blog/customer-service/support/saas-customer-support/
- **Adapt / avoid:** Route to articles, community or support. Avoid hundreds of panels on one page or ambiguous legal answers.

### 15 — Contact (`mailto:hello@vienne.id`)
- **Purpose:** Open a mail composer for general inquiries.
- **Archetype:** company contact action, **not a web page** in the registry.
- **Section order:** No web page: open email client → fill recipient → user writes → user sends.
- **Components:** `mailto` link, visible address and copy fallback where available.
- **States:** Keep `hello@vienne.id` visible without a mail client. Support focus and keyboard access. Opening the composer does not mean a message was sent.
- **Inputs:** Active inbox, working routing, actual reply policy and spam controls.
- **Mobile:** Allow mail app selection, sufficient tap area and easy address copying.
- **Sources:** https://herothemes.com/blog/contact-us-page-examples/ · https://saaspo.com/page-types/saas-contact-page-examples · https://www.cvent.com/en/contact-sales
- **Adapt / avoid:** Distinguish general inquiries, sales and support. Provide fallback and don’t count opening as a successful delivery.

### 16 — App status (`/resources/app-status`)
- **Purpose:** Report service health and past incidents transparently.
- **Archetype:** trust/operations status.
- **Section order:** Overall status → service components → current incident → uptime and history → maintenance → subscribe → archive.
- **Components:** Text and color key, timestamp and zone, incident timeline, RSS and email subscription.
- **States:** Operational, degraded, outage, maintenance, unknown or stale. Show subscription success or error.
- **Inputs:** Real monitoring, component mapping, updates, postmortems and uptime methodology.
- **Mobile:** Summary first, stacked rows and chronological incident updates.
- **Sources:** https://www.githubstatus.com/ · https://www.paddle.com/ · https://www.cloudflarestatus.com/
- **Adapt / avoid:** Timestamp each component. Never hard-code a healthy state, use color alone or invent uptime.

### 17 — Careers (`/resources/careers`)
- **Purpose:** Help candidates understand the workplace and decide whether to apply.
- **Archetype:** company/recruiting.
- **Section order:** Mission → values with examples → team practices → actual benefits → roles and filters → hiring process → FAQ and contact.
- **Components:** Role cards, location, type, details and accessible application form or recruiting link.
- **States:** No openings and an honest alert option, empty filters, upload, validation, success, failure and closed positions.
- **Inputs:** Approved roles, permitted salary and location details, staff photo consent, timeline and data retention.
- **Mobile:** Filter sheet, compact cards, cloud or file résumé upload and saved draft.
- **Sources:** https://www.atlassian.com/company/careers · https://www.notion.com/careers · https://www.paddle.com/careers
- **Adapt / avoid:** Explain the process even with no vacancies. Avoid stale jobs and generic culture claims.

### 18 — Affiliates (`/resources/affiliates`)
- **Purpose:** Explain the referral program and gather qualified applications.
- **Archetype:** company/partner acquisition.
- **Section order:** Fit → process → eligibility → actual commission terms → resources and support → application → FAQ and legal.
- **Components:** Steps, eligibility checklist, disclosure rules, application and partner login if offered.
- **States:** Closed or waitlisted, validation, application received, pending, approved or rejected, and regional ineligibility.
- **Inputs:** Commission rules, attribution window, prohibited promotions, Indonesian payout and tax policy and brand kit.
- **Mobile:** Summarize terms with a full legal link, use one column and avoid wide status tables.
- **Sources:** https://www.hubspot.com/partners/affiliates · https://www.shopify.com/affiliates · https://www.paddle.com/partners
- **Adapt / avoid:** Explain eligibility and terms before applying. Don’t hide payment or attribution rules or promise earnings.

### 19 — Pricing (`/pricing`)
- **Purpose:** Explain the one-time purchase, inclusions, extras and purchase path.
- **Archetype:** pricing/commerce.
- **Section order:** Pricing model → options → inclusions and limits → comparison → extras, fees and payment → actual guarantees and refunds → FAQ → action or support.
- **Components:** IDR cards, event and guest limits, availability, comparison and total. Offer a toggle only for real price variations.
- **States:** Unavailable or sold out, expired promotion, pending or failed checkout, full fee disclosure and a sales fallback.
- **Inputs:** Price version and effective date, taxes, fees, limits, refunds and feature status. Midtrans was named in the original proposal, not the current launch plan.
- **Mobile:** Stack cards, compare by row or selected column, keep the selected action and total visible.
- **Sources:** https://www.notion.com/pricing · https://www.paddle.com/ · https://getperspective.ai/blog/event-registration-platforms-in-2026-12-options-ranked-by-attendee-experience
- **Adapt / avoid:** Explain the total without subscription framing, fake crossed-out prices or planned features presented as included.

### 20 — Sign in (`/sign-in`)
- **Purpose:** Let returning users sign in and recover access safely.
- **Archetype:** auth/sign-in.
- **Section order:** Brand and context → email and password or supported method → submit → recovery → sign-up → trust and help.
- **Components:** Labeled fields, show password, autofill, password manager support, safe return path and error summary.
- **States:** Missing or invalid fields, pending, generic credential failure, rate limit, locked or unverified, server or network error and successful return. Avoid revealing account existence.
- **Inputs:** Supported methods, help and recovery routes, privacy, terms and allowed redirects.
- **Mobile:** Suitable keyboards, full-width action and visible form even when the keyboard opens.
- **Sources:** https://slack.com/signin · https://login1.edupage.org/ · https://make.powerapps.com/
- **Adapt / avoid:** Focus on sign-in and recovery. Avoid distracting testimonials, hidden rules and open redirects.

### 21 — Try free / Create event (`/sign-up`)
- **Purpose:** Create an account and start a first event. Mention no card requirement only if true.
- **Archetype:** auth/sign-up/onboarding entry.
- **Section order:** Expectations → minimal form → terms and consent → submit → verification if required → first event → sign-in alternative.
- **Components:** Request email, password and name only as needed. Show password requirements and visibility controls. Report actual progress and preserve `priceId`/`inviteId`/redirect safely.
- **States:** Offer sign-in or recovery without excess disclosure, handle weak passwords, pending requests, verification and resend delay, network and server errors and successful redirect.
- **Inputs:** Current terms and privacy notice, email delivery, onboarding target, analytics consent and real free entitlement.
- **Mobile:** One column, field-level requirements, keyboard-safe actions and resume after email verification.
- **Sources:** https://www.notion.so/signup · https://make.powerapps.com/ · https://www.notion.com/pricing
- **Adapt / avoid:** Make the next step clear. Avoid surprise card requests, long forms and hidden limits on free use.

## 4. Differences between page types

| Format | Destinations | Main purpose | Specific limits |
|---|---|---|---|
| Editorial | Resources, cases, spotlights, press and blog | Discovery, origin, freshness | Author, date, source, permission and honest empty states |
| Trust and legal | Reviews, privacy and security, status | Verifiability and transparency | No invented marks, ratings, certifications or uptime |
| Calculator | Event ROI | Inputs, formula, assumptions, sensitivity | Explain limitations and method before collecting contact details |
| Support and community | Help Center, forum, FAQ | Self-service then escalation | Alternatives for missing answers, moderation and versions |
| Company | Home, contact, careers, affiliates | Identity, relationships and recruitment | Real operational data and consent |
| Directory | Event types and features | Find detail pages | Search, filters, no results and feature status |
| Pricing | Pricing | Inclusions and total cost | One-time model with explicit taxes, fees and limits |
| Account | Sign in and try free | Complete the task safely | Recovery, validation, safe redirects and minimal distraction |
| Sales | Sales | Send qualified inquiries to the right team | Real service commitments, receipt and fallback |

## 5. Design handoff checklist, not a final design

1. Trace the destination from the inventory, not the ignored `_legacyHref`. Check current availability before any implementation.
2. The owner supplies the inputs listed for each page before wireframing. When information is missing, say so instead of simulating evidence.
3. Forms need labels, inline and summary errors, pending, success, failure, retry, fallback, consent and draft preservation appropriate to the risk.
4. Record source and effective date for statistics, testimonials, ratings, reviews, logos, certifications, uptime, ROI benchmarks, prices, service commitments and job listings.
5. On phones, replace wide tables with cards or selectors, use filter sheets, keep actions clear of keyboards and pair color with text.
6. The two directory indexes account for child pages without individually describing them. The original text said 51 event types and 28 features; the separate studies reconcile this to 50 and 28. This study covers all 14 resources and each distinct top-level, action and utility destination.

## 6. Final counts

- Resource items: **14/14**.
- Resources index and callouts: **1/1**.
- Event Types and Features indexes: **2/2**.
- Pricing, sign-in and free sign-up: **3/3**.
- Home: **1/1**. Other callouts repeat Features, Resources or sign-up.
- **Expected 21, reviewed 21, missing 0.**
- Each destination includes purpose, format, section order, components, relevant states, inputs, mobile adaptations, two or three reference URLs and what to adapt or avoid.
- The four searches yielded references, not full-page inspections. Direct page extraction was unavailable.

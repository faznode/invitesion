<!-- SUMMARY (first 7 lines — greppable) -->
# _systems/ — how 17 invitation platforms are built as systems: subsystems, the invitation process, how the parts stay in sync, how one engine serves many niches
> WHAT: A system-level study of 7 international platforms (Evite, RSVPify, Paperless Post, Punchbowl, Partiful, Luma, Joy) and the 10 Indonesian Tier-A platforms. It answers four questions the owner asked on 2026-12-05: how their systems work, how the invitation process is set up, how the systems sync with one another, and how they cover several niches. §8 turns the answers into directives for the masterplan.
> STATUS: v1, 2026-12-05. Public marketing, pricing, feature and catalog pages only, read after each origin's robots.txt; one REA 6.8.0 browser capture of nine homepages. No login, no form, no editor, no guest page of a real customer, no access-control bypass. Product facts are the vendor's own description (CLAIMED) unless marked OBSERVED; the model in §2 and §3 is this study's reading of them, not something a vendor published.
> OWNER: Research agent
> DEPS: invitation-research/02-competitor-discovery/shortlist.md, invitation-research/raw/_discovery/profile-reads-2026-12-05.jsonl, invitation-research/04-template-benchmarks/queues/queue-system-2026-12-05.tsv, invitation-research/03-teardowns/_flows/README.md, 03-market-and-competitors.md, 07-canonical-flows.md, 08-template-system-and-harness.md
> GREP: systems, sync, subsystem, guest state, invitation process, taxonomy, niche, occasion, reminder, check-in, capacity, monetisation, evite, rsvpify, punchbowl, luma, partiful, joy, paperless post
> UPDATED: 2026-12-05
> CARRIED 2026-12-05 from `invitation-research/03-teardowns/_systems/README.md`, which is frozen. **This copy is the maintained one.** A path that starts with `invitation-research/` points into the research archive; the owner may remove that folder, and such a path is then history, not a dependency.

## 1. Scope, method, limits
| | |
|---|---|
| International (7) | Evite (EVT), RSVPify (RSV), Paperless Post (PPO), Punchbowl (PBW), Partiful (PTF), Luma (LMA), Joy (JOY). The owner named Evite and RSVPify; the other five cover the remaining process families (§4) |
| Indonesia (10) | the Tier-A ten of `invitation-research/02-competitor-discovery/shortlist.md`: Indoinvite (IDI), PALEO (PLO), Satu Momen (SMO), Wevitation (WEV), Viding (VID), Enviory (ENV), Invitato (IVT), INVI.ID (INV), Katsudoto (KAT), Sitemu (STM) |
| Page reads | `invitation-research/_tools/discovery/profile-reads.py`: robots.txt first, at most three public pages per origin, at least three seconds apart. Evidence: S-EVT-003, S-PBW-001, S-PPO-005, S-PTF-005, S-JOY-004, S-LMA-001, S-IDI-009, S-PLO-006, S-SMO-008, S-WEV-006, S-VID-008, S-ENV-006, S-IVT-006, S-INV-005, S-KAT-006, S-STM-011 |
| Browser captures | REA 6.8.0 (scenario, inspect, bundle; no lab metrics), one homepage each: C-EVT-001, C-PBW-001, C-PPO-001, C-PTF-001, C-LMA-001, C-VID-001, C-STM-001, C-SMO-001, C-PLO-001. Every capture is `policy_filtered`: REA kept only what its policy allows |
| RSVPify | only its robots.txt, which is a vendor fact sheet written for assistants (S-RSV-007). Its pages answered 403 or a challenge in November (S-RSV-002, S-RSV-003), so no page of that origin is requested and no other client is used |
| Invitato | the homepage answered with an unreadable shell (S-IVT-006); its rows rest on the November dossier |
| Enviory | marketing pages only; its guest-page evidence stays provisional (D-031) |
| Earlier research used | the 15 dossiers, the Tier-B profiles and the flow library in `invitation-research/03-teardowns/_flows/` |

**Limits.** Nothing here was seen from inside an account. Delivery behaviour, editors, dashboards and data models are not observed. "CLAIMED" means the vendor says so on its own page. Counts of categories are what the pages read happened to link, not a vendor's full catalog. Network figures in §7 are single homepage loads, not benchmarks, and never enter the guest-page aggregates.

## 2. The common skeleton: nine subsystems and two cross-cutting ones
Every one of the 17 is the same machine with different parts switched on. This is the main finding: the differences between "an invitation site", "an event platform" and "a wedding website" are which subsystems exist and where the money is taken, not a different architecture.

| # | Subsystem | What it holds | Variants seen (CLAIMED unless noted) |
|---|---|---|---|
| 1 | **Catalog and taxonomy** | occasions, and the designs under each | a deep occasion tree (EVT, PBW); use-case and industry pages over one product (RSV); a single "event type" selector over shared themes (IDI); wedding only (ENV, VID, KAT, PLO, IVT); three verticals on one account (JOY: wedding, baby, events) |
| 2 | **Event and content** | what, when, where; one or several events; the design; the host's words and photos | "upload your own design" turns any image into an invitation with the same tools around it (EVT, PBW, PPO); a full custom canvas (VID Studio) |
| 3 | **Guest list** | people, contact channels, groups, party size | import from phone contacts or a spreadsheet (EVT, PPO); groups (PPO, KAT); plus-ones and family replies as one group, adults and children counted apart (EVT, PPO); tags that drive forms and messages (RSV); a link through which guests add themselves (JOY, LMA, PTF) |
| 4 | **Delivery** | how an invitation reaches a person, and when | e-mail, text message and link (EVT, PBW, PPO); one link only (PTF); e-mail, SMS, push and WhatsApp (LMA, JOY); a personal WhatsApp link per guest, sent by the host (all ten Indonesian); WhatsApp sending in bulk as a feature or a service (VID, KAT, PLO, SMO); scheduled sending (EVT, PPO, JOY) |
| 5 | **Response** | the reply and anything else the guest gives back | reply with a deadline (EVT); custom questions or surveys (PPO, PBW, SMO, RSV); polls and sign-up lists on the invitation (EVT, PBW); wishes (all Indonesian); comments and photos (PTF, EVT) |
| 6 | **Tracking and reminders** | per-guest delivery and reply state, and what is sent because of it | delivered, opened, replied (PPO; JOY per channel); automatic and scheduled reminders (EVT, PTF, LMA); announcements by reply status (EVT); a nudge to those who have not replied (PBW); a notice to the host on each reply (EVT app; IDI by WhatsApp) |
| 7 | **Day of the event** | arrival, seating, the desk | a check-in app with QR codes, badges and a live dashboard (RSV); check-in with a dedicated role (LMA, PPO); a QR per guest, a scanner and a greeting screen (SMO, WEV, KAT, ENV, IVT); staffed guest-book service (VID, IVT, WEV); automatic seating from replies (JOY); table plans (RSV, KAT) |
| 8 | **Money from guests** | gifts, shares, tickets, donations | links to outside registries (EVT); payment handles for sharing costs (EVT); cash funds and a registry store (JOY); ticketing (LMA, RSV, PTF); bank and e-wallet details, a delivery address for presents, a wish list with reservation (Indonesian; WEV's registry) |
| 9 | **After the event** | thanks, memories, exports | thank-you cards to a past guest list (EVT, PBW, JOY); a shared album with an automatic reminder (EVT); an automatic thank-you at check-in (KAT); exports of wishes and replies (INV) |
| A | **Roles** | who may do what for a host | co-hosts (PBW, PPO, LMA); a planner or teammate who manages the list and checks people in (PPO); a check-in manager (LMA); workspace roles and single sign-on (RSV) |
| B | **Charging the host** | how the platform earns | §6 |

## 3. How the subsystems stay in sync
**The guest record is the join.** No vendor describes "integrations between modules". What they describe, again and again, is one thing: something changes on a guest, and other parts react. The rules below are each stated by at least one vendor.

| # | When this changes | This follows | Stated by |
|---|---|---|---|
| 1 | a guest's reply | the wording of the next reminder, and whether one is sent at all | EVT |
| 2 | a guest's reply | which announcement reaches them (all guests, or one reply group) | EVT |
| 3 | the channel a guest prefers | the channel their reminder uses | EVT; JOY sends one message over e-mail, text and WhatsApp |
| 4 | a send | a per-guest state: scheduled, delivered, opened | PPO (opens are not counted for link sends), JOY |
| 5 | replies reaching the capacity | the reply form closes, or a waiting list opens | PPO, RSV |
| 6 | a reply with party size and meal choice | seating that keeps a party together, and meal counts for the venue | JOY, RSV |
| 7 | a guest filling in a shared link | the guest list itself | JOY, LMA, PTF |
| 8 | a new reply | a notice to the host | EVT, IDI |
| 9 | a tag on a guest | the questions they are asked and the messages they get | RSV |
| 10 | a check-in | the attendance count, the greeting screen, a thank-you message | RSV, SMO, WEV, KAT |
| 11 | the event ending | a reminder to add photos; thank-you cards | EVT |
| 12 | a registration or an attendance | the customer record in an outside system, both ways | RSV (two CRM systems), PPO, LMA |
| 13 | a payment | the invitation may be shared, or stays live | IDI, INV, STM, ENV (§6) |

**Reading.** All thirteen have one shape: *a change of state on one guest for one event, and consumers of that change*. A product that stores the state once and lets every module read it stays consistent by construction; a product where each module keeps its own copy has to be synchronised. This is the reason the masterplan adopts one guest-state model with a single writer and an outbox (`07-canonical-flows.md` §3, D-082).

## 4. The invitation process: five families
A step is one screen or one deliberate action. Steps are CLAIMED on marketing pages; no account was created.

| Family | Who | Process | Where the guest list enters | Where the host pays |
|---|---|---|---|---|
| **Card first** | EVT, PBW, PPO | choose an occasion → choose a design (or upload one) → edit the card and the event details → add guests → send now or schedule → track replies → message and remind → thank-you cards afterwards | before sending; the platform sends | at sending: by guest count (EVT Premium), by coins per recipient (PPO), or not at all with advertising (EVT, PBW free tiers) |
| **Page first** | PTF, LMA | create an event page → share one link → guests reply with a phone number or e-mail → the list builds itself → blasts and reminders → photos, comments, check-in | after sharing; guests add themselves | free; a share of ticket sales or a subscription (LMA) |
| **Form first** | RSV | build the registration form (conditions, capacity, waiting list) → build the event site → invite → sell tickets if any → check in with the app → report and sync to the customer system | imported, tagged, or self-registered | a plan by size; a fee per ticket |
| **Website first** | JOY | create the wedding site → collect addresses with a link → save-the-dates and invitations → smart replies → seating → messages on three channels → registry | collected by the guests themselves | free; revenue from the registry store, prints and hotel blocks |
| **Personal link (Indonesia)** | all ten | register → choose the event type → fill in the data → choose a theme → preview free → pay to activate → add guest names → send each guest a personal link on WhatsApp → replies and wishes → gifts → QR check-in on the day | after payment; the host sends from their own WhatsApp | once per invitation (§6) |

**Three Indonesian variants of the last family**
- **Do it yourself:** IDI ("5 minutes", two steps to a draft), PLO, WEV, ENV (three steps: choose and try a theme, edit while seeing the result, share), INV, SMO's self-serve tier.
- **Done for you:** an administrator builds the invitation from the customer's data. IDI offers it at no extra price and takes payment when the result is accepted; SMO's higher tiers, STM (choose a theme, pay online, the team prepares it) and IVT are built around it.
- **Platform plus services:** the invitation is the entry product, and the paid work is on the day: WhatsApp sending, staffed digital guest book, live streaming (VID, KAT, IVT, WEV's reception service).

**Where payment sits is the sharpest difference between vendors:** before anything is made (STM, INV), at the moment of sharing (IDI: a free draft may be reviewed and changed, sharing needs activation), or after a published trial (ENV: publish and share for five days with full access, then choose a package).

## 5. How one engine serves many niches
Nobody builds a product per niche. A niche changes exactly three things, and each vendor uses one or more of them.

| What a niche changes | How it shows | Who |
|---|---|---|
| **Which designs are offered** | a category in the catalog | everyone with more than one occasion |
| **Which fields and wording the invitation has** | an event-type choice at creation; a form template | IDI, RSV |
| **Which modules start switched on** | registries suggested for showers and weddings, sign-up lists for potlucks and class parties, a children's count for children's birthdays, meal polls for weddings | EVT |

| Vendor | Taxonomy as seen on the pages read | Note |
|---|---|---|
| EVT | 8 top entries (holiday, baby, children's birthday, adult birthday, wedding, business, parties, upload your own), each with sub-themes; separate products for casual event pages and greeting cards | one guest and reply system under all of it |
| PBW | 57 categories on three pages: seasons and holidays, birthdays by age, coming-of-age parties, baby, wedding and its side events, anniversary, graduation, housewarming, retirement, memorial, meals and drinks, venue partners | a category is a design filter only |
| RSV | 39 use-case pages: 16 business events, 14 industries, 9 personal events | pages are marketing over one form, list and check-in engine. Invitesion's 23 audience pages follow this map (LK-31) |
| IDI | 32 sample event types behind one selector: weddings and engagements, birthdays, anniversaries, pregnancy and birth ceremonies, graduations and school farewells, openings and inaugurations, meetings, and religious and memorial ceremonies of several faiths | the vendor states that every theme can be used for every event type: the event type is a field set, not a product |
| INV | 5 occasion sections, plus video and a reseller programme | themes built per occasion |
| SMO | "500+ themes across event categories"; a corporate tier with brand previews | one editor for all |
| JOY | wedding, baby, events | three verticals, one guest list and registry model |
| LMA, PTF | none: every event is a page; calendars and city listings group them | the niche is the organiser, not the occasion |
| ENV, VID, KAT, PLO, IVT, WEV, STM | weddings (STM also sells a bespoke corporate ladder; KAT lists events) | depth in one niche, monetised by service |

**Reading.** Breadth is cheap when the taxonomy is data, and it turns into confusion when the same occasion is described in several lists. Invitesion has the second problem today: four lists (`08-template-system-and-harness.md` §2). The competitors that look broadest (EVT, PBW, RSV, IDI) all drive everything from one list.

## 6. Money
**How the host pays**
| Model | Who | Detail (CLAIMED, read 2026-12-05) |
|---|---|---|
| Free with advertising, premium without | EVT, PBW | EVT Premium is priced by guest count and removes advertising; a yearly subscription of US$249.99 covers unlimited premium invitations and cards with up to 2,500 guests per event. OBSERVED on the homepages: 13 of 30 third-party hosts at EVT and 21 of 30 at PBW serve advertising or tracking (C-EVT-001, C-PBW-001) |
| Coins per recipient, an unlock, a subscription | PPO | groups, surveys, a shareable link, password protection and app check-in sit behind Plus or the Pro subscription |
| Free, revenue from the event's money | PTF, LMA, RSV | LMA: unlimited events and guests free, 5 % of paid tickets, 0 % with Plus (US$59 a month, billed yearly, as shown on the page read); RSV: free up to 100 invitees, 1.95 % + US$0.90 per ticket, four paid plans |
| Free, revenue from commerce around it | JOY | registry store, printed cards, hotel blocks; cash funds advertised as zero-fee |
| Once per invitation | all ten Indonesian | priced by active period and service level: SMO 30 days self-serve, 90 and 180 days and one year with an administrator; STM and INV one year; WEV "forever"; IDI no expiry, activation from Rp 39,000 |
| Packs and partner programmes | WEV, INV, SMO, KAT, VID, ENV | WEV sells 2, 5, 11 and 23 invitations per account; INV sells a reseller package; KAT pays a referral per transaction |
| Service on top | IDI, SMO, STM, VID, IVT, WEV | done-for-you building, sending, staffed reception |

**How guests' money moves.** Western platforms either link out (registries, payment handles) or process it (tickets, donations, cash funds). Indonesian platforms show the host's own bank and e-wallet details and never hold the money, except registry products (WEV). Holding guests' money needs a licence and a legal review that this project has not had (`10-data-privacy-security-payments.md` §7).

## 7. Technology observed on the homepages (single loads; not benchmarks)
| Capture | Framework signal | Requests | Transfer | Third-party hosts | Of which advertising or tracking | What the bundle shows |
|---|---|---|---|---|---|---|
| C-EVT-001 | a site builder for marketing pages | 211 | 12.5 MB | 30 | 13 | nothing about the product API |
| C-PBW-001 | — | 226 | 6.0 MB | 30 | 21 | a feature-flag endpoint and a funnel tracker |
| C-PPO-001 | server-rendered, own asset hosts | 312 | 10.9 MB | 22 | 6 | nothing |
| C-PTF-001 | a hosted site builder | 265 | 7.7 MB | 12 | 0 | product analytics only |
| C-LMA-001 | Next.js (high confidence) | 238 | 2.9 MB | 4 | 0 | one API host; path candidates for sign-in by e-mail code, contact import, calendar follow, event media, a guest pass download, theme templates, a task status (INFERRED, low confidence) |
| C-VID-001 | Next.js (high) | 91 | 1.5 MB | 15 | 9 | a session check |
| C-STM-001 | Next.js (high) | 68 | 1.1 MB | 7 | 1 | two account endpoints |
| C-SMO-001 | — | 71 | 2.3 MB | 13 | 6 | nothing |
| C-PLO-001 | Next.js (high) | 41 | 2.2 MB | 5 | 0 | nothing |

**Reading.** Two shapes. The advertising-funded products carry the advertising stack on every page. The product-funded ones (LMA most clearly) ship a first-party application talking to one API host with no advertising at all: a presentation layer in front of a single backend, which is the shape Invitesion's own target has (Next.js in front of the Rust engine, `09-backend-and-frontend-architecture.md`). A marketing homepage says nothing about how a vendor's backend is written; no claim is made about that.

## 8. The lead to follow: twelve directives for the masterplan
| # | Directive | Why (evidence above) | Where the masterplan builds it |
|---|---|---|---|
| 1 | **One engine, one taxonomy.** Occasions are data in a single registry; categories, pages, menus and forms are derived | §5: the broadest vendors drive everything from one list; our four lists produce leaks | chapter 08 §2; Phase B |
| 2 | **A niche = designs + fields + default modules.** Nothing else | §5 | chapter 08 §3 and §4 (profiles); Phase E |
| 3 | **One guest state, written once, read by everything** | §3: thirteen sync rules, one shape | chapter 07 §3 (D-082); Phase C |
| 4 | **Reminders follow the guest's state** (not opened, opened without reply, replied yes) | §3 rules 1 to 3 | exists as lists the host acts on (D-051); automatic sending waits for an official channel (Q-O18) |
| 5 | **Capacity and a waiting list** for organisation and community occasions | §3 rule 5 | chapter 05 §4, new item; Phase E |
| 6 | **Self-registration is the default entry for open events** | §3 rule 7; the page-first family | exists behind a flag (D-052); default for the Community profile |
| 7 | **The day of the event is a first-class module with its own roles** | §2 rows 7 and A; in Indonesia the paid services are on the day | exists behind flags (D-056, D-057, D-058); acceptance in Phase F |
| 8 | **Close the loop after the event**: thanks, wishes, photos | §2 row 9 | both exist behind flags: the wishes book (D-060) and the thank-you message with guest photos the host approves (D-070). The second waits for the guest-photo notice and the retention review |
| 9 | **Charge once per invitation, at publishing, with no advertising** | §6: the Indonesian norm; advertising costs speed and trust | chapter 11 §1 (ADR-O02); experiments only after launch |
| 10 | **An audience page exists only when a profile backs it** | §5: RSV has an engine behind its 39 pages; ours copied 23 page titles without one | LK-31; Phase B and E |
| 11 | **Fictional samples only; never a customer's page** | three Indonesian vendors show real events; this pass met customers' pages linked from three homepages and removed them (LK-40) | chapter 10 §1; in force |
| 12 | **No third party on a guest page** | §7 | harness gate; in force |

**Not followed, on purpose**
- Advertising on invitations (EVT, PBW).
- Automatic WhatsApp sending through unofficial session tools; only the official platform through a contracted provider, by owner decision (Q-O18).
- Holding or routing guests' money (cash funds, donations, ticket proceeds) before a licensed partner and a legal review exist.
- Permanent strikethrough prices, public coupons as anchors, real customers as samples.
- A coin currency, which hides the price (PPO).

## 9. Evidence of this pass
Reads and captures are indexed in `invitation-research/_evidence-index.md` under "2026-12-05". The read metadata is `invitation-research/raw/_discovery/profile-reads-2026-12-05.jsonl` (page text is kept only in the private directory outside the repository). Result-page addresses of customers were dropped at collection, four more were removed by hand, and a second reading removed 41 client-named theme-preview addresses and one more possible customer event address before the commit; the file keeps only their counts (D-078, LK-40).

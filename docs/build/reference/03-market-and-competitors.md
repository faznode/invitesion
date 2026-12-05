<!-- SUMMARY (first 7 lines — greppable) -->
# 03-market-and-competitors.md — the market, the reference set, and how multi-niche platforms are built
> WHAT: Who Invitesion competes with and learns from: the Indonesian top ten, seven international platforms, and the one pattern they share for serving many niches. Detail: `competitor-systems-study.md` (systems), `invitation-research/03-teardowns/<vendor>/dossier.md` (each vendor), `invitation-research/03-teardowns/tier-b-profiles.md`.
> STATUS: v2, 2026-12-05. §2 and §3 are new, from the system-and-sync pass of 2026-12-05. §4 keeps the November profiles and adds what the public pages showed on 2026-12-05. Product facts about other vendors are their own claims unless a row says OBSERVED (`02-evidence-coverage.md`).
> OWNER: Research agent
> DEPS: invitation-research/02-competitor-discovery/{shortlist.md,competitor-longlist.csv}, competitor-systems-study.md, invitation-research/03-teardowns/*/dossier.md, invitation-research/03-teardowns/tier-b-profiles.md, invitation-research/04-template-benchmarks/benchmark-pack.md, invitation-research/05-feature-matrix/, invitation-research/06-gap-analysis/pricing-packaging.md, 02-evidence-coverage.md, 08-template-system-and-harness.md
> GREP: market, competitor, reference set, evite, rsvpify, top ten, archetype, process family, taxonomy, niche, lessons, tier b
> UPDATED: 2026-12-05
> CARRIED 2026-12-05 from `invitation-research/09-masterplan/03-market-and-competitors.md`, which is frozen. **This copy is the maintained one.** A path that starts with `invitation-research/` points into the research archive; the owner may remove that folder, and such a path is then history, not a dependency.

## 1. The market in one view
| Archetype | Vendors | What they sell | How they charge |
|---|---|---|---|
| Indonesian mass-market, do it yourself | Indoinvite, PALEO, Wevitation | cheap personal-link invitations, large catalogs, apps | once per invitation, IDR 39k–129k |
| Indonesian self-serve to done-for-you ladder | Satu Momen, Sitemu | the same invitation, priced by who builds it and how long it stays live | once, IDR 50k–850k |
| Indonesian platform plus day-of services | Viding, Invitato, Katsudoto | invitation, WhatsApp sending, QR check-in, staff, streaming | invitation IDR 100k–850k, services IDR 1M–6.25M |
| Indonesian premium design | Enviory | art-directed themes with motion | once, IDR 75k–125k, after a published trial |
| Indonesian website-as-a-service for resellers | INVI.ID | packs under a reseller's brand | per pack |
| International card first | Evite, Punchbowl, Paperless Post | a designed card for any occasion, sent by the platform | free with advertising; premium by guest count, coins or subscription |
| International page first | Partiful, Luma | one event page and one link; guests add themselves | free; a share of ticket sales; a subscription |
| International form first | RSVPify | registration, ticketing, check-in for organisations | plans by size; a fee per ticket |
| International website first | Joy | a wedding site with registry | free; revenue from commerce |

## 2. The reference set (owner, 2026-12-05)
The owner named the research material: internationally Evite, RSVPify "and others"; in Indonesia the top ten platforms. This plan uses 17 platforms as its references and follows their lead where §3 and `competitor-systems-study.md` §8 say so.
- **International (7):** Evite, RSVPify, Paperless Post, Punchbowl, Partiful, Luma, Joy.
- **Indonesia (10):** Indoinvite, PALEO, Satu Momen, Wevitation, Viding, Enviory, Invitato, INVI.ID, Katsudoto, Sitemu (the Tier-A ten of `invitation-research/02-competitor-discovery/shortlist.md`).
- Barunson (Korea) stays in the Tier-A set as the closest foreign format; it was not re-read.

## 3. How multi-niche platforms work: one engine and a taxonomy
**Finding.** None of the 17 builds a product per niche. Each is one machine made of the same nine subsystems (catalog, event and content, guest list, delivery, response, tracking and reminders, the day of the event, money from guests, after the event), and a niche is an entry in a taxonomy that changes three things only:

| A niche changes | Example |
|---|---|
| which designs are offered | every vendor with more than one occasion |
| which fields and wording the invitation has | Indoinvite's event-type selector over shared themes; RSVPify's form templates |
| which modules start switched on | Evite suggests registries for showers and weddings, sign-up lists for potlucks, a children's count for children's birthdays |

| Vendor | Size of the taxonomy on the pages read | Driven from |
|---|---|---|
| Punchbowl | 57 categories | one design catalog |
| Evite | 8 top entries with sub-themes, plus event pages and cards | one guest and reply system |
| RSVPify | 39 use-case pages (16 business, 14 industry, 9 personal) | one form, list and check-in engine |
| Indoinvite | 32 sample event types | one selector; every theme serves every type |
| Joy | 3 verticals | one guest list and registry |

**How their parts stay in sync.** Vendors do not describe integrations between modules. They describe a change on a guest and what reacts to it: a reply changes the next reminder, a preferred channel chooses how it is sent, replies reaching capacity close the form, a reply with a party size feeds seating and meal counts, a check-in updates the count and triggers a thank-you. Thirteen such rules are listed in the systems study (§3 there), and all have one shape: *a state change on one guest for one event, and consumers of it*.

**What this means here.** Invitesion already has the engine and most of the nine subsystems (`05-feature-matrix-and-gaps.md` §2). It lacks the two things the broad vendors have: a single taxonomy (`08-template-system-and-harness.md` §2) and a single guest-state model that every module reads (`07-canonical-flows.md` §3).

## 4. The Indonesian top ten
Prices are in rupiah. "Nov" is the November dossier; "Dec" is what the public page showed on 2026-12-05.
| Vendor | Sells | Price as read | Process | Strong at | Weak at | Lesson for us |
|---|---|---|---|---|---|---|
| **Indoinvite** (IDI) | every life event, built by you or for you | Nov: 39k–119k once, no expiry; a 400k monthly subscription. Dec: activation from 39k, 69k quoted in the creation dialog | free draft in "5 minutes"; **pay when sharing**; an administrator can build it and is paid on acceptance | price, breadth (32 sample event types, one engine), an app | real customers' events used as samples; a 2.36 MB catalog page | the event type is a field set, not a product; never use real events as samples |
| **PALEO** (PLO) | app-first web invitations | UNKNOWN | a five-step wizard (Nov); "100+ themes" (Dec) | the shortest guided creation | almost no web presence | a wizard into our editor (built, D-055) |
| **Satu Momen** (SMO) | the same features on every tier; you pay for service and time | Nov: 79k to 850k corporate. Dec: tiers by who builds it and by active period (30, 90, 180 days, one year); a corporate tier of six months | self-serve editor, or an administrator builds it | reseller packaging; a check-in system with a greeting screen | previews show personal data; short active periods at the entry tier | the greeting screen and head count (built, D-056); published partner prices |
| **Wevitation** (WEV) | an ecosystem: invitation, registry, planner, reception service | Nov: 69k "forever"; reception service 1.69–4.99M. Dec: a free tier with a guest quota; five price points from 100k to 2.3M for 1, 2, 5, 11 and 23 premium invitations per account | do it yourself; a QR per guest | breadth on a cheap invitation | lab performance 40, 3,448 KiB, wrong page language | things the guest takes away (a pass, a story image: built, D-056 and the share image) |
| **Viding** (VID) | wedding digitalisation: invitation, sending, guest book, streaming | Nov: 300k–850k; services 2.1–6.25M | template, or a free canvas; the team edits without limit | the operations bundle | zoom blocked, 3,084 KiB median, English first | invitations split by guest group (built as invite-only events, D-037) |
| **Enviory** (ENV) | premium art-directed weddings, instantly | Nov: 75k and 125k against anchors. Dec: publish and share free for five days, then choose a package | three steps; edit while seeing the result | craft with accessibility 100 | a 13.9 s largest paint behind long intros; weddings only | a published trial; rich motion that stays accessible |
| **Invitato** (IVT) | done-for-you with reply assistance and desk staff | Nov: from 400k; services from 1M | built for the customer | opaque guest codes, a one-time pass, strict or flexible check-in | 7,192 KiB; no self-serve; demos tied to real couples | opaque guest links (built behind a flag, LK-10); desk workflows |
| **INVI.ID** (INV) | cheap website invitations and a reseller business | Nov: 198k and 298k list. Dec: one-year active period; payment by virtual account confirmed automatically | pay first, then the dashboard | themes built per occasion; exports; white label | 760 KB of scripts; a public coupon as the real price | exports (built); themes that are really built for an occasion |
| **Katsudoto** (KAT) | invitation, guest book, planner | Nov: 100k lite; 300k–700k with 24 add-ons; WhatsApp at 1k per message | dashboard with guest groups, sessions and a party-size limit | selfie check-in, an automatic thank-you, tables, souvenirs | 5,984 KiB; zoom blocked | operations inside the price (built behind flags, D-058) |
| **Sitemu** (STM) | low-price themes; paid invitations are built by the team | Nov: a free lane for three months; 50k–100k per theme; bespoke from 300k. Dec: a "100 % free" lane; online checkout through a gateway; one year active | choose, pay, the team prepares it | the price floor; a service promise | anchor pricing; numbered themes | a no-photo variant as a design capability; named design families (built) |

## 5. The international seven
| Vendor | Family | What the system does (CLAIMED) | How it charges | Lesson for us |
|---|---|---|---|---|
| **Evite** (EVT) | card first, every occasion | replies with a deadline, plus-ones and family groups, adults and children counted; messages to all or by reply status; reminders that match each guest's reply, by e-mail or text as the guest prefers; registry links, cost sharing, sign-up lists, polls, a shared album with an automatic reminder; upload your own design | free with advertising; premium by guest count; US$249.99 a year for unlimited premium | status-aware messaging; default modules per occasion |
| **RSVPify** (RSV) | form first, organisations | forms with conditions, capacity and waiting lists; ticketing and donations; tags that drive forms and messages; seating; a check-in app with badges and a live dashboard; two-way customer-system sync | free to 100 invitees; plans; 1.95 % + US$0.90 per ticket | check-in as its own application; an audience page only where the engine backs it |
| **Paperless Post** (PPO) | card first, designer stationery | send by e-mail, text or link; per-guest delivered, opened, replied; scheduled sending; groups, surveys, capacity limit, password, app check-in; co-hosts and a planner role | coins, an unlock, a subscription | per-guest delivery state; capacity; never a hidden currency |
| **Punchbowl** (PBW) | card first, parties | 57 categories; real-time replies and a nudge to those who have not answered; a list of what to bring; a co-host | free with advertising (21 of 30 third-party hosts on its homepage, OBSERVED) | a taxonomy is a design filter over one system |
| **Partiful** (PTF) | page first, casual events | one link, no app; text blasts; automatic reminders; who is coming, comments and photos on the page | free | a reply needs no account (true here already) |
| **Luma** (LMA) | page first, communities | unlimited events and guests; reminders by e-mail, SMS, push and WhatsApp; ticket types and coupons; check-in with a manager role; calendars | free; 5 % of paid tickets; a subscription removes the fee | a first-party application over one API and no advertising (OBSERVED: 4 third-party hosts) |
| **Joy** (JOY) | website first, weddings | a link through which guests enter their own details; replies with any question; automatic seating that keeps parties together; one message over e-mail, text and WhatsApp with per-channel delivery state; registry and cash funds | free; commerce around it | the guests can fill the guest list (built behind a flag, D-052) |

## 6. Twelve insights
1. **One engine and one taxonomy serve every niche** (§3). Breadth costs little when the taxonomy is data, and it becomes confusion when several lists describe it.
2. **The guest record is the join.** Every sync rule a vendor describes is a state change on a guest with consumers.
3. **In Indonesia the high prices are on the day of the event**, not on the page: sending, desk staff and streaming cost IDR 1M–6.25M (VID, IVT, WEV, KAT).
4. **Indonesian table stakes are uniform:** cover, music, countdown, calendar, gallery, reply, wishes and gifts appear at eight or nine of nine vendors with evidence.
5. **Every measured competitor guest page is heavy and slow in the lab:** per-vendor medians of Lighthouse performance 27.5–55, largest paint 12.6–23.1 s and 3,084–7,192 KiB over six vendors (`invitation-research/04-template-benchmarks/benchmark-pack.md`; FM-156…160). Speed is an open position.
6. **The Indonesian price floor is low** (39k–100k entry tiers; ours is 149k), and internationally the entry is free, paid by advertising or by a share of tickets.
7. **Where payment sits differs most:** before anything is made (STM, INV), when sharing (IDI), or after a published trial (ENV).
8. **Resellers are a real channel** (SMO, WEV, ENV, INV, KAT): packs, credits, white label, referral payments.
9. **Privacy is weak.** Three Indonesian vendors show real customers' events as samples, and on 2026-12-05 three homepages linked to customers' own pages (LK-40).
10. **Honesty gaps are common:** permanent strikethrough anchors, a public coupon as the real price, contradictory claims.
11. **Accessibility is mediocre** except at Enviory: zoom blocked at two vendors, the wrong page language at three.
12. **A niche has depth only where a vendor built real fields and themes for it.** Elsewhere it is a search page or a filter tag. The November recommendation to make Islamic family events the next niche is superseded by the owner's decision to exclude those categories (ADR-O15, restated as ADR-O22).

## 7. Tier B (21 vendors, one page each)
`invitation-research/03-teardowns/tier-b-profiles.md`: 13 substantive profiles, 4 thin, 4 blocked by access controls. What they add: free publishing is common at the bottom of the market (the paid value moves to messaging, check-in devices, languages or services); packaging axes differ by vendor (guest quota, art direction, turnaround, events and languages, metered messages); QR check-in already sells at IDR 49k; national QR payments for gifts exist in neighbouring markets.

## 8. Where Invitesion stands against the set
| | |
|---|---|
| Ahead | guest-page weight and speed in the lab; no third party on a guest page; fictional samples only; reply depth (a reply per event, invite-only events, custom questions); version-checked editing; a backend written for one authoritative writer per domain |
| Level | cover and music, countdown, calendar, gallery, wishes, gift details, share image, guest language, QR pass and scanner, co-host and usher roles, import and self-registration (several behind flags until acceptance, `05-feature-matrix-and-gaps.md` §2) |
| Behind | one taxonomy and occasion-true forms (Phase B and E); capacity and waiting lists; an automated payment (Phase D); automatic reminders on an official channel (owner decision Q-O18); a reseller offer; an entry price above the mass band; no assisted-setup option |
| Different on purpose | pay once to publish, 12 months, unlimited edits, no advertising, no custody of guests' money, design locked to the template |

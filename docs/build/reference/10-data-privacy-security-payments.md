<!-- SUMMARY (first 7 lines — greppable) -->
# 10-data-privacy-security-payments.md — personal data, abuse, authorization, Mayar QRIS, messaging, and what needs professional review
> WHAT: The rules and controls for guest and host data, how writes are protected, who may do what, how money is taken (Mayar QRIS, D-074), how messages are sent, and the questions only a professional can answer.
> STATUS: v2, 2026-12-05. §1 to §3 describe code that exists (CODE and FIXTURE evidence). §4 is a plan from Mayar's public documentation, read on 2026-12-04: nothing has run against Mayar, and every point its pages do not state is PENDING. Since D-081 the adapter is written once, in the engine. Open leaks of this area are rows LK-10 to LK-23 of `../leak-register.md`.
> OWNER: Research agent
> DEPS: invitation-research/01-codebase-audit/quality-audit.md, invitation-research/00-setup/privacy-hygiene.md, backend-audit-2026-12-04.md, 06-backlog.md, 09-backend-and-frontend-architecture.md, ../decisions.md, ../leak-register.md, ../../systems/payment.md
> GREP: privacy, security, pdp, personal data, abuse, rate limit, authorization, roles, payments, mayar, qris, settlement, reconciliation, whatsapp, religious text, legal review
> UPDATED: 2026-12-05
> CARRIED 2026-12-05 from `invitation-research/09-masterplan/10-data-privacy-security-payments.md`, which is frozen. **This copy is the maintained one.** A path that starts with `invitation-research/` points into the research archive; the owner may remove that folder, and such a path is then history, not a dependency.

## 1. Personal data: what is held and how it is protected
| Data | Where | Protection today | Open |
|---|---|---|---|
| Guest names, phone numbers, replies, answers, wishes | `guests`, `guest_messages` | owner-scoped queries; escaped output; an unknown guest gets a real 404; hidden wishes never reach the page; exports neutralise spreadsheet formulas and leave phone numbers out of the day-of logs | the personal link is guessable unless opaque links are switched on (LK-10) |
| A guest passcode | hash on the invitation | until it is entered, pages show the cover only and every content route refuses (D-069) | — |
| Opens per guest | `analytics_events`, the guest row | counted atomically, first-party only | no notice to the guest yet (LK-12) |
| Gift account details | the invitation's configuration | shown on personal links only, for invitations created since D-047; the host's QRIS image through a per-audience route | invitations created before that still show them on the general link (LK-11) |
| Adults' photos | storage | public once uploaded (D-038) | — |
| Children's photos | a protected prefix | owner-only delivery; guests get one through their personal link's photo route, checked on every request (D-040) | bytes served before the contract cannot be recalled; a forwarded link works for its holder; the migration has not run in a real environment (LK-15, DA-02) |
| Guest-shared photos after the event | storage, host-approved | built, switched off (D-070) | waits for the photo notice and the retention review |
| Uploads in general | storage | an allow-list without SVG; a sandboxed media route; variants strip nothing yet | production must refuse to start without object storage (LK-14) |
| Hosts | Clerk, the local `users` table | roles in the database; the identity script only on signed-in pages | never exercised with a real instance (DA-01) |
| The customer's e-mail at payment | sent to the payment provider with the payment request | nothing else about the customer is sent | name the processor in the privacy notice (LK-17) |
| Deleted invitations | soft delete, a restore window, then a purge job | built, switched off (D-063) | the window needs the owner and counsel |

Indonesia's personal data protection law sets obligations on lawful basis, notices, retention, breach handling and transfers that need **professional review** (§7). This plan makes the product capable of notices, deletion and minimisation; it does not decide the legal answers.

## 2. Abuse prevention and input safety
- **Write limits** per link and per address on replies and wishes, in both writers, in shared buckets (D-071). A double submit is replayed from its form key and writes once (D-072).
- **Moderation:** wishes can be pending, visible or hidden; hosts reply; a hosts-only mode exists (D-044).
- **Hostile input:** long names, right-to-left scripts, emoji and markup in names and wishes are exercised by the review fixture on every layout.
- **Content-security policy:** one nonce policy from `proxy.ts`, report-only until a clean period on staging (LK-13, D-061).
- **No third party on guest pages:** a harness gate.
- **Entitlement:** a save that selects a theme or palette the package does not include is refused (403, D-042). A save that changes a locked design field is refused (422), today in one route only (LK-20).
- **Fixture mode** cannot be switched on in a production build or deployment.

## 3. Who may do what
| Role | Scope | May | May not |
|---|---|---|---|
| Owner | their invitation | everything on it, including content, theme, team, checkout, publication, deletion | — |
| Co-host | one invitation, by a one-time link | guest list, check-in, wishes moderation, insights | content, theme, team, payment, the wishes book, the day-of logs |
| Usher | one invitation | the check-in desk: names and arrival times | everything else |
| Workspace manager, desk | every live client invitation of one workspace | the co-host's or the usher's work | content, payment, the team |
| Guest | their personal link | read what they are invited to, reply, wish, their pass | anything about another guest |
| Administrator | the private console | orders, coupons, customers, invitations, templates, activity; confirm or close a payment with a note | — (every page and action checks the role itself, BA-001) |

A revoked member is refused from the next request, a stored desk batch included. Grants are behind `FLAG_TEAM_ACCESS` and `FLAG_WORKSPACES` (off) until Phase F.

## 4. Payments: Mayar QRIS for launch (ADR-O14, D-074)
**Where it is built.** The Mayar adapter is written once, in the Rust engine, behind the existing acquirer interface (D-081). The design below is unchanged from 2026-12-04. Build steps: `06-backlog.md`, Phase D.

**Sources (official, read 2026-12-04):** Mayar's documentation index, its webhook page, and the Headless API V2 pages for the introduction, the migration from V1, single payment requests (create, detail, change status), dynamic QR codes, payment channels, transaction detail, webhooks (register, history, retry), status codes and rate limits.

**API version: Headless API V2**, with a Bearer key created in Mayar's dashboard and separate production and sandbox base addresses. V1's pages announce its end, so V1 is not used.

**Which Mayar flow fits.** Invitesion sells one fixed-price activation per order and must know which order a payment belongs to.
| Mayar flow | What the pages document | Verdict |
|---|---|---|
| Dynamic QR code | an amount in; an image address, the amount and the raw QR string out. No id, no reference, no expiry | **Not used.** Two orders at the same price could not be told apart (revisit only if Mayar confirms a shared id, PENDING) |
| Single payment request | name, amount, optional e-mail and mobile, description, an expiry, a payment-method restriction, a return address; out: the request's id, a transaction id and a hosted link. States unpaid, paid, closed; a close action | **Chosen.** One request per order, restricted to QRIS, with the order's amount and expiry |
| Invoice | line items for a named customer | not needed for one fixed price |

**Mapping an order to the provider**
| Invitesion | Mayar | Note |
|---|---|---|
| the order's reference | the request's name or description | for people reading Mayar's dashboard; correlation never depends on it |
| the order's amount (whole rupiah) | the amount | Mayar states that customer-pays-the-fee does not apply to payment requests, so paid should equal requested (PENDING in the sandbox) |
| the payment window | the expiry | proposed 60 minutes |
| stored on the order (an additive migration) | the request id, the transaction id, the hosted link | the ids are the only correlation key |
| the customer's e-mail | the e-mail | personal data sent to a processor (LK-17) |

**The journey**
1. **Draft to order.** Unchanged: the server computes the price; the checkout key gives one order per attempt.
2. **Order to payment request.** The adapter creates the request and stores its ids and link in the step that stores the provider id. A repeated submit resumes the stored request and never creates a second. A 429 or a 409 from Mayar is "outcome unknown": the order keeps waiting and the stored ids decide.
3. **Payment.** The customer pays on Mayar's hosted page. Showing the QR inside Invitesion is possible only if the create answer carries the QR string for a QRIS-restricted request (PENDING).
4. **Notification, verification, settlement.** Mayar's webhook page documents events and a payload but no signature or other proof of origin, so a notification is never trusted on its own:
   - the webhook address carries a long random token chosen by us; a request without it is refused;
   - the handler finds the order by the stored ids, then asks Mayar for the transaction with the server's key;
   - only a transaction that is paid, for the order's exact amount, belonging to the stored request, becomes a settlement event; the settlement writer does the rest (order, payment, activation, outbox) in one transaction;
   - the event id is derived from the verified transaction and its status, so a repeated, late or replayed notification writes nothing.
5. **Receipt and entitlement.** Activation happens inside the settlement; the outbox row lets the jobs runner issue the receipt (the runner must be scheduled, LK-22).
6. **Return to Invitesion.** The checkout page reads the stored order. A redirect, a query parameter or the customer's word never marks an order paid.

**Status mapping**
| Verified at Mayar | Order |
|---|---|
| paid or settled, amount equal | paid |
| unpaid before the window ends | stays pending; nothing written |
| unpaid after the window, or the request closed | expired |
| paid with another amount | stays pending, nothing is activated, the administrator is alerted |
| anything unknown | stays pending and is logged without personal data |

**Expiry, retries, duplicates, late events**
- **Expiry (LK-23):** a sweep asks Mayar before closing, so a payment that arrived without its notification is honoured; then it closes the request at Mayar so it cannot be paid later, and the coupon redemption is released.
- **Retry by the customer:** the same order and request while pending; a closed attempt starts a new order.
- **Retry by us:** Mayar allows 50 requests a minute per key and answers 429 with a wait time; calls back off, and the webhook answers 500 so the notification is sent again.
- **Duplicates:** a unique event id per rail, and the order's conditional transition under its row lock.
- **Paid after closing:** recorded, the closed order stays closed, and the administrator's list shows it for a refund or a manual activation.

**Reconciliation.** Daily and on demand: Mayar's paid transactions for the period against the stored payments by transaction id, and Mayar's webhook history against the stored events. Every difference is listed with the order's reference.

**Administrator's view.** On each order: the provider's ids, the last state verified at Mayar and when, the notifications received. Actions: check with Mayar, confirm manually with a required note (the fallback when Mayar is unreachable), close unpaid.

**Launch currency (LK-21).** Mayar QRIS settles in rupiah. Until the owner answers Q-O13, the recommended launch switch keeps every checkout in rupiah, whatever the visitor's language; the Stripe rail stays unreachable.

**Acceptance, kept apart**
| Level | Proves | Scenarios |
|---|---|---|
| Fixture (no network; labelled fictional provider answers) | the mapping and the decisions | amount, expiry and method on create; paid, unpaid, closed and unknown; another amount; a notification without the token; for an unknown order; the same one twice; paid after the order closed; 429 and 5xx |
| Sandbox (Mayar's test environment; the owner's test account) | Mayar behaves as documented | QRIS enabled; a QRIS-only request created and paid; the notification names the transaction; verification returns the amount and the request; the order goes live once with its receipt; an unpaid request expires and is closed; a second notification changes nothing; reconciliation is empty after a clean day and lists a withheld notification; each PENDING item answered and written back here |
| Production (owner-controlled) | real money moves correctly | one small real payment end to end, its receipt, its reconciliation line, a refund in Mayar's dashboard |

**Owner-controlled.** The Mayar account and its business verification, the keys, the webhook registration, the QRIS channel, any live charge. No agent creates a credential or moves money.

**What stays.** The rail interface; the manual acquirer (`QRIS_ACQUIRER=manual`, the rollback); the Stripe adapter (unverified against a live account, not part of launch, LK-33); historical orders; every settlement rule.

**Gift money is not handled.** The host shows their own accounts and QRIS image; the platform holds nothing. Processing guests' money needs a licensed partner and a legal review first (§7).

## 5. Messaging
- **Today:** personal links are sent by the host from their own WhatsApp through `wa.me` links with an editable message; numbers are normalised; nothing is sent automatically.
- **Automatic sending** (reminders that follow a guest's state, as Evite, Luma and Joy do) is possible only through the official WhatsApp Business Platform with a contracted provider, opt-in and approved templates, or by e-mail. Session-based "blast" tools risk number bans and breach the platform's policy; the plan does not use them. Which channel, if any, is the owner's decision (Q-O18).

## 6. Religious text (ADR-O04, ADR-O17, D-075)
No corpus ships. The rules stay in `lib/invitation/religious-text.ts` and load an empty corpus: no preset or template carries religious text, the harness fails any manifest quote, the editor offers no entry, and a stored reference renders nothing, never another text in its place. No agent writes scripture from memory. Bringing a corpus back needs a new owner decision.

## 7. Questions for professional review (not answered here)
1. Personal data law: notices, consent for tracking opens, retention periods, deletion deadlines, processor agreements (identity, storage, hosting region, the payment provider).
2. Holding or routing guests' gift money: licence, custody, refunds, tax.
3. Consumer-protection rules for discounts and "free" claims.
4. Image rights for template art and guest-uploaded photos; licences for fonts and music.
5. WhatsApp Business policy for reminders and bulk sending.

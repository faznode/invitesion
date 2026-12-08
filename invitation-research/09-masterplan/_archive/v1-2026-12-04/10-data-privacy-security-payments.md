<!-- SUMMARY (first 7 lines — greppable) -->
# 10-data-privacy-security-payments.md — privacy, abuse prevention, input safety, tenancy, money, WhatsApp, professional review
> WHAT: Rules and planned controls for guest data, host data, payments and messaging; open questions that need professional (legal / compliance) review, which this research does not answer.
> STATUS: **s26 (2026-11-06): the target ownership of each data domain, owner-token and guest-link verification, the internal service signature, payment idempotency and the job table are specified in `09-backend-and-frontend-architecture.md` §8.3–§8.6 (ADR-A2); this chapter's current-state body is unchanged (no product code changed in s26).** **s25 (2026-11-06): body brought to current code.** §1 adds person photos and the children's-photo access contract (D-038, D-040) and the RSVP data added since s17; the gaps that did not move are restated at s25 (gift accounts, tracking notice, retention, rate limits, CSP report-only, theme entitlement); §4 records the implemented rails with no acquirer; DA-01 / DA-02 are deferred acceptance, not passed. Professional reviews remain external (§7). Earlier: verified s10 (v1 s08).
> OWNER: Research agent
> DEPS: ../01-codebase-audit/{quality-audit.md,revalidation-s10.md}, ../00-setup/privacy-hygiene.md, 12-decision-log.md (ADR-O03, ADR-O04, ADR-O07), 06-backlog.md
> GREP: privacy, security, pdp, abuse, rate limit, tenancy, payments, qris, whatsapp, compliance, children's photos, D-040, protected media
> UPDATED: 2026-12-04 (backend audit: §4 rewritten for Mayar QRIS, ADR-O14 / D-074; §6 rewritten, no corpus ships, ADR-O17 / D-075; §1–§3, §5 and §7 reviewed); 2026-11-06

> **Reviewed 2026-12-04.** §1, §3, §5 and §7 hold. §2's "State at s25" is superseded on two points: rate limits exist on RSVP and wishes in both writers (D-071), and the moderation flag is honoured (D-044). Two gaps are new: the save-time design lock sits in the route, not the shared write path (BA-007), and production does not fail closed without object storage (BA-013). Register: `../_handoff/backend-audit-20261204.md`.

## 1. Data we hold and how we protect it
| Data | Where | Today (s25) | Plan |
|---|---|---|---|
| Guest names, phones, RSVP, wishes | `guests`, `guest_messages` | Owner-scoped queries and React escaping. Unknown guests get a real 404 (s09). Opaque guest tokens exist behind `OPAQUE_GUEST_LINKS`, default **off** by owner decision, so the guessable slug stays the default credential (QA-003 mitigated, B-011). **Since s17:** answers to custom questions and per-event answers (migrations 0012–0014), and invited event ids per guest (0015, D-037). Hidden wishes are filtered from the guest page (baseline) | Decide when to turn opaque links on for new guests while legacy slug links keep working; rate limits (B-013), host moderation and reply (B-028), deletion and retention (B-031) |
| Person and children's photos | storage driver; invitation `config` | Adults' photos once uploaded (D-038). **Children's photos follow an access contract (D-040, E-047):** stored under `protected/<invitation>/…`; `/media/protected/*` is for the signed-in owner only (any failed check is a private 404); guests get the photo through their personal link's photo route, checked on every request (link valid, slot, the host's switch, the file belongs to this invitation). Limits: bytes already served publicly cannot be recalled, and a forwarded link works for its holder. Older uploads move with `scripts/migrate-child-photos.ts` (byte-verified, rollback) | Run the migration per real environment at deployment, after confirming the bucket has no public reads (DA-02). The owner's signed-in read with real keys is DA-01 (deferred, not run) |
| Open / view events | `analytics_events`, `guests.opened_*` | Still collected silently (QA-023); counts are atomic since B-017a | Guest notice and host disclosure (B-021); no third-party analytics on guest pages (keep FM-179 at 0) |
| Gift account numbers, addresses | invitation `config` | **Unchanged at s25.** The account list renders on all five layouts for anyone with the invitation link; no personal-link gating was found in code (QA-022, G-021) | Personal-link-only by default (B-026 with G-021); copy buttons and the host's own QRIS image |
| Media | storage driver | Sandboxed `/media`, no SVG; no resize step and no metadata stripping | An image pipeline that strips metadata (EXIF location) at upload (B-019) |
| Hosts | Clerk identity + local `users` | Roles in the DB; `ClerkProvider` only in the signed-in route groups (E-042) | Co-host and usher roles with least privilege (G-044) |

Indonesia's Personal Data Protection law (UU PDP) obligations (lawful basis, notices, retention, breach handling, cross-border transfer) need **professional review**; this plan only makes the product capable of notices, deletion and minimisation.

## 2. Abuse prevention and input safety
- Rate limits per guest and per IP on RSVP and wishes; message length limits kept (1,000 chars); moderation flag honoured (B-013, B-028).
- Hostile-input cases in the harness: long names, Arabic / RTL, emoji, HTML / script payloads in names and wishes (brief 03 §21.3); CSV formula neutralisation (B-006, shipped s09).
- Reverse-trial or free-publish experiments only after rate limits exist (spam invitations risk).
- No external scripts on guest pages beyond an allowlist (harness gate); CSP enforced after a report-only period (B-038).
- **State at s25:**
  - No rate limits exist on RSVP or wishes. The `moderation` flag is stored and not honoured (B-013, B-028).
  - The nonce CSP from `middleware.ts` is still report-only (B-038).
  - Hostile names, RTL and emoji are exercised by the review fixture's stress guests on all five layouts (E-050 design acceptance; review R1 is still open for legacy's bidi isolation).
  - **B-041 fixed s26 (E-054; D-042):** the config writer refuses a changed Premium palette without a Premium entitlement, an unregistered palette, and a `theme.templateId` other than the invitation's own (403 `THEME_NOT_ENTITLED`, paths only). Until then the PATCH stored any positive `theme.templateId` and palette, and only publishing checked orders: an authorization and revenue defect, not a data leak.

## 3. Tenancy and authorization
Single-owner invitations with ownership checks on every query (good). Additions: invitation members (co-host, usher) with scoped permissions; reseller workspaces later with tenant IDs on invitations and per-tenant quotas (G-052). Admin entry stays private (M-031).

## 4. Payments: Mayar QRIS for launch (ADR-O14, D-074; rewritten 2026-12-04)
The owner selected Mayar for launch QRIS. Other gateways are deferred. Nothing below has been built or run against Mayar: it is a plan from Mayar's public documentation, read on 2026-12-04, and every point the pages do not state is marked **PENDING** until the sandbox or Mayar confirms it. Build steps M1–M9: `06-backlog.md`, L4.

**Sources (official):** the documentation index (docs.mayar.id, llms.txt); the webhook page (integration, webhook); the Headless API V2 pages for the introduction, the migration from V1, single payment requests (create, detail, change status), dynamic QR codes, payment channels, transaction detail, webhooks (register, new history, retry), status codes and rate limits.

**API version: Headless API V2.** Base address api.mayar.id/hl/v2 in production and api.mayar.io/hl/v2 in the sandbox, a Bearer API key created in Mayar's dashboard (read-only or read-and-write). The V1 pages announce V1's end on 2026-10-01, so V1 is not used.

**Which flow fits.** Invitesion sells one fixed-price activation per order and must know which order a payment belongs to.
| Mayar flow | Documented request and answer | Verdict |
|---|---|---|
| Dynamic QR code | amount in; an image address, the amount and the raw QR string out. No id, no reference, no expiry | **Not used for launch.** Two orders at the same price could not be told apart. Revisit only if Mayar confirms an id that its notification and its transaction detail both carry (**PENDING**) |
| Single payment request | name, amount, optional e-mail, mobile, description, notes, an expiry, a payment-method restriction (`qris` among others), optional extra data and a return address; out: the request's id, a transaction id and a hosted link. Statuses unpaid, paid, closed; a close action exists | **Chosen.** One request per order, restricted to QRIS, with the order's amount and expiry |
| Invoice | line items for a named customer | Not needed for a single fixed price |

**Mapping an order to the provider.**
| Invitesion | Mayar | Note |
|---|---|---|
| `orders.reference` | the request's name or description, and its extra data | For people reading Mayar's dashboard. Whether extra data returns in the notification or the transaction detail is **PENDING**, so correlation never depends on it |
| the order's amount (IDR, integer) | `amount` | Mayar states that the customer-pays-the-fee setting does not apply to payment requests, so the paid amount should equal the requested one (**PENDING** in the sandbox) |
| the payment window | `expiredAt` | Proposed 60 minutes; Mayar sends a reminder event at 29 minutes |
| stored on the order (M1) | the request id, the transaction id, the hosted link | The ids are the only correlation key |
| the customer's e-mail | `email` | Personal data sent to a processor: disclose it in the privacy notice (B-021); send nothing else about the customer |

**The journey.**
1. **Draft → order.** Unchanged: the server computes the price, the checkout key gives one order per attempt.
2. **Order → payment request.** The acquirer creates the request and stores its ids and link in the same step that today stores the provider id. A repeated submit with the same checkout key resumes the stored request; it never creates a second one. Mayar answers a duplicate create with 429 for a minute and an existing identifier with 409: both are treated as "outcome unknown", the order keeps waiting, and the stored ids decide.
3. **Payment.** The customer pays on Mayar's hosted page. Rendering the QR inside Invitesion is possible only if the create answer carries the QR string for a QRIS-restricted request (**PENDING**).
4. **Notification → verification → settlement.** Mayar's webhook page documents the events and the payload but **no signature, secret or other proof of origin**, so a notification is never trusted on its own:
   - the webhook address carries a long random token chosen by us; a request without it is refused;
   - the handler finds the order by the stored ids, then asks Mayar for the transaction with the server's key;
   - only a transaction that is paid, for the order's exact amount, belonging to the stored payment request, becomes a settlement event; the existing settlement writer does the rest (order, payment, activation, outbox) in one transaction;
   - the event id is derived from the verified transaction and its status, so a repeated, late or replayed notification is a duplicate and writes nothing.
   Which payload field names the transaction for a payment request is **PENDING**.
5. **Receipt and entitlement.** Unchanged: activation happens inside the settlement; the outbox row lets the jobs runner issue the receipt.
6. **Return to Invitesion.** The checkout page reads the stored order. A browser redirect, a query parameter or the customer's word never marks an order paid.

**Status mapping** (the transaction detail example shows `paid`, the paid-transactions list shows `settled`, a payment request shows `unpaid`, `paid`, `closed`; the full vocabulary is **PENDING**):
| Verified at Mayar | Order |
|---|---|
| paid or settled, amount equal | `PAID` |
| unpaid before the window ends | stays `PENDING`; nothing written |
| unpaid after the window, or the request closed | `EXPIRED` |
| paid with another amount | stays `PENDING`, nothing is kept, an alert goes to the administrator; never activated automatically |
| anything unknown | stays `PENDING` and is logged without personal data |

**Expiry, retries, duplicates, late events.**
- **Expiry:** the sweep (M5) asks Mayar before closing, so a payment that arrived without its notification is still honoured; then it closes the request at Mayar so it cannot be paid later.
- **Retry by the customer:** the same order and the same request while pending; a closed attempt starts a new order, as today.
- **Retry by us:** Mayar allows 50 requests a minute per key and answers 429 with a wait time; calls back off and the webhook answers 500 so the notification is sent again. Mayar's own redelivery schedule is **PENDING**; the reconciliation covers a missed one.
- **Duplicates:** the unique event id per rail, and the order's conditional transition under its row lock.
- **Paid after closing:** the settlement writer records the event and leaves the closed order as it is. The administrator's list (M7) shows it for a refund or a manual activation; closing the request at Mayar makes this rare.

**Reconciliation (M6).** Daily and on demand: Mayar's paid transactions for the period against the stored payments by transaction id, and Mayar's webhook history against the stored events. Every difference is listed with the order's reference; Mayar's retry call redelivers a missed notification.

**Admin visibility (M7).** On each order: the provider's ids, the last state verified at Mayar and when, the notifications received. Actions: check with Mayar, confirm manually with a required note (the fallback when Mayar is unreachable), close unpaid.

**Acceptance, kept apart.**
| Level | What it proves | Scenarios |
|---|---|---|
| **Fixture** (no network; labelled fictional provider answers) | the mapping and the decisions | create maps amount, expiry and method; paid, unpaid, closed and unknown statuses; another amount; a notification without the token; a notification for an unknown order; the same notification twice; a paid answer after the order closed; 429 and 5xx from Mayar |
| **Sandbox** (Mayar's test environment; the owner's test account) | Mayar behaves as documented | QRIS is enabled in the payment channels; a request restricted to QRIS is created and paid; the notification arrives and names the transaction; the verification call returns the amount and the request; the order goes live once and its receipt is issued; an unpaid request expires and is closed; a second notification changes nothing; the reconciliation is empty after a clean day and lists a withheld notification; each **PENDING** item above is answered and written back here |
| **Production** (owner-controlled) | real money moves correctly | one small real payment end to end, its receipt, its reconciliation line, a refund in Mayar's dashboard |

**Owner-controlled release dependencies.** The Mayar account and its business verification, sandbox and production API keys, the webhook address registration, the QRIS channel, any live charge, and activation. No agent creates a credential or moves money.

**What stays from before.** The rail interface, the manual acquirer (`QRIS_ACQUIRER=manual`, the rollback), the Stripe adapter (unverified against a live account, not part of launch), historical orders on either rail, and every settlement rule below.

**History (s08–s40; the rail engineering still stands, the "no acquirer chosen" statements are superseded by ADR-O14):**
- Keep the rail interface and idempotent webhooks; **no acquirer chosen, no credential created by the agent**; manual confirmation stays the production fallback.
- Selection criteria for a PJP: Bank Indonesia licence, dynamic QRIS + VA + e-wallets, signed webhooks, idempotency, refunds and settlement APIs, sandbox, transparent fees.
- **Gift money:** the safe first step is the host's own static QRIS image and accounts (no custody, idea I-03). Platform-processed gifts with payouts (BRN-style) need a licensed partner and a legal review of fund custody, refunds and tax before any money is held.
- International: Stripe for non-IDR stays; verify against a real account before claiming it works (F-083).
- **State at s25** (`docs/systems/payment.md`: "LIVE (implemented; acquirer QRIS belum dipilih)"):
  - Both rails are implemented without SDKs (REST plus our own signing, tested against official vectors).
  - `scripts/verify-payment.ts` passes 10 / 10 against a local database (s24).
  - No acquirer is contracted and no live payment has been run (B-039, EXT).
  - The gift block still has no host QRIS image (B-026).

## 5. WhatsApp
- **Now:** `wa.me` links with an editable message and the guest's personal link; normalise numbers to `62…` (B-018); nothing is sent automatically.
- **Bulk sending:** only through the official WhatsApp Business Platform via a provider the owner contracts, with opt-in, templates and rate limits. Unofficial gateways (session-based "blast" tools) risk number bans and policy violations; the plan does not use them (the planned Fonnte integration in AGENTS.md is an owner decision with this risk recorded).

## 6. Religious text (ADR-O04; no corpus ships since 2026-12-04, ADR-O17, D-075)
**Current.** The owner removed the corpus folder from the active tree; it is kept unchanged in `archive/content/verified-religious-texts/`. The rules stay in `lib/invitation/religious-text.ts` and load an empty corpus, so: no preset or template carries religious text, the harness gate fails any manifest quote, the editor offers no entry, and a stored `quote.corpusId` renders nothing, never the host's typed quote or any other text in its place. Stored invitations keep their fields and their links. No agent writes scripture from memory. Bringing a corpus back needs a new owner decision.

**History (s09–s48).** Only owner-approved entries in `content/verified-religious-texts/` with source, translation edition, licence / permission, verifier and date; the harness blocks anything else; no agent writes scripture from memory. Since s09 (B-003) presets ship without religious text and the corpus is **empty**, so no quotation renders until the owner approves entries. Re-checked s25: `corpus.json` has 0 entries.

## 7. Questions for professional review (not answered here)
These are external dependencies (EXT in `../_handoff/acceptance-matrix.md`, RQ-ANL-10): B-031 waits for the legal review, B-039 and platform-processed gifts wait for a PJP contract (ADR-O03). Nothing below is resolved by this research.
1. UU PDP: notices, consent for tracking opens, retention periods, deletion SLAs, processor agreements (Clerk, storage, hosting region).
2. Holding or routing guests' gift money: licence requirements, custody, refunds, tax treatment.
3. Consumer-protection rules for discounts and "free" claims.
4. Image rights for template art and guest-uploaded photos; licences for fonts and music.
5. WhatsApp Business policy compliance for reminders and blasts.

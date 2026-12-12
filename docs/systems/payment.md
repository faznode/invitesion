<!-- SUMMARY (first 7 lines — greppable) -->
# payment.md — Payment rails and invitation activation
> WHAT: QRIS, international cards, idempotent processing, and what a paid order grants.
> STATUS: Tested with fictional transactions only. Mayar selected for QRIS, card launch postponed. No provider acceptance or deployment.
> OWNER: Operator
> DEPS: DATABASE_SCHEMA.md (orders, payments, payment_events, jobs), lib/payment/*, lib/invitation/theme-entitlement.ts, services/api/src/payment/, contracts/vectors/payment-settlement.json
> GREP: payment, qris, stripe, webhook, idempotent, signature, order, rail, currency, entitlement, palette, B-041, B-036, template_id, B-039, BACKEND_PAYMENT, settle, outbox, payment_settled, checkout_key, checkout_intent, D-064, receipts, receipt_counters, FLAG_RECEIPTS, G-050, D-065, coupons, order_coupons, list_amount, FLAG_COUPONS, closeUnpaid, affiliation, G-053, D-066, ADR-O46
> UPDATED: 2026-12-12 (session 76: F.7 operator rehearsal draft only; ADR-O48/49: configured prices and public references, no live sales); 2026-12-11 (English source and future asset quote); 2026-12-04 (owner chose Mayar); 2026-11-10

**Decisions and history.** On 2026-07-27 the owner ruled out Midtrans, replacing Snap with local QRIS and international Stripe. Migrations 0004/0005 removed `orders.midtrans_order_id`. On 2026-12-04 the owner selected Mayar for the launch and deferred all other gateways. Manual QRIS and Stripe remain compatibility paths for historical orders. The original Mayar plan and sources are in `invitation-research/09-masterplan/10-data-privacy-security-payments.md` §4 (D-074) and `invitation-research/09-masterplan/06-backlog.md` L4, M1–M9. Use `docs/build/phases.md` for the current order and holds.

Session 26 added theme entitlements, session 32 same-tier switching and session 38 the deletion guard. Session 39 introduced the second settlement writer and transactional outbox; session 40 verified receipts and coupons on disposable databases. All provider, account and financial acceptance work remains separate.

## The Mayar QRIS adapter: built as code, never called against Mayar (2026-12-08, English; wins over the plan below)
The owner asked for the adapter before the Mayar account exists (ADR-O27; steps M2 and M8 of `docs/build/phases.md`). It is written from Mayar's public pages, read 2026-12-08 (Headless API V2), and proven against labelled fictional answers in `tests/mayar-adapter.test.ts`. **Nothing has been sent to Mayar. Built is not accepted.**

**Where it is.** `lib/payment/mayar-client.ts` (the HTTP calls) and `lib/payment/mayar-acquirer.ts` (the acquirer behind `QrisAcquirer`). `QRIS_ACQUIRER=mayar` selects it in `lib/payment/registry.ts`; `QRIS_ACQUIRER=manual` is the default and the rollback. It stays one rail, `qris`.

**Environment.**
```
QRIS_ACQUIRER=mayar
MAYAR_ENV=sandbox            # or production; never guessed, so a key cannot reach the wrong address
MAYAR_API_KEY=               # a "Read & Write" key from Mayar's dashboard for that environment
MAYAR_WEBHOOK_TOKEN=         # 32 random characters or more
MAYAR_REDIRECT_URL=off       # "on" only after the sandbox shows a payment request keeps a return address
```
The address to register at Mayar: `https://<site>/api/payments/qris/webhook?token=<MAYAR_WEBHOOK_TOKEN>`.

**The journey.**
1. **Order to payment request.** `createOrder` writes the order, then the acquirer creates one payment request at Mayar: the order's exact amount in whole rupiah, restricted to `qris`, a window of 60 minutes, the customer's e-mail (LK-17), and the order's reference in the request's description and extra data. The request's id, the address of its hosted page and the window's end are stored on the order; since step M1 (migration 0032) the first two have columns of their own, `orders.provider_request_id` and `orders.provider_checkout_url`.
2. **Payment.** The customer pays on Mayar's hosted page; the checkout sends them there and shows the page's button on a waiting order.
3. **Never a second request.** A repeated submit and every view of the checkout page hand the acquirer what the order stores. A submit reads the stored request back from Mayar before it sends the customer there, and refuses one that is closed or holds another amount; when Mayar cannot be asked, the stored page is the one offered. A view hands back the stored page and asks Mayar nothing (step M1). The checkout page stores nothing, so it never opens a request. A stored address is handed out only over https and only beside a stored request.
4. **An unknown outcome.** A 409, a 429 or no answer on create means the request may exist. The order keeps waiting with no page; the checkout says the page is still being prepared and offers a retry under the order's own key. A request whose address was never handed out cannot be paid, so a later second request is safe.
5. **Notification, verification, settlement.** Mayar's webhook page documents no signature, so a notification is a hint. The route hands the adapter the token of the address; without it the request is refused (400). Then the adapter asks Mayar with the server's key and builds the settlement event from that answer alone: the transaction must be paid; the amount is what Mayar says was collected; the reference is read from Mayar's record, never from the notification. The event's id is `mayar:<transaction id>:paid`, so a repeated, late or replayed notification is the same event. The one settlement writer (`settle`) then compares the amount with the order and does the rest in one transaction, as for every rail.
6. **When Mayar cannot be asked** the route answers 500 and writes nothing, so the notification can be sent again.

| Verified at Mayar | The adapter | The order |
|---|---|---|
| transaction paid, a reference of ours | a settlement event | paid by the settlement writer when the amount equals the order's; another amount stays pending (409) and needs a person |
| transaction unpaid, expired, or a status the pages do not name | nothing | stays as it is |
| paid, and Mayar's record names no order of ours | nothing, and one log line without personal data | untouched |
| Mayar holds no such record (a forged notification) | nothing | untouched |

**The third column of step M1 is written (twenty-first session, third turn, tree `7afafea`).** Both settlement writers store the provider's transaction in `orders.provider_transaction_id`, in the statement that pays the order; the rule, where it is written and its proof are in the section "The provider's transaction on a paid order" below (`tests/m1-order-provider-columns.test.ts` holds "both or neither"). `orders.provider_payment_id` is written as before (the request's id while the order waits, the transaction's id once it is paid), and `orders.provider_request_id` keeps the request's id for good.

**What the code does not do yet.** The expiry sweep (M5) and the administrator's "check with Mayar" (M7): `checkPaymentRequest` and `closePaymentRequest` exist for them and nothing calls them. Reconciliation. The engine's own copy of the client.

**Not stated by Mayar's pages; settle each in the sandbox before production.**
1. Whether the answer to a create restricted to `qris` carries the QR string (the page says the method "determines the payment code returned", and documents only an id, a transaction id and a link). Until it does, the customer pays on Mayar's page.
2. Whether the hosted page offers QRIS alone. The page says the link follows the methods of the account's settings; today a payment by another method for the exact amount settles the order.
3. Which field of a notification names the transaction and which the request. The adapter asks Mayar about each plausible one.
4. Whether the extra data of a request comes back on its transaction. If not, the reference is read from the request's description.
5. Whether a payment request keeps a return address (`MAYAR_REDIRECT_URL`).
6. Whether Mayar sends a notification again by itself after an answer that is not 2xx.
7. That the amount paid equals the amount asked (the create page says fees are not charged to the customer on payment requests).
8. How long the duplicate window on create is, and what a 409 keys on.
9. How a payment is made in the sandbox.
10. The status words in practice. The adapter treats `paid` and `settled` as paid, and `unpaid`, `paid`, `closed` as a request's states.

## Template asset quotes (ADR-O46, ADR-O48 and ADR-O49; configuration only)
Session 71: the studio shows public codes and illustrative totals only. The backend resolves them to the selected package and recalculates each distinct premium line. The short compatibility check in a revision file is not a license, signed proof, settlement or permission to show clean media. Existing catalog changes still write the template inside invitation content, not the purchased template row. No new checkout or callback.

Session 70: `prepareMoodPublication` checks the template version and all placements before quoting and lists the exact premium IDs, versions and SHA-256 digests required at publish. The development studio shows a sample quote, not a payment action. Its exported revision contains no prices, access rights or master URLs. Treat imported files as untrusted previews. No proof of purchase may ever come from a draft file, watermark state or browser-calculated total. The existing release boundaries below still apply.
`lib/invitation/asset-quote.ts` prices the selected set from a checked package and the server's activation tier, in whole IDR before coupons and conversion. Repeated placements have one line, showing standalone price, discount and bundle price. There are no actual asset prices or enabled designs. The quote never creates an order or grants access. Before sale, both writers must bind a saved selection to invitation and template version, freeze the server-recomputed items and total on the order, verify payment against it and use that entitlement on every publish, restore, export and later edit. A preview mark is not an entitlement. Existing checkout and providers are unchanged.

## The price in the other currency: a quote at the market rate (ADR-O27, 2026-12-08, English; wins over the older text below)
The price list is written once, in rupiah (`LIST_CURRENCY` and the figures in `lib/pricing.ts`; the figures are still mocks). The price in US dollars is not a second list: `priceFor` converts the rupiah price at the rate in hand, to the nearest cent, so the dollar figure follows the market and is never set by hand. The conversion works in both directions (`convert` in `lib/fx/quote.ts`).

- **The rate** is read by `refreshFxRate` (`lib/fx/rate-source.ts`) from a public reference-rate source that needs no key, once an hour. When the source fails, the last rate read stays in use and the source is asked again five minutes later. A process that has read none quotes with the pinned figure in `lib/fx/quote.ts`. A rate outside 1,000 to 100,000 rupiah per dollar is treated as a broken source.
- **`FX_IDR_PER_USD`** pins a rate and asks nobody. **`FX_RATE_URL`** names another source whose answer has the same shape.
- **Where it is made current:** `getVisitorCurrency` (`lib/pricing-server.ts`), which every page that shows a price and the checkout action already call, refreshes the rate before it hands out a currency other than the list's. A visitor quoted in rupiah costs no request.
- **A charge in rupiah never depends on the rate.** An order stores its own amount and currency; settlement compares with the order, never with the list.
- **Open with the card rail.** While `FLAG_CARD_RAIL` is off no order in US dollars is written, so the dollar figure is display only. Before that rail opens, an order in US dollars must be written at the rate its page quoted: the page and the action can otherwise read two rates an hour apart, and the customer would be charged a figure they did not see.

## Original Mayar launch plan (2026-12-04; superseded where noted above)
The following design came from public documentation, not a live provider response. Keep one `qris` rail and a `QrisAcquirer` implementation selected by `QRIS_ACQUIRER=mayar`. Revert to `QRIS_ACQUIRER=manual` for manual processing.

- Create a single QRIS-only payment request per order with its amount and expiry (Headless API V2). The simple dynamic QR endpoint did not return a reference, ID or expiry, so two equal amounts could not be reliably distinguished.
- Store the request ID, transaction ID and hosted payment link through additive changes. Correlate on the IDs, never the amount alone. A Mayar webhook is a hint, not proof: the published page did not document a signature. Look up the stored order, verify the transaction with Mayar on the server and accept only the matching paid request and exact amount. Derive a stable event ID from the verified transaction.
- Before expiring a pending order, check it with the provider and close both the order and the request as appropriate. A mismatch must leave the order pending, write no settlement and alert the operator. Reconciliation compares paid transactions and webhook history to local payments. The intended admin controls show the provider IDs, last verified state and a recheck action.
- The owner supplies the business account, verification, sandbox and production credentials via secure configuration, webhook registration, QRIS enablement, real payment tests and go-live approval.

## Source of truth and rails
A customer who closes the tab after paying must still receive activation. Opening a success URL must never cause activation. `?paid=1` is not proof. The page reads the stored order, and settlement uses verified evidence, not the browser.

| Rail | Audience | Currency | Settlement |
|---|---|---|---|
| QRIS | Indonesia | IDR | Acquirer-specific |
| Stripe | International, when enabled | USD | `checkout.session.*` webhook |

The order currency determines the rail, so the displayed and charged currency agree. The earlier locale-based selection has been replaced by country-based selection (ADR-O26, B.8).

QRIS is an interoperability standard, not a provider. A merchant QR payload is sufficient to issue a code; an acquirer is required for automatic notification. There is no webhook from the standard itself. `ManualQrisAcquirer` adds the exact amount to the merchant's static code and recomputes the CRC. An administrator confirms it in Orders against the account statement. This relies on operator judgment, not cryptographic proof, and activation is only as fast as manual review. The interface isolates that low-volume fallback from other payment code.

## Idempotency and amount verification
Providers can retry after a timeout, a non-2xx response or an apparent success. Both layers below are needed:

1. `payment_events` has a unique `(rail, event_id)` constraint. A second delivery of one event is a duplicate.
2. Re-read the order `FOR UPDATE` inside the settlement transaction. This prevents distinct events, such as a webhook and an operator action, from settling one order twice.

Record the event, transition the order, write the payment, perform any activation and enqueue the outbox entry atomically. Authenticating the sender alone does not prove the expected transaction. `applySettlement` compares the reported amount to the order. `AmountMismatchError` leaves it pending for review.

| Situation | HTTP | Interpretation |
|---|---|---|
| Bad signature or timestamp | 400 | Reject the delivery |
| Unknown reference | 400 | No matching order |
| Amount mismatch | 409 | Human review required |
| Duplicate or already final | 200 | No further effect |
| Authentic but irrelevant event | 200 | Acknowledge and ignore |
| Rail configuration problem or fault | 500 | Retry after recovery |

### Stripe verification
The `Stripe-Signature` header carries `t=<unix>,v1=<hex>`. Verify HMAC-SHA256 of `${t}.${rawBody}` using the endpoint signing secret. Read the original body with `await request.text()` and parse only after verification: reserialization can change whitespace and key order. The 300-second timestamp tolerance limits replay; multiple `v1` signatures allow secret rotation.

## Activation and deleted invitations
`publishInvitation` checks for a `PAID` order in the domain, not just the button. A direct server action is another entry point. An unpaid publication raises `NotPaidError`. Unpublishing and republishing within an already paid active period does not require a second activation payment.

B-031, D-063, session 38: settlement after deletion still records the event, payment and `PAID` order. `activateInvitation` locks the same row as deletion and selects only `deleted_at IS NULL`. Neither a deleted draft nor a purged tombstone is published. A restored draft retains its content, and `publishInvitation` finds its paid order. See `scripts/verify-retention.ts` §4b and `tests/b031-retention.test.ts`.

## Theme entitlement on save (B-041, session 26; B-036, session 32)
Checkout prices the purchased template through `invitations.template_id` and `templates.is_premium`. Guests see `config.theme.paletteId`. Since B-035 (D-053), writes after creation pass through `lib/invitation/content.ts` to either `content-next.ts` or the Rust writer. Both check changed theme fields under the row lock, following `lib/invitation/theme-entitlement.ts`, `contracts/vectors/content-rules.json`, D-042 and D-054.

- Premium entitlement comes from a premium purchased theme or a paid premium order for that invitation. Otherwise the tier is Standard.
- A premium palette is one not used by a free catalog theme. The `ivory` fallback is always Standard. Historical premium examples: `blossom`, `gold-noir`, `midnight`, `orchid`. Unregistered palettes are refused.
- `theme.templateId` is a catalog ID (for example 103), not a database row ID. A switch within entitlement updates only the configuration's catalog ID and matching palette. Free themes are permitted within the occasion's choices; premium or signature choices require Premium (`premium-template`). Unknown IDs return `unknown-template`. B.3 rejects `excluded-template` before tier checks. Existing excluded records remain readable. ADR-O37 narrows the editor's list by occasion. See `docs/build/contracts.md` §9.
- Switching does not change `invitations.template_id`. Checkout, `hasPaidOrder(id, template_id)` and settlement keep the purchased theme. The original upgrade proposal belongs to U6. Only changes trigger entitlement checks: unrelated edits to older invitations do not fail, and clearing a palette or theme does not require an upgrade.
- PATCH `/api/invitations/{id}/detail` returns `403 THEME_NOT_ENTITLED` with paths and reasons, never stored values. A refusal writes neither configuration nor history.

### Template design lock (owner brief, 2026-12-02)
Hosts edit supplied content such as text, dates and photos. `lib/invitation/design-lock.ts` checks `LOCKED_DESIGN_PATHS`: `theme.familyId`, `theme.sectionOrder`, `theme.fontPairing`, `theme.paletteId`, `settings.fontFamily` and `gallery.layout`. `designLockViolations(stored, patch)` compares only supplied keys; merging keeps omitted ones. PATCH `/api/invitations/[id]/detail` answers `422 DESIGN_LOCKED` with `details.paths` before `saveInvitationContent` writes. A valid theme switch may carry only the destination palette. See `editor-design-lock.tsx` and `tests/design-lock.test.ts`.

Restoring a version (G-046) calls `keepStoredDesign` after `prepareRestoreWrite` in `restoreInvitationVersion`. Both writers retain the current template and `RESTORE_KEEPS` values while restoring words, dates and photos (worklog 2026-12-02-pass-3). ADR-O46 is a future exception for declared slot choices only, not a relaxation of this lock.

## Environment and verification
`QRIS_ACQUIRER=manual` uses `QRIS_STATIC_PAYLOAD`, the merchant QR's raw EMVCo text. Stripe requires `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`; the adapter refuses to start without webhook verification. `BACKEND_PAYMENT=next` is the default. Rust requires `API_BASE_URL` and `INTERNAL_API_SECRET`. Webhook route: `POST /api/payments/{stripe|qris}/webhook`.

- `tests/payment.test.ts`: amounts, rounding, QRIS TLV/CRC against standard vector `29B1`, Stripe signatures, replay and rotation. `scripts/verify-payment.ts`: database activation, safe retries, duplicate settlement and underpayment refusal.
- `tests/b041-theme-entitlement.test.ts`, `tests/b036-theme-switch.test.ts` and `scripts/verify-theme-entitlement.ts`: a published Standard invitation cannot use a premium theme without entitlement. A paid upgrade permits it. Switching Standard themes retains content, purchased ID and paid status without a new order. Job `database` exercises this; `scripts/verify-content-api.ts` covers both writers in job `rust`.
- `tests/payment-settlement.test.ts` and `services/api/tests/payment_vectors.rs` share 31 cases in `contracts/vectors/payment-settlement.json`. `tests/b039-payment-writer.test.ts` checks the facade, write order and key. `services/api/tests/payment_database.rs` exercises PostgreSQL. `scripts/verify-checkout-key.ts` covers five simultaneous submissions, conflicting intents, closed attempts and customer scope. `scripts/verify-payment-api.ts` compares rows from both writers, replay, lost responses, rollback and outbox processing by `invitesion-jobs`.

## Payment writer inventory (U6 / B-039, sessions 38–39; D-064)
| Record | Writer and callers |
|---|---|
| Pending order | Checkout verifies ownership with `requireOwnedInvitation`, including the B-031 guard. `createOrder` in `lib/payment/service.ts` inserts `checkout_key` and `checkout_intent` (0027); a partial unique index covers customer, invitation and key. Call the rail outside the transaction. Set `provider_payment_id` and `expires_at` only while pending. |
| Settlement | `settle` selects `applySettlement` or `POST /v1/payments/settlements` in `services/api/src/payment/`, never both. The rail adapter verifies deliveries for `app/api/payments/[rail]/webhook/route.ts`; `confirmManually` authorizes the administrator and supplies `manual:<ref>`. The transaction links the event to the order, conditionally changes state, inserts payment, checks activation and writes `payment_settled`. |
| Outbox completion | `services/api/src/payment/outbox.rs` in the runner, via scheduler or `--watch`. It verifies the paid order and corresponding payment; it never edits the order, payment or invitation. |
| Publication | Dashboard actions call `publishInvitation` and `unpublishInvitation` in `lib/invitation/publish.ts`. Entitlement is read, not copied, via `hasPaidOrder`, `paidInvitationIds` or `lib/invitation/theme-entitlement.ts`; the Rust content writer also checks paid orders. |
| Purge | `services/api/src/retention.rs` retains orders, payments, events and settlement jobs linked to the tombstone. |

### Settlement outcomes
A repeated delivery is `duplicate`; `unknown_order` returns 400. A different rail, unverifiable amount or wrong amount (`rail_mismatch`, `amount_unverifiable`, `amount_mismatch`) returns 409 and rolls back even the event so a retry is judged again. `already_final` records the event without changing the order. `closed` conditionally moves a pending order to FAILED or EXPIRED without payment or outbox. A `paid` result carries `activated`, `already_published` (no change to the active window), `theme_mismatch`, `not_live` (deleted or purged) or `no_invitation`. Currency, amount and rail must match the stored order.

For `BACKEND_PAYMENT=rust`, Next.js signs a service request with one `Idempotency-Key` per settlement in scope `payment:settlement`. The response is recorded in the transaction. After an unreachable service, timeout or 5xx, retry once with that same key. A committed result replays. If still uncertain, raise `SettlementUnconfirmedError` and answer 500 so the provider can retry; never fall back to another writer.

### Entitlement outbox
One `payment_settled` job per paid order uses `order:<id>` for deduplication, 20 attempts and `{ orderId, paymentId, invitationId, templateId, activation }`. Activation is synchronous under the B-031 lock, never a job side effect. The job handles subsequent work such as receipts. A second runner or expired lease is safe; the payment record remains after deletion. Database errors retry with backoff, and interrupted leases expire for another worker.

### Checkout key
The checkout form receives a new UUID. The server hashes the invitation, template, tier, amount, currency and rail with SHA-256. A different intent for an existing key returns `?error=changed` without writing. A paid order goes to `?paid=1`; a pending one resumes the same reference and charge. Stripe uses `checkout:<reference>` for deduplication and redirects only to HTTPS Checkout. QRIS is derived from the order and stays on the page. FAILED and EXPIRED return `?error=closed`. Legacy forms without a valid key receive a new one and cannot promise double-submit protection.

### Rollout and rollback
The deployment plan, not yet executed: additive migration 0027, scheduled B-039 jobs runner, then Rust in preview under load, then production. Retire TypeScript only after seven days within the SLO (ADR-A2). `BACKEND_PAYMENT=next` is the rollback. The session 39 U5 compatibility check on 0027 read both writers' payments, settled keyed orders and still wrote unkeyed orders. When moving forward again, reset attempts, UTC run time and last error only for unfinished `payment_settled` jobs rejected as `unknown job kind`. Backfill missing jobs for orders paid by U5 since rollback from `orders` and `payments`, ignoring conflicts on `(kind, dedupe_key)`. Exact recovery statements: `services/api/README.md`.

## Receipts (G-050, D-065; sessions 39–40)
- Only `invitesion-jobs` issues receipts while delivering `payment_settled` (`services/api/src/payment/receipt.rs`). Next.js reads them. Migration 0028 makes `order_id`, `payment_id` and `number` unique.
- The immutable issuance snapshot holds number, order, payment, order owner ID, reference, tier, amount, currency, rail, provider transaction ID, paid time (`orders.paid_at` or the historic payment row time) and issue time. No name, email, invitation title or guest data. A receipt is not a tax invoice. Official seller identity and invoicing remain external work.
- A transaction locks `receipt_counters` with scope `receipt`, increments it in commit order and prints numbers like `KW-000123`. A replay finds the receipt first. If concurrent inserts conflict on `order_id`, the second transaction rolls back including the increment, preventing gaps.
- A historical paid order without a job or completed before receipts existed can request a receipt. `requestReceipt` in `lib/payment/receipts.ts` locks the owner's paid order with a paid payment and creates or rearms its job. Pending jobs stay pending. Another customer's order or an unpaid order returns `not_found`.
- `/dashboard/receipts` lists issued, preparing and on-request receipts. `/dashboard/receipts/<number>` supports browser print and PDF. Paid checkout links to it. Unrelated customers, unknown numbers and `FLAG_RECEIPTS` off (default and rollback) receive the same 404. The flag hides pages, requests and links, not issuance or stored receipts.
- Install 0028 before the G-050 worker. Running it too early fails on the missing relation, records job state only and retries. Exhausted jobs need a request or the recovery statement in `services/api/README.md`. B-039 on 0028 completes jobs without receipts. Roll forward by rearming only those completed since rollback that lack a receipt. The populated upgrade test issued 9 and 10 after rollback with a gapless sequence of 1–10.
- Evidence: `tests/g050-receipts.test.ts`, `services/api/tests/payment_database.rs` (eight orders each delivered three times concurrently), `scripts/verify-receipts.ts` (both writers, concurrent runners, redelivery, owner scope and old payments). E-083 recorded 26/26 with the flag off, rejection of an increment outside the transaction, 19/19 on the populated 0027 → 0028 upgrade, and 32/32 owner page checks with stubbed Clerk. Real accounts still require DA-01 item 12. No email, WhatsApp receipt delivery or server-generated PDF.

## Coupons (G-053, D-066; session 40)
- `/admin/<entry>/coupons` checks authorization for every action. New codes start inactive. Configure 1–99% or a fixed IDR/USD discount, optional tier, WIB window, total and per-customer caps (default one per customer), stacking and partner attribution. Activation and pausing are separate. Retirement permanently reserves the code. Migration 0029 is additive.
- The form submits at most three codes. `createOrder` locks coupon rows in ID order, checks for an existing checkout again and counts current uses. `decideCoupons` in `lib/payment/coupons.ts` checks count, unknown or malformed codes, inactive state, start, expiry, tier, currency, stacking and usage limits. Apply percentages first, then fixed amounts, rounding down each time. Refuse `below_minimum` rather than clipping below Rp1,000 or USD 0.50. Save net `amount`, `list_amount` and one `order_coupons` row per code atomically. Rejections write nothing; unknown, inactive and malformed codes share a public response.
- Both writers settle against `orders.amount`, rejecting the undiscounted amount. The receipt copies the actual payment. Paid orders and pending orders within a payment window or with no expiry consume quota. Failed, expired and elapsed orders release it without a write. A manual QRIS order reserves quota until paid or closed unpaid. `closeUnpaid` submits a QRIS-only `EXPIRED` event named `manual-close:<reference>` through `settle`. Double submission is a duplicate. Check the account statement first because a later confirmation only records an event.
- Sorted codes enter the intent only when supplied, preserving old hashes and pending orders. Resumes use the saved amount. `FLAG_COUPONS` off (default and rollback) refuses new codes as `unavailable`, never silently charging full price. Existing discounted checkouts can resume; Stripe resubmits the codes. Administrators can prepare coupons while the field is hidden.
- Partner labels provide attribution only. The console reports paid count and totals per currency. Commission rates, contracts and disbursement are external owner decisions. Partner self-service depends on G-052 tenancy.
- Install 0029 before deploying checkout and console code. The worker is unchanged. G-050 on 0029 still settles the discounted amount and refuses the full amount; no special roll-forward step.
- `tests/g053-coupons.test.ts` covers decisions, intent, console parsing, notices and server ownership. `scripts/verify-coupons.ts` runs in the database and Rust jobs. E-084 recorded 31/31 with both writers (28 without the API), a lock-removal control admitting eight customers against a limit of three, 11/11 on a populated 0028 → 0029 upgrade and 33/33 browser checks with stubbed Clerk. Real accounts remain DA-01 item 12. Still open: quoting before order creation, changing codes on a pending order, receipt discount lines, commissions and B-040 entry pricing.

## Checkout journey (pass 4, 2026-12-02)
`checkoutJourney` in `lib/payment/checkout-journey.ts` derives the activation panel from stored invitation status, latest order and receipt number only. Before order creation it shows `activationPrice` in `getVisitorCurrency` (B.8, ADR-O26). `startCheckout` recomputes the price before `createOrder`. Operational faults such as missing merchant configuration stay in the Orders console, not customer notices. See `docs/worklog/2026-12-02-pass-4-checkout-journey.md` and `tests/checkout-journey.test.ts`.

## F.7 operator rehearsal

**Draft for staging after M7, not an instruction to collect or move money.** The owner has held provider work. Do not run this in production. It is a review checklist, not an assertion that any provider control or sandbox result already exists. Use only authorized operator access and approved fictional orders in the matching environment. If a required view, action, policy or result is missing, record a failed case and stop that path. No database edits or manual fallback to get a green result.

Before each case record the candidate tree, environment, operator role, UTC time and an internal case label in the restricted acceptance log. Compare the stored order, its invitation, expected seller, request and transaction references, rail, currency and exact final amount after authorized discounts. Do not copy customer data, credentials, callbacks, payment images or personal links into the repository. A screenshot, a browser return and a message from a customer are not settlement evidence.

| Case | Authorized staging exercise | Required result and stop condition |
|---|---|---|
| Check with provider | Locate the order in Orders; compare its latest verified state and identifiers to an independent read of the same provider request. Recheck once through the approved operator action. | The order is unchanged on pending or unknown evidence. A timeout is unresolved, not proof of failure. Do not create a replacement charge. |
| Confirm | Use a verified matching sandbox settlement. Test manual confirmation separately only for a designated manual fixture with independent statement evidence. | Exactly one payment and activation outcome, one settlement job and one receipt. Repeating the approved verification must not duplicate any effect or extend the invitation. A deleted invitation or incompatible theme is an exception, not permission to publish. |
| Close unpaid | Check the provider first. Use a confirmed unpaid, closable fixture through the designated close path. | Closed state with no payment or activation; reservation released once. If pending at the provider, conflicting, already paid or uncertain, stop. No forced closure. |
| Paid after closure | Compare a closed or expired fixture with a later provider payment. | Keep the original order final. List the difference for owner review; no automatic publication, second order, refund or credit. |
| Wrong amount or currency | Compare mismatched and unverifiable fixtures with the original order. | No settlement, no access change. Preserve the discrepancy for reconciliation. Escalate mismatched seller, environment or references the same way. |
| Different payment method | Check the channel list and the exception outcome against Q-O20. | Record the actual result. The current fictional exact-amount alternative-method case is **not** proof of QRIS-only collection. Block release if an unapproved method is enabled or accepted. Do not compensate with a manual payment. |
| Notification outage or duplicate | Reconcile provider history with the stored event, payment and job history after delayed, repeated or reordered delivery. Use the approved recovery path only. | One verified effect for the original operation. No unexplained gaps or duplicates. If unresolved, pause further release steps, notify the rollback owner and retain the case for reconciliation. |

The operator signs each case with observed state, elapsed time, result and exception owner. Record only a redacted outcome and evidence location in the verification register. Confirm the daily reconciliation balances and the rollback owner is reachable. A provider outage, unknown result or incomplete case blocks F.7. The F.9 live transaction, any refund and deployment require separate owner action.

## Outstanding acceptance
The QRIS acquirer still needs sandbox and real provider acceptance. Stripe signatures have fixture coverage, not a live Checkout Session. Orders belong to a signed-in user; payment does not provision accounts. Rollout to the Rust writer, real Clerk acceptance and live money remain unverified. No paid asset can be activated under the new quote alone.

## The activation panel's words on a waiting charge (AR-57, 2026-12-08)
The checkout page shows one of three pay panels for a waiting QRIS order, and the activation panel beside it describes that one. The page classifies what it shows with `qrisChargeShown({ qrSvg, payUrl, payRetry })` and hands the answer to the panel as `qrisCharge`; the words are in `lib/payment/activation-wording.ts` and nowhere else.

| What the page shows | `qrisCharge` | `paymentOpen` | The waiting step | "Next" |
|---|---|---|---|---|
| A QRIS code rendered here (the manual driver) | `code` | true | "Scan the QR · pay by …" | "Scan the QR with any banking or e-wallet app." |
| A button to the acquirer's hosted page (Mayar) | `page` | true | "Payment page · pay by …" | "Open the payment page and scan its QRIS code with any banking or e-wallet app." |
| "Try again": the acquirer's page is not known yet | `retry` | false | "Payment page is being prepared" | "The payment page is still being prepared. Nothing was charged. Press “Try again” in a minute." |
| Nothing: the rail cannot take money yet | null | false | "Payment isn’t open yet" | "Nothing to do yet. Your order is saved and nothing was charged." |

The card rail keeps "Finish on Stripe" and "Finish paying on Stripe.". A new pay panel on the page needs a new value here first: `tests/ar57-activation-wording.test.ts` pins the words, the page's order of precedence and the rendered panel.

## The provider's transaction on a paid order (step M4, the part that needs no account, 2026-12-08)
`orders.provider_transaction_id` (migration 0032) is **written by both settlement writers** since the twenty-first session's third turn (commits `ac26d79` and `0abd4fa`, tree `7afafea`). Its rule is one pure function per settlement writer on shared cases: `settledTransactionId` (`lib/payment/settlement-decision.ts`) and `settled_transaction_id` (`services/api/src/payment/decision.rs`), with the cases in `contracts/vectors/payment-settlement.json`, section `transactionId`. A paid settlement stores the id its event names, unless that id is empty or is the id the order already stores as its request (`orders.provider_request_id`): a confirmation by hand hands back the order's own id, and a card event names the session the order opened, and neither is a transaction. In those cases the column is left as it is.

**Where it is written.** The Next.js writer in `applySettlement` (`lib/payment/service.ts`) and the engine's in `pay` (`services/api/src/payment/http.rs`), each in the one statement that moves the order to PAID: the column is set in the transaction that pays the order, or not at all. The engine reads the order's stored request with the order, under the same lock. An event on an order that is already final changes nothing, this column included. The engine's query metadata (`services/api/.sqlx`) describes the two changed statements.

**Proof.** `tests/m4-settlement-transaction-id.test.ts` (both writers call the rule; the two checks below read the column; the metadata holds both statements), `scripts/verify-payment.ts` in job `database` (the stored id equals the event's, and a later event does not replace it) and `scripts/verify-payment-api.ts` in job `rust`, step `payment end to end` (what each writer leaves is compared: a transaction stored beside a stored request, and the order's own request handed back, which leaves the column empty). The results are in `docs/build/verification-register.md` §2.

**What this does not prove.** That a notification from Mayar names a transaction whose id differs from the payment request's id. The adapter's answers are labelled fictional until the sandbox answers (step M8); if Mayar names the request's id there, the rule leaves the column empty and step M4's sandbox half decides what to store.

## Currency by country and the launch switch (step B.8, ADR-O26, 2026-12-08)
This section is newer than the text above and wins where they differ.
- **The currency follows the country of the visitor's IP address**, not the language: Indonesia is quoted and charged in IDR, every other country in USD. `currencyForCountry` in `lib/pricing.ts` is the rule; `lib/geo/country.ts` reads the country from the header the hosting edge sets (`x-vercel-ip-country` on Vercel, or the header named in `GEO_COUNTRY_HEADER`); `getVisitorCurrency` in `lib/pricing-server.ts` is what every page and the checkout action call. A visitor whose country is not known is quoted in IDR.
- **The rail follows the currency:** IDR over QRIS (Mayar is the launch acquirer; the code still runs on the manual driver until its adapter is built), USD over the card rail.
- **The launch switch:** `FLAG_CARD_RAIL` is off. Public pages follow the same switch (AR-71): the homepage's answer on paying and the line under the pricing page's plans read `howYouPay` (`lib/marketing/payment-claim.ts`), which names the card only while the rail is open and otherwise says card payment for customers outside Indonesia is not open yet. While it is off, `isRailOpen` (`lib/payment/types.ts`) is false for the card rail: `createOrder` refuses before its first write, `getProvider` builds no provider, the webhook is refused, and the checkout page says card payment is not open yet. The settlement writers are unchanged: no order is born on a closed rail, so there is nothing for them to settle.
- **The figures in `lib/pricing.ts` are mocks.** The real price list replaces them there.
- Test: `tests/b8-currency-follows-country.test.ts`.

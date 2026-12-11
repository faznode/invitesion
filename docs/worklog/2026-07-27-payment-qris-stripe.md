<!-- SUMMARY (first 7 lines — greppable) -->
# 2026-07-27 (3) — Local QRIS and international Stripe payments
> WHAT: Replace the Midtrans proposal, implement two rails, idempotent settlement and paid publication.
> STATUS: DONE at the July checkpoint, eight entries still open in the July audit
> OWNER: Operator and Architect
> DEPS: docs/systems/payment.md, PROJECT_OVERVIEW.md, DATABASE_SCHEMA.md
> GREP: payment, QRIS, Stripe, webhook, idempotency, currency, migration, CSP, entitlement
> UPDATED: 2026-12-11 (B.17 translation; historical rail selection is not current launch policy)

## Decision and limits
The July decision cancelled Midtrans in favor of domestic QRIS and international Stripe. The team updated the project overview, schema reference, payment reference and router together. **QRIS is a standard, not an acquirer.** A merchant QR alone does not provide automated settlement notifications.

At the time, an acquirer was a commercial decision still to be made. The implementation used a `QrisAcquirer` interface. Its initial manual implementation produced a QR for the exact amount and required the administrator to verify payment. The QR was not proof of settlement. Activation speed depended on an operator. The later launch choice of Mayar and deferral of card payments supersede this worksheet.

## Work delivered
| Module | Responsibility |
|---|---|
| `lib/payment/money.ts` | Currency exponents, minor units and provider conversions. |
| `lib/payment/types.ts` | Provider contract and rail selection by currency. |
| `lib/payment/qris-payload.ts` | EMVCo fields, checksum and amount handling. |
| `lib/payment/qris-provider.ts` | QRIS provider, acquirer interface and manual driver. |
| `lib/payment/stripe-signature.ts` | Stripe webhook verification. |
| `lib/payment/stripe-provider.ts` | Checkout Sessions via REST. |
| `lib/payment/service.ts` | Order creation, settlement and activation. |
| `lib/payment/registry.ts` | Configuration and explicit missing-setting errors. |
| `app/api/payments/[rail]/webhook` | Shared entry for the two rails. |
| Checkout and orders pages | Customer payment and manual administrator confirmation. |

Migration 0004 removed the provider-specific order column. Migration 0005 added rail, currency, reference, provider payment ID, payment and expiry times, and `payment_events`.

## Implementation decisions
The July implementation used small provider adapters and pure reference-vector tests instead of adding SDKs. The QRIS checksum matched the standard `29B1` result. Display and rail selection followed the same currency. At that checkpoint the input was locale; current policy uses the visitor's country.

Two independent checks protected settlement: unique `(rail, event_id)` for repeat delivery and a locked order status for competing distinct events. The service also checked the amount independently of provider notification authenticity. The document policy started in report-only mode to avoid interrupting checkout before compatibility had been measured.

## Issues caught and checked
- Stripe IDR units differed from whole rupiah by a factor of 100. `money.ts` centralized conversion both ways and rejected fractional rupiah rather than rounding.
- The publication domain began rejecting unpaid invitations with `NotPaidError` rather than relying on a button alone. The direct test left the invitation in draft.
- The catalog had used US formatting with the wrong currency. The July change used the locale-derived currency for both formatting and charging.

## July verification
Type checking exited zero, all 56 tests passed, and the production build generated 131 of 131 static pages. All ten database payment checks passed against PostgreSQL. These included activation for 12 months, no second effect for a repeated event, `already-final` for a second event on a paid order, refusal of IDR 1,000 for an IDR 149,000 order with the order still pending, and refusal to publish an unpaid draft.

The browser showed a per-request CSP nonce, 404 for an unknown rail and no success response for an unsigned Stripe notification. The English catalog showed USD. The invitation card changed from a disabled publication action with reasons to an activation action when the content was complete.

## Not established by this run
There was no real merchant QR render or live Stripe Checkout Session. No QRIS acquirer had been selected then. Orders belonged to existing customers; a payment did not create an account. The local environment examples documented the required settings.

A separate correction recorded that `TimeoutNegativeWarning` did occur on long-running signed-in dashboard or admin traffic. Thirteen requests on a clean server had been too narrow to rule it out. The development-only warning was left without a root cause. Next 15.6 also warned that `middleware` would be replaced by the `proxy.ts` convention.

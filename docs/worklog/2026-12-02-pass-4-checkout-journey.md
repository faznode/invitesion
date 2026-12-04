<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-02 — pass 4: checkout journey (draft → order → payment → live) driven by stored state
> WHAT: Rebuilt the customer checkout page around the documented draft, order, payment and publish flow: a Deploy-Run-style activation panel derived only from stored rows, a "what you're paying for" summary with the server-computed quote, honest pending/ended/paid/live states, and the full fixture loop verified in the running app as host and admin.
> STATUS: DONE for the checkout slice (overall redesign still PARTIAL, see "Open")
> OWNER: Operator (v0 agent)
> DEPS: docs/systems/payment.md, docs/worklog/2026-12-02-pass-3-recovery-and-gates.md, lib/payment/service.ts, app/(customer)/dashboard/invitations/[id]/checkout/
> GREP: worklog, pass 4, checkout journey, checkoutJourney, activation panel, Deploy Run, order summary, quote, QRIS not configured, closeOrderUnpaid, confirmOrderPaid
> UPDATED: 2026-12-02

## Goal sesi
Owner brief "Frontend & Backend Continuation": start from `73e665e` (owner merge of passes 1–3), reconcile the worklogs with the
live checkout and take the next incomplete workflow. Pass 3 left checkout untouched; the brief asks it to show what the customer pays
for, where they are and what to do next, across pending, failed, expired, paid, receipt and publish states, without weakening
server-side pricing, ownership, idempotency or payment confirmation.

## Reconciliation
The sandbox was a blank scaffold again. Re-cloned `invitesion-design` at `73e665e` (contains `2f27793`, `f4e7ff8`, `0da2ebf`),
installed with the lockfile (11.9 s) and booted fixture mode: `64 templates, 6 users, 7 invitations, 71 guests, 5 orders`.
Live checkout before this pass: one narrow column, no price until an order existed, a raw `PENDING` chip, no distinction between a
failed and an expired attempt, and the rail's operator setup text (`QRIS_STATIC_PAYLOAD is not set…`) shown to customers.

## What changed
- `lib/payment/checkout-journey.ts` (new, pure): `checkoutJourney()` maps invitation status, the latest order and the receipt number to
  five steps (draft, order, payment, receipt when `FLAG_RECEIPTS` is on, live) with `done | current | failed | upcoming | skipped`.
  It takes no browser input; a live invitation whose latest order is not the paid one says "not recorded" instead of claiming a payment.
- `checkout/checkout-progress.tsx` (new): the activation panel, adapted from UI Stacks "Deploy Run": phase chip, step list with
  timestamps (WIB), the current step marked `aria-current="step"` (pulse only under `motion-safe`), a "Next" line and two actions
  (Preview + Edit content, or Open live page once live).
- `checkout/order-summary.tsx` (new): template thumbnail, name, tier, the quote, and the three verified inclusions (12 months live after
  payment, one-time payment, the rail that follows from the currency).
- `checkout/page.tsx`: two columns (panel first on phones), breadcrumb `My invitations › /slug › Activate` carrying the invitation,
  the quote from `activationPrice(template?.isPremium ?? false, quoteCurrency)` (the same function and inputs `startCheckout` charges;
  the action still recomputes before `createOrder`), "what happens next" copy per rail, status labels instead of raw enums,
  `?cancelled=1` / `?paid=1` notices that only explain a still-pending stored order, an "I've paid, check status" link under the QR, and a
  customer sentence instead of the rail's operator reason (that reason already shows on the console's Orders page).
- Contracts kept byte-for-byte: two `name="checkoutKey"` inputs and `const checkoutKey = randomUUID();` (B-039), the receipt-link
  ordering (G-050), the coupons block (G-053), ownership by user id on both queries.

## Verification
- `tests/checkout-journey.test.ts` (new, 8 tests): every phase, failed vs expired, receipts on/off, live-without-paid-order, and a
  source check that no query/search param reaches `checkoutJourney` and that the quote uses the server price.
- Targeted: checkout-journey + b036 + b039 + g050 + g053 → **43 / 43**. `pnpm typecheck` → exit 0.
- Full suite `pnpm test` → **918 / 919** (58 s). The one failure, I-21 "without a memory … the page is unchanged", compares two
  back-to-back guest-page renders; it touches no file of this pass and passes **12 / 12** run alone, so it is flaky under suite load
  (recorded, not changed).
- `pnpm build` (pass-3 recipe: `POSTGRES_URL`, `POSTGRES_POOL_MAX`, `ADMIN_ENTRY_PATH` from `.env.development.local`,
  `NODE_OPTIONS=--max-old-space-size=2048`) → **exit 0**: compiled 22.1 s, TypeScript 26.4 s, 110 / 110 static pages; the dev
  server stayed up. A production deploy still needs its own `POSTGRES_URL`.
- Entry points into checkout for drafts: the overview's publish step (`app/(customer)/dashboard/page.tsx`), the invitations list
  and `invitations/actions.ts`.
- `check-references.py` → 12 unresolved, all in `invitation-research/` pointing at files the earlier redesign moved
  (`app/hero-rotator.tsx`, `components/dashboard/use-modal-drawer.ts`, …); none from this pass.
- Browser, fixture mode, real handlers (host `Sari`, admin seat, Indonesian via the `locale-pref` cookie so IDR → QRIS):
  1. `/dashboard/invitations/2/checkout` (draft): "Belum dibayar", quote **Rp 149.000** (English: $19.00, Stripe copy).
  2. "Lanjut ke pembayaran" → order `vne_3d0f…` **PENDING**; QRIS has no merchant string in the preview, so `?error=rail` and the panel
     reads "Pembayaran belum dibuka / Belum ada yang perlu dilakukan…" (no false "scan" prompt).
  3. Console Orders → "Tutup tanpa bayar" (`closeOrderUnpaid`) → host sees "Percobaan berakhir", step "Waktu bayar habis", quote back,
     "Mulai pembayaran baru".
  4. New attempt → `vne_4aea…` PENDING → console "Tandai lunas" (`confirmOrderPaid`) → host sees "Tayang", every step timestamped,
     "Buka halaman tayang" → `/i/raka-turns-seven`.
  5. 390 px: panel first, no horizontal overflow (`scrollWidth` 390).

## Console Orders: status filters and reference search (second slice)
- `orders/page.tsx`: status chips with live counts (`Semua / Menunggu / Lunas / Gagal / Kedaluwarsa`, `aria-current` on the active
  one), a GET reference search (`ilike`, bound parameter, 64 chars max) that keeps the status, and an empty state with a reset link.
  Filters live in the URL; the G-053 confirm/close block and `assertAuthorizedAdmin` are untouched.
- Verified as admin: counts 7 / 1 / 5 / 0 / 1 after the loop above; "Lunas" lists the 5 paid orders including `vne_4aea…`;
  `?q=vne_4aea` finds one row; `?q=nothing-here` shows "Tidak ada pesanan yang cocok." g053 + checkout-journey → 18 / 18.

## Patterns adapted
- UI Stacks Deploy Run → activation panel (current step, finished steps, next action) on the checkout page; driven by
  `checkoutJourney`; verified through the loop above.
- UI Stacks feedback states → inline `role="status"` / `role="alert"` notices for cancelled, awaiting-confirmation, rail, coupon,
  changed and closed outcomes.
- Panelo breadcrumb hierarchy → checkout breadcrumb that keeps the selected invitation in view.

## Template integration points
The summary reads only `templates.name`, `templates.thumbnail` and `templates.isPremium`; final owner templates connect through those
catalog rows. No design field is read or written here, so the design lock (save and restore) is untouched.

## Open (carried forward)
- Owner dependencies: a QRIS merchant string or acquirer (`QRIS_STATIC_PAYLOAD`) for a real QR; Stripe keys for card checkout.
- `FLAG_RECEIPTS` is off in the preview: the receipt step is covered by unit tests, not yet seen in the browser.
- Inner dashboard pages (guests/RSVP, admin tables with search and filters, order detail views) keep their pass-1 state.
- Hero realism for the wedding, birthday, business and community worlds; testimonials remain labelled placeholders.

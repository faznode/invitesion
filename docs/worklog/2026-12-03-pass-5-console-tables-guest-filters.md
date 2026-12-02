<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-03 — pass 5: searchable console tables, a real activity feed, and guest-list filters
> WHAT: Gave every main console list (invitations, customers, templates, alongside pass-4 orders) search and filters with live counts, replaced the empty Activity page with a timeline built from stored rows, and added shared search + RSVP filters with labelled status pills to both customer guest lists.
> STATUS: DONE for these slices (overall redesign still PARTIAL, see "Open")
> OWNER: Operator (v0 agent)
> DEPS: docs/worklog/2026-12-02-pass-4-checkout-journey.md, components/admin/console-filter-bar.tsx, components/dashboard/guest-filters.tsx
> GREP: worklog, pass 5, ConsoleFilterBar, likePattern, GuestFilters, filterGuests, readGuestFilter, rsvpTone, activity feed, loadActivity, segment=paid
> UPDATED: 2026-12-03

## Goal sesi
Owner: "continue from where we stopped and finish the remaining open tasks". Pass 4's open list named the inner pages:
guests/RSVP, admin tables with search and filters, and detail views. Owner instruction for this pass: QRIS, Stripe and
receipts are the future payment rails; do not build modules or code for them now. Nothing payment-related was touched.

## Reconciliation
The sandbox kept the working tree and the running dev server, but `.git` was replaced by a single `e59cea5 Initial commit from v0`
that already contains pass 4 (`lib/payment/checkout-journey.ts` present). This pass commits on top of it, with no remote configured.
Before this pass: console Customers and Invitations were plain unfiltered lists (raw `PURGED`/`DELETED` codes, no owner or template);
Activity rendered "Belum ada aktivitas." and checked only sign-in, not the admin role; Templates had no way to narrow 64 rows; the
workspace guest list printed raw `CONFIRMED`/`PENDING` codes; neither guest list could search or filter.

## What changed
- `components/admin/console-filter-bar.tsx` (new): status chips with counts plus a GET search, query-only links (`?status=…&q=…`) so
  they work under the private `/admin/[entry]` path; `likePattern()` escapes `%`, `_` and `\` before ILIKE; past 8 options the chips
  become one labelled `<select>` (the catalog has 27 categories). The pass-4 orders page keeps its own copy of the same pattern.
- `console/invitations/page.tsx`: chips Semua / Draf / Terbit / Dihapus with counts that follow the search; search by slug, owner name or
  owner email; owner and template joined in; status pills (Dihapus permanen, Dihapus, Terbit + "sejak …", Draf); "Buka" opens
  `invitationPath(slug)` (`/i/<slug>`) only for live rows; below `lg` the template folds into the slug line so 836 px has no overflow.
  Still listed in B-031's `TS_UNGUARDED` (the administrator sees deleted rows).
- `console/customers/page.tsx`: segments Semua / Sudah bayar / Belum bayar from one `exists (… orders … status = 'PAID')` expression
  (filter and counts); search by name, email or phone; per-customer live invitation count (B-031 guard) and paid orders with their total.
- `console/customers/[id]/page.tsx` (new): customer detail. Breadcrumb, profile, three figures (live invitations, guests across them,
  total paid with "x dari y pesanan lunas"), live invitations with template, guest total and confirmed count, status and "Buka", and
  every order with its status pill, each linking to its filtered console list. `assertPrivateAdminEntry` + `assertAuthorizedAdmin`;
  role must be `CUSTOMER`, otherwise 404. Linked from customer names, invitation owners, "Customer baru" activity events and the
  overview's "Newest customers" rows (CUSTOMER-only query; `/customers/6` verified).
- `console/activity/page.tsx`: `assertAuthorizedAdmin` (was sign-in only); a timeline merged from customer signups, invitations created,
  invitations published, orders placed and payments confirmed (25 per source, 60 shown), grouped by WIB day ("Hari ini", "Kemarin", date).
  Each event links relative to the page (`orders?q=<reference>`, `invitations?q=<slug>`, signups → `customers/<id>`). Kind chips
  (`?kind=signup|invitation|published|order|paid`) and a title/detail search filter before the 60-event cap; verified 29 = 5 + 7 + 5
  + 7 + 5 and `?kind=paid` → 5 payment events.
- `console/templates/page.tsx` + `copy.ts`: category select and name/slug search over the catalog table (both locales); the summary and
  the alerts above still describe the whole catalog; empty state and reset link.
- `components/dashboard/guest-filters.tsx` (new): `readGuestFilter`, `filterGuests`, `rsvpTone`, and `GuestFilters` (search + RSVP chips
  with counts, "Menampilkan X dari Y tamu"). `baseParams` keeps the invitation in every link and in the form.
- `dashboard/guests/page.tsx` and `dashboard/invitations/[id]/guests/page.tsx`: the shared filters, coloured status pills with
  `rsvpStatusLabel` (no raw codes), and a "no guests match" state with a link back to the full list. B-018/E-033 contracts are unchanged:
  `guestWhatsApp({`, `whatsappTemplate`, `guestPath(…guestLinkSegment(g))`, `<GuestWhatsAppAction `, `rsvpSummary(` and the
  `'Hadir'`, `'Mungkin'`, `'Belum menjawab'` labels.
- Row operations keep the filter: `updateGuestOperation` revalidates without redirecting on success, so the URL (`rsvp`, `q`) survives
  each Hadir / Check-in click. Error redirects still drop it (the notice takes priority).

## Verification
- `pnpm exec tsc --noEmit -p .` → exit 0, no output (after every slice).
- Targeted suites (b018, b024, b027 ×2, b031, b034, e036, p0-guest-features, g062-catalog-admin) → **86 / 86**; g062 ×2 → 17 / 17.
- Full suite after the first slice → **918 / 919** (72 s), and again on the final code → **918 / 919** (78 s). The one failure, B-019 "generation is flagged and best-effort", asserts that the
  test database is unreachable; this sandbox has a live database, so the enqueue really succeeds (`actual: true`). It reads no file of
  this pass; environment-dependent, recorded, not changed.
- Browser, fixture mode, viewport 836 × 835 (the owner's preview), admin seat and host `Sari` in separate sessions:
  1. Invitations: chips 7 / 2 / 5 / 0; `?q=sari` → 3 rows, every chip carries `q=sari`, table overflow 0, "Buka" → `/i/raka-turns-seven`.
  2. Customers: 5 / 3 / 2; Sari "Rp 597.000 · 3 pesanan"; "Belum bayar" → Kampung Fest Committee and Raka Pradana.
  3. Activity: 29 events, 16 day groups, 5 kinds; clicking `/raka-turns-seven` → `invitations?q=raka-turns-seven`, one row.
  4. Templates: 64 rows, select of 27 categories + Semua; `?category=wedding&q=garden` → Sage Garden, Garden Rose, "Menampilkan 2 dari 64".
  5. `/dashboard/guests?invitation=1`: All 26 = 14 + 3 + 2 + 7; Confirmed → 14; + `q=kurnia` → Lia Kurniasih, "Showing 1 of 26 guests".
  6. `/dashboard/invitations/1/guests`: Semua 26, Hadir 14, Mungkin 3, Tidak hadir 2, Menunggu 7; "Menunggu" → 7 rows, pills "Menunggu".
  7. Customer detail: Sari (`/customers/1`) 3 / 40 / Rp 597.000 "3 dari 4 pesanan lunas", guests 26 · 14 hadir and 14 · 9 hadir;
     owner link "Kopi Senja Studio" on Invitations → `/customers/4` (1 / 18 / Rp 299.000); `/customers/999999` → console 404.
  8. 390 × 844: customer detail and Invitations (7 cards) with no horizontal overflow; detail figures two-up, row meta on one line.

## Commits
- `3be884b` console invitations, customers, activity; guest-list search and RSVP filters.
- `3b802e9` console templates filter; compact select for long option lists.
- `6fbc602` this worklog.
- `287c9e9` customer detail page and its cross-links; `b7d3905` its phone layout; then this worklog's final numbers.

## Open (carried forward)
- Owner dependencies, unchanged and deliberately untouched this pass: QRIS merchant string (`QRIS_STATIC_PAYLOAD`), Stripe keys, receipts.
- Activity is derived from stored rows: it cannot say which admin pressed "Tandai lunas". Naming the actor needs an admin audit table.
- Order detail view: the Orders list filters down to one row; a dedicated order page is still to build (customer detail is done).
- Error redirects from guest operations drop the active filter.
- Hero realism for the wedding, birthday, business and community worlds; testimonials remain labelled placeholders.
- B-019 should mock the database instead of assuming it is unreachable.

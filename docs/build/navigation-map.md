<!-- SUMMARY (first 7 lines — greppable) -->
# navigation-map.md — where each task lives today, what to consolidate, the canonical map and the per-action table
> WHAT: The complete navigation inventory of Invitesion (public, customer workspace, per-invitation manage center, guest surface, admin console), every duplicate, dead-end and stored-only surface verified from source code, the proposed canonical destination map, and the complete launch-visible per-action table tying every action to its handler, allowed role, backend writer and state catalogue (`design-system.md` §9, `contracts.md`).
> STATUS: COMPLETE (code-verified), 2026-12-05 (eighth session). Upgraded from seventh-session PARTIAL: `admin-shell.tsx`, `module-config-panel.tsx`, `dashboard/page.tsx`, `dashboard/guests/page.tsx`, `dashboard/planner/page.tsx`, `dashboard/event-blueprint/page.tsx`, `dashboard/templates/use/page.tsx`, `app/buat/`, all per-invitation pages and all route/action handlers were read in full. N-4, N-5 and N-6 were verified against code (N-4 and N-6 already redirect; N-5 already routes through `FLAG_CREATION_WIZARD`). §4 stays PROPOSED until owner sign-off; §5 is the complete launch-visible per-action table (closes P-3).
> OWNER: Architect; the owner decides §4 and any launch-flag override in F.5
> DEPS: comparison-matrix.md, design-system.md, contracts.md, phases.md, ../../app/(customer)/dashboard/customer-shell.tsx, ../../app/(customer)/dashboard/invitations/[id]/manage/manage-center.tsx, ../../app/(customer)/dashboard/invitations/[id]/manage/module-config-panel.tsx, ../../app/(admin)/admin/[entry]/(console)/admin-shell.tsx, ../../components/site/site-header.tsx, ../../components/site/site-footer.tsx, ../../lib/flags.ts
> GREP: navigation, menu, sidebar, manage center, module, dead end, stored-only, duplicate, canonical destination, check-in, guests, first run, admin console, per-action table, P-3, N-1, N-7

## 1. Sources
Read directly from the repository tree (74 pages, 23 route handlers, 23 server-action files, 30 server-side flags in `lib/flags.ts`). Public entry checks (`/`, `/templates`, `/pricing`, `/rsvp`) and fixture journeys (`FX-01` to `FX-04`) are recorded in `evidence/account-flows-2026-12-05.json` and `evidence/fixture-flows-2026-12-05.json`. Every file named in §2–§5 was read on 2026-12-05.

## 2. Navigation today (verified from code)

### 2.1 Public surface
| Entry | Destination | Source | Notes |
|---|---|---|---|
| Wordmark | `/` | `components/site/site-header.tsx` | Links to `/` on public site |
| Templates (with optional style filter) | `/templates`, `/templates?style=…` | `site-header.tsx`, `site-footer.tsx` | Server-rendered catalog; cards currently lack a pre-sign-in create link while `CREATION_WIZARD=false` (FX-01, E.7) |
| Pricing | `/pricing` | `site-header.tsx`, `site-footer.tsx` | Public; no create CTA of its own today (FX-01, AR-42, E.7) |
| Help / Resources / RSVP | `/resources`, `/resources/help-center`, `/rsvp` | `site-header.tsx`, `site-footer.tsx` | `/rsvp` is a product feature showcase (ADR-O15, ADR-O22) |
| Sign in / Start free | `/sign-in`, `/sign-up` | `site-header.tsx`, `site-footer.tsx` | Clerk auth routes |
| Occasion & feature pages | `/weddings`, `/birthdays`, `/family`, `/business`, `/community`, `/event-types`, `/event-types/[slug]`, `/features`, `/features/[slug]` | route tree | 4 excluded event-type pages + 11 excluded template pages still answer 200 with `noindex` until B.12 (AR-39) |
| Pre-sign-in creation wizard | `/buat/[slug]`, `/buat/pratinjau`, `/buat/simpan` | `app/buat/` | Behind `FLAG_CREATION_WIZARD` (default `false`); returns 404 when off; accepts excluded slugs until B.11 (AR-04) |

### 2.2 Customer workspace: shell (`customer-shell.tsx`)
| Entry | Destination | Shown when | Verified behaviour |
|---|---|---|---|
| Overview | `/dashboard` | always | Empty state (`!current`): single focused card `"Create your first invitation"` → `/dashboard/templates`. With draft(s): 4-step readiness strip (`Details → Guests → Preview → Publish/Live`), KPI strip, shared team invitations, other invitations list, help card |
| My invitations | `/dashboard/invitations` | always | Invitation cards with status badge, `expiresAt`, Manage, Edit, Planner, Publish/Activate/Unpublish, Delete/Restore (when `INVITATION_DELETION` window set) |
| Guests & RSVP | `/dashboard/guests` | always | **Duplicate subset roster** (N-3): invitation switcher pills (`?invitation=<id>`), add guest, filter, WhatsApp share, mark sent — lacks import, self-registration, check-in, custom-question summaries, invite-only controls |
| Choose a theme | `/dashboard/templates` | always | Signed-in theme gallery; `useTemplate` creates a draft directly (or redirects to `/buat/<slug>` when `CREATION_WIZARD=on`). Still shows/accepts excluded categories until B.11/B.12 |
| Receipts | `/dashboard/receipts` | `FLAG_RECEIPTS` (`false` default) | Lists paid orders + printable `/dashboard/receipts/[number]` + request-receipt action for legacy payments |
| Workspace | `/dashboard/workspace` | `FLAG_WORKSPACES` (`false` default) | Reseller/agency workspace: create workspace, assign client invitations, generate staff join links, revoke staff |
| Profile & account | `/dashboard/profile` | always (footer card + mobile avatar) | Avatar upload (<= 2 MB), name, contact details; `SignOutButton` below it |

**Retired / redirecting routes under `/dashboard` (verified in code):**
- `/dashboard/planner` → already `redirect('/dashboard/invitations')` (N-4 closed in code).
- `/dashboard/event-blueprint` → already `redirect('/dashboard/templates')` (N-6 closed in code).
- `/dashboard/templates/use?slug=<slug>` → already `redirect('/buat/<slug>')` when `CREATION_WIZARD=on`; otherwise creates a draft directly and redirects to `/dashboard/invitations/[id]/edit` (N-5 unified behind the flag; excluded-category guard waits for B.11).

### 2.3 Per invitation: manage center (`manage-center.tsx` + `module-config-panel.tsx`)
Every card without an `href` links to `/dashboard/invitations/[id]/manage?module=<slug>`, where `ModuleConfigPanel` renders an inline configuration form posting `PATCH /api/invitations/[id]/detail`.

| Module card (`manage-center.tsx`) | Status badge | Card `href` | Inline `ModuleConfigPanel` behaviour | Finding |
|---|---|---|---|---|
| Overview | `Active` | `?module=overview` | None (`return null`) | Clean default landing |
| Invitation Website | `Active` | `edit` | — | Opens full 15-tab editor (`editor.tsx`) |
| Registration & RSVP | `Configurable` | `?module=registration-rsvp` | `enabled` toggle + `QuestionEditor` (live, incl. conditional follow-ups in `rsvp-questions.ts:73-98`) + **stored-only** box (`capacity`, `deadline` [`datetime-local`], `allowPlusOne`, `confirmationMessage`) | **UX trap (`CW-23`, B.15):** `module-config-panel.tsx:36` renders a `datetime-local` picker for the **ignored** `registrationForm.deadline`, while `editor.tsx:280` asks for a raw `"Batas RSVP (ISO)"` string for the **live** `rsvp.deadline`. Strip ignored fields in B.15 and fix `editor.tsx:280` picker; `capacity` wired in E.4 |
| Guests | `Active` | `guests` | — | Opens canonical operational roster (`/guests`) |
| Wishes | `Active` | `wishes` | — | Opens moderation, replies, and PDF wishes book (when `WISHES_BOOK=on`) |
| Custom Questions | `Foundation` | `?module=custom-questions` | Exact duplicate of `registration-rsvp` inline panel | **Duplicate card (N-1)**: merge into Registration & RSVP |
| Meals & Dietary | `Foundation` | `?module=meals-dietary` | Saves `mealPreferences` via PATCH — **not rendered on guest page** | **Stored-only (N-1)**: hide at launch until guest renderer reads it |
| Communications | `Integration required` | `?module=communications` | Saves `communications` via PATCH with amber banner ("butuh provider aktif") | **Not active at launch (N-1, Q-O18)**: hide from launch grid |
| Check-in | `Active` | `guests` (`GUEST_PASS=off`) or `checkin` full-load (`GUEST_PASS=on`) | Panel for `?module=check-in` edits `checkInSettings`, but its CTA hardcodes `/guests` even when `GUEST_PASS=on` | **Split destination (N-2)**: unify on `checkin` when flag on; fix panel CTA |
| Seating | `Foundation` (`HOST_LOGS=off`) / `Active` (`HOST_LOGS=on`) | `?module=seating` or `logs` | When `HOST_LOGS=off`, saves `seatingPlan` in JSON config; when `HOST_LOGS=on`, opens `/logs` (relational tables, souvenirs, gifts) | **Duplicate table list (F.6)**: reconcile in F.6; hide placeholder when `HOST_LOGS=off` |
| Team *(inserted after Check-in when `TEAM_ACCESS=on`)* | `Active` | `team` | — | Co-host and usher join links + revocation |
| Secondary Events | `Configurable` | `?module=secondary-events` | Saves `secondaryEvents` via PATCH — overlaps with editor `events` tab (`config.events`) | **Schema overlap (N-7)**: clarify/consolidate with editor `events` |
| Tickets & Donations | `Integration required` | `?module=tickets-donations` | Saves `ticketing` via PATCH with amber banner ("pembayaran peserta belum terintegrasi") | **Not active at launch (N-1)**: hide from launch grid |
| Analytics & Export | `Active` | `insights` | If opened via `?module=analytics-export`, shows button to `/analytics` (CSV download route) | Working (`insights` page + `/analytics` CSV route) |
| Planner | `Active` | `planner` | — | Timeline, tasks, vendors, budget (`config.eventPlanner`) |
| Settings | `Configurable` | `?module=settings` | Saves `eventOperations` (`enabled`, `timezone`, `contactEmail`) | Working |

**Per-invitation routes NOT surfaced as cards in `manage-center.tsx` (verified in code):**
- `checkout` (`/dashboard/invitations/[id]/checkout`): linked from `/dashboard` step 4 and `/dashboard/invitations` PublishControl, not from Manage Center header/grid.
- `history` (`/dashboard/invitations/[id]/history`, behind `VERSION_HISTORY=true`): linked from `editor.tsx` only.
- `cards` (`/dashboard/invitations/[id]/cards`, behind `CARD_EXPORT=true`): linked from `editor.tsx` (Tema & Cover) only.
- `kenangan` (`/dashboard/invitations/[id]/kenangan`, behind `POST_EVENT_MEMORY=false`): linked from `editor.tsx` (Ucapan & Doa) only.
- `analytics` (`/dashboard/invitations/[id]/analytics/route.ts`): CSV export endpoint; linked from `insights` and `module-config-panel.tsx`.

### 2.4 Guest surface
- Public invitation: `/i/[slug]` (general) and `/i/[slug]/[guestSlug]` (personal — opaque token when `OPAQUE_GUEST_LINKS=on`, legacy name-slug fallback).
- Guest pass (QR): `/i/[slug]/[guestSlug]/pass` (behind `GUEST_PASS`).
- Media & share routes: `/i/[slug]/calendar.ics`, `/i/[slug]/og.png`, `/i/[slug]/card.png`, `/i/[slug]/story.png`, `/i/[slug]/gift-qris.img`, `/i/[slug]/[guestSlug]/gift/qris`, `/i/[slug]/[guestSlug]/kenangan`, `/i/[slug]/[guestSlug]/photo/[slot]`.
- Join & registration entry points: `/daftar/[token]` (self-registration, behind `SELF_REGISTRATION`), `/gabung/[token]` (co-host/usher team join, behind `TEAM_ACCESS`), `/gabung/ruang/[token]` (reseller workspace staff join, behind `WORKSPACES`).
- Owner preview: `/preview/[id]`; fixture role switcher: `/preview-access` (fixture mode only).

### 2.5 Admin console (`admin-shell.tsx`, verified from code)
Lives under `/admin/[entry]` (private `ADMIN_ENTRY_PATH`), guarded by `assertAuthorizedAdmin(await getUser())` on every page, action and catch-all `[...missing]/page.tsx` (A.1).

| Group (`admin-shell.tsx`) | Entry (EN / ID) | Suffix | What it serves |
|---|---|---|---|
| **Operations / Operasional** | Overview / Ringkasan | `""` | Console KPIs and operational summary |
| | Invitations / Undangan | `/invitations` | All platform invitations list & filters |
| | Customers / Customer | `/customers` | Customer directory + `/customers/[id]` detail |
| | Orders / Pesanan | `/orders` | Order search by reference, manual QRIS confirm (`confirmOrderPaid`), close unpaid (`closeOrderUnpaid`), and future Mayar inspection (M7) |
| | Coupons / Kupon | `/coupons` | Create inactive coupon, activate/pause, disable (`coupons/actions.ts`) |
| **Catalog / Katalog** | Themes / Tema | `/templates` | Read-only catalog manifest & art inspection + `/templates/[slug]` |
| **System / Sistem** | Activity / Aktivitas | `/activity` | Operational audit log (has `loading.tsx`) |
| | Security / Keamanan | `/security` | Admin security posture and controls |
| | Account / Akun | `/general` | Admin account settings (also linked from footer avatar card); legacy `/profile` (`profile/page.tsx`) already redirects to `/general` in code |

## 3. What to consolidate, gate or remove (verified findings)
| # | Finding | Code evidence | Decision / build step |
|---|---|---|---|
| **N-1** | **Unfinished & duplicate manage-center cards; unversioned PATCH; ignored deadline trap.** `communications` and `tickets-donations` (`Integration required`), `meals-dietary` (`Foundation`), and `seating` when `HOST_LOGS=off` (`Foundation`) save config that no guest page or integration consumes; `custom-questions` duplicates `registration-rsvp`; `module-config-panel.tsx:36` shows a `datetime-local` picker for stored-only `registrationForm.deadline` while `editor.tsx:280` exposes live `rsvp.deadline` as a raw `"Batas RSVP (ISO)"` text input (`CW-23`); `module-config-panel.tsx:27` sends `PATCH /api/invitations/[id]/detail` without `expectedVersion` | `manage-center.tsx`, `module-config-panel.tsx`, `editor.tsx:280` | **Step B.15 (P1):** hide `Integration required` and stored-only `Foundation` cards from the launch Manage Center grid (keep behind an explicit flag gate); merge `custom-questions` into `registration-rsvp`; strip stored-only `registrationForm.deadline`/`allowPlusOne`/`confirmationMessage` inputs from `module-config-panel.tsx` and upgrade `editor.tsx:280` to a `datetime-local` picker; send `expectedVersion` from surviving inline panels; surface direct shortcuts to `checkout` (when unpaid), `cards` (`CARD_EXPORT=on`) and `history` (`VERSION_HISTORY=on`) |
| **N-2** | **Split Check-in destination.** Manage center routes Check-in to `guests` when `GUEST_PASS=off` and `checkin` (full load) when `GUEST_PASS=on`; `module-config-panel.tsx` line 45 hardcodes `/guests` regardless | `manage-center.tsx:58`, `module-config-panel.tsx:45` | **Step B.15:** one canonical Check-in destination (`checkin` via full load when `GUEST_PASS=on`, with `guests` keeping a shortcut; update `module-config-panel.tsx` CTA to match) |
| **N-3** | **Duplicate Guest screens.** `/dashboard/guests` duplicates add/filter/WhatsApp/mark-sent without import, self-registration, check-in, custom questions or per-event controls that live on `/dashboard/invitations/[id]/guests` | `dashboard/guests/page.tsx` vs `invitations/[id]/guests/page.tsx` | **Step B.15:** make `/dashboard/invitations/[id]/guests` the sole operational roster; `/dashboard/guests` either redirects to the sole/latest invitation's `/guests` (with switcher header) or lists invitations with one click into each roster |
| **N-4** | Legacy `/dashboard/planner` | `dashboard/planner/page.tsx` | **Already resolved in code:** redirects to `/dashboard/invitations` |
| **N-5** | Signed-in first-run path (`/dashboard`, `/dashboard/invitations`, `/dashboard/templates/use?slug=…`) vs public pre-sign-in creation wizard (`/buat/[slug]`) | `dashboard/page.tsx`, `dashboard/invitations/page.tsx`, `dashboard/templates/use/page.tsx`, `dashboard/templates/actions.ts`, `app/buat/[slug]/page.tsx` | **Clear two-step split (no overlap):** `/dashboard/templates/use` already redirects to `/buat/[slug]` when `CREATION_WIZARD=on`. **Step B.14 (P1, prereq B.11)** owns the signed-in first-run path (`/dashboard` empty state → `/dashboard/templates`, plus inline CTA inside `/dashboard/invitations` empty state, both refusing excluded categories). **Step E.7 (prereqs B.1, B.11, C4, F.5)** owns the public pre-sign-in wizard entry points on home, `/templates` and `/pricing` |
| **N-6** | Legacy `/dashboard/event-blueprint` | `dashboard/event-blueprint/page.tsx` | **Already resolved in code:** redirects to `/dashboard/templates` |
| **N-7** | **Secondary events schema overlap** (`config.secondaryEvents` in Manage Center vs `config.events` in Editor) and **`/admin/.../profile` vs `/general`** | `module-config-panel.tsx:52`, `editor.tsx:62`, `admin/.../profile/page.tsx` | **Step B.15 (single owner):** retire the duplicate `secondary-events` inline panel from Manage Center and link directly to the editor's `events` section (`config.events` with `inviteOnly`, already read by `event-eligibility.ts`). **`/admin/[entry]/profile` is already resolved in code:** `profile/page.tsx` already redirects to `/admin/[entry]/general` |

## 4. Proposed canonical map (PROPOSED — owner confirms)
One canonical destination per primary task. Shortcuts may point to it; no feature exists twice (ADR-O20).

| Surface | Primary task | Canonical destination | Allowed shortcuts |
|---|---|---|---|
| Public | Discover themes by occasion | `/templates` (with `?category=` / `?style=`) | Home, 5 group pages (`/weddings`, `/birthdays`, `/family`, `/business`, `/community`) |
| Public | See pricing (one-time IDR) | `/pricing` | Header, footer |
| Public | Try & start a draft | `/buat/[slug]` (when `CREATION_WIZARD=on`, E.7) → `/sign-up` → `/buat/simpan` → `…/edit` | Catalog card "Use theme", template detail page, `/pricing` CTA |
| Workspace | First-run & active overview | `/dashboard` (0 invitations → focused "Create first invitation" card → `/dashboard/templates`) | Wordmark |
| Workspace | Manage all invitations | `/dashboard/invitations` | Overview "See all" |
| Workspace | Pick theme (signed in) | `/dashboard/templates` | Overview "New invitation", `/dashboard/templates/use` |
| Workspace | Receipts & reseller agency | `/dashboard/receipts`, `/dashboard/workspace` | Shell (when flags on) |
| Workspace | Account profile & sign-out | `/dashboard/profile` | Shell footer card, mobile avatar |
| Per invitation | Hub / command center | `/dashboard/invitations/[id]/manage` | Overview "Open invitation", Invitations list |
| Per invitation | Edit content, theme, cover, WA template, passcode | `/dashboard/invitations/[id]/edit` | Overview step 1, Manage Center, Invitations list |
| Per invitation | Version history & restore | `/dashboard/invitations/[id]/history` | Editor header link, Manage Center |
| Per invitation | Printable A6 cards & e-card | `/dashboard/invitations/[id]/cards` | Editor Tema & Cover, Manage Center |
| Per invitation | Guest roster, RSVP override, import, self-reg, WA links | `/dashboard/invitations/[id]/guests` (+ `…/guests/import`) | Shell "Guests & RSVP" chooser (N-3), Overview step 2, Manage Center |
| Per invitation | Door check-in (QR scanner + offline + name search) | `/dashboard/invitations/[id]/checkin` (full load for camera policy) | Manage Center (N-2), Roster shortcut, Usher dashboard |
| Per invitation | Wishes moderation, replies & PDF wishes book | `/dashboard/invitations/[id]/wishes` | Manage Center |
| Per invitation | Analytics, follow-up WA lists & CSV export | `/dashboard/invitations/[id]/insights` (downloads `…/analytics`) | Manage Center, Roster shortcut |
| Per invitation | Day-of logs (tables, souvenirs, private gift log + CSV) | `/dashboard/invitations/[id]/logs` | Manage Center (when `HOST_LOGS=on`) |
| Per invitation | Event planner (timeline, tasks, vendors, budget) | `/dashboard/invitations/[id]/planner` | Manage Center, Invitations list |
| Per invitation | Team (co-hosts & ushers) | `/dashboard/invitations/[id]/team` | Manage Center (when `TEAM_ACCESS=on`) |
| Per invitation | Post-event guest photos moderation | `/dashboard/invitations/[id]/kenangan` | Editor Ucapan & Doa (when `POST_EVENT_MEMORY=on`) |
| Per invitation | Pay & activate (one-time Mayar QRIS) | `/dashboard/invitations/[id]/checkout` | Overview step 4, Invitations list, Manage Center |
| Per invitation | Owner live preview | `/preview/[id]` | Overview step 3, Editor side pane / button |
| Guest | Open invitation, RSVP, send wish, view QR pass | `/i/[slug]/[guestSlug]` (+ `…/pass`, `/i/[slug]` general) | Personal WhatsApp link, printed card QR |
| Guest | Self-register / accept team / accept workspace | `/daftar/[token]`, `/gabung/[token]`, `/gabung/ruang/[token]` | Shared host link |
| Admin | Operations, catalog & system | `/admin/[entry]` (+ `/invitations`, `/customers`, `/orders`, `/coupons`, `/templates`, `/activity`, `/security`, `/general`) | Private `ADMIN_ENTRY_PATH` |

## 5. Launch-visible per-action table (closes comparison-matrix P-3)
Every launch-visible user action tied to its handler, allowed role, backend data source/writer (`contracts.md` §2–§4) and UI states from `design-system.md` §9.

| Surface | User action | Destination / Handler | Allowed role & guard | Data source & writer | Empty / Validation / Error / Success / Expired states (`design-system.md` §9) | Flag / Step |
|---|---|---|---|---|---|---|
| **Public** | Browse & filter catalog | `GET /templates?category=&style=` | Public | `lib/catalog/discovery.ts` → `lib/occasions/registry.ts` (B.1) | Empty filter: show active filter + "Clear filter" CTA; excluded category: absent / 404 (B.12) | B.1, B.12 |
| **Public** | Try theme before sign-in | `GET /buat/[slug]` · `updateTrial` / `saveTrial` (`app/buat/actions.ts`) | Public (cookie trial); save requires signed-in customer | Signed cookie (`trial-session.ts`) → `createDraftInvitation` (`BACKEND_CONTENT`) | Validation: field errors (`trialInputSchema`); excluded slug: 404 (B.11); unconfirmed save: retry with same `draftKey` (D-055); success: redirect `…/edit` | `CREATION_WIZARD` (E.7, B.11) |
| **Workspace** | Start draft from signed-in theme gallery | `POST useTemplate` (`dashboard/templates/actions.ts`) or `GET /dashboard/templates/use` | Customer (`user.role !== 'ADMIN'`) | `templates` + `createDraftInvitation` (`BACKEND_CONTENT`) | Invalid/notfound/category: redirect `?error=…`; excluded slug refused with `error=category` (B.11); success: redirect `…/edit` | B.11 |
| **Workspace** | Publish / unpublish invitation | `publish`, `unpublish` (`dashboard/invitations/actions.ts`) | Owner (`requireOwnedInvitation`) | `invitations`, `orders` (Next.js writer) | Unpaid: redirect `…/checkout`; incomplete (`publishBlockers`): `?error=incomplete&why=…`; not owned: `?error=notfound`; success: `?published=<id>` / `?unpublished=<id>` | Exists |
| **Workspace** | Soft-delete / restore invitation | `deleteInvitation`, `restoreInvitation` (`dashboard/invitations/actions.ts`) | Owner (`confirm === 'yes'`) | `invitations.deletedAt`, `purgeAfter` → Rust `invitation_purge` job | Off: `?error=deletion-off`; purged: `?error=purged`; success: `?deleted=<id>` / `?restored=<id>` with countdown card | `INVITATION_DELETION` (F.5) |
| **Workspace** | View / request payment receipt | `GET /dashboard/receipts` · `requestReceiptAction` (`dashboard/receipts/actions.ts`) | Owner (`user.id`) | `receipts`, `orders`, `jobs` (Rust jobs runner) | Empty: "No paid orders yet"; queued: `role="status"` "prepared within a few minutes"; not found: `error=not_found` | `RECEIPTS` (C0, F.5) |
| **Workspace** | Create reseller workspace / assign client / invite or revoke staff | `dashboard/workspace/actions.ts` | Customer owner (`ownedWorkspace`) | `workspaces`, `workspace_members`, `invitations` | Validation: `?error=name\|exists\|client`; disabled banner; success: `?notice=created\|assigned\|revoked` | `WORKSPACES` (F.5) |
| **Workspace** | Update profile & avatar | `updateCustomerProfile` (`dashboard/profile/actions.ts`) | Signed-in customer | `users` + `lib/storage/` | Validation: `?error=invalid\|email\|phone\|avatar\|duplicate`; success: `?saved=1` | Exists |
| **Editor** | Edit content, live `rsvp.deadline`, theme/palette/cover & WA template | `PATCH /api/invitations/[id]/detail` (`app/api/invitations/[id]/detail/route.ts`) | Owner (`user.id`) | `saveInvitationContent` (`BACKEND_CONTENT`), `invitation_versions` | Validation: 400 field issues; `409` stale version: `ConflictBanner` (reload / copy); `422 DESIGN_LOCKED` (B.6); `403 THEME_NOT_ENTITLED`; `editor.tsx:280` upgraded to `datetime-local` picker (B.15); success: quiet live-region "Saved" + time | `EDITOR_AUTOSAVE`, B.3, B.6, B.15 |
| **Editor** | Upload / reorder / delete media | `POST /api/invitations/[id]/upload`, `POST/DELETE …/media/[assetId]` | Owner (`user.id`) | `media_assets` + `lib/storage/` + Rust `image_variants` job | Validation: size/MIME error; S3 missing in prod fails closed (B.7); success: asset appears in upload order | `IMAGE_VARIANTS`, B.7 |
| **Editor** | Set or clear guest passcode | `POST/DELETE /api/invitations/[id]/passcode` | Owner (`user.id`) | `invitations.guestPasscodeHash` | Validation: code format error; success: enabled timestamp (never echoes code) | `GUEST_PASSCODE` |
| **Editor** | Restore older content version | `POST /api/invitations/[id]/versions/[versionNo]/restore` | Owner (`loadVersionHistory`) | `restoreInvitationVersion` (`BACKEND_CONTENT`) | Empty: "Belum ada versi tersimpan"; `409` stale version; success: restored as new version without touching guests/RSVPs/payments | `VERSION_HISTORY` |
| **Editor** | Download printable A6 cards & e-card | `GET /dashboard/invitations/[id]/cards` · `…/cards/[guestId]`, `/i/[slug]/card.png` | Owner (`accessFor('manage')`) | `print-card-db.ts` | Draft/expired/off: explicit `UNAVAILABLE` reason card with editor link; passcode active: hides general e-card, keeps per-guest cards | `CARD_EXPORT` |
| **Guests** | Add guest / override RSVP / mark sent / manual check-in | `addScopedGuest`, `updateGuestOperation` (`…/guests/actions.ts`) | Owner or co-host (`accessFor('guests')`) | `guests` (`BACKEND_ROSTER`) | Empty: "Tambah tamu" prompt; validation: `rosterErrorMessage`; success: `?added=1` / updated row & KPIs | C3, C6 |
| **Guests** | Bulk import guests (CSV/paste) & undo batch | `…/guests/import/actions.ts` | Owner or co-host (`accessFor('guests')`) | `guests`, `guest_import_batches` (`BACKEND_ROSTER`) | Preview shows valid vs skipped rows; undo reverses batch (`?undone=…`); error: banner | `GUEST_IMPORT`, C3 |
| **Guests** | Share personal WhatsApp link & filter unsent | `GuestWhatsAppAction` (`lib/invitation/whatsapp.ts`), `GuestFilters` | Owner or co-host | Opens `wa.me` with 3-tone preset / `config.whatsappTemplate` + personal link; `Belum dikirim`/`Sudah dikirim` chip reads `guests.sent_at`; `markGuestSent` writes `sent_at` | Missing phone: copy-message+link fallback; unsent chip filters `sentAt === null` (B.16); auto `sent_at` on share/copy (C6) | C6, B.16 |
| **Guests** | Manage self-registration link & approve/reject queue | `registrationLinkAction`, `registrationDecisionAction` (`…/guests/registration-actions.ts`) | Owner or co-host (`accessFor('guests')`) | `guest_registration_links`, `guest_registrations` (`BACKEND_ROSTER`) | Pending queue empty: quiet note; approved creates guest with personal link; rejected archived | `SELF_REGISTRATION` (F.1, E.5) |
| **Check-in** | Scan QR pass or manual name check-in (offline-capable) | `POST /api/invitations/[id]/checkins` · `…/checkin/actions.ts` | Owner, co-host, or usher (`accessFor('checkin')`) | `guests.checkedInAt` (`BACKEND_ROSTER`) | Opt-in off: prompt to enable check-in; offline: local queue + sync status; duplicate scan: already-arrived notice; success: greeting + count update | `GUEST_PASS`, C3, B.15 |
| **Wishes** | Moderate (show/hide/delete), reply, export PDF book | `moderateWish`, `replyToWish` (`…/wishes/actions.ts`); `GET …/wishes/book` | Moderate/reply: owner + co-host (`wishes`); PDF book: owner only (`manage`) | `guest_messages` (`BACKEND_WISHES`) | Empty filter: shows active filter; reply > 1,000 chars: `?error=invalid`; unconfirmed: `?error=unconfirmed`; success: `?done=show\|hide\|delete\|reply` | `WISHES_BOOK`, C2 |
| **Insights** | View opens/RSVP analytics, send follow-up WA, export CSV | `GET …/insights` · `GET …/analytics` (`analytics/route.ts`) | Owner or co-host (`accessFor('insights')`) | `loadHostAnalytics` (`guests`, `analytics_events`) | Empty: zero counts + unopened/unanswered empty state; reminder press writes `reminded_at` (C6); CSV download streams UTF-8 | C1, C6 |
| **Logs** | Manage seating tables, assign seats, souvenirs & private gift log + CSV | `…/logs/actions.ts` · `GET …/logs/export` | Owner only (`accessFor('manage')`) | `seating_tables`, `gift_logs`, `guests` | Explicit `NOTICES` & `ERRORS` maps (table-full 200, gift-full 5,000, idempotent replay); never visible to guests/ushers | `HOST_LOGS`, F.6 |
| **Team** | Generate co-host/usher join link & revoke member | `…/team/actions.ts` | Owner only (`accessFor('manage')`) | `invitation_members` | Empty: "only you can open this"; revoked: `?revoked=1` immediate refusal on next request | `TEAM_ACCESS` |
| **Checkout** | Start/resume activation checkout (with optional coupon) | `startCheckout` (`…/checkout/actions.ts`) | Owner (`requireOwnedInvitation`) | `orders`, `coupons` → Mayar V2 (`BACKEND_PAYMENT`, Phase D) | Quote always IDR at launch (B.8); pending: amount, deadline, reopen link (return `?paid=1` never marks paid); expired: new order CTA + coupon freed (M5); paid: live link + `expires_at` + receipt link | B.8, M1–M12, C5 |
| **Guest** | Open invitation & unlock passcode | `GET /i/[slug]/[guestSlug]` · `unlockInvitation` (`app/i/[slug]/actions.ts`) | Public / personal link token | `loadPublicInvitation` + `POST /v1/views` (`BACKEND_VIEWS`) | Draft/deleted/unknown: 404 (indistinguishable); passcode wrong: `?kode=salah`; rate limited: `?kode=tunggu&menit=…`; expired (`now > expires_at`): 200 read-only (`ReadOnlyNotice`, B.13) | B.13, C1 |
| **Guest** | Submit/update RSVP & send wish | `app/i/[slug]/actions.ts` | Personal link holder (not expired, unlocked) | `writeGuestRsvpThroughApi` (`BACKEND_RSVP`), `writeGuestWishThroughApi` (`BACKEND_WISHES`) | Rate limited: `?rsvp=busy&rsvpr=…`; missing event/question: inline error keeping inputs; full/queued (E.4); expired: form omitted (`ReadOnlyNotice`); success: word + colour badge + edit option | C2, E.4, B.13 |
| **Guest** | Self-register for invitation | `POST /daftar/[token]` (`app/daftar/[token]/actions.ts`) | Public with valid token (rate limited) | `guest_registrations` (`BACKEND_ROSTER`) | Closed/expired/flag off: 404; validation inline; success: confirmation awaiting host approval | `SELF_REGISTRATION`, E.5 |
| **Admin** | Search orders, confirm manual QRIS paid, close unpaid | `confirmOrderPaid`, `closeOrderUnpaid` (`…/orders/actions.ts`) | Admin (`assertAuthorizedAdmin`) | `orders`, `payment_events`, `invitations` (`BACKEND_PAYMENT`) | Search by `vne_…` reference; rail/amount/notfound errors; duplicate press idempotent no-op; M7 adds "Check with Mayar" & late/held payment queues | A.1, M7, C5 |
| **Admin** | Create, activate/pause, disable coupons | `…/coupons/actions.ts` | Admin (`assertAuthorizedAdmin`) | `coupons` | Created inactive by default; duplicate code error; success query notices | `COUPONS` |
| **Admin** | Inspect customers, invitations, themes, activity, security | `GET /admin/[entry]/*` | Admin (`assertAuthorizedAdmin`) | Read-only tables + `console-filter-bar` | Filtered empty state names active filter; unknown path calls `assertAuthorizedAdmin` before `notFound()` (A.1) | A.1 |

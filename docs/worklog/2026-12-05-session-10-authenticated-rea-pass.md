<!-- SUMMARY (first 7 lines — greppable) -->
# Worklog — Tenth Session: 12-Account Authenticated Browser & REA 6.8.0 Pass + Codebase Comparison
> WHAT: Resumed authenticated browser (`agent-browser`) and official REA 6.8.0 (`inspect-web-page` + `inspect-web-network-capture`) walkthroughs across the 12 owner-authorized competitor accounts (Zola out of scope by owner decision), unlocked Paperless Post end-to-end, compared every new finding against Invitesion source code, and updated the masterplan while preserving `B.11` as the first implementation step and keeping product code untouched.
> STATUS: COMPLETE (2026-12-05, tenth session).
> OWNER: Oracle / Architect
> DEPS: docs/build/evidence/account-deep-2026-12-05-s10.json, docs/build/competitor-workflows.md, docs/build/comparison-matrix.md, docs/build/phases.md, docs/build/navigation-map.md, docs/build/contracts.md, docs/build/decisions.md, docs/build/open-questions.md, docs/build/verification-register.md, docs/build/engineer-handoff-prompt.md
> GREP: session 10, worklog, Paperless Post, REA 6.8.0, 12 accounts, CW-23, CW-24, CW-25, D-097, B.14, B.15, B.16

- **Date:** 2026-12-05
- **Role:** Oracle (Research) / Architect
- **Branch:** `develop`
- **Starting checkpoint:** `63d6961` (and `4506770` adding `tools/research/account-deep-s10.mjs`; product code byte-identical to code baseline `097aa89` and audited A.5 baseline `51706b3` tree `50f4bd7`)
- **Scope:** 12 owner-authorized competitor accounts (Zola explicitly excluded by owner decision; historical 13-target report preserved separately). Zero product code modified.

## 1. Exact 12-Account Outcomes
1. **Signed in and inspected (6 platforms — REA 6.8.0 verified):**
   - **Paperless Post (`A-PPO-01`, NEW BREAKTHROUGH — 12/12 `rea=0`, HAR 1,335 `exit 0` `ev_0a216c0666940fc6…`):** unlocked via two-step `"Or use password to log in +"` inside `"Log in"` modal. Verified `/manage`, live `/manage/:id` Tracking, RSVP deadline & max capacity modal, `/manage/:id/messaging` (6 broadcast templates), `P+ Check-in Guests` mobile-app paywall modal, `/manage/:id/inviteGuests` (Individual/Couple, CSV/XLSX, Paste, 4-permission Co-host matrix), Share via link (`pp.events`, WhatsApp/Email/FB/QR, Plus 200 Coins), Flyer WYSIWYG Editor `/create/:id` + Event Settings + 12 modular Add Blocks, live guest Flyer `/go/:id`, and `/pricing` Coins calculator.
   - **Wevitation (`A-WEV-01` — 5/5 `rea=0`, HAR 276 `exit 0` `ev_ebfe527901133d38…`):** `/dashboard` 14-day free trial expiry badge (`Gratis hingga ...`), `AKTIF` toggle + `Private Mode` + `Kode Akses`, `/send` (`Belum Dikirim`/`Sudah Dikirim`), `/setting` (1x slug-change limit, QR Code toggle, 6 WA template vars), `/setup/subscribe`.
   - **Sitemu (`A-SIT-01` — 3/3 `rea=0`, HAR 176 `exit 0` `ev_1eff6687d9448444…`):** username login → `/account` (3-month free active period `Berlaku hingga ...`, `Kelengkapan undangan: 40%`), `/edit` `Upgrade Fitur` checkout modal (`Paket Hemat Rp 25k`, automated gateway + `Transfer Manual`), `/account/orders`.
   - **Indoinvite (`A-IDI-01` — 2/2 `rea=0`, HAR 171 `exit 0` `ev_9cb881db3464356e…`):** `/admin` + `Aktifkan` `Form Pembayaran` modal (`Pro Rp69k`/`Super Rp99k`/`Premium Rp119k`/`Berlangganan`) + indefinite post-activation editability.
   - **Joy (`A-JOY-01` — 1/2 `rea=0` on `/edit/rsvp/questions` + HAR 786 `exit 0` `ev_b95d128e6dca5352…`; s9 had 7/7 `rea=0`):** `/edit/guests` (household party brackets, `Merge Duplicates`, `Tags`, `Contact Collector`; `agent-browser` observed, REA CDP `Debugger.enable` timed out on heavy SPA) and `/edit/rsvp/questions` (conditional follow-ups, `RSVP Open`, `Password Protected`).
   - **Evite (`A-EVT-01` — 1/2 `rea=0` on `/pro` + HAR 700 `exit 0` `ev_8c85397ba2d334b0…`; s8+s9 had 18/18 `rea=0`):** `/my-events` draft lifecycle (`Event options` → `Delete draft`) and `/pro` subscription pricing.
2. **Signed in and stopped at a paywall (2 platforms — REA 6.8.0 verified):**
   - **Katsudoto (`A-KAT-01` — 2/2 `rea=0`, HAR 270 `exit 0` `ev_abc12b133c43ec6b…`):** `/v2/start` → `/v2/package` hard paywall (`Lamar Rp300k`/`Mantu Rp500k`/`Pengantin Rp700k` + `Custom Fitur`: `Masa Aktif Tanpa Batas Rp100k`, `Table & Souvenir Management Rp200k`, `RSVP+ Rp150k`, `Guest Lock Rp75k`, `Custom Teks WhatsApp Rp50k`); direct `/v2/dashboard` redirects to `/v2/start`.
   - **Viding (`A-VID-01` — 3/3 `rea=0`, HAR 150 `exit 0` `ev_21cf3631d7899c64…`):** `/v2/stepper` hard paywall across 3 product tabs (`Undangan Digital` Basic 300k / Intimate 670k / Royal 850k; `Buku Tamu Digital` Rp2.1M; `Live Streaming` Bronze 3.7M / Silver 5.25M / Gold 6.25M).
3. **Sign-in not completed (4 platforms — `agent-browser` observed, no REA session):**
   - **Punchbowl (`A-PCB-01`):** `/signin` submitted once → interactive Google reCAPTCHA image challenge (`"Select all squares with bicycles"`).
   - **SatuMomen (`A-STM-01`):** `/` and `/app/login` → Cloudflare Turnstile (`"Verify you are human"` checkbox) before login form.
   - **RSVPify (`A-RSV-01`):** `/` and `app3.rsvpify.com/login` → Cloudflare Turnstile (`"Verify you are human"` checkbox) before login form.
   - **Greenvelope (`A-GRV-01`):** `/` and `/sign-in` → Cloudflare hard block (`"Sorry, you have been blocked"`, HTTP 403).

## 2. Invitesion Codebase Comparison & Masterplan Changes (`D-097`)
- **`editor.tsx:280` vs `module-config-panel.tsx:36` & `lib/invitation/rsvp-rules.ts:74-86` (`CW-23` → `B.15`):** Invitesion already enforces `rsvp.deadline` live and already supports conditional follow-up custom questions (`lib/invitation/rsvp-questions.ts:73-98`, matching Joy), **but** `editor.tsx:280` exposes the live deadline as a raw `"Batas RSVP (ISO)"` text input while `module-config-panel.tsx:36` gives a `datetime-local` picker to the **stored-only ignored** `registrationForm.deadline`. Refined **B.15** to upgrade `editor.tsx:280` to a `datetime-local` picker and strip the ignored deadline/plus-one/confirmation inputs from `module-config-panel.tsx`.
- **`guests/page.tsx:58` (`CW-24` → `B.16`):** Every guest row tracks `g.sentAt`, yet `GuestFilters` filters only by RSVP status. Refined **B.16** to add a `Belum dikirim` / `Sudah dikirim` filter chip reading `guests.sent_at` (zero schema change; `C6` wires auto-write on share/copy).
- **`dashboard/page.tsx:60` (`CW-24` → `B.14`):** Step 1 (`Detail`) of the 4-step readiness strip hardcodes `done: false`. Refined **B.14** to compute it from stored config (`normalizeStoredConfig`).
- **Privacy & moat confirmations (`CW-25`, `Q-O22`):** Intentionally did **not** adopt Paperless Post's public guest-list visibility toggle (UU PDP privacy); confirmed Invitesion's browser QR `/checkin` + private `/logs` + `editor-passcode.tsx` + 12-month active period + indefinite read-only archive bundles Rp875k–Rp2.1M+ of Katsudoto/Viding upsells and beats Paperless Post's `P+` mobile-app-only check-in; added Katsudoto's `Masa Aktif Tanpa Batas Rp100k` and Wevitation/Sitemu free-trial windows as benchmarks inside `Q-O22` and `contracts.md` §11.
- **Ordering preserved:** `B.11` remains the #1 first eligible implementation step (`D-093`, `D-096`, `D-097`).

## 3. Checks & Artifacts
- Sanitized evidence: `docs/build/evidence/account-deep-2026-12-05-s10.json` (113 KB, 8/8 HAR `exit 0` / 3,864 entries, 29/31 `rea=0`, 0 privacy leaks).
- Docs link check: `node scripts/check-docs-links.mjs` (0 unresolved).
- Product-code identity proofs against `51706b3` and `097aa89`: empty diff.
- Local commit made under `--author="Whyme <nodexone@users.noreply.github.com>"` (not pushed); verified git bundle exported to `/vercel/share/artifacts/invitesion-develop-2026-12-05-s10.bundle`.

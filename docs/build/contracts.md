<!-- SUMMARY (first 7 lines — greppable) -->
# contracts.md — the integration contracts builders can rely on
> WHAT: How Next.js, the Rust engine and PostgreSQL work together; which side writes each fact; the engine's HTTP contract; the contract the owner's separate frontend and theme work builds against; the payment and guest-state contracts.
> STATUS: MAINTAINED. Sections 1–4 and 6 describe code that exists and was read on 2026-12-05 (tree `70bddf6`; product code is byte-identical on the audited head, tree `18b53af`). Sections 5, 7 and 8 mix what exists with what is PROPOSED; every proposed line says so.
> OWNER: Architect
> DEPS: phases.md, decisions.md, reference/09-backend-and-frontend-architecture.md, reference/08-template-system-and-harness.md, reference/10-data-privacy-security-payments.md, ../systems/payment.md
> GREP: contract, writer map, BACKEND_, engine, service signature, design lock, DESIGN_LOCKED, theme contract, Mayar, guest state, vectors

## 1. Who does what
| Layer | Role | Never does |
|---|---|---|
| **Next.js** (`app/`, `lib/`) | Renders every page, owns sign-in (Clerk) and sessions, keeps roles in the database, keeps the public webhook address, enqueues jobs | Decide a domain rule twice. After a domain is cut over, it does not write that domain's facts |
| **Rust engine** (`services/api`, crate `invitesion-api`) | Decides and writes each cut-over domain; runs background jobs (`invitesion-jobs`); will own every call to the payment provider | Own a migration; hold a session; serve a page |
| **PostgreSQL** | Stores. 35 tables in `lib/db/schema.ts`, 32 migrations in `lib/db/migrations/` | — |
| **drizzle-kit** | The only owner of migrations (ADR-A2). The engine builds from committed query metadata (`services/api/.sqlx/`) | — |

**Rule: one writer per fact.** A column group has exactly one implementation that writes it in production (decision ADR-O19; cutover D-081 is PROPOSED until Q-O17 is answered).

## 2. Writer map
One flag per domain, read on the server only: `BACKEND_<DOMAIN>=next|rust`, default `next`, no fallback. All six names exist in code.

| Domain | Flag | Facts | Writer today | Writer after cutover | Shared vectors (`contracts/vectors/`) | Phase step |
|---|---|---|---|---|---|---|
| Views | `BACKEND_VIEWS` | open events, a guest's opened time and count | Next.js | Engine | `view-dedupe.json` | C1 |
| Replies | `BACKEND_RSVP` | reply status, party size, answers, a reply per event | Next.js | Engine | `rsvp-rules.json`, `rsvp-decisions.json`, `guest-write-hashes.json` | C2 |
| Wishes | `BACKEND_WISHES` | wishes, moderation, replies | Next.js | Engine | `wish-decisions.json` | C2 |
| Roster | `BACKEND_ROSTER` | guests, groups, invited events, imports, registrations, desk check-in | Next.js | Engine | `roster-rules.json`, `guest-pass.json`, `member-roles.json` | C3 |
| Content and creation | `BACKEND_CONTENT` | the invitation's configuration, its versions, the new draft | Next.js | Engine, after the design lock is in the shared path (B.6) | `content-rules.json`, `creation-rules.json` | C4 |
| Settlement | `BACKEND_PAYMENT` | payment events, orders, payments, activation, the outbox row | Next.js | Engine, with the Mayar adapter | `payment-settlement.json` | C5 / D |
| Jobs | — | image variants, purge, receipts | Engine only (Next.js enqueues into `jobs`) | Engine | `image-variants.json`, `invitation-purge.json` | C0 |
| Identity, publishing, uploads, coupons, team grants, workspaces, administrator actions | — | their tables | Next.js | Next.js at launch | `service-signature.json` for the call itself | — |

The preview (fixture mode, in-memory database, no engine) keeps using the Next.js writers. They leave production, not the repository, at each domain's gate.

## 3. The engine's HTTP contract
Source of truth: `services/api/openapi.json`; the typed client is generated into `lib/api/schema.d.ts`. Routes as registered in `services/api/src/app.rs` (read 2026-12-05):

| Area | Routes |
|---|---|
| Health and identity | `GET /v1/health`, `GET /v1/health/ready`, `GET /v1/me` |
| Views | `POST /v1/views` |
| Guest writes (by personal link) | `POST /v1/guest-links/{slug}/{guest}/rsvp`, `POST /v1/guest-links/{slug}/{guest}/wishes` |
| Content | `POST /v1/invitations`, `POST /v1/invitations/{invitation}/content` |
| Roster | `…/guests`, `…/guests/{guest}/operation`, `…/guests/{guest}/invited-events`, `…/guests/{guest}/rsvp-override`, `…/guest-imports`, `…/guest-imports/{batch}/undo`, `…/category-invitations`, `…/guest-pass-checkins`, `…/registration-link`, `…/registrations/{registration}/decision`, `POST /v1/registration-links/{token}/registrations` |
| Wishes (host) | `…/wishes/{wish}/moderation`, `…/wishes/{wish}/reply` |
| Settlement | `POST /v1/payments/settlements` |

Calling rules:
1. **Server to server only.** The browser never calls the engine. Next.js signs each call (cases in `service-signature.json`).
2. **Host calls carry the owner's token**, which the engine verifies against a JWKS (`OWNER_TOKEN_*` settings); roles are read from the database, never from the identity provider.
3. **Writes are idempotent.** Host writes bind an idempotency key to its owner (`api_idempotency_keys`); guest writes are hashed (`guest-write-hashes.json`); settlement has two idempotency layers.
4. **A rule needed on both sides gets vectors before it gets a second implementation.** Both test suites run the same fourteen vector files.

## 4. Entry points and who may call them (verified 2026-12-05)
24 route handlers and 25 server-action files were read; every one authorizes or is public by design. Detail and evidence: `verification-register.md` AUD-07.

| Surface | Guard |
|---|---|
| Administrator console actions | `assertAuthorizedAdmin` (`lib/auth/admin-access`) on every action and on the catch-all page (A.1) |
| Host dashboard routes and actions | signed-in user plus `accessFor` (`lib/invitation/members-db`) or an ownership check in the service (`requireOwnedInvitation`, `OwnershipError`) |
| Editor save and restore (`/api/invitations/[id]/detail`, `…/versions/[versionNo]/restore`) | signed-in customer, ownership, version check, design lock |
| Guest surface under `/i/[slug]` | guest gate (`guestAccessLocked`, `loadGuestGate`) or `passcodeGateActive`; writes are rate limited |
| `/api/payments/[rail]/webhook` | no session by design: the provider's signature over the raw body is the authentication |
| `/api/csp-report`, `/daftar/[token]`, `/gabung/*` | public by design: a report sink; token-bearing links with rate limits |

## 5. The contract for the owner's frontend and theme work (ADR-O16)
Frozen for that work; a change needs a note here first.

1. **Content is editable, design is locked.** Hosts change supported content only. The schema is `detailConfigSchema` (`lib/invitation/detail-config.ts`); the content contract is `lib/invitation/content-contract.ts`; locked paths are in `lib/invitation/design-lock.ts`.
2. **Three refusals a client must handle:** `422 DESIGN_LOCKED` (a locked path was changed), `409` with the current version (a stale save), `403 THEME_NOT_ENTITLED` (a theme outside the paid tier).
   *Known gap (LK-20, step B.6):* the refusal lives in the editor's route; the shared write path silently keeps the stored design instead of refusing. Both behaviours protect the design; only one tells the client.
3. **A template ships a manifest** that validates against the harness schema, declares every asset with a license, and passes every gate (`pnpm harness`, `tools/template-harness/`).
4. **Discovery goes through one list.** Today `lib/catalog/discovery.ts` (`HIDDEN_CATEGORIES`); after step B.1 the occasion registry. A theme never lists itself.
5. **A theme may style a module; it may not add one.** The module table per profile is in `reference/08-template-system-and-harness.md` §4.
6. **Religious quotations:** an unavailable or unapproved quotation is omitted, never replaced (`lib/invitation/religious-text.ts`, ADR-O17).
7. **Hidden occasions** (`aqiqah-khitanan`, `tahlilan`, `holiday-gathering`, `syukuran`) receive no new theme, page or theme choice. Issued links and stored records keep rendering. Whether a new draft may start from a hidden template's direct address is open: today both writers accept it (Q-O21, step B.11).
8. **Every route pays for what the root imports.** Whatever `app/layout.tsx`, `app/not-found.tsx` and `app/global-error.tsx` import is sent with every page, the guest page included: their stylesheets and scripts are linked on every route, and the not-found screen's markup is serialized into every document. The guest page's budgets are fixed in `tools/template-harness/policy.ts` (shell 640 KiB, a family's design 80 KiB, a page 720 KiB decoded and 320 KiB as served) and are not relaxed for a design. So the three root files import nothing from `components/site/`, `components/worlds/` or the dashboards, and a font is preloaded only on the routes that draw it.
   *Known breach (AUD-26, step A.7, Q-O19):* today `app/not-found.tsx` renders the site's shell, which costs every guest page 192.7 KiB of styles, 59.9 KiB of scripts and about 14 KiB of markup, and the root layout preloads the site's display font (26.6 KiB) on guest pages that never draw it. Measured on tree `4ca3ac8`; the remedy was measured in a scratch copy (`verification-register.md` §2).

## 6. The public guest surface
| Route | What it serves | Gate |
|---|---|---|
| `/i/[slug]`, `/i/[slug]/[guestSlug]` | the invitation; the personal page | published state; passcode cover when set |
| `/i/[slug]/calendar.ics` | calendar file | flag `GUEST_CALENDAR`; a locked request gets 404 |
| `/i/[slug]/og.png`, `card.png`, `story.png` | share images | `passcodeGateActive` |
| `/i/[slug]/[guestSlug]/gift/qris`, `/i/[slug]/gift-qris.img` | gift QR | `guestAccessLocked` |
| `/i/[slug]/[guestSlug]/kenangan`, `…/photo/[slot]` | post-event memories | `guestAccessLocked`, rate limit on writes |

## 7. Payment contract: Mayar QRIS (PROPOSED design; nothing built, nothing called)
Decision ADR-O14 makes Mayar the launch rail. No Mayar code exists in `app/`, `lib/`, `services/` or `.env.example` (verified 2026-12-05). Design detail and every PENDING point: `reference/10-data-privacy-security-payments.md` §4. Build steps M1–M9: `phases.md` Phase D.

Mayar's addresses below are **vendor-documented** (read 2026-12-05, `competitor-workflows.md` §7.4); none has been called. Only V2 is used: V1 ended on 1 October 2026.

| Moment | Contract | Mayar call (vendor-documented) |
|---|---|---|
| Order | The server computes the price (`lib/pricing.ts`); one order per checkout key | none |
| Payment request | The engine creates one request per order with the order's amount, expiry and the `qris` method, stores the request id, the transaction id and the hosted link, and resumes the stored request on a repeated submit. A 409 or 429 answer is "outcome unknown": the stored ids decide | `POST /hl/v2/payments/create`; read back with `GET /hl/v2/payments/{id}` |
| Channels | The hosted page offers every channel enabled in the account, whatever the request restricts. The engine reads the enabled channels at start and refuses the Mayar acquirer when anything but QRIS is enabled (Q-O20) | `GET /hl/v2/payment-channels` |
| Return from the hosted page | Shows the stored order state. **A return never marks anything paid** | none |
| Webhook | Next.js keeps the public address, checks the token, forwards the notification as a hint. Mayar documents no signature, so the engine reads the transaction itself and only then settles | registered with `POST /hl/v2/webhooks/update`; verified with `GET /hl/v2/transactions/{id}` |
| Settlement | Only a transaction that is paid, for the order's exact amount, on the stored request, by QRIS; idempotent; activation under the row lock; an outbox row triggers the receipt. A payment by another method is held for the administrator | none |
| Expiry | A job asks the provider first: paid becomes paid; otherwise the order closes, the request is closed at Mayar and the coupon is released | `POST /hl/v2/payments/{id}/{action}` |
| Reconciliation | Mayar's paid transactions and webhook history for a period against stored payments and events; cursor paging, at most 50 a page | `GET /hl/v2/transactions`, `GET /hl/v2/webhooks/history` |
| Sandbox | A payment is simulated; the call answers 403 in production. Its body is not documented and is confirmed in the sandbox | `POST /hl/v2/payments/simulate` |
| Limits | 50 requests a minute per key; a 429 carries a wait time; calls back off | every call |
| Fallback | `QRIS_ACQUIRER=manual` returns to the administrator's confirmation at once | none |

## 8. Guest-state contract (D-082, PROPOSED)
One record per guest that every module reads, as **one reply status and one timestamp per fact**. The `guests` table already stores most of it (read 2026-12-05): `sent_at`, `opened_at` with `opened_count`, `rsvp_status` with the party size and the answers, `checked_in_at`. Step C6 adds `reminded_at` with a count and `thanked_at`.

| Fact | Column | Written by | Read by |
|---|---|---|---|
| sent | `sent_at` | the roster writer, when the host uses the share action for that guest | the "not yet sent" list, reminder audiences |
| opened | `opened_at`, `opened_count` | the view writer | insights, reminder audiences |
| answered | `rsvp_status`, `guest_count`, `attending_count`, `rsvp_answers`, `rsvp_event_answers` | the reply writer; the host's override writes the same fact and never notifies | roster, insights, desk, exports, capacity (E.4) |
| reminded | `reminded_at` and a count (planned, C6) | the roster writer, on a reminder press | reminder lists |
| arrived | `checked_in_at` | the roster writer's desk check-in | desk, insights, roster |
| thanked | `thanked_at` (planned, C6) | the post-event module | the post-event list |

Rules: a fact is written once by its domain's writer with an outbox event named after it; the stage a screen shows is derived from the facts and never stored, because the facts are independent (a guest can arrive without having answered); there is no "delivered" fact while invitations are sent from the host's own WhatsApp. The earlier linear list (`invited → delivered → opened → answered → reminded → arrived → thanked`) is replaced by this table (CW-08). Evidence: `competitor-workflows.md` §5 and §7; our own chain in §8; model: `reference/07-canonical-flows.md` §3. Built in step C6.

<!-- SUMMARY (first 7 lines — greppable) -->
# contracts.md — the integration contracts builders can rely on
> WHAT: How Next.js, the Rust engine and PostgreSQL work together; which side writes each fact; the engine's HTTP contract; the contract the owner's separate frontend and theme work builds against; the payment and guest-state contracts.
> STATUS: MAINTAINED. Sections 1–4 and 6 describe code that exists and was read on 2026-12-05 (tree `70bddf6`). Sections 5, 7 and 8 mix what exists with what is PROPOSED; every proposed line says so.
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
7. **Hidden occasions** (`aqiqah-khitanan`, `tahlilan`, `holiday-gathering`, `syukuran`) receive no new theme, page or theme choice. Issued links and stored records keep rendering.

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

| Moment | Contract |
|---|---|
| Order | The server computes the price (`lib/pricing.ts`); one order per checkout key |
| Payment request | The engine creates one QRIS-only request per order with the order's amount and expiry, and resumes it on a repeated submit |
| Return from the hosted page | Shows the stored order state. **A return never marks anything paid** |
| Webhook | Next.js keeps the public address, checks the token, forwards the notification as a hint. The engine looks the transaction up at the provider and only then settles |
| Settlement | Amount and rail must equal the order's; idempotent; activation under the row lock; an outbox row triggers the receipt |
| Expiry | A job asks the provider first: paid becomes paid; otherwise the order closes and the coupon is released |
| Fallback | `QRIS_ACQUIRER=manual` returns to the administrator's confirmation at once |

## 8. Guest-state contract (D-082, PROPOSED)
One small state machine per guest and event that every module reads: `invited → delivered → opened → answered → reminded → arrived → thanked`. Each change is written once by the domain's writer with an event row. Competitor evidence for why: `competitor-workflows.md` §5; model: `reference/07-canonical-flows.md` §3. Built in step C6.

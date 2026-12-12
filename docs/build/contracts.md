<!-- SUMMARY (first 7 lines — greppable) -->
# contracts.md — the integration contracts builders can rely on
> WHAT: How Next.js, the Rust engine and PostgreSQL work together; which side writes each fact; the engine's HTTP contract; the contract the owner's separate frontend and theme work builds against; the payment and guest-state contracts.
> STATUS: MAINTAINED (2026-12-12, session 72: §10 owner package, permanent register and public projection; previously updated 2026-12-07, fifteenth session: §9 says the theme tab and the writers' refusal of an excluded category's theme as built by step B.3, §4 names the authorization pin of step B.10 and its public list, §10.5 says the design lock as built by step B.6, §11 the active period as one rule by step B.13; before it 2026-12-06, Session 13 review, `D-101`). Sections 1–4 and 6 describe code verified directly on tree `d5ffc42` (`e60a6ca`, product code byte-identical to `70bddf6` / `18b53af` / `50f4bd7`). Sections 5, 7 and 8 mix what exists with what is PROPOSED; every proposed line says so. Sections 9 to 11 carry the owner's decisions ADR-O22 to ADR-O24 (category contract linked to `category-crosswalk.md`, template contract and mocks, active period), updated with `AR-43`–`AR-49`, corrected §10.3 quote-tab reading (`editor.tsx` lines 287–289), catalog `aliases[]` (`B.1`), and optional `events[].deliveryMode` (`E.1`–`E.3`).
> OWNER: Architect
> DEPS: phases.md, decisions.md, category-crosswalk.md, reference/09-backend-and-frontend-architecture.md, reference/08-template-system-and-harness.md, reference/10-data-privacy-security-payments.md, ../systems/payment.md
> GREP: contract, writer map, BACKEND_, engine, service signature, design lock, DESIGN_LOCKED, theme contract, Mayar, guest state, vectors, category contract, excluded, category-excluded, template manifest, slots, preview, mocks, active period, expires_at, read-only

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
| Replies | `BACKEND_RSVP` | reply status, party size, answers, a reply per event | Next.js | Engine | `rsvp-rules.json`, `rsvp-decisions.json`, `guest-write-hashes.json`; `rsvp-capacity.json` (step E.4, slices 1 and 2 and slice 3's part 1: the rule, the setting an event stores as both lenient reads find it, and the lists `eventSeats` and `writes`, how an event's seats are counted from the guests' rows and what a whole reply meets; no writer calls the rule yet) | C2 |
| Wishes | `BACKEND_WISHES` | wishes, moderation, replies | Next.js | Engine | `wish-decisions.json` | C2 |
| Roster | `BACKEND_ROSTER` | guests, groups, invited events, imports, registrations, desk check-in | Next.js | Engine | `roster-rules.json`, `guest-pass.json`, `member-roles.json` | C3 |
| Content and creation | `BACKEND_CONTENT` | the invitation's configuration, its versions, the new draft | Next.js | Engine; the design lock is in the shared path and in the engine since step B.6 | `content-rules.json`, `creation-rules.json` | C4 |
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
| Roster | `…/guests`, `…/guests/{guest}/operation`, `…/guests/{guest}/invited-events`, `…/guests/{guest}/rsvp-override`, `…/waiting-list/seat` (the service signature alone: the pass after a content save, D-141), `…/guest-imports`, `…/guest-imports/{batch}/undo`, `…/category-invitations`, `…/guest-pass-checkins`, `…/registration-link`, `…/registrations/{registration}/decision`, `POST /v1/registration-links/{token}/registrations` |
| Wishes (host) | `…/wishes/{wish}/moderation`, `…/wishes/{wish}/reply` |
| Settlement | `POST /v1/payments/settlements` |

Calling rules:
1. **Server to server only.** The browser never calls the engine. Next.js signs each call (cases in `service-signature.json`).
2. **Host calls carry the owner's token**, which the engine verifies against a JWKS (`OWNER_TOKEN_*` settings); roles are read from the database, never from the identity provider.
3. **Writes are idempotent.** Host writes bind an idempotency key to its owner (`api_idempotency_keys`); guest writes are hashed (`guest-write-hashes.json`); settlement has two idempotency layers.
4. **A rule needed on both sides gets vectors before it gets a second implementation.** Both test suites run the same fourteen vector files.

## 4. Entry points and who may call them (verified 2026-12-05)
24 route handlers and 25 server-action files were read; every one authorizes or is public by design. Detail and evidence: `verification-register.md` AUD-07.

**The reading is a check since step B.10 (2026-12-07).** `tests/b10-authorization-coverage.test.ts` lists every entry point from the file system on every run of the unit suite: each method a `route.ts` exports, each function a `'use server'` file exports, and any function that carries the directive inline. On tree `ff06d27` that is 90 entry points in the same 24 route files and 25 action files: 6 administrator, 62 host, 14 guest, 1 by signature and 7 public by design. Each must name a guard of the table below, read per entry point and through the helpers of its own file, or stand on the test's reviewed list `PUBLIC_BY_DESIGN` with its reason; each surface must use its own guard; the list is exact (an entry that no longer exists, or that has a guard, fails). A guard counts only when the file imports it from its home module. **A session alone is not a guard:** a host entry point must also scope the request, with `accessFor`, with `requireOwnedInvitation`, or by using the signed-in user's id (handed to the service that checks ownership, or compared in the query). The pin proves that no entry point is without a named guard; that a guard is used correctly stays with the end-to-end checks. `B10_LIST=1 npx tsx --test tests/b10-authorization-coverage.test.ts` prints the whole reading.

| Surface | Guard |
|---|---|
| Administrator console actions | `assertAuthorizedAdmin` (`lib/auth/admin-access`) on every action and on the catch-all page (A.1) |
| Host dashboard routes and actions | signed-in user plus `accessFor` (`lib/invitation/members-db`) or an ownership check in the service (`requireOwnedInvitation`, `OwnershipError`) |
| Editor save and restore (`/api/invitations/[id]/detail`, `…/versions/[versionNo]/restore`) | signed-in customer, ownership, version check, design lock *(verified code defects closed in step B.15: `module-config-panel.tsx` line 27 omits `expectedVersion`, line 36 exposes stored-only `registrationForm.deadline` beside raw ISO `editor.tsx` lines 276 & 280, line 50 holds the sole `checkInSettings.enabled` toggle made unreachable by the `/checkin → /manage → /checkin` loop [`AR-46`], line 52 submits `secondaryEvents` without required `startAt` [`secondaryEventSchema.strict()`, `AR-45`], line 55 sends `eventOperations.contactEmail` rejected by `eventOperationsSchema.strict()` [`detail-config.ts` lines 163–170, `AR-43`], and `editor.tsx` line 284 renders `streaming.platform` as free text against `z.enum(['youtube', 'instagram', 'zoom', 'other'])` [`AR-47`])* |
| Guest surface under `/i/[slug]` | guest gate (`guestAccessLocked`, `loadGuestGate`) or `passcodeGateActive`; writes are rate limited |
| `/api/payments/[rail]/webhook` | no session by design: the provider's signature over the raw body is the authentication |
| `/media/[...path]` | public media by design; the protected prefix only for the invitation's signed-in owner (`getUser` and `requireOwnedInvitation` in the route's `ownerMayRead`), and that branch fails closed |
| Public by design, the reviewed list of step B.10 (eight entry points) | `/api/announcements` (`GET`): the announcements the admin console has published for the public site; it takes no input, answers the same for everyone and reads published rows that have not ended (ADR-O38). `/api/csp-report` (`POST`): a report sink, read up to a byte limit, never stored. `/register/[token]` (`submitRegistration`): the registration token is the credential, checked by the roster writer, with rate limits. `/join` and `/join/workspace` (`beginJoin`, `beginStaffJoin`): keep a join token for after sign-in; accepting it needs a session. `/create` (`updateTrial`): the public wizard keeps the visitor's own trial in their cookie and writes no row; saving it needs a session. `/preview-access` (`enterFixtureIdentity`, `leaveFixtureIdentity`): fixture mode only; a production deployment answers not found |

## 5. The contract for the owner's frontend and theme work (ADR-O16)
Frozen for that work; a change needs a note here first.

1. **Content is editable, design is locked.** Hosts change supported content only. The schema is `detailConfigSchema` (`lib/invitation/detail-config.ts`); the content contract is `lib/invitation/content-contract.ts`; locked paths are in `lib/invitation/design-lock.ts`.
2. **Three refusals a client must handle:** `422 DESIGN_LOCKED` (a locked path was changed), `409` with the current version (a stale save), `403 THEME_NOT_ENTITLED` (a theme outside the paid tier, reason `premium-template` or `premium-palette`; or, since step B.3, a theme of an excluded category, reason `excluded-template`, which no tier reaches).
   *Closed by step B.6 (LK-20):* the `422 DESIGN_LOCKED` refusal no longer lives in the editor's route alone. The shared write path answers it for every caller and each writer answers it under the row lock, with the same paths (§10.5).
3. **A template ships a manifest** that validates against the harness schema, declares every asset with a license, and passes every gate (`pnpm harness`, `tools/template-harness/`).
4. **Discovery goes through one list.** Today `lib/catalog/discovery.ts` (`HIDDEN_CATEGORIES`, renamed `EXCLUDED_CATEGORIES` by step B.11); after step B.1 the occasion registry. A theme never lists itself. The whole category contract is §9.
5. **A theme may style a module; it may not add one.** The module table per profile is in `reference/08-template-system-and-harness.md` §4.
6. **Religious quotations:** an unavailable or unapproved quotation is omitted, never replaced (`lib/invitation/religious-text.ts`, ADR-O17).
7. **Excluded categories** (`aqiqah-khitanan`, `tahlilan`, `holiday-gathering`, `syukuran`) do not exist for anything new: no theme, no page, no theme choice and no new invitation, through any address (ADR-O22, which closed Q-O21; §9). There is no "hidden" state. A real published invitation keeps answering on its guest link for its active period (§11). Today both writers still accept a creation for an excluded category; step B.11 closes that.
8. **Every route pays for what the root imports.** Whatever `app/layout.tsx`, `app/not-found.tsx` and `app/global-error.tsx` import is sent with every page, the guest page included: their stylesheets and scripts are linked on every route, and the not-found screen's markup is serialized into every document. The guest page's budgets are fixed in `tools/template-harness/policy.ts` (shell 640 KiB, a family's design 80 KiB, a page 720 KiB decoded and 320 KiB as served) and are not relaxed for a design. So the three root files import nothing from `components/site/`, `components/worlds/` or the dashboards, and a font is preloaded only on the routes that draw it. Since the thirty-ninth session (2026-12-10; ADR-O42, D-128) `app/not-found.tsx` is a plain page, the site's designed screen is `components/site/not-found-screen.tsx`, named as the boundary of `app/[...missing]` and of the public segments, and the root layout does not preload the display font; `tests/a7-root-not-found-is-plain.test.ts` holds both. **Corrected by measurement in the fortieth session (2026-12-10; D-129):** an invitation's page draws the display face, so the root layout preloads it, the one face every route draws, and does not preload Manrope, which a guest page was sent and never drew; and the root not-found file imports nothing at all, not the framework's link component either. With that the shell measures 625.7 KiB against 640 on tree `ea44037`, and the same test holds the three rules.
   *Known breach (AUD-26, step A.7, Q-O19):* today `app/not-found.tsx` renders the site's shell, which costs every guest page 192.7 KiB of styles, 59.9 KiB of scripts and about 14 KiB of markup, and the root layout preloads the site's display font (26.6 KiB) on guest pages that never draw it. Measured on tree `4ca3ac8`; the remedy was measured in a scratch copy (`verification-register.md` §2).

## 6. The public guest surface
| Route | What it serves | Gate |
|---|---|---|
| `/i/[slug]`, `/i/[slug]/[guestSlug]` | the invitation; the personal page | published state; passcode cover when set |
| `/i/[slug]/calendar.ics` | calendar file | flag `GUEST_CALENDAR`; a locked request gets 404 |
| `/i/[slug]/og.png`, `card.png`, `story.png` | share images | `passcodeGateActive` |
| `/i/[slug]/[guestSlug]/gift/qris`, `/i/[slug]/gift-qris.img` | gift QR | `guestAccessLocked` |
| `/i/[slug]/[guestSlug]/memories`, `…/photo/[slot]` | post-event memories | `guestAccessLocked`, rate limit on writes |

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

## 8. Guest-state contract (D-082, PROPOSED; send-status semantics pinned in D-098)
One record per guest that every module reads, as **one reply status and one timestamp per fact**. The `guests` table already stores most of it (read 2026-12-05): `sent_at`, `opened_at` with `opened_count`, `rsvp_status` with the party size and the answers, `checked_in_at`. Step C6 adds `reminded_at` with a count and `thanked_at`.

| Fact | Column | Written by | Read by |
|---|---|---|---|
| marked as sent | `sent_at` | **Before C6 (`B.15`–`B.16`):** the roster writer (`BACKEND_ROSTER`, `rosterOperation(operation='sent')`) when the host presses manual **Mark as sent** on `/dashboard/invitations/[id]/guests`. **From C6 onward:** exclusively the Rust roster writer (`BACKEND_ROSTER=rust`), emitting a `guest.sent` outbox event on manual **Mark as sent** (or an explicit host send-confirmation action). **Never written by plain clipboard copy (`link copied`)** | `/guests` `Not sent` (`sent_at IS NULL`) / `Sent` (`sent_at IS NOT NULL`) filter chips, `Sent` KPI counter, `/insights` "not yet sent" list (C6), reminder audiences (C6) |
| opened | `opened_at`, `opened_count` | the view writer | insights, reminder audiences |
| answered | `rsvp_status`, `guest_count`, `attending_count`, `rsvp_answers`, `rsvp_event_answers` | the reply writer; the host's override writes the same fact and never notifies | roster, insights, desk, exports, capacity (E.4) |
| reminded | `reminded_at` and a count (planned, C6) | the roster writer, on a reminder press | reminder lists |
| arrived | `checked_in_at` | the roster writer's desk check-in | desk, insights, roster |
| thanked | `thanked_at` (planned, C6) | the post-event module | the post-event list |

**Exact definition of `sent_at` vs `link copied` (D-098):**
- **`sent_at` (`marked as sent`)** records that the host explicitly attested they sent the personal invitation to that guest (it does **not** prove WhatsApp delivery, because sending happens from the host's own WhatsApp app). Pressing **Mark as sent** (or **Mark resent** to refresh the timestamp) writes `guests.sent_at = now()` through `BACKEND_ROSTER` (`lib/invitation/roster-next.ts` line 238 / `services/api/src/roster/http.rs` line 812).
- **`link copied`** (pressing "Copy message + personal link" on `/dashboard/invitations/[id]/guests` in B.16) is a **local UI clipboard action only**. It announces `role="status"` ("Copied — not yet marked as sent") beside the guest's manual **Mark as sent** control and **never writes `guests.sent_at`**. Copying a message to preview it or paste it into notes therefore never falsely removes a guest from `Not sent` or inserts them into reminder audiences.
- **Other rules:** a fact is written once by its domain's writer with an outbox event named after it (C6); the stage a screen shows is derived from the facts and never stored, because the facts are independent (a guest can arrive without having answered); there is no `delivered` column while invitations are sent from the host's own WhatsApp. The earlier linear list (`invited → delivered → opened → answered → reminded → arrived → thanked`) is replaced by this table (CW-08). Evidence: `competitor-workflows.md` §5 and §7; our own chain in §8; model: `reference/07-canonical-flows.md` §3. Built in steps B.15, B.16 and C6.

## 9. The category contract (ADR-O22; crosswalk: `category-crosswalk.md`)

**E.3 (a), 2026-12-11.** The app and engine must agree on `FLAG_OCCASION_PROFILES` (default off). When on, the invitation starts on the profile's core storage form: Couple → `wedding`, Celebrant → `birthday`, Family arrival → `tasyakuran`, Organisation and Community → `corporate`. Both writers check this against the template row; the flag is not a request field. No new category is allowed. When off, the existing category table applies. Previously stored invitations keep their type and occasion. D-158 describes the five field paths in the existing config, not a change to the API. `tests/e3-profile-creation.test.ts`, the engine's `creation_vectors` test and the profile run of `scripts/verify-creation-api.ts` cover this distinction.
**Two states, nothing between.** A category is **active** or **excluded**. Excluded: `aqiqah-khitanan`, `tahlilan`, `holiday-gathering`, `syukuran`. The launch list of 23 active categories, the discrepancy between older documents, and the full competitor taxonomy crosswalk are in `decisions.md` §7 and `category-crosswalk.md`.
- **Taxonomy separation (`D-100`, `D-101`, `CW-26`, `AR-49`):** An **occasion category** (23 active / 4 excluded) is strictly distinct from (a) **catalog aliases** (`aliases[]` added in `B.1` so synonyms like `summit`, `webinar`, `retreat`, `lamaran`, plus `app/marketing-registry.ts`'s duplicate `wedding-anniversaries`/`anniversary-parties` and 6 unmapped occasion synonyms, map cleanly to one canonical active category while adding the missing active `corporate` entry), (b) **product features** (`RSVP`, `QR check-in`, `Save the Date`, `Seating`, `Ticketing` — ADR-O15), (c) **event format / delivery mode** (`Single` vs `Multi-Session` via `events[]`; optional additive `events[].deliveryMode: 'in_person' | 'virtual' | 'hybrid'` in `E.1`–`E.3` reusing `streaming.url`), and (d) **audience verticals** (`app/marketing-registry.ts`'s 16 unmapped industry pages, attached or retired in `E.6`; `holiday-parties` governed by `B.2` and decided as ADR-O32, which closed `Q-O16(a)`).

| Surface | Active category | Excluded category | Today → the step that closes it |
|---|---|---|---|
| Catalog list, counts, group pages, menus, home | listed | absent | holds (`lib/catalog/discovery.ts`; the sweep found 0 in lists, `leak-register.md` §2) |
| Template page `/templates/<slug>`; event-type page | 200 | not found, as for an unknown address; in no route's static parameters | holds since B.12 (`activeTemplateBySlug`; the registry builds no page for an excluded event type) |
| The workspace's theme list `/dashboard/templates` | offered | not offered. A theme a host's invitation already uses stays under "Your themes", whatever its category | holds since B.12 (`workspaceThemeList`) |
| Sitemap and `robots.txt` | listed, when the page's claims are available (B-022) | absent, also as a `Disallow` line | holds since B.5 (tree `3a882bf`): both are computed in `app/public-pages.ts` from the registries the pages are built from, so an excluded occasion, an alias and an excluded template cannot be listed (`tests/b5-robots-sitemap.test.ts`) |
| The wizard `/create/<slug>` and its actions | opens | not found; no trial state is written | holds since B.11 (tree `a8993c1`); the wizard's preview and save pages answer the same way |
| `/dashboard/templates`, `/dashboard/templates/use?slug=<slug>`, the `useTemplate` action | creates a draft | refused with `error=category`; no row is written | holds since B.11 |
| The template lookup used for creation | returns the template | returns nothing, **before** `getTemplateRowBySlug` would upsert a row | holds since B.11 (`creatableTemplateBySlug`) |
| The shared creation rule (`creationDecision`; the engine's `creation_decision`) behind the one entry `createDraftInvitation`, and both writers (`createDraftNext`; `POST /v1/invitations`) | `{ kind: 'write' }` | `{ kind: 'creation', issues: [{ path: 'templateCategory', reason: 'category-excluded' }] }` | holds since B.11: the shared vectors pin the refusal, in both suites; the one entry refuses before a writer is chosen |
| The occasion id a creation stores (`invitations.occasion_id`, step E.2) | the template's category, by the shared rule (`creationOccasionId`; the engine's `creation_occasion_id`), written once in the statement that creates the row; nothing for a creation without a template | nothing is stored, because nothing is created. A stored invitation of an excluded category keeps an empty value, as every row from before the step does, and is found by its template's category as before | holds since E.2 (tree `5c544af`): 32 shared cases in both suites; `scripts/verify-creation-api.ts` through both writers; `tests/e2-occasion-id-column.test.ts` |
| A creation without a template | allowed for `wedding`, `birthday`, `tasyakuran`, `corporate` | `aqiqah` and `khitanan` are refused the same way | holds since B.11 (D-091) |
| A creation from a template row seeded before the catalog, whose category is a form name and not a catalog id | allowed for a row on `wedding`, `birthday`, `tasyakuran`, `corporate` | a row on `aqiqah` or `khitanan` is refused like the form itself | holds since B.11 (the engineer's reading of `decisions.md` §7 point 3; the owner can reverse it in one line) |
| The editor's theme tab | offered | not offered; a stored invitation of an excluded category keeps its own theme and is offered no other excluded one | holds since B.3 (tree `ef378a1`): `themeSwitchOptions` lists through the discovery rule, and the wizard's theme list reads it. **Since ADR-O37 (2026-12-10, tree `71ca218`): the editor hands the switch the invitation's own occasion, and an active occasion is offered its own themes only; the themes of other occasions are in the theme list (`tests/adr-o37-theme-switch-own-occasion.test.ts`)** |
| A theme switch as the writers judge it (`themeChangeIssues`; the engine's `theme_change_issues`) | written inside the entitled tier | refused in every tier, before the tier is judged: `403 THEME_NOT_ENTITLED` with `{ path: 'theme.templateId', reason: 'excluded-template' }`. Only a change is judged: the invitation that already stores such a theme saves as before and may switch to an active one | holds since B.3: 7 shared vectors and the list `excludedTemplates` pin it in both suites; the route answers it through each writer (`verify-content-api`) |
| A stored invitation of an excluded category | — | opens, saves content, keeps its theme; its published guest link answers for its active period (§11); nothing copies it into a new invitation | holds; proven on staging by F.14 |
| The template seed | seeded | still seeded today (64 rows): a row is not an offer. Whether the 11 rows leave the production seed is decided with the replacement of the mocks (§10) | unchanged by B.11 |

Rules:
1. **One list decides.** `EXCLUDED_CATEGORIES` in `lib/catalog/discovery.ts` (named `HIDDEN_CATEGORIES` until B.11; a deprecated alias of the old name stays for the frozen research archive only). Since step B.1 (tree `a716498`) that list is computed from the occasion registry, `lib/occasions/registry.ts`, where each occasion holds `status: 'active' | 'excluded'`; so are the category ids and labels, the category-to-form pairs, the five groups with their menus and the event-type page table, each under the name its readers already used. No surface keeps a list of its own, and changing the launch list is one entry of the registry.
6. **An alias is not a category.** Another name for an occasion (`aliases[]` in the registry: `summit`, `webinar`, `retreat`, `lamaran`, and the six event-type titles that only repeated an occasion) resolves to one active occasion through `activeOccasionFor`, builds no page, and never widens the list. Its address under `/event-types` answers a permanent redirect to the one page of its occasion (`next.config.ts`, generated from the registry). An excluded category has no alias, so no synonym leads to one.
2. **The rule keys on the category.** The internal event type is a form profile shared across categories: `tasyakuran` serves five active ones, so a rule on it would refuse them (D-091).
3. **Refuse at the boundary, and earlier where a row could be written.** The shared rule is the guarantee, because both writers run it from the same vectors. Entry points refuse first, so that no template row, trial cookie or draft ever exists for an excluded category.
4. **The mapping stays.** `categoryEventTypes` keeps its four excluded pairs, because a stored invitation still needs its form. The decision changes, not the table.
5. **RSVP is a feature, not a category** (ADR-O15, ADR-O22). `/rsvp` and the reply modules are outside this contract.

**Acceptance (step B.11, both suites):** for each of the four ids a creation request through each writer is refused with `category-excluded` and writes no `invitations` row and no `templates` row; the two template-less cases are refused; one request per active group still creates; a stored invitation of an excluded category opens and saves. **Met on tree `a8993c1`** (FIXTURE; `scripts/verify-creation-api.ts` in job `rust`, 56 of 56 checks; `verification-register.md` §2, fourteenth session).

## 10. The template contract for the owner's final designs (ADR-O16, ADR-O23)
The current invitations, template designs and invitation-site examples are mocks. The owner replaces them and removes them; this section says what each mock holds up, and what a final template plugs into.

### 10.1 The mocks, what depends on each, and how it is replaced
| Mock | Where | What depends on it | Replaced by |
|---|---|---|---|
| 64 catalog templates (53 in active categories, 11 in excluded ones): names, palettes, motifs, tiers | the registry `lib/invitation/templates.ts`; derived manifests `lib/invitation/catalog-manifest.ts`; the art register `lib/invitation/theme-art.ts` | the catalog and its counts; the seed (`scripts/seed-templates.ts`, run by job `database` and by the production build); `pnpm harness catalog` (64 manifests, every art file's digest); the catalog ids in `contracts/vectors/creation-rules.json`; 15 of the 110 unit-test files and 4 scripts name a slug or the registry; fixture mode | adding final entries beside them, moving fixtures onto those, then deleting mock entries in the commit that also changes the counted 64 |
| Theme art: 177 files, 6.8 MB | `public/theme-art/` | the art register (`pnpm harness catalog` hashes each file) | each file leaves with its register entry |
| Four design families and the legacy layout | `components/invitation/families/`, `public-renderer.tsx`, `lib/invitation/families.ts`, `lib/invitation/family-manifest.ts`; briefs in `templates/_briefs/` | the rendered tests (they iterate every family), the byte budgets per family, `defaultFamilyFor`, the review pages `/i/review-…` | registering the final family beside them and moving `startsNewFor`; a retired id renders the legacy layout, so a stored invitation survives |
| Three harness sample packages | `templates/_harness-samples/` | the harness's own tests | nothing: they are the harness's fixtures, not product designs |
| Sample people and invitations | `lib/dev/fixture-seed.ts` (the preview: 6 users, 8 invitations, their guests and orders; since B.12 one of them, `syukuran-keluarga-hartono`, is a published record of an excluded category, inserted as a row, so that the guest link of ADR-O24 can be seen answering), `scripts/seed-local-demo.ts`, `scripts/seed-family-review.ts`, `lib/db/seed.ts` | the preview, the fixture flows (`tools/research/fixture-flows.json` names two invitations, one guest and the template `sage-garden`), the product gates, job `database` | keep the records and change the template they point to. They are fictional by rule and never reach production |
| Invitation-site examples | the showcase pieces `components/worlds/` (47 files), the 3D pieces `components/three/` (12 files), the sample content of a template page (`app/templates/[slug]/preview-client.tsx`), the home page's live card, images in `public/site/` (31 files, 1.6 MB) | the five group pages and the home page only; the leak sweep reads their text | the owner's design work, freely; rule B.2 fails the build when a piece shows an excluded category |

**The order that breaks nothing (D-092):** (1) the final template or family is added beside the mocks and passes `pnpm harness`; (2) fixtures, seeds and the fixture-flow plan are pointed at it; (3) `pnpm typecheck && pnpm test` and jobs `app`, `database` and `product-gates` pass; (4) only then a mock entry, its art and its register line are deleted, in one commit with the count it changes. Removing mocks is the owner's.

### 10.2 The manifest a final template ships
One package per template under `templates/<id>/` with `template.manifest.json`, validated by `tools/template-harness/schema.ts` (`pnpm harness check <dir>`; also `new`, `preview`, `snapshot`, `bench`, `prove`, `report`). Fields as the schema and the three sample packages have them:

| Field | Holds |
|---|---|
| `schemaVersion`, `id`, `name`, `version` | identity. `id` is the slug and never changes once an invitation uses it |
| `niche`, `tier` | the category it belongs to, which must be active (§9), and its price tier |
| `locales`, `defaultLocale`, `strings` | the languages it ships and its own fixed words |
| `sections` | each `{ id, required, slots }`. A slot `{ key, kind, maxLength }` is one editable content field (§10.3) |
| `tokens`, `motion` | its palette and type tokens; its motion level, durations, easing and its reduced-motion behaviour |
| `assets` | every file with `path`, `kind`, `bytes`, `license`, `source`. An undeclared or unlicensed file fails the gate |
| `personalization`, `accessibility`, `og`, `externalScripts` | how a guest's name is placed; contrast and target-size declarations; the share image; third-party scripts, none by default |
| `originality` | the statement that nothing was copied from a competitor |

Two manifests exist in code and are derived, never edited by hand: one per catalog template (`lib/invitation/catalog-manifest.ts`, checked by `pnpm harness catalog`) and one per layout (`lib/invitation/family-manifest.ts`, checked by `pnpm harness families`: sections and order rules, event types, photo slots, logo frame, motion tier, the shared cover gate and audio, palettes, an 80 KiB design budget, provenance).

**Session 70 (ADR-O48).** A visual `assetBank.scope` must match the enclosing `id`, `version` and active `niche`. Each master has one scoped offer and one corresponding licensed file declaration; paid masters are deferred. `pnpm harness moods <register.json> <package dirs...>` checks a complete active snapshot against reserved IDs and actual bytes. See [the package schema and authoring proof](../systems/template-catalog.md#scoped-mood-libraries-adr-o48). `/theme-studio` and its reduced-file GET are development-only, with the GET explicitly accounted for by B.10. Neither endpoint reads an invitation or accepts a file path. The customer runtime still renders from the registry and families. Live enrollment, durable customer choices, payment and guest fulfillment are not enabled.

**Session 71 (ADR-O49).** A scoped manifest now places every slot once in `assetBank.scene` and its register reserves a unique short `publicCode` even after withdrawal. The [integration instructions](../systems/template-catalog.md#dynamic-owner-packages-adr-o49) cover layer order, optional placement and motion overrides, Lottie derivatives, public inputs, and locked versions. Display codes are not payment or publication rights. Neither the public projection nor a revision file carries a template ID, private master key, media fingerprint or internal slot name. The development media route resolves exact public codes; `checkReviewChoices` validates a synthetic selection only. Both are explicitly inventoried under B.10. They cannot publish, write a draft or fetch customer data. The production studio stays unavailable.

**Package inputs (AR-118–119, AR-122–123).** A prior register must be an independent, nonempty file. Use unique JSON keys within each object in both register files, the standalone review bank and the full manifest. Both preflights must decode PNG and WebP masters, reduced WebP previews and the full declared frame count of each WebM. PNG masters must also pass each chunk checksum (AR-127). A hash and dimensions alone cannot verify a usable file. The static checks do not grant rights or replace review on a real device.

**Session 72 (AR-114–115).** Compare each new register to the last reviewed one with `pnpm harness moods <candidate.json> --previous <reviewed.json> <package dirs...>`. A snapshot alone cannot prove continuity. Declare a separate `metadata.previewSha256` for every scene choice, including both tiers of motion. The server checks the reduced file before delivery. Neither register nor digest goes to the client. See [the package checks](../systems/template-catalog.md#dynamic-owner-packages-adr-o49) for file layout and limits. This does not change stored selections or payment rights.

The customer editor uses a display name for a theme switch, not the catalog number. The server binds it to the registered palette before validation and both existing writers. Preserved designs and old numeric requests keep their prior storage semantics. See [the web boundary](../systems/template-catalog.md#existing-catalog-and-host-editor-boundary). This does not remove internal IDs from the database, backend contract or operator-only inventory.

### 10.3 Editable content fields
- A host edits **content** only: the sections of `detailConfigSchema` (`lib/invitation/detail-config.ts`). What a layout draws of them is `RENDER_CAPABILITIES` in `lib/invitation/content-contract.ts` (`CONTENT_SCHEMA_VERSION = 2`); `storedOnlyNotice` tells a host when a field is stored but the current layout does not draw it. *(Verified gaps: `AR-44` — `corporateProfile.agenda[]` and `corporateProfile.speakers[]` are already in `detailConfigSchema` [`detail-config.ts` lines 324–331] and rendered by `lib/invitation/programme.ts` [`content-contract.ts` lines 61–65], but `editor.tsx` line 267 renders no UI inputs for them, closed in `E.3`; `AR-48` — `editor.tsx` line 109 hides `greetings` [the sole tab hosting `postEvent` / `/memories` at line 278] for all 15 corporate-mapped active categories, decoupled in `E.3`; `rsvp.maxGuestsPerRsvp` in `editor.tsx` line 280 is currently declared `storedOnly` in `content-contract.ts` line 84 and stays labelled as such until wired alongside capacity in `E.4`.)*
- A final template declares what it draws as slots: `key` is a path in the content schema, `kind` its type, `maxLength` its bound. The editor offers a field when the invitation's form has it; the slots say which of those fields the design shows.
- A template cannot add a field that the content schema lacks (rule 5 of §5). A new field is a schema change, with vectors and both writers.
- A religious quotation is never invented or substituted: verified religious text is chosen from an approved corpus or omitted, and no corpus ships today (ADR-O17). **Re-verified directly in `editor.tsx` lines 287–289 (2026-12-06, correcting an earlier inaccurate note):** the `quote` tab renders a toggle, a host-authored free-text `<Area label="Quote">` (`quote.text`, for the host's own secular/personal quote), and an optional `<Select label="Teks keagamaan verified (optional)">` (`quote.corpusId`, showing `'No text has been approved'` while the corpus is empty).

### 10.4 The preview contract
| Preview | Address | For whom | Data | Rules |
|---|---|---|---|---|
| Catalog sample | `/templates/<slug>` | anyone | the template with fixed sample content | fictional people only; its reply and guest-book controls are demonstrations that send nothing; not offered for an excluded category (B.12) |
| Wizard preview | `/create/preview` | a visitor before sign-in (`CREATION_WIZARD`) | the exact configuration that would be saved | writes no row |
| Owner's preview | `/preview/<id>` | the invitation's owner or a member | the stored configuration, draft or published, with every gift detail | ownership is checked before anything loads; never indexed |
| Review pages | `/i/review-…` | builders, on the local stack | the review fixtures | the harness measures them; never deployed data |

One renderer serves all four (`components/invitation/public-renderer.tsx`). A preview is never a second implementation, so what a host approves is what a guest receives. A final template renders in every one of them from the same configuration, with no template-specific branch in a route.

### 10.5 The locked design boundary
| Locked: the template owns it | Editable: the host owns it |
|---|---|
| `theme.familyId`, `theme.sectionOrder`, `theme.fontPairing`, `theme.paletteId` (`LOCKED_DESIGN_PATHS` in `lib/invitation/design-lock.ts`); the template's art, which belongs to the template and is never copied into an invitation (ADR-O01) | every content section; photos in the declared slots; which optional modules are on; the guest-facing language |
| kept on a restore: those four paths and `theme.templateId` (`RESTORE_KEEPS`), so an old version brings back words and photos, never an old design | — |

A host changes design in one way only: by choosing another template. Inside the paid tier that is free, changes `theme.templateId`, brings the target's own palette and keeps the content (D-054). Above the tier it is refused with `403 THEME_NOT_ENTITLED`. A template of an excluded category is not offered and, since step B.3, refused by both writers in every tier with the same code and the reason `excluded-template` (§9). A save that changes a locked path is refused with `422 DESIGN_LOCKED`: by the editor's route, and since step B.6 by the shared write path for every caller and by each writer under the invitation's row lock.

**The rule the writers share (step B.6; `designLockIssues` in `lib/invitation/design-lock.ts`, `design_lock_issues` in `services/api/src/content/rules.rs`; vectors in `contracts/vectors/content-rules.json`):**
1. Every locked path is compared between the stored config and the whole config the write stores, on every save, whatever sections the save sent. Setting, changing and clearing a locked field are all refused; the refusal names each path with the reason `design-locked`, in the order of `LOCKED_DESIGN_PATHS`.
2. One exception: a write whose `theme.templateId` differs from the stored one may bring that catalog template's own palette, and no other.
3. A stored value is read as the content contract reads it: a value that is not text is unset, and so is a design family the contract no longer knows. A save is therefore never refused for a design value the host did not touch.
4. Order inside a writer: a stale base (`409`), then the lock (`422`), then the schedule (`422 INVALID_SCHEDULE`, since 2026-12-10, AR-68: an event whose end is not after its start, judged on the events the save sent and by the instants the two times name, to the millisecond; `lib/invitation/schedule-rules.ts` and `schedule_issues` in the engine, on the shared vectors; the engine answers `422 content.schedule_invalid` with `issues`), then references (`400 INVALID_MEDIA`), then the theme entitlement (`403`). The facade (`saveInvitationContent`) judges the same lock before it chooses a writer. The engine answers `422 content.design_locked` with `issues`.
5. A creation is not judged by the lock: it stores the template's design for the first time. A version restore keeps the stored design (`RESTORE_KEEPS`), so the lock passes it.

## 11. The active period (ADR-O24; read in code on 2026-12-05)
| Question | Answer | Where |
|---|---|---|
| What starts it | the first publication. `published_at` is written once and `expires_at = published_at + 12 calendar months` is written once | one function since step B.13: `activePeriodFor` in `lib/invitation/active-period.ts`, called by `lib/invitation/publish.ts` and `lib/payment/settlement-decision.ts`; the engine: `active_period_for` in `services/api/src/payment/decision.rs`, called by `decide_activation` and written by `payment/http.rs` |
| Month arithmetic | whole calendar months, clamped to the last day of a shorter month, the time of day kept; `ACTIVE_PERIOD_MONTHS = 12` on both sides | `addMonths` in `lib/invitation/active-period.ts` (`publish-rules.ts` re-exports it); `add_months` in `decision.rs` |
| What extends or pauses it | nothing. Unpublishing leaves both dates; publishing again keeps them; a second paid order keeps them. So "up to 12 months": time spent unpublished counts | `lib/invitation/publish.ts` |
| During the period | the invitation link and each personal link answer 200 with the reply form and the guest book | `lib/invitation/public.ts` |
| The boundary | active while `now ≤ expires_at`, read-only from the first instant after. No job flips a status: the state is derived at each read, and no code writes an invitation's status to `EXPIRED` | one function since step B.13: `activePeriodOver` in `lib/invitation/active-period.ts`, called by the six readers: `public.ts`, `invite-share.ts`, `post-event.ts`, `print-card.ts`, `roster-rules.ts` (all under `lib/invitation/`) and `app/i/[slug]/actions.ts`. The engine: `active_period_over` in `services/api/src/payment/decision.rs`, called by `check_open` in `guest_link.rs` (a reply and a wish) and by `register` in `roster/http.rs` (a registration link) |
| What a guest sees after it | the same address still answers 200 and the invitation stays readable; the reply form and the guest book give way to a read-only notice; a reply or a wish is refused; the share action is off; a registration link is refused; a guest's pass no longer opens an active invitation. Guest data is kept | `ReadOnlyNotice` in `components/invitation/guest-blocks.tsx`; the readers above |
| What a host sees after it | the invitation list shows the last active day and the cards page says the period has ended. Nothing else changes: the host can still open, edit and save, and no screen says that guests now see a read-only page | `app/(customer)/dashboard/invitations/page.tsx`, `…/cards/page.tsx` |
| How long the read-only page lasts | indefinitely by default. A purge after expiry runs only when `INVITATION_RETENTION_DAYS_AFTER_EXPIRY` is set, then from `expires_at + N days` | `lib/invitation/retention.ts`; the engine's purge job |
| Renewal | does not exist: no rule, price or code. Locked decision 5 names it as a later offer *(s10 REA benchmark: Katsudoto prices `Unlimited active period` at Rp100k; Wevitation caps free tier at 14 days and Sitemu at 3 months)* | Q-O22 |

**The engine, read by step B.13 (2026-12-07).** Its guest writes compared `expires_at` with the same strict rule in two places: `check_open` (`services/api/src/guest_link.rs`), through which a reply and a wish pass, and `register` (`services/api/src/roster/http.rs`) for a registration link. Both now call `active_period_over`. Each side compares at its clock's resolution, milliseconds in TypeScript and finer in the engine, so inside the one millisecond of `expires_at` the two writers can differ by less than a millisecond; the vectors use millisecond instants and both sides agree on every one. The purge after expiry (`lib/invitation/retention.ts`, the engine's `retention.rs`) is another rule, `expires_at + N days`, and is not part of this one.

**Acceptance cases.** Step B.13 (done 2026-12-07 on tree `e399ad2`; `verification-register.md` §2) pins cases 1 to 5. The rule of cases 1, 2, 4 and 5 is shared vectors in both suites (`contracts/vectors/active-period.json`: 7 boundary instants, 8 starts, 8 month sums; `tests/b13-active-period.test.ts` and `services/api/tests/active_period_vectors.rs`). The refusals of case 2 run through both writers one second past `expires_at` in the end-to-end steps of job `rust` (a reply, a wish, a registration): an end-to-end run cannot hold the clock at one millisecond, so the millisecond is pinned on the one function both writers call. Case 3 is pinned on the rendered guest page of every layout and was read over HTTP on a fixture invitation. F.14 repeats 1, 3 and 6 on staging.
1. **A valid issued link.** Published at `T`: at `T + 1 day` the invitation link and a personal link answer 200, and a reply through each writer is accepted.
2. **The boundary.** At exactly `expires_at` every reader says active and a reply is accepted; at `expires_at + 1 ms` every reader says read-only, and a reply, a wish and a registration are refused through each writer.
3. **The expired state.** The address answers 200 with the read-only notice and no form; the share action is off; the host's list shows the date; no row is purged unless the retention setting is on.
4. **No extension.** After an unpublish and a new publication, and after a second paid order, `published_at` and `expires_at` are unchanged.
5. **Month ends.** Published on 31 August → the last active day is 31 August of the next year; published on 29 February → 28 February; the time of day is kept.
6. **An excluded category.** A stored published invitation of an excluded category behaves exactly as in cases 1 to 3.

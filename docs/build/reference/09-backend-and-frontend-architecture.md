<!-- SUMMARY (first 7 lines — greppable) -->
# 09-backend-and-frontend-architecture.md — Rust engine, Next.js frontend: who owns what, the engine-first cutover, and how the system scales
> WHAT: The architecture Invitesion is built on: Next.js presents, the Rust engine decides and writes, PostgreSQL stores. Which domain is written where today and after the cutover, the order and gates of the cutover, the engine's contract, the scaling levers with their triggers, deployment, operations and rollback.
> STATUS: v2, 2026-12-05. The owner confirmed Rust as the foundation of the backend and asked for a system built to scale (ADR-O19). §4 is the engine-first plan (D-081, PROPOSED until the owner answers Q-O17). Every engine statement is CODE and earlier sandbox evidence: the engine is deployed nowhere and its suite was not run in this session (BA-010). The measured history behind the decisions is `invitation-research/09-masterplan/_archive/v1-2026-12-04/09-backend-and-frontend-architecture.md` §1–§4 and `invitation-research/08-backend-rust-plan/README.md`.
> OWNER: Architect role
> DEPS: invitation-research/08-backend-rust-plan/README.md, backend-audit-2026-12-04.md, ../../../services/api/README.md, ../../../services/api/openapi.json, ../../../lib/backend.ts, ../../../contracts/vectors/, 04-current-state.md, 06-backlog.md, 07-canonical-flows.md, 08-template-system-and-harness.md, 10-data-privacy-security-payments.md, ../decisions.md
> GREP: architecture, rust, engine, axum, sqlx, next.js, writer, domain, cutover, engine first, outbox, jobs, scale, pooler, deployment, rollback, fixture, ADR-A2, ADR-A3, ADR-F1, ADR-O19
> UPDATED: 2026-12-05
> CARRIED 2026-12-05 from `invitation-research/09-masterplan/09-backend-and-frontend-architecture.md`, which is frozen. **This copy is the maintained one.** A path that starts with `invitation-research/` points into the research archive; the owner may remove that folder, and such a path is then history, not a dependency.

## 1. The decision in one paragraph
**Next.js presents. The Rust engine decides and writes. PostgreSQL stores. drizzle-kit is the only tool that changes the schema.** Rust is the authoritative backend for every domain rule and every write, one data domain at a time (ADR-A2, confirmed by the owner as ADR-O19). Next.js stays the frontend for all HTML, sessions, metadata and share images (ADR-F1). The browser never talks to the engine: it writes through same-origin Next.js routes, and the engine stays private (ADR-A3). The reason for Rust is not page speed: about 85–90 % of a guest page's server cost is React rendering, which no backend language removes. The reasons are one authoritative writer per domain behind typed contracts, predictable resource use under bursts, and the non-page workloads (check-in with offline sync, jobs, provider webhooks, reconciliation).

## 2. The system on one page
```
 guest or host browser
        │  HTML, forms, same-origin fetch only
        ▼
 ┌──────────────────────────────┐     reads (render path)      ┌──────────────┐
 │ Next.js                      │ ───────────────────────────▶ │              │
 │ pages, sessions (Clerk),     │                              │  PostgreSQL  │
 │ metadata, share images,      │   signed service calls       │  (Drizzle    │
 │ same-origin write routes     │ ───────────▶ ┌────────────┐  │  migrations) │
 └──────────────────────────────┘              │ Rust engine│─▶│              │
                                               │ /v1 (22)   │  └──────▲───────┘
  payment provider ── webhook ──▶ Next.js ───▶ │ rules,     │         │
  (Mayar)       ◀── verify, create, close ──── │ writes     │   ┌─────┴──────┐
                                               └────────────┘   │ jobs runner│─▶ object storage
                                                                │ (Rust)     │   (variants, purge)
                                                                └────────────┘   receipts
```
- **Private engine.** Every call from Next.js carries a service signature (two secrets accepted during rotation). The engine sends no cross-origin headers.
- **One database.** Both sides use the same PostgreSQL; the engine runs no schema change.
- **Jobs.** A PostgreSQL table read with `for update skip locked`; handlers are idempotent and run at least once. No Redis.

## 3. Who owns what
**Rule: one writer per fact.** A fact (a column group) has exactly one implementation that writes it in production. A screen, a route or a job that needs a change asks that writer.

| Domain | Facts | Writer today | Writer after the cutover | Parity evidence |
|---|---|---|---|---|
| Views | open events, a guest's opened time and count | TypeScript (`BACKEND_VIEWS=next`) | **Engine** | `view-dedupe.json` |
| Replies | reply status, party size, answers, a reply per event | TypeScript | **Engine** | `rsvp-rules.json`, `rsvp-decisions.json`, `guest-write-hashes.json` |
| Wishes | wishes, moderation, replies | TypeScript | **Engine** | `wish-decisions.json` |
| Roster | guests, groups, invited events, sent and arrived times, imports, registrations, the guest pass check-in | TypeScript | **Engine** | `roster-rules.json`, `guest-pass.json`, `member-roles.json` |
| Content and creation | the invitation's configuration, its versions, the new draft | TypeScript facade | **Engine**, after the design lock is in the shared path (LK-20) | `content-rules.json`, `creation-rules.json` |
| Settlement | payment events, orders, payments, activation, the outbox row | TypeScript | **Engine**, with the Mayar adapter (Phase D) | `payment-settlement.json` (31 cases) |
| Jobs | image variants, purge, receipts | **Engine only** (Next.js enqueues) | Engine | `image-variants.json`, `invitation-purge.json` |
| Guest state | the facts of `07-canonical-flows.md` §3 and their events | spread over the writers above | **Engine**: each writer appends its event | to add with D-082 |
| Identity and sessions | users, roles | Next.js with Clerk | **Next.js stays**; the engine verifies the forwarded owner token and reads roles | — |
| Publishing, uploads and media delivery, coupons, team grants, workspaces, the administrator's actions | their tables | Next.js | Next.js at launch; each moves only with its own decision | — |

The vectors are in `../../../contracts/vectors/`: language-neutral cases that both test suites run. A rule needed on both sides (which events a guest may see, children's photos, the design lock) gets vectors before it gets a second implementation.

## 4. Engine first: the cutover (D-081, PROPOSED)
**Why now.** Before launch there are no customers and no stored production data. Moving a domain to the engine is then a configuration change proven on staging. After launch the same move is a live migration with real guests in the middle of replying. Launching on the TypeScript writers, as the 2026-12-04 plan proposed, would have put the hardest step after the point where it is cheapest. The owner's ADR-O19 settles the direction; Q-O17 asks for confirmation of the order below.

**Order** (lowest risk first; each step starts when the one before has met its gate):
| Step | What moves | Needs first |
|---|---|---|
| C0 | The engine and the jobs runner are deployed privately beside the database; health and readiness answer; the service signature and telemetry work; the runner is scheduled | Phase A green; the Rust toolchain; where it runs (Q-O15, Q-O17) |
| C1 | Views | C0 |
| C2 | Replies and wishes | C1 |
| C3 | Roster, with the desk check-in | C2 |
| C4 | Content and creation | LK-20 closed in Phase B: the design lock in the shared path with vectors |
| C5 | Settlement | Phase D's Mayar adapter, written once, in the engine |

**Gate for every step (C1 to C5):**
1. The domain's vectors pass in both suites on the tree being deployed.
2. On staging, `BACKEND_<DOMAIN>=rust`; the acceptance flows of Phase F that touch the domain pass on the engine's writer; a synthetic burst stays inside the objective of §8.
3. The flag's default becomes `rust`.
4. **Production refuses `next` for that domain.** From here production has one writer.

**What happens to the TypeScript writers.** They leave production at step 4. They are not deleted from the repository at once, for one reason: the owner's preview (fixture mode, with an in-memory database and no engine) uses them, and the owner's separate frontend and theme work depends on that preview. They become the preview's stand-in, cannot be selected in a production build, and stay bound to the shared vectors. Whether to keep that stand-in or to run the engine inside the preview is part of Q-O17. Either way, "a rule on one side only" (LK-32) ends at step 4, because only one side can run in production.

**Rollback.** Until step 4 of a domain: set its flag back to `next` (seconds; the columns are shared and the migrations additive). After step 4: redeploy the previous release. No step changes the schema.

## 5. The engine's contract
| Concern | Rule |
|---|---|
| Interface | JSON over HTTPS under `/v1`, resources by domain; the OpenAPI document is generated from the Rust types and committed (`../../../services/api/openapi.json`); a drift between it and the generated TypeScript client fails the release check |
| Errors | problem documents with a stable `code` of the form `domain.reason`, a request id, no internals |
| Retries | every unsafe request that can be retried carries an idempotency key; the stored response is replayed for 24 hours |
| Authentication | owner calls: the forwarded session token, verified against the issuer's keys (issuer, expiry, allowed origin, subject mapped to the local user, roles from the database). Guest calls: the guest link is the credential, checked by the same rules as the page |
| Authorization | checked in the engine on every request; every endpoint has a cross-tenant refusal test |
| Limits | per link and per address on guest writes, in shared buckets, behind a trusted-proxy address rule |
| Time | storage in UTC; the event's own zone is a display concern of Next.js |
| Outbox | a state change that others must hear about writes its event or job row in the same transaction (activation writes the receipt job; guest facts write their event) |
| Migrations | drizzle-kit only; changes are expand, migrate, contract, and stay compatible across one release |
| Stack | axum, tokio, sqlx with compile-time-checked queries and committed offline metadata, OpenTelemetry tracing, an S3-compatible object store client; exact versions in `Cargo.lock` |

## 6. Built to scale (ADR-O19)
No traffic figure exists for this product and none is invented (ADR-O06). The plan therefore names, for each part, what limits it, the lever that raises the limit, and the signal that says the lever is needed.

| Part | What limits it | Lever | Signal to act |
|---|---|---|---|
| Guest page render (Next.js) | CPU: 22.2 ms per view in the lab, so one core renders roughly 45 views a second | stateless instances scale out; a smaller inline payload and fewer client boundaries cut the cost per view | p75 server time per view, or CPU saturation during an event's send-out burst |
| Guest writes (engine) | the database, not the engine: the spike's Rust route was bound by PostgreSQL | the engine is stateless and small (megabytes of memory); add instances | p95 at the API above the objective in §8 |
| Database connections | a pool of 10 per process today | a transaction pooler in front of PostgreSQL before any instance count is raised; the engine already runs without a statement cache for that mode | connection waits; pool exhaustion errors |
| Database load | reads on the guest path, write bursts on replies | indexes that exist (view dedupe, visible wishes) and those B-017 still lists; one loader call per page (done) | slow-query log on the guest path |
| Jobs | one runner | more runners: `skip locked` lets them share the table safely | queue age; jobs at their last attempt |
| Media | original uploads up to 5 MB | variants from the runner, served by `srcset`; object storage behind a content delivery network | transfer per page above the harness budget |
| Rate limits | abuse or an honest burst from one address | buckets per link and per address exist; tune per profile | limit hits by kind |
| Provider calls | Mayar allows 50 requests a minute per key | back-off, the reconciliation, one request per order | 429 answers |

**What makes this design scale without rework:** both tiers are stateless; state lives in PostgreSQL and object storage; every write is idempotent, so a retry or a second instance cannot double-write; the outbox turns side effects into jobs that can be processed by any number of workers; and each domain has one writer, so a rule changes in one place.

**What is deliberately not built before a signal exists:** a cache of rendered pages (measured, not worth it, D-039), a message broker, read replicas, a second region.

## 7. Frontend (ADR-F1)
Next.js keeps everything the visitor sees: marketing and catalog, guest pages with their per-guest parts, the editor and dashboards, Clerk sessions, metadata and share images. It validates for presentation only and, after the cutover, writes no migrated domain. The guest page keeps its single direct read of the database until an engine read endpoint is measured to fit the budget.

The owner builds the frontend design and the final themes separately (ADR-O16). The contracts that work may rely on are listed in `08-template-system-and-harness.md` §6; they do not change with the cutover, because the cutover replaces writers behind the same routes.

## 8. Deployment and operations
- **Where things run** is the owner's decision (Q-O15, Q-O17). The plan assumes Singapore beside the database (ADR-O06). The engine's router runs unchanged under a function adapter or as a container; the jobs runner is the same binary family, scheduled every minute or run as a worker.
- **Objective for guest writes:** p95 of 300 ms or less at the engine and errors at 0.5 % or less per day. Alerts exist before a domain's step 3.
- **Telemetry:** structured logs with request ids, traces and rate, error and duration metrics per endpoint; no guest personal data in logs.
- **Alerts at launch:** webhook answers of 400, 409 and 500; settlements that stay unconfirmed; jobs at their last attempt; reconciliation differences; readiness failures.
- **Secrets:** the service secrets, the database address, the storage keys and the provider key are set by the owner in the hosting environment; none enters the repository.

## 9. Rollback
Code reverts with the deploy. Schema changes are additive and stay. Each domain's writer has a flag until its step 4. Each new behaviour has a feature flag (`05-feature-matrix-and-gaps.md` §2). Payments fall back to manual confirmation (`QRIS_ACQUIRER=manual`). Nothing in this plan needs a one-way migration.

## 10. Measured history (summary)
| Measure (lab, one host, session 9) | Product page | Minimal Next.js route | Minimal Rust route |
|---|---|---|---|
| Server CPU per page | about 30 ms | about 4 ms | about 0.3 ms |
| Reply burst throughput | 261 requests a second | 359 | 1,439 (database-bound) |
| Server memory | about 0.7 GB | about 0.7 GB | 6 MB |

A minimal route is not the product page: the page needs the React template system wherever it runs, which is why the frontend stays (ADR-F1) and why the engine's case rests on writes, jobs and contracts. Since then the page went from 28.5 to 22.2 ms per view by removing the identity script from guest pages and sharing date formatters.

## 11. Open dependencies
| Dependency | Who |
|---|---|
| Confirm engine first and the order of §4; keep the preview stand-in or run the engine in the preview (Q-O17) | owner |
| Where the engine and the runner run; whether receipts are part of launch day (Q-O15) | owner |
| A staging environment with a real Clerk instance, a database and object storage (DA-01, DA-02) | owner |
| A Mayar sandbox account and keys (Q-O14) | owner |
| The Rust toolchain and the browser tools in the build sandbox (BA-010) | Phase A |

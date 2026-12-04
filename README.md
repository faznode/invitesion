<h1 align="center">invitesion.</h1>

<p align="center">
  <strong>Undangan digital untuk pernikahan dan setiap momen penting.</strong><br>
  Buat sendiri, bayar sekali, sebar tautan personal ke setiap tamu.
</p>

<p align="center">
  <a href="invitation-research/09-masterplan/00-README.md">Masterplan</a> ·
  <a href="invitation-research/09-masterplan/06-backlog.md">Build sequence (Phases A–F)</a> ·
  <a href="invitation-research/09-masterplan/14-leak-register.md">Leak register</a> ·
  <a href="invitation-research/README.md">Research</a> ·
  <a href="docs/INDEX.md">Product docs</a> ·
  <a href="AGENTS.md">Agent rules</a> ·
  <a href="archive/README.md">Archive</a>
</p>

<p align="center">
  <img src="docs/assets/readme/home-desktop.png" alt="Invitesion homepage: rose-magenta headline 'Undangan nikah yang berkesan? Bisa. Banget.' next to an invitation card preview" width="620">
  &nbsp;
  <img src="docs/assets/readme/guest-mobile.png" alt="Guest invitation page on a phone: 'The wedding of Budi & Sari', Minggu 20 Desember 2026, addressed to guest Budi Hartono" width="186">
</p>
<p align="center"><sub>Screenshots of an earlier build (<code>7a00a6d</code>, captured 2026-11-04 with the fictional seed fixture). The public site was redesigned in December 2026; the guest page shown is still served for existing invitations.</sub></p>

---

**Invitesion** adalah platform undangan digital Indonesia. Host memilih tema, mengisi detail acara, mengirim tautan personal ke setiap tamu lewat WhatsApp, lalu memantau RSVP dan ucapan dari satu dasbor. Satu kali bayar per undangan, aktif 12 bulan, isi bisa diedit kapan saja.

*In English:* Invitesion is an Indonesian digital-invitation platform. Hosts choose a template, fill in their event, share a personal link with every guest over WhatsApp, and follow RSVPs and wishes in one dashboard. One payment per invitation, active for 12 months; the content stays editable, the template's design is locked.

## Status (verified 2026-12-04 on `develop` = `18604d5`)

| | |
|---|---|
| Runs locally | Yes: `pnpm dev` serves the app on `http://localhost:3000`; four public routes checked |
| Typecheck | Passes |
| Unit tests | 946 tests, 942 pass, **4 fail**: two admin-console checks broken by the last merge. Fixing them is the first build step |
| Database | 32 migrations apply from empty with no schema drift; payment, checkout-key, coupon, view, theme-entitlement, host and retention checks pass on a disposable database; the workspace check fails to load |
| Payments | QRIS with manual confirmation and a Stripe adapter exist. **Mayar, the provider chosen for launch QRIS, is not built yet** |
| Deployed | Nothing in this repository records a production deployment. The Rust API is built and tested, and deployed nowhere |

What was run, what was not, and every open defect: [`invitation-research/_handoff/backend-audit-20261204.md`](invitation-research/_handoff/backend-audit-20261204.md).

**Start building here:** [`invitation-research/09-masterplan/00-README.md`](invitation-research/09-masterplan/00-README.md) (masterplan v2, 2026-12-05), then **Phase A** in the [build sequence](invitation-research/09-masterplan/06-backlog.md): step A.1 is done (the unit suite is green), A.2 and A.3 are next. Known leaks and the phase that closes each: [`14-leak-register.md`](invitation-research/09-masterplan/14-leak-register.md).

## What it does

| For | Capabilities in the code today |
|---|---|
| **Guests** | A personal link per guest that greets them by name · RSVP with party size, "maybe", the host's own questions and an answer per event · wishes with the host's reply · countdown and add-to-calendar · event times in the event's own zone · link-preview image · gifts and photos only on personal links · optional passcode · no login, pages not indexed, unknown links answer 404 |
| **Hosts** | A catalog of 64 templates · an editor for content (words, dates, images) with a private preview, version history and restore · theme switching within the paid tier · guest list with import, personal links, WhatsApp share links and CSV export · RSVP answers and follow-up lists · check-in · free drafting, pay to publish |
| **Operators** | A private admin console: orders (confirm, close), coupons, customers, invitations, templates, activity |

Several features ship behind server-side flags that are off by default (creation wizard, editor autosave, guest pass, team access, receipts, coupons, deletion and others). The flags are in `lib/flags.ts`; which ones are on at launch is an owner decision recorded in step L3.

Four catalog categories (`aqiqah-khitanan`, `tahlilan`, `holiday-gathering`, `syukuran`) are hidden from public discovery by owner decision; their templates, issued invitations and direct links keep working. RSVP is a feature with its own page (`/rsvp`), not an occasion.

## Stack and service boundaries

```mermaid
flowchart LR
  guest["Guest<br/>opens a WhatsApp link"] --> next
  host["Host<br/>signs in with Clerk"] --> next
  admin["Operator<br/>private admin entry"] --> next
  next["Next.js 16 application<br/>pages · server actions · route handlers<br/>default writer of every domain"] --> db[("PostgreSQL<br/>Drizzle · drizzle-kit migrations")]
  next -- "only when BACKEND_&lt;DOMAIN&gt;=rust<br/>signed server-to-server calls" --> api["Rust domain API<br/>services/api · not deployed"]
  api --> db
  jobs["Jobs runner (Rust)<br/>image variants · purge · receipts<br/>not scheduled"] --> db
  next --> media["Media<br/>local disk or S3-compatible"]
  next -- "pay to publish" --> pay["QRIS · manual confirmation today<br/>Mayar planned for launch"]
```

- **Application:** Next.js 16.4.5 (App Router, `proxy.ts`), React 19.3.1, TypeScript, Tailwind CSS 4 with Radix primitives. Pages, server actions and same-origin route handlers; the browser never calls the Rust API.
- **Data:** PostgreSQL through Drizzle ORM (postgres.js). drizzle-kit owns every migration (`lib/db/migrations/`, `0000`–`0031`).
- **Rust domain API** (`services/api/`: axum, sqlx, OpenAPI contract): a second writer for six domains (views, RSVP, wishes, the guest roster, content and creation, payment settlement) and the only jobs runner. Each domain's live writer is chosen by `BACKEND_<DOMAIN>=next|rust` in `lib/backend.ts`; every domain defaults to `next`, and there is no fallback from one writer to the other. Shared rules are pinned by vectors in `contracts/vectors/` that both languages run. Details: [`services/api/README.md`](services/api/README.md).
- **Auth:** Clerk for sessions; roles live in the local `users` table. Outside production, an owner-review fixture mode replaces Clerk with a fictional identity (`lib/dev/fixture-mode.ts`); it cannot be enabled in a production build or deployment.
- **Storage:** local disk in development, S3-compatible in production, through `lib/storage/`.
- **Tests:** `node:test` through `tsx`; database and API checks as scripts under `scripts/`.

## Requirements

- Node.js 24 (verified with 24.16.0)
- pnpm 10.34 (verified with 10.34.3; the repository does not pin a version yet, see the install note below)
- PostgreSQL 16 for anything beyond the fixture preview
- A Clerk instance for signed-in routes outside fixture mode
- Rust (stable) only for the `services/api/` checks and the jobs runner

## Run it

### Owner-review preview (no database, no Clerk; fictional data)

Inside the v0 sandbox the dev script writes a git-ignored `.env.development.local` that switches on fixture mode and an in-memory database, recreated on every start.

```bash
CI=true pnpm install --frozen-lockfile
pnpm dev                        # http://localhost:3000
```

Elsewhere, create `.env.development.local` yourself with the values printed in `scripts/dev/ensure-preview-env.mjs`. Choose an identity at `/preview-access`; the preview's admin console is at `/admin/studio-preview-console`.

**Install note.** On pnpm 10.34 the install exits 0 with a warning that some dependency build scripts were ignored. On pnpm 12 the same install links every package and then exits 1 with `ERR_PNPM_IGNORED_BUILDS`, because the repository pins no package manager and records no build-script policy. The app runs in both cases. Pinning the version and recording that policy is step L1.2.

### With a real database and Clerk

```bash
cp .env.example .env            # POSTGRES_URL and the Clerk keys are required; read the comments in the file
CI=true pnpm install --frozen-lockfile
pnpm db:migrate                 # applies lib/db/migrations
pnpm db:seed:templates          # syncs the 64-template catalog
pnpm dev
```

### A disposable PostgreSQL for checks

```bash
bash invitation-research/_tools/ops/local-stack.sh pg     # PostgreSQL 16 on 127.0.0.1:5433
```

Run database checks only against an empty database created for that run; they write and delete freely.

## Test, build, release checks

```bash
pnpm typecheck                  # TypeScript, no emit
pnpm test                       # unit tests
pnpm build                      # production build (needs POSTGRES_URL set; nothing may query at build time)
pnpm harness check templates/_harness-samples/basic-wedding-melati   # template gates

# database checks, against a disposable database
POSTGRES_URL=postgres://postgres@127.0.0.1:5433/<scratch> bash scripts/ci/database.sh

# the five release-check jobs (there are no workflow files, by owner decision)
bash scripts/ci/local.sh research|app|database|product-gates|rust|all
```

On a 4 GB machine stop the dev server before `pnpm build`, or build in a separate copy of the project as `scripts/ci/local.sh` does.

## Repository layout

| Path | What |
|---|---|
| `app/`, `components/`, `hooks/`, `lib/`, `proxy.ts` | The Next.js application |
| `lib/db/` | Schema, migrations, seeds |
| `lib/payment/` | Rails, settlement, receipts, coupons |
| `lib/invitation/` | Content, design lock, guests, RSVP, wishes, publishing |
| `lib/catalog/` | Template discovery: the one eligibility rule and the browsing groups |
| `services/api/` | Rust domain API and jobs runner |
| `contracts/vectors/` | Rules both languages must agree on |
| `tests/`, `scripts/` | Unit tests; database, API and release-check scripts |
| `tools/template-harness/`, `templates/` | Template contract checker, its samples and design briefs |
| `public/` | Static assets and template art |
| `docs/` | Product decisions, system docs, specs, worklogs ([`docs/INDEX.md`](docs/INDEX.md)) |
| `invitation-research/` | Research, the masterplan, handoff records |
| `supervisor/` | The owner's supervisor prompt, progress tracker and audit map |
| `AGENTS.md`, `AGENT_WORKFLOW.md`, `CLAUDE.md`, `.agents/skills/` | Rules and vetted skills for contributors and coding agents |
| `archive/` | Retired files with their provenance |

## Payments

- **Direction (owner, 2026-12-04):** Mayar for launch QRIS. Other gateways, Stripe included, wait for an owner decision.
- **Today:** the QRIS rail issues a QR from the merchant's own QRIS string and an operator confirms each payment; a Stripe adapter exists and has never run against a live account. Both stay as compatibility paths.
- **Rule that does not change:** an order becomes paid only through a verified settlement. A browser redirect never marks an order paid.
- **Plan:** [`invitation-research/09-masterplan/10-data-privacy-security-payments.md`](invitation-research/09-masterplan/10-data-privacy-security-payments.md) §4, built in Phase D, once, in the Rust engine. The Mayar account, its keys, live charges and activation are owner steps.
- Prices come from `lib/pricing.ts`: Rp 149.000 standard and Rp 299.000 premium, one-time.

## Masterplan

[`invitation-research/09-masterplan/00-README.md`](invitation-research/09-masterplan/00-README.md) is the entry point to masterplan v2 (rebuilt 2026-12-05; version 1 is archived beside it): the owner's decisions (every invitation niche except four hidden occasions; Rust as the foundation of the backend; one plan with no duplicate feature), one build sequence in six phases (A baseline · B leaks and the occasion registry · C engine cutover · D Mayar QRIS · E niche profiles · F trust, acceptance and launch), the leak register, and the research it rests on, including a system-level study of 17 competitors ([`_systems/README.md`](invitation-research/03-teardowns/_systems/README.md)). The research status is **verified, not complete**; its open rows are tracked in [`acceptance-matrix.md`](invitation-research/_handoff/acceptance-matrix.md).

## License and asset provenance

- **Code:** MIT. [`LICENSE`](LICENSE) is the MIT text inherited from the `nextjs/saas-starter` template this codebase started from; its copyright line still reads "Copyright (c) 2025 Vercel".
- **Fonts:** Google Fonts families loaded through `next/font/google`; the families are named in `app/layout.tsx`, `components/site/faces.ts` and the per-world type files. The December redesign added families, and their licences were not re-checked in the 2026-12-04 audit: confirm each before launch.
- **Template photos:** all 64 catalog templates use original art generated for this repository across 19 mood pools and served from `public/theme-art/` (licence own-work, provenance generated; one record per asset with its prompt, original's SHA-256, crop and derivative sizes in `lib/invitation/theme-art-register.ts`; G-016, E-088). The records carry the agent's self-review only; the owner's art review is pending. Three pools that no catalog template uses (watercolor, lavender, graduation) keep their remote Unsplash photos (Unsplash License) as the compatibility and rollback boundary for a template outside the catalog (`REMOTE_THEME_ART_POOLS` in `lib/invitation/theme-art.ts`). `pnpm harness catalog` (G-062) checks every catalog template's manifest and its art files byte for byte.
- **Harness samples:** images, audio and the 3D model are own work or generated for this repository; their fonts are OFL-1.1, declared per asset in each `template.manifest.json`.
- **Religious text:** none ships. The corpus folder was removed from the active tree on 2026-12-04 and a quote that names a corpus entry is omitted from the page.
- **README screenshots:** captured from this codebase with fictional data; no customer data.
- **Competitors:** the research records facts and measurements only; no competitor code, assets, fonts, audio or copy is used in the product.

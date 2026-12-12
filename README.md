# Invitesion

Digital invitations for weddings, birthdays, family occasions, business and community gatherings. Hosts choose a design, add the schedule and share invitations, then follow replies, wishes and check-ins. Drafting is free; publication is designed around a one-time payment. Named venue time zones support international scheduling. The interface is English; guest language selection and international card collection remain off.

![The Invitesion home page in the local preview, running in fixture mode with fictional data](docs/assets/readme/cover.png)

**Not launched.** Start with the **[coverage and blocker map](docs/build/coverage.md)** for every plan step, all 16 competitor workflows, design readiness and what still needs approval. C and D remain on owner hold. E.7 needs real-account acceptance; Phase F remains open. The project runs locally with fictional data. The **[build guide](docs/build/README.md)** defines the path to production.

## Run it

Needs Node.js 24 and pnpm 10.34.3. The version is pinned in `package.json`; `corepack enable` selects it.

```bash
CI=true pnpm install --frozen-lockfile
pnpm dev            # http://localhost:3000, fixture mode: in-memory database, fictional data, no account needed
```

Check your work:

```bash
pnpm typecheck && pnpm test             # current unit suite
node scripts/check-docs-links.mjs       # the build guide resolves on its own
node scripts/check-build-coverage.mjs   # step, journey, design and setting coverage, not release approval
```

Database, engine and browser checks run in a disposable copy, one job per call, through `bash scripts/ci/local.sh <job>` (`app`, `database`, `rust`, `product-gates`); see [acceptance gates](docs/build/acceptance-gates.md). The two dependency build scripts that may run at install are named in `pnpm-workspace.yaml` ([build step A.2](docs/build/phases.md)).

## How it is built

One Next.js application (App Router, React 19, Tailwind CSS 4) on PostgreSQL with Drizzle, Clerk for sign-in, and a Rust domain engine in [`services/api`](services/api/README.md) that takes over each write domain behind a flag. How the parts fit: [integration contracts](docs/build/contracts.md).

## Design system

The interface is built from a small set of tokens and components, so a page inherits its look instead of restating it. The canonical reference is **[docs/build/design-system.md](docs/build/design-system.md)**: every token, type role and component as built, the pattern for each surface (catalog and category pages, editor, checkout, both dashboards, the published invitation), and the state catalogue (loading, empty, validation, error, success, expired) tied to the backend answer that causes each state.

- **Tokens:** [`app/globals.css`](app/globals.css) holds the palette in `:root`: paper and ink, one accent (janur, the yellow of the young coconut leaf), five tints of equal lightness, and three reply colors that always appear with a word. One `@theme inline` block maps them to Tailwind names, with the radii and the two type roles `--font-display` and `--font-note`.
- **Type:** faces are loaded once in [`app/layout.tsx`](app/layout.tsx): Plus Jakarta Sans for everything the platform says, Cormorant Garamond italic for handwritten notes and invitation cards, Manrope and Instrument Serif for issued invitations.
- **Components:** primitives in [`components/ui`](components/ui), the wordmark in [`components/brand`](components/brand), marketing sections in [`components/site`](components/site), one visual world per audience in [`components/worlds`](components/worlds), the host and administrator surfaces in [`components/dashboard`](components/dashboard) and [`components/admin`](components/admin), and the guest page's renderer in [`components/invitation`](components/invitation).
- **Invitation themes** are separate from the product interface: each ships a manifest checked by the [template harness](tools/template-harness). Hosts edit content; a theme's design is locked ([contract](docs/build/contracts.md), §10).
- **Shared rules, distinct categories:** tokens, type, the wordmark, navigation, the state catalogue, accessibility (a visible focus ring, reply colors always with a word, reduced motion honoured, contrast checked on rendered pages) and the review widths are shared by every surface. An active category may differ in its default design family, its form profile, its section order and the workflows its niche needs; it never gets its own token, font, route shape, reply contract or payment rule.
- **What is a mock:** today's 64 templates, four design families and showcase invitations are stand-ins. The owner designs the final templates and the final look separately; they plug in through the manifest and the registry, and the fixtures keep working meanwhile ([design system](docs/build/design-system.md), §12).

## What launches

23 active categories in five groups (weddings, birthdays, family and private, business and organisations, community and shows). Four categories are excluded and cannot be created or reached: `aqiqah-khitanan`, `tahlilan`, `holiday-gathering`, `syukuran`. There is no hidden state. A published invitation stays open on its link for its active period of up to 12 months, then turns read-only for guests. RSVP is a feature of every invitation. The list and the rules: [decisions](docs/build/decisions.md), §7; [contracts](docs/build/contracts.md), §9 to §11.

## Where to go next

| You want to | Read |
|---|---|
| Build the next step | [docs/build/phases.md](docs/build/phases.md) |
| Know what is verified today | [docs/build/verification-register.md](docs/build/verification-register.md) |
| See every open finding and the step that closes it | [docs/build/audit-register.md](docs/build/audit-register.md) |
| Brief a new engineer session | [docs/build/engineer-handoff-prompt.md](docs/build/engineer-handoff-prompt.md) |
| Build a screen or a theme against the contracts | [docs/build/design-system.md](docs/build/design-system.md), [docs/build/contracts.md](docs/build/contracts.md) |
| See what competitors' workflows showed | [docs/build/competitor-workflows.md](docs/build/competitor-workflows.md), [docs/build/comparison-matrix.md](docs/build/comparison-matrix.md), [docs/build/navigation-map.md](docs/build/navigation-map.md) |
| Ship to production | [docs/build/production-runbook.md](docs/build/production-runbook.md) |
| Find any other document | [docs/INDEX.md](docs/INDEX.md) |
| Work here as an agent | [AGENTS.md](AGENTS.md) |

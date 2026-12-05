# Invitesion

Digital invitations for every kind of event: weddings, birthdays, family occasions, business and community gatherings. A host picks a design, fills in the event, shares one link, and follows replies, wishes and check-ins from one guest list. Hosts draft for free and pay once to publish. Built for Indonesia, in Indonesian and English.

![The Invitesion home page in the local preview, running in fixture mode with fictional data](docs/assets/readme/cover.png)

**Status:** not launched. The product runs locally with fictional data; no real account, payment provider or deployment has been used yet. The full path to production is in the **[build guide](docs/build/README.md)**.

## Run it

Needs Node.js 24 and pnpm 10.34.3. The version is pinned in `package.json`; `corepack enable` selects it.

```bash
CI=true pnpm install --frozen-lockfile
pnpm dev            # http://localhost:3000, fixture mode: in-memory database, fictional data, no account needed
```

Check your work:

```bash
pnpm typecheck && pnpm test         # 947 unit tests
node scripts/check-docs-links.mjs   # the build guide resolves on its own
```

Database, engine and browser checks run in a disposable copy through `bash scripts/ci/local.sh <job>`; see [acceptance gates](docs/build/acceptance-gates.md). The two dependency build scripts that may run at install are named in `pnpm-workspace.yaml` ([build step A.2](docs/build/phases.md)).

## How it is built

One Next.js application (App Router, React 19, Tailwind CSS 4) on PostgreSQL with Drizzle, Clerk for sign-in, and a Rust domain engine in [`services/api`](services/api/README.md) that takes over each write domain behind a flag. How the parts fit: [integration contracts](docs/build/contracts.md).

## Design system

The interface is built from a small set of tokens and components, so a page inherits its look instead of restating it.

- **Tokens:** [`app/globals.css`](app/globals.css) holds the palette in `:root`: paper and ink, one accent (janur, the yellow of the young coconut leaf), five tints of equal lightness, and three reply colors that always appear with a word. One `@theme inline` block maps them to Tailwind names, with the radii and the two type roles `--font-display` and `--font-note`.
- **Type:** faces are loaded once in [`app/layout.tsx`](app/layout.tsx): Plus Jakarta Sans for everything the platform says, Cormorant Garamond italic for handwritten notes and invitation cards, Manrope and Instrument Serif for issued invitations.
- **Components:** primitives in [`components/ui`](components/ui), the wordmark in [`components/brand`](components/brand), marketing sections in [`components/site`](components/site), one visual world per audience in [`components/worlds`](components/worlds), the host and administrator surfaces in [`components/dashboard`](components/dashboard) and [`components/admin`](components/admin), and the guest page's renderer in [`components/invitation`](components/invitation).
- **Invitation themes** are separate from the product interface: each ships a manifest checked by the [template harness](tools/template-harness). Hosts edit content; a theme's design is locked ([contract](docs/build/contracts.md)).

## Where to go next

| You want to | Read |
|---|---|
| Build the next step | [docs/build/phases.md](docs/build/phases.md) |
| Know what is verified today | [docs/build/verification-register.md](docs/build/verification-register.md) |
| See every open finding and the step that closes it | [docs/build/audit-register.md](docs/build/audit-register.md) |
| Brief a new engineer session | [docs/build/engineer-handoff-prompt.md](docs/build/engineer-handoff-prompt.md) |
| Ship to production | [docs/build/production-runbook.md](docs/build/production-runbook.md) |
| Find any other document | [docs/INDEX.md](docs/INDEX.md) |
| Work here as an agent | [AGENTS.md](AGENTS.md) |

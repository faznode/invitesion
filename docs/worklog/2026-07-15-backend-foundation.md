<!-- SUMMARY (first 7 lines — greppable) -->
# Worklog — 2026-07-15 — Backend foundation
> WHAT: First boot of the starter and identification of the domain mismatch.
> STATUS: Historical starter verification, superseded by the domain rewrite.
> OWNER: Engineering
> DEPS: DATABASE_SCHEMA.md, 2026-07-15-domain-rewrite.md
> GREP: starter, backend, Drizzle, Postgres, first boot
> UPDATED: 2026-12-11 (B.17 translation of the July record)

## Decisions
The owner chose Drizzle rather than Prisma to retain the `nextjs/saas-starter` foundation. The MIT starter used Next.js 15, PostgreSQL, Drizzle and shadcn/ui. It was brought into the project root without replacing the documents.

## Observed results
- Installation succeeded with Node 22 and pnpm 10. The local Docker container `invitation-pg` served the `invitation` database on port 5433. The local environment used a real development database and placeholder payment and session settings. No credential is reproduced here.
- `pnpm db:migrate` created five starter tables: `users`, `teams`, `team_members`, `activity_logs` and `invitations`.
- `pnpm dev` reported ready in 576 ms with Next 15.6 canary and Turbopack.
- `/` returned 200 with a 72 KB landing page. `/sign-in` returned 200. `/api/user` returned 200 with a null session. `/pricing` returned the expected 500 from placeholder Stripe authentication, not a successful pricing check.

## Original next steps
The starter's invitations were team invitations, not the customer product. Replace the subscription domain with users including phone, templates, configurable invitations and versions, guests, orders, conversations, messages, customer memory, session summaries and intake. Remove team subscription checkout, webhooks and portal. The July plan proposed Midtrans for one-time purchases and a third-party WhatsApp gateway. Both choices were superseded; follow the current build decisions.

At this point agent chat, catalog, configuration-to-HTML rendering, guest links, RSVP and WhatsApp were not implemented. The local restart procedure used the Docker database followed by the development server. This is not the current sandbox startup procedure.

<!-- SUMMARY (first 7 lines — greppable) -->
# 2026-07-27 — Cross-disciplinary audit, build repair and publication
> WHAT: Restore compilation, validate session settings, restrict media and implement publication and unpublication.
> STATUS: DONE at the first July checkpoint, nine repairs and eleven then-open findings
> OWNER: Guardian and Operator
> DEPS: docs/AUDIT-2026-07-27.md, PROJECT_OVERVIEW.md, docs/specs/REBUILD-HANDOFF-A-Z.md
> GREP: audit, build, compile, publish, expires, auth, SVG, pool, media
> UPDATED: 2026-12-11 (B.17 translation of the first 2026-07-27 worksheet)

## Purpose
The review covered architecture, code quality, debugging, performance, security and deployment. It found a missing storage module with four callers, an incomplete publication path and insufficient validation in the former local session implementation. The missing import alone would have stopped a production build. The only invitation update wrote config, never publication status or dates, while the public reader correctly rejected drafts.

## First-pass repairs
| Area | Change |
|---|---|
| Build | Recreated `lib/storage/uploads` as the boundary for the physical location of files. |
| Session settings | `lib/env.ts` validated the former signing setting lazily, cached the result and required at least 32 characters. |
| Uploads | Removed SVG support. Stored extensions followed actual file bytes rather than a browser header. |
| Media responses | Served only known types with `nosniff` and a sandboxed content policy. |
| Memory use | Replaced whole-file reads with `createReadStream` and `Readable.toWeb`. |
| Administration | Used `timingSafeEqual` for the private entry comparison. |
| Session handling | `verifyTokenSafe()` handled invalid sessions separately from configuration errors. |
| Database | Reused the client across development reloads and specified pool size, idle and connection timeouts. |
| Publication | Added `lib/invitation/publish.ts`, a server action and controls on the invitation list. |

## Publication decisions
Repeated publication must not shift the original 12-month period. Temporary unpublication neither restarts nor forfeits the purchased period. The initial content gate required a name and a schedule so a visitor would not see an empty page. Event-specific guidance belonged in the editor. Disabled controls displayed their reasons before submission. The later payment milestone added the purchase requirement.

## Decision revised during implementation
The first version of `getAdminEntryPath()` threw on an invalid setting. Since middleware read the setting for every request, that would have interrupted customer and guest traffic as well. The final behavior closed the admin surface only. `assertServerEnv()` still reported configuration errors during explicit startup checks.

## Verification at this checkpoint
The type check exited zero. The production build compiled 130 of 130 static pages. The browser flow used local PostgreSQL 16 installed through Homebrew, before Clerk and payment enforcement.

| Check | Result |
|---|---|
| Customer registration | 303 to `/dashboard`. |
| Catalog | Six seeded themes. |
| Creation | The sample `klasik-putih` invitation was a draft. |
| Incomplete publication | Disabled button and two visible reasons. |
| Saving names and schedule | The detail PATCH returned 200 and persisted the config. |
| Publication | Status `PUBLISHED`, one year between publication and expiry. |
| General guest page | Full render, previously 404. |
| Adding a guest | A personal slug was allocated. |
| Personal page | The guest's name appeared and `guest_count` set the attendance limit. |
| Attending response | `CONFIRMED`, one RSVP event and two view events. |
| Public and incorrect admin paths | Both returned 404. |
| Correct entry without a session | 307 to sign-in. |
| Invalid session on the user endpoint | Handled without the former server error. |

A signed-out browser exposed a redirect that lost the development port when given a bare forwarded host. A signed-in pass would not have caught it. See A10 in `docs/AUDIT-2026-07-27.md`.

## Not yet verified then
The avatar helper and media route compiled and were reviewed, but this pass did not exercise an actual upload. The first report's eleven open findings included storage durability, sign-in protection, blocking view tracking and unbounded guestbook reads. Later passes reassigned the audit IDs. Other open topics were the messaging sender, revision quota, conflicting prices and browser-only blueprint. The current decisions and checks supersede this worksheet.

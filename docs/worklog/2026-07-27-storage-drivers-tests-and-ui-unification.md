<!-- SUMMARY (first 7 lines — greppable) -->
# 2026-07-27 (2) — Storage drivers, first tests and consistent panel styles
> WHAT: Separate storage drivers, add the first 30 tests and address the original B1–B6 findings and panel inconsistencies.
> STATUS: DONE at this July checkpoint; four findings remained then
> OWNER: Operator and Guardian
> DEPS: docs/AUDIT-2026-07-27.md, docs/worklog/2026-07-27-audit-build-repair-and-publish-path.md
> GREP: storage, S3, SigV4, driver, tests, rate limit, brand, dark mode, palette, guestbook
> UPDATED: 2026-12-11 (B.17 translation)

## Scope
The second pass began with the original B7 finding, then reviewed the code and the customer and admin panels.

## Storage
| File under `lib/storage/` | Responsibility |
|---|---|
| `driver.ts` | Pure interface and key validation, directly testable. |
| `local-driver.ts` | Streaming local files under an absolute root. |
| `s3-driver.ts` | S3-compatible storage for AWS, R2, MinIO and B2. |
| `sigv4.ts` | Generic SigV4 signing, independent of S3. |
| `index.ts` | Driver selection and application-level image helpers. |

Incomplete S3 configuration was an error, not a silent fallback to temporary disk. Single-object PUT, GET and DELETE were the required operations. The implementation avoided another SDK and matched AWS's `get-vanilla` vector. The S3-specific content-hash header moved to the S3 driver so the generic signer could be compared directly with the reference.

## First test suite (old B8)
The suite used `node --test` with `tsx` as a development dependency. Thirty tests covered the signing vector, month-end and leap-year boundaries for the active period, publication requirements per form, unique slugs, storage key checks and limiter behavior. The block period was measured from the first refused attempt, correcting an initial test expectation.

`publish-rules.ts` separated pure decisions from data access in `publish.ts`. The original `rate-limiter.ts` similarly separated decisions from request handling. `slug.ts` and `driver.ts` did not need the server-only guard because they touched no credentials, filesystem or environment.

## Other repairs
The original list covered sign-in limiting, bounded guestbook reads, non-blocking tracking, email uniqueness, deleted accounts, response headers and stale documents. See section A of `docs/AUDIT-2026-07-27.md`. During the work, the old password form was also corrected so errors no longer serialized passwords back to the client.

## Panel observations
The old theme used 165 `orange-*` utilities and 53 literals for one rose brand. Missing overrides at 800 and 950 caused inconsistent navigation. They moved to `brand-*`, retaining deprecated aliases during the migration. The 65 partial dark variants were scoped to `.dark` and native controls used the light scheme. The published segment and legend of the administrator chart began sharing one constant. The sign-up form gained the name required later by profile editing.

## Evidence at the time
- Type check exited zero. All 30 tests passed. The production build compiled 130 of 130 static pages.
- Against local PostgreSQL, a real PNG uploaded with HTTP 201. Three invalid or unsupported image cases returned 415. The saved image had the intended PNG type, length and restrictive headers. An invalid media path returned 404.
- The historical sign-in check observed five normal errors followed by refusals on attempts six and seven. A new registration persisted its name.
- The selected navigation background and text matched brand steps 50 and 700, and the status chart matched its legend.
- The default upload root originally followed the workspace process directory rather than the project. The launch configuration was corrected, the root documented in `.env.example` and its location made visible at first use.

## Not verified
The driver had not uploaded, served or deleted a real bucket object. A passing signer test did not substitute for that cycle. The development process also emitted `TimeoutNegativeWarning`. Application timers and pool units did not explain it at the time; the root cause remained unconfirmed (B3).

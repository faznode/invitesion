<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-11 — session 51: the engine seats the waiting list after a content save
> WHAT: Worksheet of the fifty-first session. Step E.4, slice 5, item 5 is built: the Rust engine has the seating pass after a content save (D-141), so the pass of D-139 runs in both writers and AR-80 is closed. GitHub's own answer on D-140 was read: the fiftieth session's commits are Verified.
> STATUS: DONE for what it names. AR-81, found in a review of the forty-ninth session's vectors, is closed too. Open: job `product-gates`, the pass read in a browser through the engine, the review by a session that did not write the code, and the owner's Q-O29.
> OWNER: The engineer of the fifty-first session
> DEPS: docs/build/progress.md, docs/build/decisions.md (D-139, D-140, D-141), docs/build/audit-register.md (AR-80), docs/systems/guest-management.md, services/api/README.md
> GREP: worklog, session 51, waiting list, seating pass, content save, seat_waiting_pass, seatWaitingListThroughApi, BACKEND_RSVP, D-141, AR-80, verified, service signature
> UPDATED: 2026-12-11

## Goal
The owner's words: read the brief and the previous sessions' logs, verify where they stopped, and finish what is left of step E.4 in its order of work; skip Phases C and D, which wait for the owner's account; keep everything in the repository, no bundle and no artifact.

## Start state
- 08:41 UTC: the workspace was the platform's starter files on a machine one minute old, with no repository and no work folder (case 3 of the handoff's §8).
- `git init`, `develop` fetched from GitHub at `12c096d` (tree `eaa061a`): the owner's merge of sessions 48 to 50. Its tree equals the fiftieth session's last tree, so nothing of those sessions was missing.
- Branch `develop`; `git status --short` printed nothing after the ten scaffold leftovers were removed; `.gitignore` is the project's (77 lines).
- `bash scripts/dev/commit-identity.sh` ran before the first commit: author Whyme, committer `v0 <v0@vercel.com>` (D-140).
- Read first: the fiftieth session's log in full, then `progress.md` §2, which specified this session's task so that it could be started cold.

## What was built (commit `409e2fd`, tree `285a138`)
The gap: a content save that raises or lifts a seat limit frees seats without a reply. The TypeScript writer seats the waiting list in a pass after such a save; the engine had none. Under `BACKEND_RSVP=rust` a raised limit seated nobody until the next reply or override, and a lifted last limit seated nobody at all, because a reply seats the list only while some event stores a limit (AR-80).

- **The route.** `POST /v1/invitations/{invitation}/waiting-list/seat` (`seat_waiting_pass` in `services/api/src/rsvp/http.rs`). One read when nobody waits. Otherwise: the invitation's lock (`for no key update`), the stored schedule, and the existing `seat_waiting_in`, which now answers the guest ids it seated. No seating rule changed.
- **Its guard.** The service signature alone (D-141, point 2): the caller chooses no row and no value. An unknown or deleted invitation answers an empty list.
- **Its contract.** `services/api/openapi.json`, `lib/api/schema.d.ts` and one new query file under `services/api/.sqlx`, written by `scripts/api/contract.sh generate` against a scratch database migrated by drizzle-kit.
- **Its caller.** `seatWaitingListThroughApi` (`lib/invitation/rsvp-writer.ts`): an unknown outcome is sent once more; every failure is logged by status and code and never thrown. The facade (`lib/invitation/content.ts`) sends the pass to the one writer `BACKEND_RSVP` selects, whichever writer stored the content.
- **Documents in the same commit.** `services/api/README.md` (the route), `docs/build/contracts.md` (the writer map), `docs/systems/guest-management.md` (the pass runs in both writers).

## Proof added
- `services/api/tests/rsvp_database.rs`, one new test against a database: three seats, two held, a party of three and a single guest waiting. The pass seats the single guest and leaves the party of three whole; a second pass writes nothing; with the limit lifted the pass seats the party of three. Also: 401 without the signature, 400 for a malformed path, a body without flags and an unknown field, and an empty list with nothing written for a deleted and for an unknown invitation.
- `scripts/verify-content-api.ts`, three new checks through the editor's real save: for each content writer, the raised limit, the second pass and the lifted last limit under `BACKEND_RSVP=rust`; and one control for the TypeScript content writer: with the API unreachable the save answers 200, nobody is seated and no guest row changes. The control is what shows that the TypeScript pass does not run beside the engine's.
- `tests/rsvp-writer.test.ts`, two new tests: the call's path, body and headers (signed, no owner token, no key), the one resend, and the failures that answer nobody.
- `tests/e4-rsvp-waiting.test.ts`: the facade's choice of one pass and the engine's lock before its seating are pinned.

## What ran
| Check | Tree | Result |
|---|---|---|
| `cargo check` against the migrated scratch database; `cargo fmt --check`; clippy with warnings denied, offline | working files that became `285a138` | clean (08:45 to 08:47 UTC) |
| `cargo test --test rsvp_database` with `TEST_DATABASE_URL` | the same | 4 of 4 (08:49 UTC), after one correction of the new test's own fixture |
| Job `rust` whole, from an export of the commit | `285a138` | PASS, 22 steps ok and none failed, 189 s (08:50:17 to 08:53:26 UTC). The engine's suite 172 of 172; the contract step current; RSVP end to end 47 of 47; content end to end 119 of 119 |
| Job `database`, from the same export | `285a138` | PASS, 16 of 16 steps, 22 s (08:53:26 to 08:53:48 UTC) |
| The whole unit suite, `pnpm test` | the code of `285a138` with this session's records being written | 1424 of 1424 (08:51:29 to 08:53:26 UTC), run beside job `rust` |
| `tsc --noEmit` | working files that became `285a138` | exit 0 (08:48 UTC) |
| Job `app`, from the same export | `285a138` | PASS, 8 of 8 steps, 319 s (08:54:11 to 08:59:30 UTC): the unit suite 1424 of 1424 on both clocks, the production build free of warnings with 101 static pages, the leak sweep clean |
| The engine's vector suite and the whole unit suite, after seven promotion cases were added (AR-81) | `ef27104` (commit `4c9ad65`) | `cargo test --test rsvp_capacity_vectors` 13 of 13; `pnpm test` 1424 of 1424 (08:59:43 to 09:01:11 UTC). The three jobs were not run again on this tree |
| Job `rust` whole again, from an export of the session's last commit, beside the preview's server | `fad447a` (commit `9f04f25`) | PASS, 22 steps ok and none failed, 180 s (09:02:08 to 09:05:08 UTC); the engine's suite 172 of 172, the contract step current |
| `node scripts/check-docs-links.mjs`; `node scripts/check-english-only.mjs` | `285a138` | 0 unresolved; OK |

Two things failed on the way and were corrected before the commit, both in the new proof and neither in the product: the engine's test soft-deleted an invitation without `purge_after`, which a check constraint refuses; and a unit test pinned `seat_waiting_in(&mut tx`, which `cargo fmt` had moved onto two lines.

## GitHub's answer on D-140
`curl -s 'https://api.github.com/repos/faznode/invitesion/commits?sha=develop&per_page=22'` at 08:50 UTC, field `commit.verification`:
- the fiftieth session's nine commits (committer `v0 <v0@vercel.com>`): `verified: true`, `reason: valid`;
- the commits of sessions 47 to 49 in the same page (committer Whyme): `verified: false`, `reason: unknown_key`;
- the owner's merge `12c096d`: `verified: false`, `reason: unsigned`. It is the owner's commit, made outside the sandbox; whether to sign it is part of Q-O29.

## Review of the forty-ninth session's promotion vectors (hard rule 3)
Read while job `app` ran, by a session that did not write them: the 23 cases of list `promotion` in `contracts/vectors/rsvp-capacity.json` and the rule they run.
- Held by a case: the order by time joined and then by guest id; a party that does not fit keeping its place while a smaller one behind it is seated; no party split; a seated party holding its seats; a raised and a lifted limit; a full event; answers over the limit; a damaged list; a party waiting for two events; an event that left the schedule; per-event seating with the other answer kept.
- Not held by any case (AR-81, open): a guest whose `invitedEventIds` is a list, and a deployment with one of the two flags on and the other off. The lists `eventSeats` (4 of 21 cases), `writes` (3 of 19 cases) of the same file do carry such rows, so the rules the pass calls are pinned for them; the pass's own wiring is not.
- No defect was found by reading. The fix is cases in the generator, not a change of the rule. **It was built in the same session (commit `4c9ad65`):** seven cases, the list has 30. The first draft of them marked no event `inviteOnly`, and so exercised nothing: an invited list is read for such an event alone. Read what a generated case answers before trusting its name.

## Decisions and findings
- D-141 (new): seven readings of how the engine's half is built, each the owner's to change. The one most worth the owner's eye is point 2, the guard without an owner token.
- AR-80: closed.
- AR-81 (new, found and closed in this session, P3): the promotion vectors held no invite-only case; see the review above.
- Nothing new is open from this session's own code. It has not been reviewed by another session (hard rule 3).

## Not done
- The pass read in a rendered browser through the engine. Job `rust` runs the path end to end; the recipe for the browser is in the handoff's §8.
- Job `product-gates`: its tools are not on this machine.
- The review of sessions 44 to 48, of the forty-ninth session's vectors' generator, proof scripts and tests, and of this session's route.

## Next
Step E.4 has nothing left to build. Without an owner: E.5, E.6, the remainder of E.7 and of B.17. The owner's: Q-O29; E.3 (a) on hold; Phases C and D.

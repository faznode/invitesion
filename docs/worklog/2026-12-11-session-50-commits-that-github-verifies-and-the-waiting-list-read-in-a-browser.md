<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-11 — session 50: commits that GitHub verifies, the owner's two confirmations, and the waiting list read in a browser
> WHAT: Worksheet of the fiftieth session. The owner confirmed D-139's point 5 and the guest wording; a commit is made with the platform's signer as its committer, so that GitHub marks it Verified (D-140); the proofs the forty-ninth session left open were run: the whole unit suite, job `rust`, jobs `database` and `app`, and the waiting list seating itself, with the standing line, in a rendered browser on the preview.
> STATUS: DONE for what it names. Open: the engine's seating pass after a content save (specified in `progress.md` §2), job `product-gates`, the review by another session, and the owner's Q-O29.
> OWNER: The engineer of the fiftieth session
> DEPS: docs/build/progress.md, docs/build/decisions.md (D-139, D-140), docs/build/open-questions.md (Q-O29), docs/build/engineer-handoff-prompt.md (section 5, step 6), scripts/dev/commit-identity.sh
> GREP: worklog, session 50, verified, unverified, unknown_key, committer, signer, commit-identity, D-140, Q-O29, waiting list, standing line, browser, reflog, stale read
> UPDATED: 2026-12-11

## Goal
The owner's words: confirmations 1 and 2 of the forty-ninth session's report are yes; finish what is not done or not proven; a commit's status is Verified, not Unverified, with a clear title and description; update the handoff and the progress page before the turn ends.

## How the session started (07:46 UTC)
- The same machine as the forty-ninth session, with a new home folder: the work folder was kept (PostgreSQL on port 5433, the Rust toolchain and cache, the job copies and logs); the browser was gone.
- `develop` and `master` pointed at the platform's commit `5b63e94` (tree `7d32700`, the forty-eighth session's files), and the working files were that tree. The forty-ninth session's 28 paths were absent.
- `git reflog` named that session's last commit, `da5e781`. `git reset --hard da5e781` restored its tree `4e41678` whole. GitHub's `develop`, fetched, is still `f99fe8c`: the branch was 8 commits ahead and 0 behind.

## 1. Why GitHub said Unverified, and what changed (D-140)
- **What GitHub answers.** Its API, for the 30 newest commits of `develop`: committer `v0 <v0@vercel.com>` is `verified: true, reason: valid` (sessions up to 44); committer `Whyme <nodexone@users.noreply.github.com>` is `verified: false, reason: unknown_key` (the 15 commits of sessions 45 to 47).
- **One key signed both kinds.** The public key inside each signature is the same (fingerprint `SHA256:MY9FHz16ArX1j92xyVRQxfWt3lJDAXeMVt50NTGjSrY`, the one in the sandbox's allowed-signers file), and each signature is good when read with the real `ssh-keygen`. So nothing was wrong with the signing; GitHub looks for the key among the committer's keys, and the key is the platform's, not Whyme's.
- **The cause.** Sessions 45 to 49 set `user.name` and `user.email` in the checkout to the project's author. Git names the committer from them too. The handoff's step 6 had always said: the author is Whyme, the committer and the signature are the platform's.
- **The fix.** `scripts/dev/commit-identity.sh` sets the author (Whyme) and the committer (`v0 <v0@vercel.com>`) in a checkout; with `--check` it lists the commits GitHub does not have yet and exits 1 when one would not be verified. `scripts/dev/session-commit.sh` names the same committer. `AGENTS.md` (Git) and the handoff carry the rule and the two commands; `tests/commit-identity.test.ts` (4 tests) holds those places together.
- **A local trap.** `git log --format=%G?` answers `B` (bad) for every commit in the sandbox, the verified ones included: its signing program only signs. The check reads signatures with `-c gpg.ssh.program=ssh-keygen`.
- **Not proven, and why.** GitHub's answer for a commit made this way exists only after a push, and an agent does not push. What is proven: the committer and the key are the ones GitHub calls valid. The request to read GitHub's answer afterwards is in the handoff, step 6.
- **What stays Unverified (Q-O29, the owner's).** The 15 pushed commits of sessions 45 to 47 and the eight local commits of session 49 keep their committer. Making them verifiable means writing them again, which changes their ids. Nothing was rewritten.

## 2. The owner's two confirmations (D-140)
- D-139's point 5 stays, and is the owner's rule now: a party that does not fit does not hold up the parties behind it.
- The guest wording stays: free seats go to the waiting list in the order it was joined, and a party is seated together once it fits.
- No code changed for either. Points 6 to 8 of D-139 remain the engineer's readings.

## 3. What ran
- `tsc --noEmit`: exit 0. **The whole unit suite on tree `4e41678` (commit `da5e781`): 1418 of 1418, fail 0, exit 0** (07:47:57 to 07:49:13 UTC). This closes the forty-ninth session's "one test corrected, the whole suite not run again".
- **Job `rust` whole on tree `13d562f` (commit `07bdcd3`): PASS, 23 of 23 steps, 165 s** (07:29:10 to 07:31:55 UTC). This is the forty-ninth session's second run; it ended after that session's last commit, and its log was read in this session. The two commits after that tree change a record and one unit test file.
- `tests/commit-identity.test.ts`: 4 of 4. `node scripts/check-english-only.mjs`: OK.
- `bash scripts/dev/commit-identity.sh --check` on `80304fc`: ok, signature good, committer `v0@vercel.com`.
- **Job `database` on tree `a08e74f` (commit `80304fc`): PASS, 16 of 16 steps, 18 s** (07:53:42 to 07:54:00 UTC).
- **Job `app` on tree `a08e74f`, no server on port 3000: PASS, 8 of 8 steps, 261 s** (07:54:00 to 07:58:21 UTC): the type check, the unit suite on both clocks (1422 of 1422 each time), both manifest checks, the production build free of warnings with 101 static pages, the refused start without object storage, the leak sweep. The preview's server was stopped for it and listens again since 07:58 UTC.
- `bash scripts/dev/commit-identity.sh --check` on `origin/develop..HEAD`: `80304fc` ok; the eight commits of session 49 named as not verifiable (Q-O29).
- **Job `rust` whole, from the working files at 07:58:50 UTC (the code of tree `a08e74f`): PASS, 23 of 23 steps, 145 s** (07:58:50 to 08:01:15 UTC). So the three jobs pass on this session's code.
- **The whole unit suite on tree `38505c2` (commit `170bd42`, the last change to a code file, a comment): 1422 of 1422, exit 0; `tsc --noEmit` exit 0** (08:01:40 to 08:03:08 UTC).

## 4. Read in a rendered browser (07:52:16 to 07:53:13 UTC)
The preview's server in fixture mode (the TypeScript writer), 430 by 900, every answer a real click on a guest's personal link. Set by SQL in the fixture database beforehand: one event with 14 seats and a waiting list on an invitation whose confirmed guests hold 14 seats. All fictional fixture guests.
1. **A party of 2 answers yes.** The address ends `?rsvp=waiting&rsvpe=ev-s50`; the page reads: "This event is full, so you are on the waiting list. You do not have a seat yet. Seats that become free go to the waiting list in the order it was joined, and your party is seated together once it fits." Its row: `PENDING`, no count, waiting with a party of 2.
2. **It opens its link again, without a query.** The page reads the standing line: "You are on the waiting list and do not have a seat yet. Seats that become free go to the waiting list in the order it was joined, and your party is seated together once it fits."
3. **A single guest answers yes after it** and reads the same notice; its row waits with a party of 1, joined 16 s later.
4. **A confirmed single guest declines: one seat is free.** The party of 2 does not fit and keeps its row, its joining time included; the single guest behind it is `CONFIRMED` with 1 and waits no more (D-139, point 5; the owner's confirmation 1). The party of 2 still reads the standing line; the seated guest reads no line about a waiting list.
5. **A confirmed party of 2 declines: two seats are free.** The waiting party of 2 is `CONFIRMED` with 2, whole, and reads no line about a waiting list.
6. Two analytics rows with the source `waiting-list`, one per seated party, each naming the event.
- Afterwards the four guests, the invitation's stored events and the analytics rows of the reading were put back by SQL; the fixture database is rebuilt when the preview's server starts.
- **Seen in a screenshot (08:02 UTC, 430 by 900):** the standing line is a status box (`role="status"`) under the heading of the answer section and above the form; 14 px text on a 20 px line, dark green on pale green, about 5.2 to 1; it wraps to four lines and nothing overlaps.
- **One observation for the owner's designs, not changed:** the box has the success styling although it tells the party it has no seat yet. The same styling carried the answer notice before this step.
- **Not read this way:** the same through the engine (`BACKEND_RSVP=rust`). Job `rust` holds that path end to end.

## 5. Review of the forty-ninth session's seating code (hard rule 3; this session did not write it)
- **Read line by line:** the rule (`lib/invitation/rsvp-promotion.ts`) beside its port (`services/api/src/rsvp/promotion.rs`); the statements (`lib/invitation/rsvp-seat-waiting.ts`; `seat_waiting_in` in `services/api/src/rsvp/http.rs`); the callers in `rsvp-commit.ts`, `guests/actions.ts`, `content.ts` and the engine's reply and override; the two readers of a stored waiting entry (`readWaiting`, `read_waiting`); the notice in `components/invitation/guest-blocks.tsx`.
- **Checked and sound.** (1) The order is the time joined, then the guest id, in both. The port leaves out a party whose time does not parse and the rule would sort it by id, but neither can meet one: both readers refuse such an entry first, so the two cannot differ there. (2) A seated party holds its seats for every party asked after it, in both. (3) No branch writes part of a party. (4) Each seating statement names the guest and the invitation, in both writers; the pass after a save takes the invitation's lock and reads the schedule under it; a pass that fails does not fail the save and logs the error's class only. (5) The line a guest reads comes from its stored row, not from the address.
- **Found: AR-80.** A reply seats the list only while some event still stores a limit, in both writers. So once the last limit is lifted, only the pass after the save seats the list, and under the engine that pass is not built: there the parties wait until the host changes an answer by hand. The forty-ninth session's records said replies through the engine seat the list; that holds for a raised limit, not for a lifted one. No effect today (the engine is not the writer). The comment in `rsvp-seat-waiting.ts` that made the same claim is corrected; the behaviour closes with item 5.
- **The database proof, read in part** (section 6 of `scripts/verify-rsvp-capacity.ts`, ten of its checks): each can fail, by a whole-row comparison or an exact seat count. One is named for more than it proves: "a raised limit alone moves nobody (no content writer writes a guest)" changes the schedule by SQL, not through a content writer; that claim rests on the guard in `tests/e4-rsvp-waiting.test.ts` and on `scripts/verify-content-api.ts`.
- **Not reviewed:** the vectors' generator, the rest of the proof scripts and the tests of that session; the diffs of sessions 44 to 48. Hard rule 3 is met for the seating rule and its callers only.

## Put in place for the next session
- **The tools of job `product-gates`.** `bash scripts/dev/bootstrap-sandbox.sh tools` ran from 08:04:06 to 08:06:55 UTC, exit 0: Node 24.22.2, Lighthouse 12.8.2, REA 6.8.0 and Chrome for Testing 160.0.8195.19 are in `/vercel/share/work/tools` (`bash scripts/dev/bootstrap-sandbox.sh check` names them). The job itself takes about ten minutes with the preview's server stopped and was not run: the turn had six minutes left.
- **The commit helper's path, probed.** A commit on no branch (`8754065`), made with the committer named by the environment as `scripts/dev/session-commit.sh` names it, in a checkout whose configuration named another committer: the signature is good and the committer is `v0 <v0@vercel.com>`. The branch was not touched.
- **A safety copy of the branch** outside the repository: `/vercel/share/work/bundles/invitesion-develop-2026-12-11-s50.bundle` (`origin/develop..develop`, verified).

## Files changed
- `scripts/dev/commit-identity.sh` (new), `scripts/dev/session-commit.sh`, `tests/commit-identity.test.ts` (new), `AGENTS.md` (Git and the header's date). The script's `--check` refuses a range git does not know (added at 08:09 UTC, after the closing records: without it such a range read as no commit, and the check passed).
- `lib/invitation/rsvp-seat-waiting.ts`: one comment corrected (AR-80); no statement changed.
- Records: `docs/build/decisions.md` (D-140), `docs/build/open-questions.md` (Q-O29), `docs/build/audit-register.md` (AR-80), `docs/build/progress.md`, `docs/build/engineer-handoff-prompt.md`, `docs/build/verification-register.md`, this file.

## Found on the way
- **The sandbox's file tools keep what they read before a restore.** `progress.md` was read with them before `git reset --hard`; for the rest of the turn they served that old copy, and six edits through them were refused because the text on disk was newer. An edit that had matched would have written the old copy back. `progress.md` was edited on disk by a script that applies an exact replacement only when it matches once. The rule for the next session: restore first, read afterwards.

## Not done
- The engine's seating pass after a content save (item 5; `progress.md` §2 specifies the route, its contract, its caller and its proof).
- Job `product-gates`: not run. Its tools are in the work folder since 08:06:55 UTC (the section above).
- The line-by-line review of sessions 44 to 49 by a session that did not write them (hard rule 3).

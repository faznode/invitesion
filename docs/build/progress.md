<!-- SUMMARY (first 7 lines — greppable) -->
# progress.md — the live progress ledger: done, in flight, next
> WHAT: The one page that answers "where do I start?" without reading a session transcript: the checkpoint, the task in flight with what is finished and what is left of it, every step of the build order with its state and its proof, and the next eligible steps. The running session updates it when a task STARTS and when it ENDS, in the same commit as the work.
> STATUS: LIVE. Last update: 2026-12-07 19:27 UTC, seventeenth session, first turn. **Step B.5 (`robots.txt` and the sitemap from the registry) is IN FLIGHT since 19:27 UTC: §2 holds its checklist and what is left.** The seventeenth session started on the owner's merge of the sixteenth, `73b5e01` (tree `db2e1d4`, the tree the sixteenth session ended at). The sixteenth session ended with nothing in flight: **Step B.1 (the occasion registry) is DONE on tree `a716498`: jobs `app`, `database` and `rust` pass on it.** Beside it, DONE in the same turn: A.12 (a lost turn's edits replayed from the saved transcript, tree `bf764b1`) and A.13 (no unit test depends on the shell's database address, tree `34a702a`; AR-52 closed). The next step is B.5 (§4). Before them: steps B.7, B.3 and A.10 on tree `ef378a1`; step A.9 on tree `4689a54`.
> OWNER: The engineer of the running session
> DEPS: phases.md, engineer-handoff-prompt.md, verification-register.md, audit-register.md, leak-register.md, ../worklog/
> GREP: progress, ledger, live state, in flight, resume, next step, where to start, checkpoint, handoff, done, open
> UPDATED: 2026-12-07

## 0. How this page is kept
- **When a task starts:** write it into §2 with the UTC time, the files it will touch and its checklist, and set its row in §3 to IN FLIGHT. Commit that with the first change, or alone.
- **When a task ends:** tick its checklist, set its row in §3 to DONE with the tree and the proof, put the next task into §2 or leave §2 saying "nothing in flight", move §1 forward, add one line to §5. Same commit as the step's record.
- **A turn can end without warning** (the hosting sandbox stops a turn near 27 minutes and saves the working files; the owner merges those). **The machine itself can be replaced in the middle of a turn**, which returns the working files to the turn's start (`engineer-handoff-prompt.md` §8, case 5). What is neither on this page nor in the working files when a turn ends is lost to the next session. Never leave §2 without its "left to do".
- **This page states; it does not prove.** The proof of a step is `verification-register.md` §2; its specification and the order of work is `phases.md`; a finding is `audit-register.md`. Where they disagree with this page, they win and this page is corrected in the same commit.
- **A pasted handoff prompt can be older than the repository.** This page in the repository is newer than any paste: where the two disagree, this page wins.
- State words: DONE (verified on a named tree), IN FLIGHT (started; §2 says what is left), OPEN (buildable now), OWNER (needs an owner answer; work continues around it with the stated default), PROVIDER (needs an external account), BLOCKED (needs an earlier step).

## 1. Checkpoint
| | |
|---|---|
| Branch | `develop` of `https://github.com/faznode/invitesion` |
| Commit on the remote when the sixteenth session started | `582ae22c171b97d4c428e7464f6bedb4ed09957d`: the owner's merge of the fifteenth session |
| Its tree | `ef378a15603e2540f9a014f533e64866dabdb349` |
| Jobs on that tree | **`app` PASS (7 of 7 steps, unit suite 1007 of 1007), `database` PASS (15 of 15), `rust` PASS (22 of 22, the engine's suite 153 of 153)**, sixteenth session, one machine (`verification-register.md` §2) |
| On top of it, the sixteenth session (local commits on `develop`, in order) | `3e75761`, the first turn as one commit (tree `44738bd`: documents and step A.9) · `b36161b`, the registry file (tree `d74ff69`) · `6d00387`, **step B.1** (tree `a716498`) · `e297d6d`, step A.12 and B.1's records (tree `bf764b1`) · `0f4c4d2`, step A.13 (tree `34a702a`) · then the records of this page's last update. Product code differs from tree `ef378a1` by step B.1 alone: `lib/occasions/registry.ts`, the four files that read it and `next.config.ts`; the rest is tests, one script for the engineer, and documents |
| Jobs on tree `a716498` | **`app` PASS (7 of 7 steps, unit suite 1021 of 1021 on both clocks, 99 static pages), `database` PASS (15 of 15), `rust` PASS (22 of 22, the engine's suite 153 of 153)**, third turn, one machine. The unit suite on the newest tree that changes tests, `34a702a`: 1027 of 1027 |
| How the session's work reaches the owner | **The working files as they stand when a turn ends**: the platform saves them and the owner merges that. The owner cannot read or download a bundle or an artifact from the chat (stated 2026-12-07), so neither is a handover and neither is made for the owner; a bundle under `/vercel/share/work/bundles` is a local safety net only (`engineer-handoff-prompt.md` §8) |
| Commit on the remote when the seventeenth session started | `73b5e0179a85bd1ac2328b17ac573d58970e695e`: the owner's merge of the sixteenth session. Its tree `db2e1d439c34f2021341139d492a8e6749b728ae` is the tree the sixteenth session ended at (its commit `5392c55`), so nothing of that session is missing from the remote |
| A new session checks | `git log --oneline -3` on `origin/develop`: when the owner has merged the sixteenth session, its tree holds this page with the same §3. Then run nothing again: start at §2, then §4 |

## 2. In flight
**Step B.5, `robots.txt` and the sitemap from the registry (LK-06, AR-07): IN FLIGHT since 2026-12-07 19:27 UTC, seventeenth session, first turn.** Its specification is its row in `phases.md`. New files of the step: `app/robots.ts`, `app/sitemap.ts` and the test `tests/b5-robots-sitemap.test.ts`. It may also change the catalog page under `app/templates/` (server-rendered links on the cards), `scripts/discovery-leak-sweep.ts` (the LISTING count of LK-06) and the documents. Every unticked line is left to do:
1. [x] Checkpoint `73b5e01` restored into a stock scaffold (handoff §8, case 3), tooling installed (PostgreSQL on 5433, Rust, dependencies), machine booted 19:22 UTC.
2. [x] Page inventory read. Before the step, on the preview: `/robots.txt` and `/sitemap.xml` answered 404, and the server HTML of `/templates` held 0 anchors to its 53 template pages (the cards are buttons that open a quick-look dialog).
3. [x] The test first: `tests/b5-robots-sitemap.test.ts` could not load (its module did not exist), 19:29 UTC.
4. [x] `app/public-pages.ts` computes both answers from the registries the pages are built from; `app/robots.ts` and `app/sitemap.ts` serve them. The step's test 7 of 7; `pnpm typecheck` exit 0; both addresses answer 200 on the preview (19:29 UTC).
5. [ ] Server-rendered links on the catalog cards (the second half of LK-06). **Not started.** It changes the owner's catalog component (`components/worlds/shared/world-catalog.tsx`: five card layouts whose cards are `<button>`s), so it needs a look at every layout in a browser before and after; the sitemap already gives a crawler every template address.
6. [x] The served answers read line by line (126 addresses, the computed list, none private, excluded or an alias) and the leak sweep's LISTING count (0), 19:31 UTC. **Job `app` on tree `3a882bf` FAILED at its unit tests, 1031 of 1034, and not through this step:** the three failures are step A.12's test, red in the job's copy on every tree since A.12, because its script asked git for the repository root (AR-53). Fixed as step A.14 at 19:34 UTC: red first (4 of 5 in a folder that is not a git repository), then 5 of 5 there and 12 of 12 in the repository; `pnpm typecheck` exit 0.
7. [ ] Jobs `app`, `database` and `rust` on the step's tree, from one export.
8. [ ] Records: `phases.md` B.5, `verification-register.md` §2, AR-07, LK-06, AUD-08, `docs/systems/`, the worklog, this page, the handoff's next step.

**Before it, the sixteenth session's last state.** Step B.1, the occasion registry, is DONE on tree `a716498`: job `rust` passed at 17:50 UTC (566 s, 22 of 22), after `app` and `database`. What is recorded: the code (commit `6d00387`), `pnpm typecheck`, the step's test 7 of 7, the creation vectors, jobs `app` and `database`, the served redirects, and the records (`verification-register.md` §2; AR-49 and AR-52; LK-30; D-103; `contracts.md` §9; `category-crosswalk.md` §3.1; `docs/systems/template-catalog.md`; the worklog).

**The step's last check, as it was written while the job ran; all three lines are done:**
1. [x] Install PostgreSQL and the toolchain (handoff §3).
2. [x] `mkdir "$WORK/b1-src" && git archive 6d00387 | tar -x -C "$WORK/b1-src"`, then `CI_WITHOUT_RESEARCH=1 bash "$WORK/b1-src/scripts/ci/local.sh" rust`.
3. [x] On PASS: replace that row with the result; set B.1 to DONE in §3 here and in `phases.md` (its row, the order line near the top, the stage table); move the handoff's "next step" (§4, item 9) to B.5.

No file of the engine changed in the step and the shared creation vectors are current, and the end-to-end steps that drive the Next.js call sites passed, creation 56 of 56 among them.

**Step A.13 (AR-52), no unit test depends on the shell's database address: DONE on tree `34a702a` (commit `0f4c4d2`), 17:48 UTC.** Reproduced first on this machine: with the preview's address from `.env.local` in the shell, `tests/b019-image-variants.test.ts` is 11 of 12; without it 12 of 12. The change: the five files that set their placeholder with `??=` (`tests/support/render-guest-page.ts`, `tests/b031-retention.test.ts`, `tests/b033-roster-writer.test.ts`, `tests/b035-content-writer.test.ts`, `tests/cover-gate-tool.test.ts`) set it with `=`, and a new `tests/a13-unit-suite-database-address.test.ts` pins that. After the change: `pnpm test` 1027 of 1027 with that address in the shell; the six files concerned 52 of 52 without it; `pnpm typecheck` exit 0. Recorded in `phases.md` A.13, `verification-register.md` §2 and AR-52 (closed).

**How the step came back.** It was built in the second turn and went with the machine at 17:23 UTC. The third turn copied the second turn's saved messages out of the chat's history and replayed their 24 Write and Edit calls, byte for byte (step A.12, `scripts/dev/transcript-replay.mjs`): the registry file was already back, and the 8 other files followed in one run.

**The engineer's readings, each undone in one line of the registry (D-103):** `corporate`'s page is the existing "Internal meetings & trainings" (the first label `category-crosswalk.md` §2.4 lists under it); `anniversary` keeps `wedding-anniversaries`, the address with hand-written text, and `anniversary-parties` is its alias; `donor-stewardship` resolves to `community-event` (`category-crosswalk.md` §2.5 lists it there; AR-49 also named `gala`); an alias address answers a permanent redirect, because a page that existed keeps its URL (`tests/b022-claims.test.ts`), and the six retired pages carried the generic fallback text only; until E.1 `profile` is today's form and an occasion holds no `defaults`; `position` is new data, because the menu order inside a group and the order of the owner's excluded list both differ from the catalog's order and the shared creation vectors carry the latter.

**Found beside the step and fixed in the same turn: AR-52 (step A.13). As it was found:** `tests/b019-image-variants.test.ts` ("generation is flagged and best-effort") depends on the machine. `tests/support/render-guest-page.ts` sets its unreachable `POSTGRES_URL` only when none is set (`??=`); when the shell exports a database that answers (seen on the lost machine with the preview's fixture database, `127.0.0.1:54329`), the enqueue reaches it and the test fails: 11 of 12, and 12 of 12 with `env -u POSTGRES_URL`, on the same files. On the third turn's machine no shell held a `POSTGRES_URL`; the failure was reproduced there by naming the address `.env.development.local` holds, and step A.13 removed it.

## 3. Ledger
The owner's order inside Phase B is D-093. Rows are in the order of work, not of their ids.

### Phase A — baseline and tooling
| Step | State | Verified on tree | What | Proof, or what it waits for |
|---|---|---|---|---|
| A.1 | DONE | before the audit | The administrator catch-all checks the role | `phases.md` A.1 |
| A.2 | DONE | 2026-12-05 | Package-manager policy | `phases.md` A.2 (D-084) |
| A.3 | DONE | 2026-12-05 | The workspace database check loads outside a build | `phases.md` A.3 |
| A.4 | DONE (tooling) | `18b53af` | Rust toolchain and browser tools | `phases.md` A.4 |
| A.5 | DONE | `50f4bd7` | Backend baseline: jobs `app`, `database`, `rust` on one tree | `verification-register.md` §2, sixth session |
| A.6 | DONE | 2026-12-05 | Checks no longer depend on `invitation-research/` | `phases.md` A.6 (D-085) |
| A.7 | OWNER | — | Guest page weight inside its budgets (frontend track) | Q-O19; holds no backend step |
| A.8 | DONE | 2026-12-05 | Own-fixture chains FX-01 to FX-04 | `verification-register.md` §2, ninth session |
| A.9 | DONE | `4689a54` | The docs link check judges a cited path in its own cell or sentence (AR-36) | `verification-register.md` §2, sixteenth session |
| A.10 | DONE | `ef378a1` | The Rust toolchain is pinned; job `rust` installs and uses that release (AR-26) | same |
| A.11 | DONE | `a14a53b` | No unit test depends on the second it runs in | `verification-register.md` §2, fourteenth session |
| A.12 | DONE | `bf764b1` | A lost turn's edits can be replayed from the saved transcript, byte for byte | `verification-register.md` §2, sixteenth session, third turn |
| A.13 | DONE | `34a702a` | No unit test depends on the shell's database address (AR-52) | same |

### Phase B — category enforcement, leaks, the occasion registry
| Step | State | Verified on tree | What | Proof, or what it waits for |
|---|---|---|---|---|
| B.11 | DONE | `a8993c1` | A new invitation cannot start from an excluded category (AR-04) | `verification-register.md` §2, fourteenth session |
| B.12 | DONE | `6482ac1` | An excluded category has no public page (AR-39) | same |
| B.6 | DONE | `1a7662a` | The design lock in the shared write path, both writers (AR-11, LK-20) | `verification-register.md` §2, fifteenth session |
| B.13 | DONE | `e399ad2` | The active period: one rule, pinned at its boundary (AR-40 for its rule) | same |
| B.10 | DONE | `ff06d27` | Authorization coverage pin (AR-02) | same |
| B.7 | DONE | `ef378a1` | A production process without object storage ends with code 1 (AR-13, LK-14) | `verification-register.md` §2, sixteenth session |
| B.3 | DONE | `ef378a1` | Only themes of active categories are offered, and the writers refuse the rest (AR-03, LK-03) | same |
| B.1 | DONE | `a716498` | Occasion registry: every category list is the registry read one way (LK-30; AR-49 for its duplicate, its missing page and its six synonyms; D-103) | `verification-register.md` §2, sixteenth session, third turn |
| **B.5** | **IN FLIGHT** (§2) | — | `robots.txt` and sitemap from the registry (LK-06) | §4; its prerequisite B.1 is done |
| B.14 | OPEN | — | Canonical signed-in first-run path and honest readiness strip | prerequisite B.11 (done) |
| B.15 | OPEN | — | Manage center consolidation and strict-schema fixes (AR-43, AR-45, AR-46, AR-47) | after B.14 |
| B.16 | OPEN | — | WhatsApp tone presets, sent filter, copy fallback, live link preview | prerequisite B.15 |
| B.9 | OPEN | — | Leak sweep as a release check (D-083 proposed) | last of the stage |
| B.2 | OWNER | — | Build-time rules for `/event-types` pages | Q-O16; default: treat the three as excluded |
| B.4 | OPEN | — | Clean-up of unused strings; the replacement showcase content is the owner's | the owner's content |
| B.8 | OWNER | — | Launch switch keeps checkout in rupiah | Q-O13; default: rupiah for everyone |

### After Phase B
| Steps | State | What they wait for |
|---|---|---|
| M1 → M8 → M2 (Phase D, as code) | OPEN after Phase B | labelled fictional provider answers; acceptance needs Q-O14 (a Mayar sandbox account) |
| E.1 to E.3 | OPEN after Phase B | — |
| C0 and every C step | OWNER | Q-O15 (where the engine and the jobs runner run), then Q-O17 |
| F.1, F.2, F.4, F.9 to F.12 | OWNER | legal texts, real accounts, the go decision, the deployment |

## 4. Next eligible steps, in order
1. **B.5, `robots.txt` and the sitemap from the registry** (LK-06; its row in `phases.md`). What step B.1 leaves ready for it: `activeOccasions()` and each occasion's `pages.eventType` in `lib/occasions/registry.ts` give every address under `/event-types` that may be listed, and an excluded occasion or an alias gives none. The guide cites `app/robots.ts`, `app/sitemap.ts` and `public/robots.txt` as planned files, absent until this step (step A.9 marked each citation): remove a citation's marking once its file exists.
2. **B.14 → B.15 → B.16 → B.9**, each from its row in `phases.md`.
3. After Phase B: **M1 → M8 → M2** as code, and **E.1 to E.3** (E.1 adds the five profiles and each occasion's `defaults` to the registry as data).

## 5. Update log (newest first)
- 2026-12-07 19:27 UTC, seventeenth session, first turn: **B.5 started.** The workspace was a stock scaffold with no repository (handoff §8, case 3); `develop` restored from the remote at `73b5e01`, the owner's merge of the sixteenth session, whose tree `db2e1d4` equals the tree that session ended at. The brief and the sixteenth session's three transcripts were read in full; the state they describe is the state of this page. Machine booted 19:22 UTC.
- 2026-12-07 17:52 UTC, sixteenth session, third turn: **B.1 DONE on tree `a716498`; A.13 DONE on tree `34a702a` (commit `0f4c4d2`).** Job `rust` passed on B.1's tree at 17:50 (566 s cold, two minutes of it beside a unit-suite run; 22 of 22; the engine's suite 153 of 153; creation 56 of 56), after `app` and `database`: the three jobs on one tree. AR-52 was reproduced on this machine (11 of 12 with the preview's address in the shell), removed in five test files and pinned by a new test: `pnpm test` 1027 of 1027 with the address. Nothing is in flight; the next step is B.5. Two memory writes failed (a platform fault): everything a new session needs is on this page and in the handoff's §8.
- 2026-12-07 17:44 UTC, sixteenth session, third turn: **B.1 is back on tree `a716498` (commit `6d00387`); A.12 DONE on tree `bf764b1` (commit `e297d6d`).** The turn started at 17:32 on the machine that booted at 17:23, with `.git` intact. The second turn's saved messages were copied out of the chat's history and replayed: 24 calls, 8 files, byte for byte. On tree `a716498`: `pnpm typecheck` exit 0; the step's three test files 21 of 21; creation vectors current; job `database` PASS (24 s, 15 of 15); job `app` PASS (213 s, 7 of 7, 1021 of 1021 on both clocks, 99 static pages), beside the running preview; five alias addresses answer 308 on the preview; job `rust` started 17:40. B.1's records of the second turn replayed with the new tree. The replay became a script with its test (A.12). The owner stated that bundles and artifacts cannot be downloaded: §1 and handoff §8 now name the working files as the only handover.
- 2026-12-07 17:28 UTC, sixteenth session, second turn: **the machine was replaced at 17:23, in the middle of job `app`; B.1 went with it.** A tool call answered "Terminal not found" and `uptime` then showed a machine seconds old. The working files were the turn's start again; `/vercel/share/work` and the artifacts folder were gone, with the toolchains and with commit `993ff05` (tree `ef40ca4`), B.1's implementation, whose bundle had not been handed over. Recovered so far: the restored files proven to be the first turn's tree `44738bd`; `develop` re-parented as `3e75761` (that tree on `582ae22`); `.gitignore` restored; `lib/occasions/registry.ts` written again; handoff §8 has the case. Not recovered: the derivations, the test, the records. Jobs ran on nothing that survives.
- 2026-12-07 17:10 UTC, sixteenth session, second turn: **B.1 started.** Between the turns the platform had replaced `.git` with its one-commit snapshot and `.gitignore` with its template (handoff §8, case 2); `develop` was restored from the bundle at `d9f61df` and the working files proven equal to tree `44738bd` before the first change. `origin/develop` is still `582ae22`: the owner has not merged the sixteenth session yet.
- 2026-12-07 17:00 UTC, sixteenth session: end of the turn's work. The session's commits on top of `582ae22`: `5ffacfb` (this page), `99a587c` (A.9), `60f0c35` (the records), then this page's last update; the bundle of the session ends at that last commit. The preview answers 200 on `/`, `/templates` and `/pricing` (fixture mode). B.1 was read ahead and not started: §4 holds what the documents answer and what is still to settle. Two stale status lines corrected (`README.md`, `phases.md`).
- 2026-12-07 17:00 UTC, sixteenth session: **B.7, B.3 and A.10 DONE on tree `ef378a1`.** Jobs `app` (217 s, 7 of 7, 1007 of 1007), `database` (21 s, 15 of 15) and `rust` (426 s cold, 22 of 22, 153 of 153) pass on the merged tree. Records written: `phases.md`, `audit-register.md` (AR-13's tree corrected, AR-03 and AR-26 closed), `leak-register.md` (the placeholder replaced), `verification-register.md` §1 and §2, `README.md`, the handoff prompt §1 and §4.
- 2026-12-07 16:52 UTC, sixteenth session: **A.9 DONE on tree `4689a54`** (commit `99a587c`). The narrowed check found 9 citations of 4 files that do not exist yet; each is marked; `pnpm test` 1014 of 1014.
- 2026-12-07 16:49 UTC, sixteenth session: jobs `app` and `database` pass on tree `ef378a1`; job `rust` started cold; A.9 started beside it.
- 2026-12-07 16:48 UTC, sixteenth session: this page created (commit `5ffacfb`). Checkpoint `582ae22` restored into a stock scaffold (handoff §8, case 3). Task "verify and record B.7, B.3 and A.10" started.

<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-11 — session 58: the repository is restored after the platform's snapshot, the feature and resource pages speak plainly, and `js.rs` is read beside V8
> WHAT: Worksheet of the fifty-eighth session. The platform replaced the repository between two turns; `develop` is restored as one commit that holds the fifty-seventh session whole. Step B.17's feature and resource pages in the voice of ADR-O34. The first half of the review's §5, item 1 (`js.rs`), with AR-88 new and open, and `rules.rs` lines 1 to 111. Job `rust` whole passes on the restored files.
> STATUS: DONE (handed off; what is left is in "Not done" below and in `docs/build/progress.md` §4)
> OWNER: Operator (the engineer session)
> DEPS: docs/build/progress.md, docs/build/phases.md (B.17), docs/build/audit-register.md (AR-88), docs/review/2026-12-11-review-of-sessions-44-to-48.md (§7), docs/build/engineer-handoff-prompt.md (§8, case 2), docs/build/decisions.md (ADR-O34)
> GREP: worklog, session 58, restore, snapshot, case 2, 645cffe, 9f9be07, B.17, feature pages, resource pages, ADR-O34, day-of log, js.rs, AR-88, Date.parse, fraction, Number, job rust
> UPDATED: 2026-12-11

## Goal of the session
The owner's words: continue from where the fifty-seventh session stopped; finish what is not done and not proven in the
phases and their records; rewrite the feature and resource pages. A failed memory write is not a blocker.

## Start state
- 14:24:40 UTC, the fifty-seventh session's machine, five minutes after that session's last message.
- **The platform's snapshot (handoff §8, case 2, no bundle):** branch `master`, one commit "Initial commit from v0"
  (`61c9ec6`), no remote, and the platform's `.gitignore` template in place of the project's. `.git` and `.gitignore`
  both carried 14:19 UTC, the minute the fifty-seventh session's turn ended.
- **The fifty-seventh session's seven commits were gone as objects** (`82dd0c9`, `34744b9`, `3342b20`, `11ce112`,
  `8c84050`, `2d44926`, `317f0e4`). Its files were all there.
- `develop` fetched again from GitHub: still `7bc85d1` (tree `ba649ba`). The fifty-seventh session is not on GitHub.
- `/vercel/share/work` was kept: the dependencies, PostgreSQL (running), the Rust toolchain (no build cache), the
  browser. The preview's server was up.
- Read: the fifty-seventh session's worksheet and last message, `progress.md` §4 and §5, the handoff's §8.

## Progress log
- **The restore (commit `645cffe`, tree `9f9be07`), 14:25:41 to 14:27 UTC.** Before any file was touched, the working
  files were staged into a separate index with the project's `.gitignore` taken from `7bc85d1`. The tree was
  `9f9be07f3a98f556bb34dc2b9ae5e6f40013ebab`: the tree the fifty-seventh session wrote down for its last commit. So
  nothing of that session was lost or changed: 19 files against `7bc85d1` (4 added, 15 changed). Then `.gitignore` was
  put back from `7bc85d1`, `bash scripts/dev/commit-identity.sh` was run, and the files went onto `7bc85d1` as one
  commit. `HEAD` stays on the platform's `master`; every commit of this session is made through a separate index.
- **Job `rust` whole, started 14:27:06 UTC on the files of tree `9f9be07`,** before any edit, as one background command
  (`CI_OUT=$WORK/ci-out-s58-rust bash scripts/ci/local.sh rust`). The build was cold. Its verdict is further down this log.
- **B.17, the feature and resource pages (commit `3f49bbc`, tree `e28b520`).** A script of exact replacements
  (`$WORK/s58/b17-features-resources.mjs`, outside the repository) that writes nothing unless every old text is found
  the expected number of times: 113 replacements in 116 places, 83 lines of `app/marketing-registry.ts`, all between
  lines 376 and 664. `summary`, `title` and `text` only. With those three fields masked, no changed line differs from
  the line it replaces, so every `needs` list, every `summaryNeeds` list and every availability is as it was.
  - Of the 28 feature pages, 25 changed. Donations and Stripe are about money and stand word for word. Multi-language
    was already written in this voice.
  - Of the 15 resource pages, the five with details changed (privacy and security, sales, help center, FAQ, contact).
    The ten one-line "not published" pages stand.
  - Left word for word: the summaries of event ticketing and payment processing and their money highlights, the FAQ's
    price line and package line, "Not listed by search engines", "Gift details can be restricted", the HTTPS line, and
    the shared "Not available, and not planned.", "Contact the team" and "CSV export".
  - The words: "you" for the host; "personal link" kept as the product's term; contractions with the typographic
    apostrophe, as in the fifty-seventh session's pages; "the day-of log" where the registry said "the log of the
    day", because that is what the dashboard calls it; British spelling kept.
- **The unit suite whole on those files, with job `app`'s placeholder environment: 1482 of 1482, 14:29:32 to 14:33:01
  UTC** (208 s beside the engine's cold build). Two documents were edited while it ran; the two test files that read
  them were run again afterwards: 8 of 8.
- **Read in a browser on the preview, 1297 by 802, dark mode, 14:32:51 to 14:33:04 UTC:** `/features/online-rsvps`
  (the new summary and three highlights; one screenshot looked at), `/resources/privacy-and-security` (the new summary
  and last highlight; the three kept lines unchanged), `/features/event-ticketing` (the money sentence unchanged, "What
  you can use today"). The second and third pages were read as text, not looked at.
- **The review's §5, item 1, first half (commit `12f4137`, tree `98446b4`).** `services/api/src/rsvp/js.rs` read whole
  beside the ECMAScript rules and zod 3.24.4's pattern. Six things agree (the review's §7). Two looked wrong and were
  run on Node 24.16.0 before anything was written: both differ from V8. **AR-88, new and open.** No engine file
  changed.

- **A wrong statement of this session, found and corrected by it.** The first version of AR-88, of the review's §7 and
  the message of commit `12f4137` said that no reply reaches the difference in `date_parse_ms`. The search for callers
  had looked for `date_parse_ms(`. Reading `rules.rs` lines 1 to 111 beside `rsvp-rules.ts` (the review's §8) showed
  `rsvp_deadline_passed` passing the function without a bracket; a search for the name then found four callers, not
  two. The RSVP deadline and an event's start and end are values a host writes. Run on Node 24.16.0: with the deadline
  `2026-11-06T18:00:00.0999999999+07:00` the two reply writers disagree on "closed" for 900 ms. The register, the
  review and `progress.md` are corrected; the commit message stands as it was written and is wrong on that point.
- **`rules.rs` lines 1 to 111 beside `rsvp-rules.ts`:** they agree, apart from AR-88 (the review's §8). Later, lines
  113 to 134 beside `event-eligibility.ts` lines 18 to 49: they agree.
- **Two wordings of the new copy the engineer would still change, left as they are because the suite and job `app`
  ran on them:** "Requests wait in a queue for the organiser to review" (open registration; the sentence before it says
  "you") and "they’re recorded as attending" (live attendance; "present" would not be mistaken for an RSVP answer).
- **Job `rust` whole on the files of tree `9f9be07`: PASS, 23 of 23 steps, 660 s, 14:27:06 to 14:38:06 UTC, cold, both
  halves in one run.** The migration, the pinned toolchain, fmt, clippy (121 s), the engine's suite (172 of 172;
  362 s), the contract check (57 s); the engine's binary and the end-to-end steps through both writers; the jobs
  binary, retention, payment, receipts and coupons; the feasibility crate's tests. It left no process running.
- **Job `app` whole on this session's code and copy, the preview stopped: PASS, 8 of 8 steps, 434 s, 14:39:26 to
  14:46:40 UTC.** The type check; the unit suite on the real clock and on the skewed one, 1482 of 1482 each; both
  manifest checks; the production build with the proxy, free of warnings; the refused start without object storage;
  the leak sweep, the five counted classes 0, 169 pages crawled in each language. The copy was taken at 14:39 UTC and
  held the registry of commit `3f49bbc` byte for byte. The preview's server was started again at 14:47 UTC.

## What this session learned
1. **The tree id in the last message is the proof that survives.** A turn's commits can be gone five minutes later.
   The working files and one tree id in the conversation were enough to show that nothing was lost.
2. **Compute the tree before touching a file.** `git show origin/develop:.gitignore > /tmp/x`, a separate index,
   `git read-tree origin/develop`, `git -c core.excludesFile=/tmp/x add -A -- . ':!.gitignore'`, `git write-tree`.
   Nothing in the project changes, and the answer says whether the restore is one commit.
3. **After a change to copy, run the unit suite whole,** not the files a search prints. Unset the five preview-only
   variables, then `. scripts/ci/lib.sh; ci_placeholder_env; pnpm test`. The summary's lines begin with `ℹ tests`.
4. **Start the long job first, on the restored files, and edit beside it.** The job reads a copy, so the tree it ran
   on is the one written down before the first edit.
5. **A reviewer runs each doubt on the engine the specification runs on.** One `node -e` with `Date.parse` and
   `Number` settled both doubts about `js.rs` before a word went into the register.
6. **Search for a function's name, not for its call.** `grep 'name('` misses every place that passes the function on
   (`.and_then(name)`). "No caller reaches it" is a claim about all callers; this session made it on half of them.

## Not done
- Job `rust` is done: see the progress log's last lines. It is owed again only after an engine file, a migration or
  an end-to-end script changes.
- Job `app` is done: see the progress log's last line. It is owed again after the next change to code or copy.
- **The rest of the review's §5, item 1:** `rules.rs` lines 135 to 563 and `rsvp-events.ts` were not read.
- **AR-88:** the engine's values are read from its source, not run. Nothing was fixed. Traced late in the session: the
  engine stores `joinedAt` with three digits (`rsvp/http.rs` line 271), and the editor's pickers write no fraction
  (`datetime-local.ts` line 115), so only a hand-made request stores the value that splits the two writers.
- **B.17's other remainder:** the English-only remainder in tests, scripts and documents (5,092 lines in 218 files at
  the fifty-seventh session's count; not counted again).
- Jobs `database` and `product-gates` and the fixture flows: not run. No migration, no writer and no flow's control
  changed.
- The memory file: not written.
- Nothing is pushed: the owner pushes.

## Next
`docs/build/progress.md` §4, first item.

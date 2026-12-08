<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-08 — Session 22: Phase C on hold for a server; the deployment kit and the preflight check
> WHAT: Worksheet of the ninth engineer session. Restores `develop` in a fresh sandbox at the owner's merge of the twenty-first session, reads the brief and that session's three transcripts in full, and takes the owner's new instruction: Phase C waits for a server, so its requirements are prepared now. Builds the part of step C0 that needs no server: the deployment kit under `deploy/` and the preflight check of a server's settings.
> STATUS: HANDED OFF after the second turn. Second turn: AR-58 closed in code (the engine's bind address; job `rust` PASS in full), the owner's four answers recorded (ADR-O29), the proxy file for a content network prepared. Step C0 is PREPARED and not done: the kit and the check are built and tested in the sandbox, and nothing has run on a server, because none exists. Nothing is in flight; the live state is `docs/build/progress.md` §2.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/phase-c-readiness.md, docs/build/engineer-handoff-prompt.md, docs/build/phases.md, docs/build/verification-register.md, docs/build/audit-register.md, docs/build/decisions.md, docs/build/open-questions.md, deploy/README.md, AGENTS.md
> GREP: worklog, session 22, Phase C, C0, server, deploy, kit, systemd, timer, caddy, preflight, settings, AR-58, AUD-10, LK-22, Q-O15, ADR-O28, D-110, docs link check, case 3
> UPDATED: 2026-12-08

## Session goal
The owner's instruction: read the brief and the previous session's transcripts in full, verify where that session stopped, continue the unfinished work, and write progress into the repository the moment a task starts and the moment it ends. Everything stays in the repository, each thing in its place; no bundle and no artifact is made. A failed memory write is a platform fault, not a blocker. **New in this session: Phase C is on hold until a server is bought to host the project; do the other work, or prepare everything Phase C needs, so the integration is smooth once the server is available.** The Mayar sandbox steps stay parked. No push, no deploy, nothing sent to Mayar. Fictional data only. English in everything written into the repository (ADR-O25).

## Start state (recorded before any change)
- Sandbox: a stock scaffold with no repository (handoff §8, **case 3**), on a machine booted 17:53 UTC. `git init -b develop`, a fetch of `origin/develop`, `git checkout -f -B develop origin/develop`; the ten untracked scaffold leftovers the handoff names were removed, each only after it was confirmed untracked.
- `git rev-parse --abbrev-ref HEAD`: `develop`
- `git rev-parse HEAD`: `816e620be6f330d4c0a48d67523882f7da3b78c5`, the owner's merge of the twenty-first session.
- `git rev-parse 'HEAD^{tree}'`: `611c562bf1f5e7f656dabe30ed0e92071182af91`
- `git status --short` after the leftovers were removed: nothing.
- **The remote holds session 21 in full.** Tree `611c562` is the tree that session's third turn reported at its end, so no bundle was needed.
- Tooling: `CI=true pnpm install --frozen-lockfile` exit 0 on pnpm 10.34.3 (13 s); PostgreSQL 16 on `127.0.0.1:5433`; the Rust toolchain under the session's work folder (installed, not used this turn).

## What the brief and the transcripts say, checked against the tree
- The pasted brief is the handoff prompt as it stood in an earlier session; `docs/build/progress.md` in the repository is the live state and wins, as the brief itself says. The two agree.
- Session 21's three turns, read in full: jobs `app` and `rust` on the merged tree with steps B.8 and B.18 closed, and step M1 (first turn); AR-57 fixed and the shared rule for the settled transaction's id, on a machine that was replaced (second turn); both settlement writers storing that id, all three jobs passing on tree `7afafea`, AR-57 confirmed on the real page (third turn). Its last report matches the merged tree. It left, in this order: the Mayar sandbox steps (parked), M8's shared vectors, `edit/editor.tsx` with B.16 part 4.
- **One thing that session left wrong, found by the docs link check:** its ledger line of 16:01 UTC cited the engine's test without its folder, so `node scripts/check-docs-links.mjs` failed on the merged tree. That session's last two turns did not run the check. Corrected in this session's first commit.

## Why this step, and not the next one of the list
The ledger's next buildable item was M8's shared vectors. The owner's message of this session names Phase C: it waits for a server, and its requirements are to be prepared. Step C0's own row says what was missing: "no deploy or schedule configuration is tracked today" (AUD-10). So the session took the part of C0 that needs no server. M8's shared vectors and `edit/editor.tsx` are untouched and stay next.

## Progress log
- [x] 17:53 to 17:55 UTC: `develop` restored at `816e620`; installs started in the background; the brief, the ledger, the rules, the newest worklog and the three transcripts read in full.
- [x] 17:55 to 17:57 UTC: Phase C's rows, Q-O15 and Q-O17, the runbook's §4, the engine's settings (`services/api/src/config.rs`, its README), the runner's usage, the storage rule, the country header and the proxy count read. Two facts that shaped the kit: the engine binds every interface (`services/api/src/main.rs`), and on a host that is not Vercel no header names a visitor's country unless `GEO_COUNTRY_HEADER` names one.
- [x] 17:57 UTC: the task written into `docs/build/progress.md` §2 as in flight, before the first file of the step.
- [x] 17:58:21 UTC: the pins first, red: `tests/c0-deploy-kit.test.ts` and `tests/c0-deploy-preflight.test.ts` could not load (the module and the kit were absent).
- [x] 17:59 to 18:00 UTC: `lib/deploy/preflight.ts`, `scripts/deploy/preflight.ts`, the four unit files, the proxy, the two settings templates. The engine's rules were read again in `services/api/src/config.rs` after the check was written: each rule of the check is one the engine states, in the same order.
- [x] 18:00:21 UTC: the preflight pin 10 of 10 on its first run with the module; the kit pin 6 of 8 (the two documents were not written yet). The command on the kit's own templates: exit 1, three refusals and one warning, exactly the blanks. `systemd-analyze verify` on the four unit files: three lines, each naming a program that is not installed in the sandbox; no directive refused.
- [x] 18:01 UTC: `deploy/README.md` and `docs/build/phase-c-readiness.md`. 18:01:39 UTC: both pins 18 of 18. 18:02:08 UTC: `pnpm typecheck` exit 0.
- [x] 18:02 UTC: the docs link check refused the commit: 5 unresolved. Four were the new page citing the kit's index in a form the checker resolves from the page's own folder; one was session 21's line. Both corrected; 0 unresolved in 2217 cited paths at 18:02:34 UTC.
- [x] 18:02:36 UTC: commit `e077f19`, tree `92c03ff`, exported once; job `app` started on the export with no server on port 3000.
- [x] 18:05 UTC: the command's exits by hand, on files outside the repository: 0 for the filled templates, 1 for a moved domain whose engine holds no owner tokens, 2 for a missing and for an unreadable file; no output holds a value.
- [x] 18:05:50 UTC: the order of the cutover, the pin first, red (1 of 12). 18:06:08 UTC: both pins 20 of 20; `pnpm typecheck` exit 0 at 18:06:21 UTC. The command's exits are pinned in the same file; that pin was green on its first run by design, since the command already behaved so.
- [x] 18:06:45 UTC: **job `app` PASS on one export of tree `92c03ff`** (248 s, 7 of 7 steps, the unit suite 1207 of 1207 on both clocks, 101 static pages, a production build free of warnings; no server on port 3000).
- [x] 18:07 UTC: the preview's server started again with its default settings; the read-ahead for AR-58 written into the ledger.
- [x] 18:10 to 18:11 UTC: the two engine units let the upload folder be absent; the read-ahead for M8 written into the ledger; the kit's index and the readiness page read again against `docs/build/phases.md` and trimmed to what it says.
- [x] 18:12:06 UTC: the engine's port, the pin first, red (1 of 12). 18:12:24 UTC: both pins 20 of 20; `pnpm typecheck` exit 0 at 18:12:53 UTC; `pnpm test` whole, 1209 of 1209 on the turn's last code (18:12:53 to 18:14:05 UTC).
- The turn's last line is in `docs/build/progress.md` §5.

**Second turn, from 19:04 UTC.** The owner answered the four decisions the first turn listed (a Linux server; uploads on its disk; a content network in front of it; backups, staging and alerts once the server exists) and asked for the open work to continue.
- [x] 19:04 to 19:06 UTC: the platform's snapshot again (handoff §8, case 2), on a machine booted 19:04 UTC; `/vercel/share/work` was still on its disk. The platform's `.gitignore` template replaced by the project's file; the working files then gave tree `30a532c`, the first turn's last tree. The remote's `develop` unchanged at `816e620`. PostgreSQL started on the kept data folder.
- [x] 19:06 UTC: the engine's dependencies started compiling in the background, from the working files, into the shared target folder. The job compiled only the engine itself afterwards: 284 s for the whole job, where a cold first half alone took 423 s in the twenty-first session.
- [x] 19:08 UTC: the task written into `docs/build/progress.md` §2 as in flight, before the first file of the step.
- [x] 19:09:08 UTC: the pins first, red: 17 of 23 over `tests/c0-deploy-kit.test.ts` and `tests/c0-deploy-preflight.test.ts`. The engine's own case was written in the same minute and was not seen red.
- [x] 19:10 UTC: `BIND_ADDRESS` in `services/api/src/config.rs`, bound in `services/api/src/main.rs`, its row in the engine's README; the kit's engine template names loopback; the preflight check reads the setting; the proxy file for a content network and the web template's lines. 19:10:40 UTC: the pins 23 of 23; `cargo fmt --check` clean.
- [x] 19:11 UTC: Caddy 2.11.9 fetched into the work folder and both proxy files read by it (`caddy adapt --validate`, exit 0). Its adapted form of the file for a content network shows the country header deleted for a peer outside the two ranges, before the request is handed on.
- [x] 19:11:11 to 19:15:55 UTC: **job `rust` PASS in full** on one export of the working files (23 steps ok, the engine's suite 155 of 155, the contract check current). Beside it: `pnpm typecheck` exit 0, and `pnpm test` whole, 1212 of 1212 (19:11:20 to 19:13:16 UTC).
- [x] 19:15:23 to 19:15:31 UTC: the engine started five ways on port 18080 and called on four addresses. Bound to loopback it refuses on the machine's other interface; with the default it answers there. The fifteen pairs of bound address and called name of loopback answer exactly as the preflight check says. A first try at 19:14 UTC printed "refused" in every cell and was thrown away: the job's contract step had just removed the binary, so nothing had been started.
- [x] 19:14 UTC: the docs link check named three citations of the kit's index written from the repository's root in pages under `docs/build`; corrected.
- [x] 19:13:03 to 19:17:46 UTC: **job `app` PASS** on its own export, beside job `rust` (283 s: every step ok, the unit suite 1212 of 1212 on both clocks, 101 static pages, a production build free of warnings).
- [x] 19:18:53 to 19:18:59 UTC: both proxy files run by Caddy in front of a stand-in that prints what it receives. The file for a content network takes a direct visitor's country header away and discards his forwarded address; with the caller in its lists it keeps the header and the forwarded address reads "visitor, network". **The plain file hands a visitor's country header on unchanged.** That is right only while no country header is named, so the plain file now says "leave `GEO_COUNTRY_HEADER` unset", and the check's warning for a named header beside a count of one says why.
- [x] 19:21:15 UTC: the proxy file read by the check, the pin first, red (13 of 15). 19:21:41 UTC: both pin files 24 of 24; `pnpm typecheck` exit 0 at 19:21:47 UTC. The command takes `--proxy <file>` (`scripts/deploy/preflight.ts`); with a country header named, the check says when the installed proxy file takes no header from a direct visitor, takes another header, holds two different lists, or still holds the documentation addresses. Each is a warning. Jobs `app` and `rust` ran before this change and not after it; the whole unit suite after it is in the ledger's §5.
- [x] Records: the ledger, `docs/build/decisions.md` (ADR-O29, D-111), `docs/build/open-questions.md` (Q-O15, Q-O25), `docs/build/phase-c-readiness.md`, `docs/build/audit-register.md` (AR-58), `docs/build/verification-register.md` §2, `docs/build/phases.md` (C0), the handoff, `docs/INDEX.md`. The turn's last line is in `docs/build/progress.md` §5.

## Decisions taken as the engineer (D-110; each is one place to change)
- **"A server to host the project" is read as one Linux server with systemd** that runs the web application, the engine, the runner and PostgreSQL. The unit files and the proxy assume it; the two templates and the check do not.
- **The runner is one pass on a timer, not the watching loop.** A failed pass is run again a minute later and its result is visible in `systemctl status`.
- **The engine and the runner read one settings file**; the web application reads its own. The check reads the two together.
- **The upload store defaults to the server's disk**, with the written decision the web application asks for. One server whose disk stays is the case that setting was made for; a bucket is six lines.
- **Caddy is the reverse proxy**, for the certificate it obtains by itself. The web application listens on loopback.
- **The engine's port is closed by the firewall, and no bind address was added to the engine in this turn** (AR-58). A change under `services/api` needs job `rust` behind it, and the engine would have compiled cold on a new machine.
- **The check refuses nothing the programs accept.** Each refusal is a rule the code or the engine's README states; what only misbehaves is a warning, and a warning never fails the check.
- **As shipped, every domain stays on the web application's writer.** Step C0 moves none.

Second turn (D-111; each is one place to change):
- **The engine's default stays every interface**; the kit names loopback. A changed default would silently break a container that relies on it.
- **The check warns about an engine that answers beyond loopback and does not refuse it**: with the web application on another machine that is the right setting.
- **"I will use a CDN" is read as a network in front of the whole site**, so it is a proxy to count and the source of the country header.
- **The proxy file for a content network ships with documentation addresses**: it believes nobody until the network's own ranges are entered. No network is guessed, and the example header stays commented out in the web template.
- **Backups, staging and alerts get no file now**: the owner sets them up once the server exists.

## Files changed
- New: the folder `deploy/` (its index, four unit files, the proxy, two settings templates), `lib/deploy/preflight.ts`, `scripts/deploy/preflight.ts`, `tests/c0-deploy-kit.test.ts`, `tests/c0-deploy-preflight.test.ts`, `docs/build/phase-c-readiness.md`, this worklog.
- Documents: the ledger, `docs/build/phases.md` (C0), `docs/build/production-runbook.md` (§4), `docs/build/open-questions.md` (Q-O15), `docs/build/decisions.md` (ADR-O28, D-110), `docs/build/audit-register.md` (AR-58), `docs/build/verification-register.md` (§2, and AUD-10's row), the handoff, `docs/INDEX.md`.
- No file the application imports changed, and no file under `services/api`.
- **Second turn.** The engine: `services/api/src/config.rs`, `services/api/src/main.rs`, `services/api/tests/http_contract.rs`, `services/api/README.md`. The kit: new `deploy/caddy/Caddyfile.behind-cdn`; `deploy/caddy/Caddyfile`, `deploy/env/engine.env.example`, `deploy/env/web.env.example`, `deploy/systemd/invitesion-api.service`, `deploy/README.md`. The check, its command and its pins: `lib/deploy/preflight.ts`, `scripts/deploy/preflight.ts`, `tests/c0-deploy-kit.test.ts`, `tests/c0-deploy-preflight.test.ts`. Documents: the ledger, `docs/build/decisions.md`, `docs/build/open-questions.md`, `docs/build/phase-c-readiness.md`, `docs/build/audit-register.md`, `docs/build/verification-register.md`, `docs/build/phases.md`, the handoff, `docs/INDEX.md`, this worklog. No file the application imports changed.

## Blockers and notes
- **Nothing ran on a server. Nothing was deployed.** The unit files were parsed by `systemd-analyze verify` in the sandbox and held to the code by a test; that is not a start.
- **AR-58 is closed in code since the second turn:** the engine binds the address `BIND_ADDRESS` names and the kit names loopback; the firewall stays as the second lock. As the first turn left it: the engine listens on every interface, the kit's firewall rule closes its port, and the remedy in code is a bind address in the engine's settings.
- **What the sandbox could not show for AR-58:** a call from a second machine. The machine's own other interface stood in for it; step C0 on the server is where it is seen.
- **Still the owner's, after the answers of the second turn (ADR-O29):** which server and whether it hosts everything; which content network (Q-O25); the order of the domains (Q-O17). Uploads stay on the disk; backups, a second environment and alerts come once the server exists. As the first turn listed them: which server and whether it hosts everything; where uploads are kept; what names a visitor's country; the order of the domains (Q-O17); backups, a second environment, alerts. `docs/build/phase-c-readiness.md` §5 lists each with the default the kit assumes.
- **No bundle was made**, as the owner asked. The commits are local on `develop`; what carries the work is the working files as they stand when the turn ends.
- **Run `node scripts/check-docs-links.mjs` before a turn ends.** The unit suite does not run it, and the merged tree carried one unresolved citation for a session.
- **Found on re-reading the kit, and corrected at 18:11 UTC:** the two engine units named the upload folder as a path they may write, and systemd fails a unit whose such path does not exist. On a server that keeps uploads in a bucket the folder would be absent and neither unit would start. The path now carries the leading minus that lets it be absent. No test could have found it; it is the kind of mistake step C0's own acceptance exists for.
- **A memory write was tried once, at 18:09 UTC, and failed with the platform's error.** It left nothing in the repository. Everything a next session needs is in `docs/build/progress.md` and in the handoff.
- **Job `app` ran on the first commit's tree, `92c03ff`.** The commits after it add to the preflight check (the order of the cutover, the engine's port), with their pins, and correct two unit files; `pnpm typecheck` and the whole unit suite (1209 of 1209) ran on the last of them in the repository. Nothing the application imports differs between the two.

## Next action (for the next session)
1. Read `docs/build/progress.md` §2: nothing is in flight, and "Left to do" is the order.
2. When the owner's server exists: `docs/build/phase-c-readiness.md` §7, then `deploy/README.md`.
3. Buildable before that: M8's shared vectors; then `edit/editor.tsx` together with B.16 part 4. The bind address for the engine (AR-58) is done since the second turn. On the day the server exists, ask the owner two things: which server, and which content network (Q-O25).
4. The Mayar sandbox steps stay parked until the owner says the account is verified.

## Third turn (2026-12-08, started 19:36 UTC on a machine booted at 19:35:33 UTC)
**Started from:** `.git` intact (handoff §8, case 1); `develop` at `1aad040`, tree `57e0e28`, equal to the working files.

**The owner's answer:** the content network is Cloudflare, and the server runs the web application, the engine and what else the project needs (ADR-O30; the readings are D-112).

**Done, in the order of work:**
1. **Cloudflare in the kit, the pins first** (red at 19:38:18 UTC, one case in each file; 24 of 24 at 19:38:44 UTC). `deploy/caddy/Caddyfile.behind-cdn` holds Cloudflare's 22 published ranges in both lists, read at 19:36:59 UTC and compared with the fetched list by `diff`; Caddy 2.11.9 accepts the file. `deploy/env/web.env.example` and `deploy/README.md` name Cloudflare.
2. **A finding from Cloudflare's own page, AR-59 (open):** its address ranges are shared by all its customers, so the ranges are not proof that a request came through this site's zone. The choice that closes it is the owner's (Q-O26): Authenticated Origin Pulls, or a tunnel.
3. **Step M8's shared vectors:** `contracts/vectors/mayar-answers.json` (three base answers, seventeen cases), read by `tests/mayar-adapter.test.ts` (22 of 22). Not seen red before the file existed; shown to bite three ways afterwards (`docs/build/verification-register.md` §2).
4. **`edit/editor.tsx`, its frame and first screen in English:** 82 flagged lines became 28; the recorded remainder is lowered; one pin follows the first screen's title. Looked at in a browser as the fixture host: the English title, three groups and fourteen cards, no error in the page.
5. **One command for the server day, the pin first** (red at 19:49:04 UTC, 3 of 3 at 19:49:30 UTC): `scripts/deploy/cloudflare-ranges.ts` compares both lists of a proxy file with the lists Cloudflare publishes. Run for real: the shipped file equals the published list (exit 0); a changed copy is told what to add and to remove (exit 1).

**The whole unit suite on the turn's last code:** 1217 of 1217 (19:49:56 to 19:51:10 UTC); `pnpm typecheck` exit 0. **Commits on `develop`:** `2b7cd22`, `318a633`, then the command with its records.

**Checks:** `docs/build/verification-register.md` §2 has the table; `docs/build/progress.md` §5 has the whole unit suite and the two document checks on the turn's last files. Jobs `app`, `database` and `rust` did not run.

**Left to do, in order:** the per-section forms of `edit/editor.tsx` (28 flagged lines, about two hundred strings), then B.16, part 4 (the link preview); `docs/build/progress.md` §2 has the read-ahead for both. On the server day: which server, and Q-O26.

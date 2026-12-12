<!-- SUMMARY (first 7 lines — greppable) -->
# phase-c-readiness.md — what Phase C needs, what is prepared, what the owner still decides
> WHAT: The one page for the day the owner's server exists: what the server must have, what the owner brings, what the repository already holds for step C0 (the deployment kit and the preflight check), the order of the cutover, and every decision and finding that is still open. Written while Phase C is on hold, so the cutover starts without a search.
> STATUS: PREPARED, NOTHING DEPLOYED (twenty-second session, 2026-12-08). The kit and the check are built and tested in the sandbox; no server exists, so step C0 is not done and none of it has run on one. Second turn of that session: the owner answered four of §5's five points (ADR-O29); the engine has a bind address and the kit names loopback (AR-58); a proxy file for a content network is prepared, and Caddy itself has read both proxy files.
> OWNER: Operator (engineer); the owner decides §5
> DEPS: phases.md, production-runbook.md, decisions.md, open-questions.md, audit-register.md, ../../deploy/README.md, ../../services/api/README.md
> GREP: Phase C, C0, readiness, server, cutover, deploy, kit, preflight, systemd, sizing, firewall, AR-58, AUD-10, LK-22, Q-O15, Q-O17, Q-O25, ADR-O28, ADR-O29, D-110, D-111, BIND_ADDRESS, CDN, content network
> UPDATED: 2026-12-12 UTC (session 68: C4 settings preparation, nothing deployed). Previously 2026-12-08.

**C4 setting:** `FLAG_OCCASION_PROFILES` is read independently by the engine at creation. The two templates now state the existing off default. The preflight refuses malformed values, warns when values differ before C4 and refuses a mismatch with the Rust content writer. Verify the settings in the running processes as well. The owner has not decided this launch value.

## 1. What the owner said, and what it settles
On 2026-12-08 the owner put Phase C on hold until a server is bought to host the project, and asked that everything Phase C needs is prepared meanwhile (ADR-O28). That answers the first half of Q-O15: the engine and the jobs runner run on a server the owner buys, beside the database. It does not settle which server, the order of the domains (Q-O17), or the points of §5.

Later the same day, in the session's second turn, the owner answered four of §5's five points (ADR-O29): the server is a Linux server; uploads stay on its disk, as the kit assumed; a content network (CDN) stands in front of it; backups, a second environment for staging and alerts are set up once the server exists. One new question follows from the third answer, **which content network (Q-O25)**: its name decides the header that names a visitor's country, the address ranges the proxy believes, the firewall rule for the web ports and how the server gets its certificate.

Phase C has eight steps (`phases.md`). **C0** deploys the engine and the jobs runner; **C1 to C5** move one domain each to the engine with one setting; **C6** adds the guest's remaining facts, with one additive migration; **C7** makes production refuse the earlier writer. Only C0 needs new files, and those are what this session prepared. C1 to C5 need no code: each is one line of the settings and its checks.

## 2. What must exist before step C0
| Needed | Who brings it | State |
|---|---|---|
| A Linux server with systemd, reachable by SSH, with a public address | the owner | not bought; **Linux is decided** (ADR-O29) |
| A name for the site, and its DNS record pointing at the server | the owner | not chosen |
| PostgreSQL 16, Node.js 24, Caddy 2 on the server; the Rust release `services/api/rust-toolchain.toml` names where the binaries are built | whoever sets the server up | listed in `../../deploy/README.md` |
| The production keys of the sign-in provider, and its issuer and key address for the engine's owner tokens | the owner | not issued |
| Two random secrets of at least 32 bytes: the service secret and the guest pass secret | generated on the server | never committed |
| Where uploads are kept: the server's disk, or a bucket | the owner | **decided: the server's disk** (ADR-O29), as the kit's templates say |
| A content network in front of the server, with its published address ranges and the header it sets for a visitor's country | the owner | **decided: Cloudflare** (ADR-O29, ADR-O30); the kit holds its published address ranges and its country header (twenty-second session, third turn). **Open: how the server knows a request came through this site's zone, not merely from a Cloudflare address** (Q-O26, AR-59) |
| Unit files, a schedule for the runner, a reverse proxy, settings templates | the repository | **prepared**: `deploy/` |
| A check of the settings before anything starts | the repository | **prepared**: `scripts/deploy/preflight.ts` |

## 3. What is prepared
| Piece | Where | Proof in the sandbox |
|---|---|---|
| The engine as a service, the runner as one pass with a timer, the web application on loopback | `deploy/systemd/` | `tests/c0-deploy-kit.test.ts`: each unit starts a binary `services/api/Cargo.toml` declares, the timer schedules the runner once a minute, the runner is never left watching. `systemd-analyze verify` named only the three programs that are not installed in the sandbox |
| The one public door | `deploy/caddy/Caddyfile` | the same test: one target, the web application; the engine's port is named nowhere. Caddy 2.11.9 accepts the file (`caddy adapt --validate`, second turn) |
| The same door behind a content network | `deploy/caddy/Caddyfile.behind-cdn` | the same test: one target; one list of ranges for whose forwarded address is believed and whose country header is kept; documentation addresses as shipped, so it believes nobody; the header is the one the web template names. Caddy 2.11.9 accepts it. Run in the sandbox in front of a stand-in, it took a direct visitor's country header away and discarded his forwarded address, and it kept both for a caller inside its lists (`verification-register.md` §2) |
| The engine's settings, complete | `deploy/env/engine.env.example` | the same test: every setting `services/api/src/config.rs`, the runner and the engine's README name is in the template |
| The web application's settings for a cutover | `deploy/env/web.env.example` | the same test: it invents no setting, holds no secret, and as shipped is refused for exactly its three blanks |
| The preflight check | `lib/deploy/preflight.ts`, run by `scripts/deploy/preflight.ts` | `tests/c0-deploy-preflight.test.ts`: it refuses what the engine and the web application refuse, and what is right in each file and wrong as a pair |
| The order of work on the server | `../../deploy/README.md` | read against the scripts it names; never run |

**What the check catches that nothing else does.** Each program refuses its own wrong settings when it starts. Six mistakes refuse nothing, because each file is right alone: an engine address that names a port of the server the engine does not listen on (every moved write fails); an engine address on one name of loopback while the engine binds the other, or binds an address that is not loopback at all (the same); two service secrets that differ (every moved write is refused at run time); a moved domain whose host operations need owner tokens the engine does not hold (they answer 503); a guest pass secret that differs (no pass scans at the desk); and a runner that looks for uploads in another place than the web application writes them (no image ever gets its variants). The check reads the two files together and names each. It also warns, without refusing, about what works and is probably not meant: a domain moved before the step it waits for (the order of C1 to C4), an engine that answers beyond loopback, no header that names a visitor's country or a name the web application cannot read as one, an unstated count of proxies or a count of one beside a network that names the country, and settlement moved with no thought of the runner's timer. Given the installed proxy file as a third argument (`--proxy`), it also says when a country header is named and that file would let a visitor write it: the plain proxy file hands a visitor's own headers on.

## 4. Sizing, as far as the sandbox shows it
These are observations from this repository's own jobs, not a load test. The sandbox has 2 cores and 4 GB. On it the production build of the web application, the whole unit suite and the engine's compile each fit, one at a time; a production build beside the running preview once ended the preview (AR-54). So: **2 cores and 4 GB is the floor for building on the server itself; build the binaries elsewhere, or add memory, before running anything beside a build.** The engine and the runner are small beside the web application. Disk: the repository with its dependencies and one build, the engine's build output, PostgreSQL's data and, with the disk as the store, every upload with its variants. What real traffic needs is not known; the staging rehearsal of Phase F is where it is measured.

## 5. Still the owner's to decide
| # | Decision | Default the kit assumes | Where it changes |
|---|---|---|---|
| a | **Which server, and whether it hosts everything** (the web application, the engine, the runner, the database). **Answered in part (ADR-O29): a Linux server.** Which one, and whether all four run on it, is still open | one server for all four (D-110) | the unit files and the proxy; the templates and the check stay |
| b | **Where uploads are kept. DECIDED (ADR-O29): the server's disk**, as the kit assumed | the server's disk, with the written decision the web application asks for | nothing changes. With the disk as the store, the backup of (e) has to cover the upload folder beside the database |
| c | **What names a visitor's country. DECIDED (ADR-O29): a content network stands in front of the server**, and the country it names chooses the currency (ADR-O26). **Which network is the new question (Q-O25)** | none until the network is named: every visitor is quoted in rupiah | the proxy file (`deploy/caddy/Caddyfile.behind-cdn`), two lines of the web template and one firewall rule, set together (`../../deploy/README.md`, "Behind a content network") |
| d | **The order of the domains, and what the preview runs** (Q-O17) | views, replies and wishes, the roster, content, settlement; the preview keeps its stand-in | `phases.md`, C1 to C5 |
| e | **Backups, a second environment for "staging first", and who is told when a unit fails. DECIDED (ADR-O29): set up later, once the server exists.** Recommended: before the first paying host, because the database and every upload then live on one disk | none of the three is written, on the owner's word | `../../deploy/README.md`, last section |

## 6. Findings this preparation registered
- **AR-58: the engine listened on every interface. CLOSED in code in the twenty-second session's second turn.** `services/api/src/main.rs` bound `0.0.0.0`, so on a server with a public address its port answered from outside unless a firewall closed it, and step C0 asks for "privately beside the database". The engine now binds the address `BIND_ADDRESS` names (`services/api/src/config.rs`; a name, a port or brackets are refused at start). Unset it is still every interface, because a container's port mapping needs that; the kit's `engine.env` names `127.0.0.1`, and the preflight check says when the setting is unset, names an address other machines reach, or names an address the web application does not call. The firewall (`ufw default deny incoming`, then SSH and the two web ports) stays as the second lock. `tests/c0-deploy-kit.test.ts` holds the engine, the template and both documents together.
- **AUD-10 is half closed:** deploy and schedule configuration is tracked now; it is not deployed. **LK-22 stays open** until the timer runs on a server and a paid order has its receipt.

## 7. The day the server exists
1. Name the server (§5 a). The content network is named: Cloudflare (ADR-O30; Q-O25 is answered). Choose between Authenticated Origin Pulls and a Cloudflare Tunnel (Q-O26; AR-59 says why), and compare the proxy file with Cloudflare's two published lists (`npx tsx scripts/deploy/cloudflare-ranges.ts`, exit 0 when they are equal): when they differ from `deploy/caddy/Caddyfile.behind-cdn`, the file and its pin change together (`../../deploy/README.md`, "Behind a content network"). (d) can wait for the first rehearsal, and (e) is set up once the server runs.
2. Follow `../../deploy/README.md`, "The order, once". Step 4 there is the preflight check; nothing starts before it accepts.
3. Record step C0's three acceptance points in `verification-register.md` §2, then set C0 to DONE in `phases.md` and in `progress.md`.
4. Then C1: one line in the web application's settings, the check, a restart, that domain's checks (`production-runbook.md` §4).

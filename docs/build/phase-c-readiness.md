<!-- SUMMARY (first 7 lines — greppable) -->
# phase-c-readiness.md — what Phase C needs, what is prepared, what the owner still decides
> WHAT: The one page for the day the owner's server exists: what the server must have, what the owner brings, what the repository already holds for step C0 (the deployment kit and the preflight check), the order of the cutover, and every decision and finding that is still open. Written while Phase C is on hold, so the cutover starts without a search.
> STATUS: PREPARED, NOTHING DEPLOYED (twenty-second session, 2026-12-08). The kit and the check are built and tested in the sandbox; no server exists, so step C0 is not done and none of it has run on one.
> OWNER: Operator (engineer); the owner decides §5
> DEPS: phases.md, production-runbook.md, decisions.md, open-questions.md, audit-register.md, ../../deploy/README.md, ../../services/api/README.md
> GREP: Phase C, C0, readiness, server, cutover, deploy, kit, preflight, systemd, sizing, firewall, AR-58, AUD-10, LK-22, Q-O15, Q-O17, ADR-O28, D-110
> UPDATED: 2026-12-08

## 1. What the owner said, and what it settles
On 2026-12-08 the owner put Phase C on hold until a server is bought to host the project, and asked that everything Phase C needs is prepared meanwhile (ADR-O28). That answers the first half of Q-O15: the engine and the jobs runner run on a server the owner buys, beside the database. It does not settle which server, the order of the domains (Q-O17), or the points of §5.

Phase C has eight steps (`phases.md`). **C0** deploys the engine and the jobs runner; **C1 to C5** move one domain each to the engine with one setting; **C6** adds the guest's remaining facts, with one additive migration; **C7** makes production refuse the earlier writer. Only C0 needs new files, and those are what this session prepared. C1 to C5 need no code: each is one line of the settings and its checks.

## 2. What must exist before step C0
| Needed | Who brings it | State |
|---|---|---|
| A Linux server with systemd, reachable by SSH, with a public address | the owner | not bought |
| A name for the site, and its DNS record pointing at the server | the owner | not chosen |
| PostgreSQL 16, Node.js 24, Caddy 2 on the server; the Rust release `services/api/rust-toolchain.toml` names where the binaries are built | whoever sets the server up | listed in `../../deploy/README.md` |
| The production keys of the sign-in provider, and its issuer and key address for the engine's owner tokens | the owner | not issued |
| Two random secrets of at least 32 bytes: the service secret and the guest pass secret | generated on the server | never committed |
| Where uploads are kept: the server's disk, or a bucket | the owner (§5) | the kit defaults to the disk |
| Unit files, a schedule for the runner, a reverse proxy, settings templates | the repository | **prepared**: `deploy/` |
| A check of the settings before anything starts | the repository | **prepared**: `scripts/deploy/preflight.ts` |

## 3. What is prepared
| Piece | Where | Proof in the sandbox |
|---|---|---|
| The engine as a service, the runner as one pass with a timer, the web application on loopback | `deploy/systemd/` | `tests/c0-deploy-kit.test.ts`: each unit starts a binary `services/api/Cargo.toml` declares, the timer schedules the runner once a minute, the runner is never left watching. `systemd-analyze verify` named only the three programs that are not installed in the sandbox |
| The one public door | `deploy/caddy/Caddyfile` | the same test: one target, the web application; the engine's port is named nowhere |
| The engine's settings, complete | `deploy/env/engine.env.example` | the same test: every setting `services/api/src/config.rs`, the runner and the engine's README name is in the template |
| The web application's settings for a cutover | `deploy/env/web.env.example` | the same test: it invents no setting, holds no secret, and as shipped is refused for exactly its three blanks |
| The preflight check | `lib/deploy/preflight.ts`, run by `scripts/deploy/preflight.ts` | `tests/c0-deploy-preflight.test.ts`: it refuses what the engine and the web application refuse, and what is right in each file and wrong as a pair |
| The order of work on the server | `../../deploy/README.md` | read against the scripts it names; never run |

**What the check catches that nothing else does.** Each program refuses its own wrong settings when it starts. Five mistakes refuse nothing, because each file is right alone: an engine address that names a port of the server the engine does not listen on (every moved write fails); two service secrets that differ (every moved write is refused at run time); a moved domain whose host operations need owner tokens the engine does not hold (they answer 503); a guest pass secret that differs (no pass scans at the desk); and a runner that looks for uploads in another place than the web application writes them (no image ever gets its variants). The check reads the two files together and names each. It also warns, without refusing, about what works and is probably not meant: a domain moved before the step it waits for (the order of C1 to C4), no header that names a visitor's country, an unstated count of proxies, and settlement moved with no thought of the runner's timer.

## 4. Sizing, as far as the sandbox shows it
These are observations from this repository's own jobs, not a load test. The sandbox has 2 cores and 4 GB. On it the production build of the web application, the whole unit suite and the engine's compile each fit, one at a time; a production build beside the running preview once ended the preview (AR-54). So: **2 cores and 4 GB is the floor for building on the server itself; build the binaries elsewhere, or add memory, before running anything beside a build.** The engine and the runner are small beside the web application. Disk: the repository with its dependencies and one build, the engine's build output, PostgreSQL's data and, with the disk as the store, every upload with its variants. What real traffic needs is not known; the staging rehearsal of Phase F is where it is measured.

## 5. Still the owner's to decide
| # | Decision | Default the kit assumes | Where it changes |
|---|---|---|---|
| a | **Which server, and whether it hosts everything** (the web application, the engine, the runner, the database) | one server for all four (D-110) | the unit files and the proxy; the templates and the check stay |
| b | **Where uploads are kept** | the server's disk, with the written decision the web application asks for | six lines in the two templates |
| c | **What names a visitor's country.** The currency follows the country (ADR-O26). On a server of your own no trusted header exists unless a network in front of it sets one | none: every visitor is quoted in rupiah | one line of the web template |
| d | **The order of the domains, and what the preview runs** (Q-O17) | views, replies and wishes, the roster, content, settlement; the preview keeps its stand-in | `phases.md`, C1 to C5 |
| e | **Backups, a second environment for "staging first", and who is told when a unit fails** | none of the three is written | `../../deploy/README.md`, last section |

## 6. Findings this preparation registered
- **AR-58: the engine listens on every interface.** `services/api/src/main.rs` binds `0.0.0.0`, so on a server with a public address its port answers from outside unless a firewall closes it. Step C0 asks for "privately beside the database". The kit closes it with the firewall (`ufw default deny incoming`, then SSH and the two web ports); the remedy in code is a bind address in the engine's settings, test first, which this session did not build because it needs the engine's whole job behind it. `tests/c0-deploy-kit.test.ts` pins the bind as it is today, so the kit, this page and the test change together when it is fixed.
- **AUD-10 is half closed:** deploy and schedule configuration is tracked now; it is not deployed. **LK-22 stays open** until the timer runs on a server and a paid order has its receipt.

## 7. The day the server exists
1. Answer §5 (a) to (c); the rest can wait for the first rehearsal.
2. Follow `../../deploy/README.md`, "The order, once". Step 4 there is the preflight check; nothing starts before it accepts.
3. Record step C0's three acceptance points in `verification-register.md` §2, then set C0 to DONE in `phases.md` and in `progress.md`.
4. Then C1: one line in the web application's settings, the check, a restart, that domain's checks (`production-runbook.md` §4).

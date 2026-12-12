<!-- SUMMARY (first 7 lines — greppable) -->
# deploy/ — the deployment kit for one server (Phase C, step C0)
> WHAT: Everything step C0 needs that can be written before the server exists: the unit files of the engine, of the jobs runner with its schedule and of the web application, the reverse proxy, the two settings templates, and the order to use them in. `scripts/deploy/preflight.ts` checks a server's settings before anything starts.
> STATUS: PREPARED, NEVER RUN. No file here has been started on a server. `tests/c0-deploy-kit.test.ts` holds the kit to the code it deploys; `systemd-analyze verify` in the sandbox named nothing but the three programs that are not installed there.
> OWNER: Operator (engineer); the owner runs it on the server
> DEPS: docs/build/phase-c-readiness.md, docs/build/phases.md, docs/build/production-runbook.md, services/api/README.md, .env.example
> GREP: deploy, kit, systemd, unit, timer, caddy, reverse proxy, firewall, ufw, preflight, engine.env, web.env, C0, AR-58, LK-22, AUD-10, BIND_ADDRESS, CDN, content network, ADR-O29, Q-O25
> UPDATED: 2026-12-12 UTC (session 68: web and engine profile parity, no cutover). Previously 2026-12-08.

## What this is
The owner holds Phase C until a server is bought to host the project (2026-12-08, ADR-O28). This folder is the part of step C0 that needs no server: the configuration that was tracked nowhere (AUD-10). The requirements, the sizing and what is still undecided are in `docs/build/phase-c-readiness.md`; this page is the order of work on the server.

**It assumes one Linux server with systemd** that runs the web application, the engine, the jobs runner and PostgreSQL together. That is the engineer's reading of "a server to host the project" (D-110) and one place to change: on another shape of hosting the settings templates and the preflight check stay as they are, and the unit files and the proxy are replaced.

## The files
| File | What it is |
|---|---|
| `deploy/systemd/invitesion-api.service` | The engine (`invitesion-api`), restarted when it fails |
| `deploy/systemd/invitesion-jobs.service` | One pass of the jobs runner (`invitesion-jobs`): image variants, receipts, purges, the settlement outbox |
| `deploy/systemd/invitesion-jobs.timer` | Its schedule: one pass a minute. Enabling it is what closes LK-22 |
| `deploy/systemd/invitesion-web.service` | The web application (`next start`) on loopback |
| `deploy/caddy/Caddyfile` | The one public door: the certificate, and every request to the web application |
| `deploy/caddy/Caddyfile.behind-cdn` | The same door behind a content network (ADR-O29): it believes a forwarded address from the network alone, and takes the country header from anyone else |
| `deploy/env/engine.env.example` | Every setting the engine and the runner read; both units read one file |
| `deploy/env/web.env.example` | The settings of the web application that a cutover touches |
| `scripts/deploy/preflight.ts` | Reads both settings files and says what would refuse to start or silently misbehave |

## Where things live on the server
| Path | Holds |
|---|---|
| `/opt/invitesion/app` | The repository at the release's commit, with its build |
| `/opt/invitesion/bin` | The two binaries, `invitesion-api` and `invitesion-jobs` |
| `/etc/invitesion` | `engine.env` and `web.env`: owner root, group `invitesion`, mode 0640 |
| `/var/lib/invitesion/uploads` | The upload store, when the disk is the store |

One system user, `invitesion`, runs all three programs. PostgreSQL runs on the same server and listens on loopback.

## The order, once
1. **The server's software:** PostgreSQL 16, Node.js 24, the release this repository's jobs ran on in the sandbox, installed for the whole system (the units find `node` on the system path, not in a home directory), Caddy 2, and the Rust release `services/api/rust-toolchain.toml` names where the binaries are built. `corepack enable` gives the pnpm release `package.json` pins.
2. **The user and the folders:**
   ```
   useradd --system --home /opt/invitesion --shell /usr/sbin/nologin invitesion
   install -d -o invitesion -g invitesion /opt/invitesion/app /opt/invitesion/bin /var/lib/invitesion/uploads
   install -d -o root -g invitesion -m 0750 /etc/invitesion
   ```
3. **The code and the binaries**, as `invitesion`, in `/opt/invitesion/app`:
   ```
   CI=true pnpm install --frozen-lockfile
   (cd services/api && SQLX_OFFLINE=true cargo build --locked --release --bin invitesion-api --bin invitesion-jobs)
   install -m 0755 services/api/target/release/invitesion-api services/api/target/release/invitesion-jobs /opt/invitesion/bin/
   ```
4. **The settings:** copy the two templates to `/etc/invitesion` without `.example`, fill the empty lines, then check them. Keep `FLAG_OCCASION_PROFILES` consistent in both files. Creation reads it in Rust as well as in the web application; unset means off. Invalid values are refused. A mismatch warns while content stays on Next.js and blocks moving it to Rust. This does not approve F.5 or inspect a running service. Nothing starts before this prints `accepted`:
   ```
   npx tsx scripts/deploy/preflight.ts --web /etc/invitesion/web.env --engine /etc/invitesion/engine.env
   ```
5. **The database:** create its role and its database, then migrate and seed the theme catalog with the web application's settings loaded:
   ```
   set -a && . /etc/invitesion/web.env && set +a && pnpm db:migrate && pnpm db:seed:templates
   ```
6. **The build**, with the same settings loaded, because the `NEXT_PUBLIC_` settings are written into it: `pnpm build`.
7. **The units:** copy the four files of `deploy/systemd` to `/etc/systemd/system`, then:
   ```
   systemd-analyze verify /etc/systemd/system/invitesion-*.service /etc/systemd/system/invitesion-jobs.timer
   systemctl daemon-reload
   systemctl enable --now invitesion-api invitesion-web invitesion-jobs.timer
   ```
8. **The proxy:** put the site's name into the Caddyfile once its DNS record points at the server, install it as `/etc/caddy/Caddyfile`, then `systemctl reload caddy`.
9. **The firewall** (next section), before the server is announced anywhere.
10. **Step C0's acceptance** (`docs/build/phases.md`, C0): `curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8080/v1/health/ready` prints 200; an uploaded image gets its variants at the runner's next pass; a paid order on the manual acquirer gets its receipt. `systemctl list-timers invitesion-jobs.timer` shows the next pass, and `journalctl -u invitesion-jobs -n 5` shows one summary line a pass.

## The firewall
Two locks keep the engine private. The first is its own setting: `engine.env` names `BIND_ADDRESS=127.0.0.1`, so the engine answers on loopback alone (AR-58, closed in code; unset, it binds every interface, which a container needs and a server does not). The second is the firewall, which also covers PostgreSQL and whatever is installed later:
```
ufw default deny incoming
ufw allow OpenSSH
ufw allow 80,443/tcp
ufw enable
```
Then, from another machine, the engine's port and PostgreSQL's must not answer. The web application, PostgreSQL and the engine each listen on loopback by their own configuration; the firewall is what still holds when one of those settings is changed by mistake. The preflight check says when `BIND_ADDRESS` is unset, names an address other machines reach, or names an address the web application does not call.

## Behind a content network
The owner's decisions of 2026-12-08: a content network (CDN) stands in front of the server (ADR-O29), and the network is Cloudflare (ADR-O30). Four things follow, and they are set together on the day the site's DNS record is proxied by Cloudflare:
1. **The proxy file is `caddy/Caddyfile.behind-cdn`**, in place of `caddy/Caddyfile`. Both of its lists hold the address ranges Cloudflare publishes at `https://www.cloudflare.com/ips-v4` and `https://www.cloudflare.com/ips-v6` (read 2026-12-08 at 19:36 UTC: 15 of IPv4, 7 of IPv6; `tests/c0-deploy-kit.test.ts` pins the list whole); they are one list, written twice. Caddy then believes a forwarded address only from Cloudflare, and takes the country header away from a request that came from anywhere else. **Read the two addresses again on the day, with one command:** `npx tsx scripts/deploy/cloudflare-ranges.ts /etc/caddy/Caddyfile` ends with 0 when both lists equal the published list, with 1 and each range to add or to remove when they do not, and with 2 when the file or a published list cannot be read. It changes nothing: when the list has changed, the file and its pin change together, by hand.
2. **`TRUSTED_PROXY_HOPS=2`** in `web.env`: the network, then Caddy.
3. **`GEO_COUNTRY_HEADER=cf-ipcountry`** in `web.env`: Cloudflare's header for the visitor's country, and the proxy file names the same header. The currency follows it (ADR-O26). Cloudflare's page on its headers (read 2026-12-08) says the header is added once the Managed Transform "Add visitor location headers" is enabled for the zone, and that it carries two values that are not countries: `XX` (no country known) and `T1` (the Tor network). The web application reads both as no country (`lib/geo/country.ts`; pinned in `tests/b8-currency-follows-country.test.ts`), so such a visitor is quoted in rupiah.
4. **The firewall admits ports 80 and 443 from Cloudflare's ranges only**, in place of `ufw allow 80,443/tcp`, once the site answers through Cloudflare. The proxy file already believes no direct visitor; this rule keeps a direct visitor out altogether.

**The address ranges are not proof (AR-59, open).** The same page says a connection from a Cloudflare address does not prove that the request passed through this site's zone: the ranges are shared by every Cloudflare customer. So the two lists and the firewall rule narrow who can write the forwarded address and the country header to senders inside Cloudflare; they do not narrow it to this site. Cloudflare names two ways to close that, and both need the owner's Cloudflare account, so neither is built or tried: **Authenticated Origin Pulls** with a certificate of the zone's own (Caddy then demands that client certificate), or a **Cloudflare Tunnel**, with which the server opens no web port at all. Which of the two is Q-O26, asked on the server day; until it is closed, the per-address limits and the currency must not be treated as safe against a sender inside Cloudflare's ranges.

How the server gets its certificate behind Cloudflare is not decided and was not tried (Cloudflare's own origin certificate, or Caddy's through Cloudflare): it is decided with Q-O26, because a tunnel needs none. The preflight check warns when the header is named and the count is still 1. Give it the installed proxy file as well (`--proxy /etc/caddy/Caddyfile`): with a country header named it says when that file takes no header from a direct visitor, takes another header than the one named, holds two different lists, or still holds the documentation addresses. Until the DNS record is proxied, `caddy/Caddyfile` with `TRUSTED_PROXY_HOPS=1` and no country header is the working state, and every visitor is quoted in rupiah.

## Moving a domain (steps C1 to C5)
One domain at a time, in the order the web template lists them, each on a staging copy first (`docs/build/production-runbook.md` §4 has the checks and the four gate points):
1. In `web.env`, set that domain's `BACKEND_` line to `rust`.
2. Run the preflight check. It refuses, for example, a moved domain whose host operations would answer 503 because the engine holds no owner-token settings, and it warns when a domain is moved before the one its step waits for.
3. `systemctl restart invitesion-web`.

**Back out:** set the line back to `next` and restart the web application. Both writers use the same columns and every migration is additive, so nothing is migrated back. After step C7 production refuses `next`, and the way back is the previous release.

## What this kit does not do
- **Backups.** Nothing here dumps the database or copies the uploads folder. On one server both live on one disk: decide the schedule and the place before real customers.
- **A second environment.** The plan says "staging first"; a second database and a second set of units on the same server is the cheapest rehearsal, and it is not written here.
- **Monitoring and alerts.** The journal keeps every log; nobody is told when a unit fails.
- **A network in front of the server.** Without one, no header names a visitor's country and every visitor is quoted in rupiah; the preflight check says so as a warning.

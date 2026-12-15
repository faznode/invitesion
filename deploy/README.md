<!-- SUMMARY (first 7 lines — greppable) -->
# deploy/ — the deployment kit for one server (Phase C, step C0 to C7)
> WHAT: Everything Phase C needs that can be prepared before the server exists: systemd unit files for the engine, jobs runner, timer, and web application; Caddy reverse-proxy configs (direct, behind Cloudflare with Authenticated Origin Pulls guidance, and loopback-only Cloudflare Tunnel); environment templates with ADR-O50 launch flags and Mayar placeholders; and ops scripts for backups, isolated restore drills, and post-deploy smoke verification.
> STATUS: PREPARED, NEVER RUN. No file here has been started on a server. `tests/c0-deploy-kit.test.ts` and `tests/c7-production-writer-guard.test.ts` hold the kit to the code it deploys.
> OWNER: Operator (engineer); the owner runs it on the server
> DEPS: docs/build/phase-c-readiness.md, docs/build/phases.md, docs/build/production-runbook.md, services/api/README.md, .env.example
> GREP: deploy, kit, systemd, unit, timer, caddy, tunnel, cloudflared, mTLS, reverse proxy, firewall, ufw, preflight, engine.env, web.env, C0, C7, BACKEND_REQUIRE_RUST, ADR-O50, AR-58, AR-59, LK-22, AUD-10, BIND_ADDRESS, CDN, backup, restore-drill, smoke
> UPDATED: 2026-12-16 UTC (Phase C prebuild: invitesion.com standardization, ADR-O50 flags, Caddyfile.tunnel + AOP mTLS guidance, backup/restore-drill/smoke scripts, C7 BACKEND_REQUIRE_RUST guard). Previously 2026-12-12.

## What this is
The owner holds Phase C until a server is bought to host the project (2026-12-08, ADR-O28). This folder is the part of Phase C that needs no server: the configuration that was tracked nowhere (AUD-10), plus prebuilt operational scripts and the step C7 production cutover guard. The requirements, sizing, and undecided points are in `docs/build/phase-c-readiness.md`; this page is the order of work on the server.

**It assumes one Linux server with systemd** that runs the web application, the engine, the jobs runner, and PostgreSQL together. That is the engineer's reading of "a server to host the project" (D-110) and one place to change: on another shape of hosting the settings templates and the preflight check stay as they are, and the unit files and the proxy are replaced.

## The files
| File | What it is |
|---|---|
| `deploy/systemd/invitesion-api.service` | The engine (`invitesion-api`), restarted when it fails |
| `deploy/systemd/invitesion-jobs.service` | One pass of the jobs runner (`invitesion-jobs`): image variants, receipts, purges, the settlement outbox |
| `deploy/systemd/invitesion-jobs.timer` | Its schedule: one pass a minute. Enabling it is what closes LK-22 |
| `deploy/systemd/invitesion-web.service` | The web application (`next start`) on loopback |
| `deploy/caddy/Caddyfile` | Direct public door for `invitesion.com` before DNS is proxied by Cloudflare |
| `deploy/caddy/Caddyfile.behind-cdn` | Public door behind Cloudflare (ADR-O29, ADR-O30): pinned Cloudflare IP ranges, `CF-IPCountry` stripping, and Authenticated Origin Pulls (mTLS) guidance for Q-O26 / AR-59 |
| `deploy/caddy/Caddyfile.tunnel` | Loopback-only door for Cloudflare Tunnel (`cloudflared`), closing Q-O26 / AR-59 with zero open public web ports |
| `deploy/env/engine.env.example` | Every setting the engine and the runner read (plus Phase D Mayar placeholders); both units read one file |
| `deploy/env/web.env.example` | Web application settings for cutover (`https://invitesion.com`, `BACKEND_*`, step C7 `BACKEND_REQUIRE_RUST`, ADR-O50 launch flags, and Mayar placeholders) |
| `deploy/scripts/backup.sh` | Automated PostgreSQL custom dump (`pg_dump -Fc`), uploads disk archive, `SHA256SUMS` manifest, and retention pruning |
| `deploy/scripts/restore-drill.sh` | Checksum verification and isolated scratch-database + scratch-directory restore rehearsal (never touches live data) |
| `deploy/scripts/smoke-post-deploy.sh` | Post-deploy verification of `/api/health`, `/privacy`, `/terms`, `/robots.txt`, `/sitemap.xml`, and Rust engine liveness |
| `scripts/deploy/preflight.ts` | Reads both settings files (and optionally the Caddyfile) and reports what would refuse to start or silently misbehave |

## Where things live on the server
| Path | Holds |
|---|---|
| `/opt/invitesion/app` | The repository at the release's commit, with its build |
| `/opt/invitesion/bin` | The two binaries, `invitesion-api` and `invitesion-jobs` |
| `/etc/invitesion` | `engine.env` and `web.env`: owner root, group `invitesion`, mode 0640 |
| `/var/lib/invitesion/uploads` | The upload store, when the disk is the store |
| `/var/backups/invitesion` | Timestamped local backups (mode 0700; mirror offsite before real customers) |

One system user, `invitesion`, runs all three programs. PostgreSQL runs on the same server and listens on loopback.

## The order, once
1. **The server's software:** PostgreSQL 16, Node.js 24, installed for the whole system (the units find `node` on the system path, not in a home directory), Caddy 2, and the Rust release `services/api/rust-toolchain.toml` names where the binaries are built. `corepack enable` gives the pnpm release `package.json` pins.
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
4. **The settings:** copy the two templates to `/etc/invitesion` without `.example`, fill the empty lines, then check them. Keep `FLAG_OCCASION_PROFILES` consistent in both files (both `off` at C0, or both `on` when applying the ADR-O50 launch flag set documented in `deploy/env/web.env.example`). Invalid values are refused. A mismatch warns while content stays on Next.js and blocks moving it to Rust. Nothing starts before this prints `accepted`:
   ```
   npx tsx scripts/deploy/preflight.ts --web /etc/invitesion/web.env --engine /etc/invitesion/engine.env
   ```
5. **The database:** create its role and its database, then migrate and seed the theme catalog with the web application's settings loaded:
   ```
   set -a && . /etc/invitesion/web.env && set +a && pnpm db:migrate && pnpm db:seed:templates
   ```
6. **The build**, with the same settings loaded, because the `NEXT_PUBLIC_` settings (including `NEXT_PUBLIC_APP_URL=https://invitesion.com`) are written into it: `pnpm build`.
7. **The units:** copy the four files of `deploy/systemd` to `/etc/systemd/system`, then:
   ```
   systemd-analyze verify /etc/systemd/system/invitesion-*.service /etc/systemd/system/invitesion-jobs.timer
   systemctl daemon-reload
   systemctl enable --now invitesion-api invitesion-web invitesion-jobs.timer
   ```
8. **The proxy:** install the chosen Caddyfile (`Caddyfile`, `Caddyfile.behind-cdn`, or `Caddyfile.tunnel`) as `/etc/caddy/Caddyfile`, validate with `caddy validate --config /etc/caddy/Caddyfile`, then `systemctl reload caddy`.
9. **The firewall** (next section), before the server is announced anywhere.
10. **Step C0's acceptance** (`docs/build/phases.md`, C0): `curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8080/v1/health/ready` prints 200; an uploaded image gets its variants at the runner's next pass; a paid order on the manual acquirer gets its receipt. Run `deploy/scripts/smoke-post-deploy.sh` to verify public routes and engine liveness. `systemctl list-timers invitesion-jobs.timer` shows the next pass, and `journalctl -u invitesion-jobs -n 5` shows one summary line a pass.

## The firewall
Two locks keep the engine private. The first is its own setting: `engine.env` names `BIND_ADDRESS=127.0.0.1`, so the engine answers on loopback alone (AR-58, closed in code; unset, it binds every interface, which a container needs and a server does not). The second is the firewall, which also covers PostgreSQL and whatever is installed later:
```
ufw default deny incoming
ufw allow OpenSSH
ufw allow 80,443/tcp
ufw enable
```
When using **Cloudflare Tunnel (`deploy/caddy/Caddyfile.tunnel`)**, omit `ufw allow 80,443/tcp` completely so zero public web ports are exposed on the host. When using **`Caddyfile.behind-cdn`**, narrow ports 80 and 443 to Cloudflare's published ranges only and enable Authenticated Origin Pulls.

From another machine, the engine's port and PostgreSQL's must not answer. The web application, PostgreSQL, and the engine each listen on loopback by their own configuration; the firewall is what still holds when one of those settings is changed by mistake. The preflight check says when `BIND_ADDRESS` is unset, names an address other machines reach, or names an address the web application does not call.

## Behind a content network (Cloudflare — ADR-O29, ADR-O30, Q-O26)
Cloudflare stands in front of `https://invitesion.com` (ADR-O29, ADR-O30). Four things are set together once DNS is proxied:
1. **Choose the proxy pattern (Q-O26 / AR-59):**
   - **Option A — Cloudflare Tunnel (`deploy/caddy/Caddyfile.tunnel`):** `cloudflared` connects outbound to Cloudflare and forwards `invitesion.com` to Caddy on `127.0.0.1:8000` (`auto_https off`). Zero public web ports are opened on the server, and only the zone's authenticated tunnel reaches Caddy.
   - **Option B — Direct origin with Authenticated Origin Pulls (`deploy/caddy/Caddyfile.behind-cdn`):** holds Cloudflare's published IPv4 and IPv6 ranges (15 IPv4, 7 IPv6, read 2026-12-08 at 19:36 UTC; pinned in `tests/c0-deploy-kit.test.ts`). Verify the published ranges on server day with `npx tsx scripts/deploy/cloudflare-ranges.ts /etc/caddy/Caddyfile`. Because Cloudflare IP ranges are shared across all Cloudflare customers (AR-59), uncomment the `tls` `client_auth` mTLS block in `Caddyfile.behind-cdn` with a **per-zone custom Authenticated Origin Pulls certificate** and restrict UFW ports 80/443 to Cloudflare ranges only.
2. **`TRUSTED_PROXY_HOPS=2`** in `web.env`: Cloudflare edge, then Caddy.
3. **`GEO_COUNTRY_HEADER=cf-ipcountry`** in `web.env`: Cloudflare's visitor country header (enable Managed Transform "Add visitor location headers"). Values `XX` and `T1` resolve to no country (`lib/geo/country.ts`), quoting rupiah.
4. **Validate the installed proxy file with preflight:** pass `--proxy /etc/caddy/Caddyfile` to `scripts/deploy/preflight.ts`. Both `Caddyfile.behind-cdn` and `Caddyfile.tunnel` pass with zero proxy warnings when `GEO_COUNTRY_HEADER=cf-ipcountry` and `TRUSTED_PROXY_HOPS=2`.

## Moving a domain (steps C1 to C5) and locking production (step C7)
Move one domain at a time, in the order `web.env.example` lists them, each on a staging copy first (`docs/build/production-runbook.md` §4 has the checks and the four gate points):
1. In `web.env`, set that domain's `BACKEND_` line to `rust`.
2. Run the preflight check. It refuses, for example, a moved domain whose host operations would answer 503 because the engine holds no owner-token settings, and it warns when a domain is moved before the one its step waits for.
3. `systemctl restart invitesion-web` and run `deploy/scripts/smoke-post-deploy.sh`.

**Back out (C1–C5):** set the line back to `next` and restart the web application. Both writers use the same columns and every migration is additive, so nothing is migrated back.

**Step C7 production cutover guard (`BACKEND_REQUIRE_RUST=true`):** once all six domains (`VIEWS`, `RSVP`, `WISHES`, `ROSTER`, `CONTENT`, `PAYMENT`) are set to `rust` and verified, add `BACKEND_REQUIRE_RUST=true` (or `1`) to `/etc/invitesion/web.env` and re-run `scripts/deploy/preflight.ts`. In production (`NODE_ENV=production`), `lib/backend.ts` refuses any migrated domain configured as `next`, unset, or invalid with `ProductionRustWriterRequiredError` (zero silent fallback to TypeScript writers). After step C7, rolling back means deploying the previous release.

## Backups, restore drills, and post-deploy smoke checks
- **Backups (`deploy/scripts/backup.sh`):** runs `pg_dump -Fc` and archives `UPLOAD_ROOT` into `/var/backups/invitesion/<UTC-timestamp>`, writes `SHA256SUMS`, updates the `latest` symlink, and prunes local snapshots older than `RETENTION_DAYS` (default 14). Schedule via systemd timer or cron and sync `/var/backups/invitesion` to encrypted offsite object storage before onboarding paying hosts.
- **Restore rehearsal (`deploy/scripts/restore-drill.sh`):** verifies `SHA256SUMS`, validates the dump catalog, creates an isolated scratch database (`invitesion_restore_drill_*`), restores the dump, verifies core table row counts without printing personal data, extracts `uploads.tar.gz` to a temporary scratch folder, and removes both scratch targets on exit. It never modifies the live database or live uploads folder.
- **Post-deploy verification (`deploy/scripts/smoke-post-deploy.sh`):** checks `/api/health`, `/privacy`, `/terms`, `/robots.txt`, `/sitemap.xml`, and the loopback Rust engine (`/healthz` / `/v1/health`).

## Remaining server-day operator setup
- **Offsite backup replication and schedule:** schedule `deploy/scripts/backup.sh`, ship snapshots to encrypted offsite storage, and run `deploy/scripts/restore-drill.sh` regularly before real customers arrive.
- **A second environment:** the plan says "staging first"; provision a second database and second unit set before running production cutovers.
- **Monitoring and alerts:** the journal keeps every log; wire uptime checks and systemd failure notifications before launch.

#!/usr/bin/env bash
# Step B.9 (D-083): the discovery leak sweep as a release check. It starts this workspace's own instance in fixture mode
# (fictional data, an in-memory database, loopback only), crawls its public pages in both languages and fails when one
# of the five counted classes is not 0 or a WORD match is not on the reviewed list (scripts/leak-sweep-verdict.ts,
# scripts/leak-sweep-reviewed-words.json).
# Why the development server and not the production build of the step before it: with placeholder Clerk keys the
# production proxy never answers its first matched request (P-INV-010), and fixture mode exists outside production
# only (lib/dev/fixture-mode.ts). The routes and their server render are the same; the production bytes are what this
# step does not read.
#   bash scripts/ci/leak-sweep.sh        # a step of scripts/ci/app.sh
set -uo pipefail
cd "$(dirname "$0")/../.."
out=${CI_OUT:-${TMPDIR:-/tmp}}
mkdir -p "$out"
port=${LEAK_SWEEP_PORT:-3197}
# Its own port for the in-memory database, so the sweep runs beside a preview that holds the usual one.
db_port=${LEAK_SWEEP_DB_PORT:-54397}
log=$out/leak-sweep-server.log
report=$out/leak-sweep.json
base="http://127.0.0.1:$port"

# The preview's own settings and nothing else: no Clerk key (fixture mode runs the proxy without Clerk), no production
# mode, and a database address on this machine that the fixture database listens on.
env -u NODE_ENV -u NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY -u CLERK_SECRET_KEY \
  INVITESION_FIXTURE_MODE=1 POSTGRES_URL="postgres://postgres:postgres@127.0.0.1:$db_port/postgres" POSTGRES_POOL_MAX=1 \
  NEXT_PUBLIC_APP_URL="$base" NEXT_TELEMETRY_DISABLED=1 \
  ./node_modules/.bin/next dev -p "$port" -H 127.0.0.1 > "$log" 2>&1 &
server=$!
stop_server() {
  # `next dev` starts its server as a child: end the group's members by parent, then the parent.
  pkill -P "$server" 2> /dev/null || true
  kill "$server" 2> /dev/null || true
  wait "$server" 2> /dev/null || true
}
trap stop_server EXIT

ready=0
for _ in $(seq 1 180); do
  if curl -fsS -o /dev/null --max-time 120 "$base/"; then ready=1; break; fi
  kill -0 "$server" 2> /dev/null || break
  sleep 1
done
if [ "$ready" != 1 ]; then
  tail -n 40 "$log"
  echo "leak-sweep: the fixture instance did not answer on $base" >&2
  exit 1
fi

npx tsx scripts/discovery-leak-sweep.ts --base "$base" --reviewed scripts/leak-sweep-reviewed-words.json --out "$report"
code=$?
echo "leak-sweep: report $report, exit $code"
exit "$code"

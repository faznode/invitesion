#!/usr/bin/env bash
# CI job "app" (B-020): typecheck, unit tests (twice: on the real clock and on a skewed one, A.11), the family manifests
# (B-030), the production build exactly as deployed (proxy.ts included, and free of build warnings) and the refused
# start of that build without object storage (B.7).
#   CI=true bash scripts/ci/app.sh            # in a disposable workspace; locally: bash scripts/ci/local.sh app
set -euo pipefail
cd "$(dirname "$0")/../.."
. scripts/ci/lib.sh
ci_require_disposable
ci_placeholder_env
# lib/env validates POSTGRES_URL when page data is collected. Nothing may query at build time, so an address where no
# database listens is enough, and a page that starts querying during the build fails this job instead of passing.
export POSTGRES_URL=${POSTGRES_URL:-postgres://build:build@127.0.0.1:9/no-database-at-build-time}

step "typecheck" pnpm typecheck
step "unit tests" pnpm test
# A.11 (AR-51): the same suite on a clock that advances on every read, so a test that depends on the second it runs in
# fails here every time instead of failing the step above once in a while.
step "unit tests on a skewed clock (A.11)" env NODE_OPTIONS="--require $PWD/scripts/ci/skew-clock.cjs" pnpm test
step "family manifests (B-030, pnpm harness families)" pnpm harness families
# G-062: every catalog template's manifest and its art files on disk, byte for byte.
step "catalog manifests (G-062, pnpm harness catalog)" pnpm harness catalog
# The compiler's warnings about the code fail the job ("Turbopack build encountered 1 warning"). The one step B.7 met
# was a Node.js API reaching the Edge compile of the start hook. The runner's own notices are not judged: a fresh copy
# always prints "No build cache found".
build_without_warnings() {
  pnpm build 2>&1 | tee "$CI_OUT/build.log"
  local code=${PIPESTATUS[0]}
  if [ "$code" != 0 ]; then return "$code"; fi
  if grep -n -E 'build encountered [0-9]+ warning' "$CI_OUT/build.log"; then
    echo "the production build compiled with warnings (printed above the summary): fix their cause" >&2
    return 1
  fi
  pnpm exec tsx scripts/ci/check-client-catalog.ts
}
step "production build (with proxy), free of warnings" build_without_warnings
# B.7 (LK-14): that build, started as a production process without object storage, ends with code 1.
step "refused start without object storage (B.7)" bash scripts/ci/refused-start.sh
# B.9 (D-083): the discovery leak sweep on this workspace's own fixture instance. Its five counted classes are 0 and
# every WORD match is on the reviewed list; a planted leak fails the job.
step "leak sweep on the fixture instance (B.9)" bash scripts/ci/leak-sweep.sh
ci_finish

#!/usr/bin/env bash
# scripts/ci/preview-guard.sh (A.15, AR-54): a job that builds does not start beside a dev server.
# The sandbox has 4 GB. Jobs `app` and `product-gates` each run a production build, and on 2026-12-07 the kernel
# stopped the preview's server during one. The rule was prose in the handoff; this makes it a refusal.
#   bash scripts/ci/preview-guard.sh <job>     exit 0: the job may start; exit 3: refused, the reason on stderr
#   CI_PREVIEW_PORT=<port>                     the port the dev server listens on (default 3000)
#   CI_BESIDE_PREVIEW=1                        the caller accepts that the preview's server may be stopped
set -euo pipefail
job=${1:-}
port=${CI_PREVIEW_PORT:-3000}

case $job in
  app | product-gates) ;;
  *) exit 0 ;;
esac
if [ "${CI_BESIDE_PREVIEW:-}" = "1" ]; then exit 0; fi

if (exec 3<> "/dev/tcp/127.0.0.1/$port") 2> /dev/null; then
  {
    echo "ci: refused: a server listens on 127.0.0.1:$port, and job $job runs a production build beside it."
    echo "ci: the sandbox has 4 GB; the kernel stops the largest process, which is the preview's server (AR-54)."
    echo "ci: stop the dev server first and start it again afterwards (pnpm run dev), or set CI_BESIDE_PREVIEW=1"
    echo "ci: to accept that the preview may go down."
  } >&2
  exit 3
fi
exit 0

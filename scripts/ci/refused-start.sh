#!/usr/bin/env bash
# Step B.7 (LK-14): the production build of this workspace, started without object storage, ends with code 1.
# Checked on the real server because the unit test of the decision cannot see it: Next.js only logs an error thrown
# while an instance starts, so a refusal that merely throws leaves `next start` running behind "Ready", answering 500.
#   bash scripts/ci/refused-start.sh        # after `pnpm build`; a step of scripts/ci/app.sh
set -uo pipefail
cd "$(dirname "$0")/../.."
log=${CI_OUT:-${TMPDIR:-/tmp}}/refused-start.log
port=${REFUSED_START_PORT:-3199}

# A refused start ends within a second. 20 seconds is the ceiling for a server that wrongly keeps running: `timeout`
# then stops it and answers 124.
env -u S3_BUCKET -u S3_REGION -u S3_ACCESS_KEY_ID -u S3_SECRET_ACCESS_KEY -u UPLOAD_ROOT -u STORAGE_LOCAL_DISK_IN_PRODUCTION \
  NODE_ENV=production timeout 20 ./node_modules/.bin/next start -p "$port" -H 127.0.0.1 > "$log" 2>&1
code=$?
cat "$log"

if [ "$code" = 124 ]; then
  echo "refused-start: the server was still running after 20 s without object storage" >&2
  exit 1
fi
if [ "$code" != 1 ]; then
  echo "refused-start: expected exit code 1, got $code" >&2
  exit 1
fi
# Exit code 1 alone could be a busy port or a missing build: the refusal has to name its reason.
if ! grep -q '^\[storage\] No object storage is configured and this is a production process\. Refusing to start' "$log"; then
  echo "refused-start: the process ended with code 1 without naming the storage refusal" >&2
  exit 1
fi
echo "refused-start: next start ended with code 1 and named the reason"

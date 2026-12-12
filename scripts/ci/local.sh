#!/usr/bin/env bash
# scripts/ci/local.sh: run the five sandbox release-check jobs before transfer (B-020, ADR-O13).
# Each job that builds or writes a database runs in a disposable copy of the project with a fresh database, so the
# project folder (served by the platform's dev server from its own .next) and the working database are never touched.
#   bash scripts/ci/local.sh research|app|database|product-gates|rust|all
#   CI_WITHOUT_RESEARCH=1 bash scripts/ci/local.sh app     # the copy leaves invitation-research/ out (A.6)
#   CI_ONLY='migrate|toolchain|api binary|content end to end' bash scripts/ci/local.sh rust   # one step with its needs
# Jobs `app` and `product-gates` are refused (exit 3) while a server listens on port 3000: stop the dev server first
# (scripts/ci/preview-guard.sh, A.15). CI_BESIDE_PREVIEW=1 accepts that the preview's server may be stopped.
# Needs: Postgres on 127.0.0.1:$PGPORT (scripts/dev/local-stack.sh pg), the tools from scripts/dev/bootstrap-sandbox.sh
# (Chrome, Lighthouse) and, for the Rust job, rustup under $WORK/rust. Logs: $WORK/logs/ci-<job>.log.
set -euo pipefail
PROJECT=$(cd "$(dirname "$0")/../.." && pwd)
WORK=${WORK:-/vercel/share/work}
COPY=${CI_COPY:-$WORK/ci-app}
PGPORT=${PGPORT:-5433}
CI_DB=${CI_DB:-invitesion_ci}
LOGS=$WORK/logs
mkdir -p "$LOGS"

# The hosting sandbox exports the preview's .env.development.local into every shell command it runs (`set -a; . <file>`),
# so a job started there inherits what scripts/dev/ensure-preview-env.mjs wrote for the owner-review preview: fixture
# mode, the in-process fixture database, its pool size, the preview's admin path and address. With fixture mode on,
# sign-in is the fixture's and never the one a check stubs: four steps of job `database` failed on that alone
# (AR-66, 2026-12-10). A job names its own database and address, so none of the five is inherited.
# tests/ci-preview-env.test.ts holds this list against what ensure-preview-env.mjs writes.
PREVIEW_ONLY_VARIABLES=(INVITESION_FIXTURE_MODE POSTGRES_URL POSTGRES_POOL_MAX ADMIN_ENTRY_PATH NEXT_PUBLIC_APP_URL)
unset "${PREVIEW_ONLY_VARIABLES[@]}"

if [ -f "$WORK/tools/env.sh" ]; then . "$WORK/tools/env.sh"; fi
if [ -d "$WORK/rust/cargo/bin" ]; then
  export RUSTUP_HOME=$WORK/rust/rustup CARGO_HOME=$WORK/rust/cargo PATH=$WORK/rust/cargo/bin:$PATH
fi
export CARGO_TARGET_DIR=${CARGO_TARGET_DIR:-$WORK/rust/target}
export CI_OUT=${CI_OUT:-$WORK/ci-out}

sync_copy() {
  mkdir -p "$COPY"
  find "$COPY" -mindepth 1 -maxdepth 1 ! -name node_modules -exec rm -rf {} +
  # CI_WITHOUT_RESEARCH=1 leaves the research archive out of the copy: the product jobs must pass without it (A.6).
  local exclude=(--exclude=./node_modules --exclude=./.next --exclude=./.git --exclude=./invitation-research/_private)
  if [ "${CI_WITHOUT_RESEARCH:-}" = "1" ]; then exclude+=(--exclude=./invitation-research); fi
  (cd "$PROJECT" && tar "${exclude[@]}" -cf - .) | (cd "$COPY" && tar -xf -)
  (cd "$COPY" && CI=true pnpm install --frozen-lockfile --prefer-offline > "$LOGS/ci-install.log" 2>&1) \
    || { echo "install failed (see $LOGS/ci-install.log)"; return 1; }
}

fresh_db() {
  psql -h 127.0.0.1 -p "$PGPORT" -U postgres -qAt -c "DROP DATABASE IF EXISTS $CI_DB WITH (FORCE)" -c "CREATE DATABASE $CI_DB" > /dev/null
  export POSTGRES_URL="postgres://postgres@127.0.0.1:$PGPORT/$CI_DB"
}

run_job() {
  local job=$1 log="$LOGS/ci-$1.log" started=$SECONDS code=0
  # A.15 (AR-54): a job that builds is refused while a dev server listens, before anything is removed or copied.
  case $job in
    research|app|database|product-gates|rust) ;;
    *) echo "usage: $0 research|app|database|product-gates|rust|all" >&2; return 2 ;;
  esac
  bash "$PROJECT/scripts/ci/preview-guard.sh" "$job" || return $?
  # A setup failure before the step script starts must not inherit yesterday's green log.
  : > "$log" || return 1
  rm -rf "${CI_OUT:?}/$job"
  case $job in
    research)
      if [ "${CI_WITHOUT_RESEARCH:-}" = "1" ] || [ ! -d "$PROJECT/invitation-research" ]; then
        echo "ci: research archive absent or excluded; job retired with the folder (A.6)" > "$log"
      else
        # The commit guard needs a repository: the project's own, or the metadata the bootstrap keeps outside it.
        local git_cmd=git
        if [ -d "$WORK/invitesion.git" ]; then git_cmd="git --git-dir=$WORK/invitesion.git --work-tree=$PROJECT"; fi
        (cd "$PROJECT" && GIT="$git_cmd" CI_OUT="$CI_OUT/$job" bash scripts/ci/research.sh) > "$log" 2>&1 || code=$?
      fi
      ;;
    app)
      sync_copy && (cd "$COPY" && CI=true CI_OUT="$CI_OUT/$job" bash scripts/ci/app.sh) > "$log" 2>&1 || code=$?
      ;;
    database | product-gates | rust)
      sync_copy && fresh_db && (cd "$COPY" && CI=true CI_OUT="$CI_OUT/$job" bash "scripts/ci/$job.sh") > "$log" 2>&1 || code=$?
      ;;
  esac
  grep '^ci: ' "$log" || true
  # A run filtered with CI_ONLY (scripts/ci/lib.sh) proves only the steps it ran: it is never reported as PASS.
  local verdict=PASS
  if [ "$code" != 0 ]; then verdict="FAIL ($code)"; elif [ -n "${CI_ONLY:-}" ]; then verdict="PARTIAL (CI_ONLY: only the steps not marked skipped ran)"; fi
  printf 'job %-14s %s in %ss (log %s) exit=%s\n' "$job" "$verdict" $((SECONDS - started)) "$log" "$code" | tee -a "$log" || return 1
  return "$code"
}

if [ "${1:-}" = "all" ]; then
  failed=0
  for job in research app database rust product-gates; do run_job "$job" || failed=1; done
  exit "$failed"
fi
run_job "${1:-}"

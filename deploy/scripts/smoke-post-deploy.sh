#!/usr/bin/env bash
# Invitesion post-deploy smoke test script (Phase C).
# Verifies critical public web endpoints (/api/health, /privacy, /terms, /robots.txt, /sitemap.xml)
# and the private loopback Rust domain API liveness endpoint (/healthz or /v1/health) after deploy.
#
# Usage:
#   deploy/scripts/smoke-post-deploy.sh [--web-url https://invitesion.com] [--engine-url http://127.0.0.1:8080]
#                                       [--host invitesion.com] [--timeout 10] [--retries 3] [--skip-engine]

set -euo pipefail

WEB_URL="${WEB_URL:-https://invitesion.com}"
ENGINE_URL="${ENGINE_URL:-http://127.0.0.1:8080}"
HOST_HEADER=""
TIMEOUT_SECONDS="${TIMEOUT_SECONDS:-10}"
RETRIES="${RETRIES:-3}"
SKIP_ENGINE=0

usage() {
  cat <<'EOF'
Usage: smoke-post-deploy.sh [options]

Options:
  --web-url <url>       Base URL of the web application (default: https://invitesion.com)
  --engine-url <url>    Base URL of the Rust domain API on loopback (default: http://127.0.0.1:8080)
  --host <hostname>     Optional Host header override (useful when probing http://127.0.0.1:3000 directly)
  --timeout <seconds>   Per-request curl timeout in seconds (default: 10)
  --retries <count>     Attempts per check before failing (default: 3)
  --skip-engine         Skip the loopback Rust engine probe (e.g. when running from an external workstation)
  -h, --help            Show this help text
EOF
}

die() {
  printf 'smoke: ERROR: %s\n' "$*" >&2
  exit 1
}

log() {
  printf 'smoke: %s\n' "$*"
}

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || die "required command not found: $1"
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --web-url)
      [[ $# -ge 2 ]] || die "--web-url requires a URL"
      WEB_URL="${2%/}"
      shift 2
      ;;
    --engine-url)
      [[ $# -ge 2 ]] || die "--engine-url requires a URL"
      ENGINE_URL="${2%/}"
      shift 2
      ;;
    --host)
      [[ $# -ge 2 ]] || die "--host requires a hostname"
      HOST_HEADER="$2"
      shift 2
      ;;
    --timeout)
      [[ $# -ge 2 ]] || die "--timeout requires an integer"
      TIMEOUT_SECONDS="$2"
      shift 2
      ;;
    --retries)
      [[ $# -ge 2 ]] || die "--retries requires an integer"
      RETRIES="$2"
      shift 2
      ;;
    --skip-engine)
      SKIP_ENGINE=1
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      die "unknown argument: $1"
      ;;
  esac
done

[[ "$TIMEOUT_SECONDS" =~ ^[1-9][0-9]*$ ]] || die "--timeout must be a positive integer"
[[ "$RETRIES" =~ ^[1-9][0-9]*$ ]] || die "--retries must be a positive integer"

require_cmd curl
require_cmd mktemp

BODY_FILE="$(mktemp "${TMPDIR:-/tmp}/invitesion-smoke.XXXXXX")"
cleanup() {
  rm -f -- "$BODY_FILE"
}
trap cleanup EXIT

FAILED=0

fetch_status() {
  local url="$1"
  local use_host_header="$2"
  local -a args=(
    -sS
    -L
    --max-time "$TIMEOUT_SECONDS"
    -o "$BODY_FILE"
    -w '%{http_code}'
  )
  if [[ "$use_host_header" -eq 1 && -n "$HOST_HEADER" ]]; then
    args+=(-H "Host: ${HOST_HEADER}")
  fi
  curl "${args[@]}" "$url" 2>/dev/null || printf '000'
}

check_web_endpoint() {
  local path="$1"
  local expected_pattern="${2:-}"
  local url="${WEB_URL}${path}"
  local attempt status=""

  for ((attempt = 1; attempt <= RETRIES; attempt++)); do
    status="$(fetch_status "$url" 1)"
    if [[ "$status" == "200" ]]; then
      if [[ -z "$expected_pattern" ]] || grep -Eiq "$expected_pattern" "$BODY_FILE"; then
        log "PASS  GET ${path} -> 200"
        return 0
      fi
      log "WARN  GET ${path} -> 200 (body missing expected pattern: ${expected_pattern}; attempt ${attempt}/${RETRIES})"
    else
      log "WARN  GET ${path} -> HTTP ${status} (attempt ${attempt}/${RETRIES})"
    fi
    [[ "$attempt" -lt "$RETRIES" ]] && sleep 1
  done

  log "FAIL  GET ${url} (last HTTP ${status})"
  FAILED=$((FAILED + 1))
  return 0
}

check_engine_health() {
  local attempt status="" matched_path=""
  # Probe /healthz and /v1/health (services/api exposes /v1/health; /healthz is also accepted if mounted).
  for ((attempt = 1; attempt <= RETRIES; attempt++)); do
    for path in /healthz /v1/health; do
      status="$(fetch_status "${ENGINE_URL}${path}" 0)"
      if [[ "$status" == "200" ]]; then
        matched_path="$path"
        break 2
      fi
    done
    log "WARN  engine health probe failed (last HTTP ${status}; attempt ${attempt}/${RETRIES})"
    [[ "$attempt" -lt "$RETRIES" ]] && sleep 1
  done

  if [[ -n "$matched_path" ]]; then
    log "PASS  GET ${ENGINE_URL}${matched_path} -> 200"
  else
    log "FAIL  Rust engine did not answer HTTP 200 on ${ENGINE_URL}/healthz or ${ENGINE_URL}/v1/health (last HTTP ${status})"
    FAILED=$((FAILED + 1))
  fi
}

log "checking web endpoints at ${WEB_URL}"
check_web_endpoint "/api/health"
check_web_endpoint "/privacy"
check_web_endpoint "/terms"
check_web_endpoint "/robots.txt" "user-agent:"
check_web_endpoint "/sitemap.xml" "<urlset"

if [[ "$SKIP_ENGINE" -eq 0 ]]; then
  log "checking Rust engine liveness at ${ENGINE_URL}"
  check_engine_health
else
  log "SKIP  Rust engine check (--skip-engine)"
fi

if [[ "$FAILED" -gt 0 ]]; then
  die "${FAILED} smoke check(s) failed"
fi

log "all post-deploy smoke checks passed"

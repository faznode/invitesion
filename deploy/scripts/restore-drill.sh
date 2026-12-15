#!/usr/bin/env bash
# Invitesion restore drill script (Phase C).
# Verifies SHA-256 checksums of a backup snapshot created by backup.sh and rehearses restoring both the
# PostgreSQL custom dump and the uploads archive into an isolated scratch database and scratch directory.
#
# SAFETY: NEVER touches the live application database or the live uploads directory.
# The scratch database always uses a dedicated prefix (`invitesion_restore_drill_`) and is dropped on exit
# unless --keep-scratch is explicitly requested.
#
# Usage:
#   deploy/scripts/restore-drill.sh --admin-url postgres://postgres@127.0.0.1:5432/postgres
#                                   [--backup-dir /var/backups/invitesion/latest] [--keep-scratch]

set -euo pipefail
umask 077

BACKUP_DIR="${BACKUP_DIR:-/var/backups/invitesion/latest}"
ADMIN_URL="${RESTORE_DRILL_ADMIN_URL:-}"
KEEP_SCRATCH=0

usage() {
  cat <<'EOF'
Usage: restore-drill.sh --admin-url <postgres-url> [options]

Options:
  --backup-dir <path>   Snapshot directory containing database.dump, uploads.tar.gz, and SHA256SUMS
                        (default: /var/backups/invitesion/latest)
  --admin-url <url>     PostgreSQL maintenance URL (e.g. pointing at the `postgres` database) with CREATEDB privilege
                        (can also be set via RESTORE_DRILL_ADMIN_URL)
  --keep-scratch        Preserve the scratch database and extracted directory after completion for inspection
  -h, --help            Show this help text
EOF
}

die() {
  printf 'restore-drill: ERROR: %s\n' "$*" >&2
  exit 1
}

log() {
  printf 'restore-drill: %s\n' "$*"
}

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || die "required command not found: $1"
}

verify_sha256() {
  local sums_file="$1"
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum -c "$sums_file"
  elif command -v shasum >/dev/null 2>&1; then
    shasum -a 256 -c "$sums_file"
  else
    die "neither sha256sum nor shasum is installed"
  fi
}

db_name_from_url() {
  local url="$1"
  local without_query="${url%%\?*}"
  printf '%s' "${without_query##*/}"
}

replace_url_db() {
  local url="$1"
  local new_db="$2"
  local base="${url%%\?*}"
  local query=""
  if [[ "$url" == *\?* ]]; then
    query="?${url#*\?}"
  fi
  local prefix="${base%/*}"
  printf '%s/%s%s' "$prefix" "$new_db" "$query"
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --backup-dir)
      [[ $# -ge 2 ]] || die "--backup-dir requires a path"
      BACKUP_DIR="$2"
      shift 2
      ;;
    --admin-url)
      [[ $# -ge 2 ]] || die "--admin-url requires a PostgreSQL URL"
      ADMIN_URL="$2"
      shift 2
      ;;
    --keep-scratch)
      KEEP_SCRATCH=1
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

[[ -n "$ADMIN_URL" ]] || die "--admin-url (or RESTORE_DRILL_ADMIN_URL) is required"
[[ -d "$BACKUP_DIR" ]] || die "backup directory does not exist: ${BACKUP_DIR}"
[[ -f "${BACKUP_DIR}/SHA256SUMS" ]] || die "missing checksum manifest: ${BACKUP_DIR}/SHA256SUMS"
[[ -f "${BACKUP_DIR}/database.dump" ]] || die "missing database dump: ${BACKUP_DIR}/database.dump"
[[ -f "${BACKUP_DIR}/uploads.tar.gz" ]] || die "missing uploads archive: ${BACKUP_DIR}/uploads.tar.gz"

require_cmd psql
require_cmd pg_restore
require_cmd tar
require_cmd mktemp
require_cmd find

RESOLVED_DIR="$(cd "$BACKUP_DIR" && pwd -P)"
TIMESTAMP="$(date -u +%Y%m%d%H%M%S)"
SCRATCH_DB="invitesion_restore_drill_${TIMESTAMP}_$$"

# Hard safety check: scratch database name must strictly carry the isolated prefix and never match live env URLs.
[[ "$SCRATCH_DB" =~ ^invitesion_restore_drill_[0-9]+_[0-9]+$ ]] || die "invalid scratch database identifier"
for live_var in "${DATABASE_URL:-}" "${POSTGRES_URL:-}"; do
  if [[ -n "$live_var" ]]; then
    live_db="$(db_name_from_url "$live_var")"
    [[ "$live_db" != "$SCRATCH_DB" ]] || die "refusing to use live database name for drill"
  fi
done

SCRATCH_DIR="$(mktemp -d "${TMPDIR:-/tmp}/invitesion-restore-drill.XXXXXX")"
SCRATCH_DB_CREATED=0

cleanup() {
  local status=$?
  if [[ "$KEEP_SCRATCH" -eq 0 ]]; then
    if [[ "$SCRATCH_DB_CREATED" -eq 1 ]]; then
      log "dropping isolated scratch database ${SCRATCH_DB}"
      psql "$ADMIN_URL" -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS \"${SCRATCH_DB}\" WITH (FORCE);" >/dev/null 2>&1 \
        || psql "$ADMIN_URL" -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS \"${SCRATCH_DB}\";" >/dev/null 2>&1 \
        || printf 'restore-drill: WARN: failed to drop scratch database %s\n' "$SCRATCH_DB" >&2
    fi
    if [[ -n "$SCRATCH_DIR" && -d "$SCRATCH_DIR" ]]; then
      rm -rf -- "$SCRATCH_DIR"
    fi
  else
    log "preserving scratch database (${SCRATCH_DB}) and scratch directory (${SCRATCH_DIR}) per --keep-scratch"
  fi
  exit "$status"
}
trap cleanup EXIT

START_EPOCH="$(date -u +%s)"

log "verifying SHA-256 checksums in ${RESOLVED_DIR}"
(
  cd "$RESOLVED_DIR"
  verify_sha256 SHA256SUMS
)

log "verifying PostgreSQL archive catalog with pg_restore --list"
pg_restore --list "${RESOLVED_DIR}/database.dump" >/dev/null

log "creating isolated scratch database ${SCRATCH_DB}"
psql "$ADMIN_URL" -v ON_ERROR_STOP=1 -c "CREATE DATABASE \"${SCRATCH_DB}\";" >/dev/null
SCRATCH_DB_CREATED=1

SCRATCH_URL="$(replace_url_db "$ADMIN_URL" "$SCRATCH_DB")"

log "restoring database dump into ${SCRATCH_DB}"
pg_restore --no-owner --no-privileges --exit-on-error --dbname="$SCRATCH_URL" "${RESOLVED_DIR}/database.dump"

log "verifying core tables in ${SCRATCH_DB} (counts only, no personal data)"
psql "$SCRATCH_URL" -v ON_ERROR_STOP=1 -t -A -c "
  SELECT 'users=' || count(*) FROM users
  UNION ALL SELECT 'invitations=' || count(*) FROM invitations
  UNION ALL SELECT 'guests=' || count(*) FROM guests
  UNION ALL SELECT 'orders=' || count(*) FROM orders
  UNION ALL SELECT 'payments=' || count(*) FROM payments
  UNION ALL SELECT 'jobs=' || count(*) FROM jobs;
" | while IFS= read -r row; do
  log "  table check: ${row}"
done

log "extracting uploads archive into isolated scratch directory"
mkdir -p -- "${SCRATCH_DIR}/uploads"
tar -xzf "${RESOLVED_DIR}/uploads.tar.gz" -C "${SCRATCH_DIR}/uploads"
FILE_COUNT="$(find "${SCRATCH_DIR}/uploads" -type f | wc -l | tr -d '[:space:]')"

END_EPOCH="$(date -u +%s)"
ELAPSED="$((END_EPOCH - START_EPOCH))"

log "PASS: checksums verified, scratch DB restored and queried, ${FILE_COUNT} upload file(s) extracted in ${ELAPSED}s"

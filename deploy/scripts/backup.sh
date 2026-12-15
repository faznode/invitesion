#!/usr/bin/env bash
# Invitesion single-server backup script (Phase C).
# Captures a PostgreSQL custom-format dump (`pg_dump -Fc`), a compressed archive of the uploads directory,
# a SHA-256 checksum manifest (`SHA256SUMS`), and prunes expired local snapshots past the retention window.
#
# Usage:
#   deploy/scripts/backup.sh [--env-file /etc/invitesion/engine.env] [--backup-dir /var/backups/invitesion]
#                            [--uploads-dir /var/lib/invitesion/uploads] [--retention-days 14] [--dry-run]
#
# Notes:
#   - Uses umask 077 so backups (which include personal data under UU PDP) are owner-readable only.
#   - Never prints DATABASE_URL, POSTGRES_URL, or other secrets to stdout or stderr.
#   - Copy completed snapshots offsite before serving paying customers.

set -euo pipefail
umask 077

ENV_FILE="${ENV_FILE:-/etc/invitesion/engine.env}"
BACKUP_ROOT="${BACKUP_ROOT:-/var/backups/invitesion}"
UPLOAD_ROOT_OVERRIDE=""
RETENTION_DAYS="${RETENTION_DAYS:-14}"
DRY_RUN=0

usage() {
  cat <<'EOF'
Usage: backup.sh [options]

Options:
  --env-file <path>        Env file providing DATABASE_URL/POSTGRES_URL and UPLOAD_ROOT (default: /etc/invitesion/engine.env)
  --backup-dir <path>      Root directory for timestamped snapshots (default: /var/backups/invitesion)
  --uploads-dir <path>     Override uploads directory to archive (default: UPLOAD_ROOT or /var/lib/invitesion/uploads)
  --retention-days <days>  Delete local snapshots older than this many days (default: 14)
  --dry-run                Validate inputs and print planned actions without writing or deleting files
  -h, --help               Show this help text
EOF
}

die() {
  printf 'backup: ERROR: %s\n' "$*" >&2
  exit 1
}

log() {
  printf 'backup: %s\n' "$*"
}

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || die "required command not found: $1"
}

sha256_file() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$@"
  elif command -v shasum >/dev/null 2>&1; then
    shasum -a 256 "$@"
  else
    die "neither sha256sum nor shasum is installed"
  fi
}

read_env_key() {
  local file="$1"
  local key="$2"
  local line value
  while IFS= read -r line || [[ -n "$line" ]]; do
    line="${line#"${line%%[![:space:]]*}"}"
    [[ -z "$line" || "$line" == \#* ]] && continue
    if [[ "$line" == "${key}="* ]]; then
      value="${line#*=}"
      value="${value%$'\r'}"
      if [[ "$value" == \"*\" && "$value" == *\" ]]; then
        value="${value:1:${#value}-2}"
      elif [[ "$value" == \'*\' && "$value" == *\' ]]; then
        value="${value:1:${#value}-2}"
      fi
      printf '%s' "$value"
      return 0
    fi
  done < "$file"
  return 1
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --env-file)
      [[ $# -ge 2 ]] || die "--env-file requires a path"
      ENV_FILE="$2"
      shift 2
      ;;
    --backup-dir)
      [[ $# -ge 2 ]] || die "--backup-dir requires a path"
      BACKUP_ROOT="$2"
      shift 2
      ;;
    --uploads-dir)
      [[ $# -ge 2 ]] || die "--uploads-dir requires a path"
      UPLOAD_ROOT_OVERRIDE="$2"
      shift 2
      ;;
    --retention-days)
      [[ $# -ge 2 ]] || die "--retention-days requires an integer"
      RETENTION_DAYS="$2"
      shift 2
      ;;
    --dry-run)
      DRY_RUN=1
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

[[ "$RETENTION_DAYS" =~ ^[1-9][0-9]*$ ]] || die "retention days must be a positive integer"

DB_URL="${DATABASE_URL:-${POSTGRES_URL:-}}"
UPLOADS_DIR="${UPLOAD_ROOT_OVERRIDE:-${UPLOAD_ROOT:-}}"

if [[ -z "$DB_URL" || -z "$UPLOADS_DIR" ]]; then
  if [[ -r "$ENV_FILE" ]]; then
    if [[ -z "$DB_URL" ]]; then
      DB_URL="$(read_env_key "$ENV_FILE" "DATABASE_URL" || read_env_key "$ENV_FILE" "POSTGRES_URL" || true)"
    fi
    if [[ -z "$UPLOADS_DIR" ]]; then
      UPLOADS_DIR="$(read_env_key "$ENV_FILE" "UPLOAD_ROOT" || true)"
    fi
  fi
fi

UPLOADS_DIR="${UPLOADS_DIR:-/var/lib/invitesion/uploads}"

[[ -n "$DB_URL" ]] || die "DATABASE_URL (or POSTGRES_URL) is not set and could not be read from ${ENV_FILE}"
[[ -d "$UPLOADS_DIR" ]] || die "uploads directory does not exist: ${UPLOADS_DIR}"

require_cmd pg_dump
require_cmd tar
require_cmd find

TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
TARGET_DIR="${BACKUP_ROOT}/${TIMESTAMP}"
WORK_DIR=""

cleanup_on_error() {
  local status=$?
  if [[ -n "$WORK_DIR" && -d "$WORK_DIR" ]]; then
    rm -rf -- "$WORK_DIR"
  fi
  exit "$status"
}
trap cleanup_on_error ERR

if [[ "$DRY_RUN" -eq 1 ]]; then
  log "dry-run: would create snapshot ${TARGET_DIR}"
  log "dry-run: would run pg_dump -Fc -> ${TARGET_DIR}/database.dump"
  log "dry-run: would archive ${UPLOADS_DIR} -> ${TARGET_DIR}/uploads.tar.gz"
  log "dry-run: would write ${TARGET_DIR}/manifest.txt and ${TARGET_DIR}/SHA256SUMS"
  log "dry-run: would prune snapshot directories under ${BACKUP_ROOT} older than ${RETENTION_DAYS} days"
  exit 0
fi

mkdir -p -- "$BACKUP_ROOT"
WORK_DIR="${BACKUP_ROOT}/.${TIMESTAMP}.tmp.$$"
mkdir -p -- "$WORK_DIR"

log "starting PostgreSQL dump (custom format)"
pg_dump -Fc --no-owner --no-privileges --file="${WORK_DIR}/database.dump" "$DB_URL"

log "archiving uploads directory (${UPLOADS_DIR})"
tar -czf "${WORK_DIR}/uploads.tar.gz" -C "$UPLOADS_DIR" .

DB_BYTES="$(wc -c < "${WORK_DIR}/database.dump" | tr -d '[:space:]')"
UPLOADS_BYTES="$(wc -c < "${WORK_DIR}/uploads.tar.gz" | tr -d '[:space:]')"
HOST_LABEL="$(hostname -s 2>/dev/null || hostname 2>/dev/null || printf 'unknown')"

cat > "${WORK_DIR}/manifest.txt" <<EOF
timestamp_utc=${TIMESTAMP}
host=${HOST_LABEL}
database_dump=database.dump
database_dump_bytes=${DB_BYTES}
uploads_archive=uploads.tar.gz
uploads_archive_bytes=${UPLOADS_BYTES}
retention_days=${RETENTION_DAYS}
EOF

log "computing SHA-256 checksum manifest"
(
  cd "$WORK_DIR"
  sha256_file database.dump uploads.tar.gz manifest.txt > SHA256SUMS
)

mv -- "$WORK_DIR" "$TARGET_DIR"
WORK_DIR=""
ln -sfn -- "$TARGET_DIR" "${BACKUP_ROOT}/latest"

PRUNED=0
while IFS= read -r -d '' old_dir; do
  [[ "$old_dir" == "$TARGET_DIR" ]] && continue
  rm -rf -- "$old_dir"
  PRUNED=$((PRUNED + 1))
done < <(
  find "$BACKUP_ROOT" -mindepth 1 -maxdepth 1 -type d -name '20*T*Z' -mtime "+${RETENTION_DAYS}" -print0
)

log "snapshot complete: ${TARGET_DIR} (db=${DB_BYTES}B, uploads=${UPLOADS_BYTES}B, pruned=${PRUNED})"

# shellcheck shell=bash
# The shared parts of release.sh, restore.sh and compose.sh (openspec change 261226-1422).
# The tests set HOUNDEX_ROOT to another folder.
root=${HOUNDEX_ROOT:-/srv/houndex}
backups=$root/backups

fail() {
  echo "$1" >&2
  exit "${2:-1}"
}

compose() {
  docker compose --file "$root/repo/deploy/compose.yaml" "$@"
}

# One value of postgres.env.
postgres_env() {
  sed -n "s/^$1=//p" "$root/secrets/postgres.env"
}

# The programs of PostgreSQL read these variables, so the password is not in the process list
# (RS7, SEC-07.1).
use_database() {
  PGHOST=127.0.0.1
  PGUSER=$(postgres_env POSTGRES_USER)
  PGDATABASE=$(postgres_env POSTGRES_DB)
  PGPASSWORD=$(postgres_env POSTGRES_PASSWORD)
  export PGHOST PGUSER PGDATABASE PGPASSWORD
}

# Saves a copy of the database: <UTC time>-<label>.dump. Only the owner can read it (RS7).
save_copy() {
  local file
  file=$backups/$(date -u +%Y%m%dT%H%M%SZ)-$1.dump
  # A copy that stops in the middle does not get the name of a good copy.
  if ! (umask 077 && pg_dump --format=custom --file="$file.part"); then
    rm -f "$file.part"
    fail 'The copy of the database failed'
  fi
  mv "$file.part" "$file"
  echo "Database copy: ${file##*/}"
}

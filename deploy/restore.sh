#!/usr/bin/env bash
# Puts a database copy back (openspec change 261226-1422, RS8). docs/deployment.md §4 has the steps.
# Usage: restore.sh <file name in /srv/houndex/backups>
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

name=${1:-}
[[ $name =~ ^[A-Za-z0-9_-]+\.dump$ ]] || fail 'Give the name of a file in the folder backups' 2
[[ -f $backups/$name ]] || fail "No such copy: $name" 2

HOUNDEX_COMMIT=$(cat "$root/release")
export HOUNDEX_COMMIT

exec 9>> "$root/release.lock"
flock --nonblock 9 || fail 'A release runs' 3

compose stop back worker

# All in one transaction: with no COMMIT, the database keeps its data. `pg_restore --clean` cannot
# do it: it fails on the partitions of pg-boss.
restore() {
  {
    echo 'BEGIN; DROP SCHEMA IF EXISTS pgboss CASCADE; DROP SCHEMA public CASCADE; CREATE SCHEMA public;'
    pg_restore --no-owner --file=- "$backups/$name" && echo 'COMMIT;'
  } | psql --quiet --no-psqlrc --set=ON_ERROR_STOP=1 > /dev/null
}

use_database
if ! (save_copy before-restore) || ! restore; then
  compose start back worker || true
  fail 'The restore failed. The database has the same data as before'
fi
echo "The database has the data of $name. Now release the version that fits it: docs/deployment.md §4"

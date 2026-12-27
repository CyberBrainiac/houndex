#!/usr/bin/env bash
# The steps of one release (openspec change 261226-1422, RS5-RS7). gate.sh starts it.
# Usage: release.sh <commit SHA>
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

export HOUNDEX_COMMIT=$1

echo 'Step 1 of 6: get the images'
compose --profile release pull --quiet

echo 'Step 2 of 6: copy the database'
use_database
save_copy "${HOUNDEX_COMMIT:0:12}"
# Keep the 5 newest copies. The names start with the time.
printf '%s\n' "$backups"/*.dump | head --lines=-5 | xargs --no-run-if-empty rm --

echo 'Step 3 of 6: apply the migrations'
compose run --rm -T migrate < /dev/null

echo 'Step 4 of 6: start the containers'
# The site first. Compose stops all changed containers before it starts one of them, and the worker can
# need 30 seconds to end its job. The site would wait for it.
compose up --detach --wait --wait-timeout 120 back front caddy
compose up --detach --wait --wait-timeout 120 worker
# The rest: `cloudflared`. A problem of the tunnel is no reason to go back to the previous version.
compose up --detach --remove-orphans

# Caddy does not see a changed file by itself.
echo 'Step 5 of 6: load the Caddyfile'
compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile < /dev/null

echo 'Step 6 of 6: compare the version'
health=$(compose exec -T caddy wget -qO- http://127.0.0.1/backend/health < /dev/null)
[[ $health == *"\"version\":\"$HOUNDEX_COMMIT\""* ]] || fail 'The back app has another version'

# An old image comes from the registry again when a rollback needs it (RS6).
docker image prune --all --force --filter until=168h > /dev/null || echo 'Old images stay on the disk' >&2

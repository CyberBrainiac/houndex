#!/usr/bin/env bash
# `docker compose` with the released commit, for the work by hand (openspec change 261226-1422, RS10).
# Usage: compose.sh ps | logs back | restart back | ...
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

[[ -f $root/release ]] || fail 'There is no release yet'
HOUNDEX_COMMIT=$(cat "$root/release")
export HOUNDEX_COMMIT
compose "$@"

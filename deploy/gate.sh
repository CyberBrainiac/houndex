#!/usr/bin/env bash
# The only command of the deploy key (openspec change 261226-1422, RS1-RS4, SEC-05.13).
# setup.sh copies it to /srv/houndex/bin/, so a release cannot change it. Run setup.sh again after a change.
# Exit codes: 0 released, 1 failed, 2 not a commit SHA, 3 another release runs, 4 not on main.
set -euo pipefail

root=${HOUNDEX_ROOT:-/srv/houndex}
repo=$root/repo
commit=${SSH_ORIGINAL_COMMAND:-}

refuse() {
  echo "Refused: $1" >&2
  exit "$2"
}

[[ $commit =~ ^[0-9a-f]{40}$ ]] || refuse 'the command is not a commit SHA' 2

# `tee` goes on when the SSH connection closes, so a release never stops in the middle (RS2).
trap '' HUP
exec > >(tee --output-error=warn-nopipe "$root/release.log") 2>&1

exec 9>> "$root/release.lock"
flock --nonblock 9 || refuse 'another release runs' 3

git -C "$repo" fetch --quiet origin main
git -C "$repo" merge-base --is-ancestor "$commit" origin/main 2> /dev/null ||
  refuse 'the commit is not on main' 4

# Runs release.sh of the commit itself (RS3).
release() {
  git -C "$repo" checkout --quiet --force --detach "$1" &&
    bash "$repo/deploy/release.sh" "$1"
}

if release "$commit"; then
  echo "$commit" > "$root/release"
  echo "Released $commit"
  exit 0
fi

echo "The release of $commit failed" >&2
previous=$(cat "$root/release" 2> /dev/null || true)
if [[ -z $previous ]]; then
  echo 'There is no previous version' >&2
elif release "$previous"; then
  echo "The previous version $previous runs" >&2
else
  echo "The previous version $previous also failed. Look at the server" >&2
fi
exit 1

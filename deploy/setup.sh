#!/usr/bin/env bash
# Prepares the server for the releases (openspec change 261226-1422, RS9). Run it as root.
# It reads the public key of GitHub Actions from the standard input. A second run gives the same result.
# docs/deployment.md §6 has the command. The tests set the HOUNDEX_* variables.
set -euo pipefail

root=${HOUNDEX_ROOT:-/srv/houndex}
etc=${HOUNDEX_ETC:-/etc}
home=${HOUNDEX_HOME:-/home/deploy}
user=${HOUNDEX_USER:-deploy}
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)

fail() {
  echo "$1" >&2
  exit 1
}

# PowerShell ends a line with \r\n.
key=$(tr -d '\r' | head --lines=1)
[[ $key =~ ^ssh-ed25519\ [A-Za-z0-9+/=]+(\ [A-Za-z0-9@._-]+)?$ ]] ||
  fail 'The standard input is not a public key of the type ssh-ed25519'

# The secrets exist. The output has only their names (SEC-07.1).
has_value() {
  grep --quiet "^$2=." "$root/secrets/$1" 2> /dev/null || fail "$root/secrets/$1 has no $2"
}
has_value postgres.env POSTGRES_USER
has_value postgres.env POSTGRES_DB
has_value postgres.env POSTGRES_PASSWORD
has_value cloudflared.env TUNNEL_TOKEN

own=(--owner="$user" --group="$(id -gn "$user")")
install --directory "${own[@]}" --mode=755 "$root/bin"
install --directory "${own[@]}" --mode=700 "$root/backups"
install "${own[@]}" --mode=755 "$here/gate.sh" "$root/bin/gate.sh"
# restore.sh runs as root. The lock must belong to the user of the releases.
touch "$root/release.lock"
chown "$user" "$root/release.lock"

# The key can start only gate.sh: no shell, no file copy, no port forwarding (RS1, SEC-05.13).
keys=$home/.ssh/authorized_keys
gate="command=\"$root/bin/gate.sh\""
install --directory "${own[@]}" --mode=700 "$home/.ssh"
new=$(mktemp)
{
  grep --invert-match --fixed-strings "$gate" "$keys" 2> /dev/null || true
  echo "restrict,$gate $key"
} > "$new"
install "${own[@]}" --mode=600 "$new" "$keys"
rm "$new"

# The history of the worker log (docs/scraper-architecture.md §5.5).
install --directory --mode=755 "$etc/systemd/journald.conf.d"
cat > "$etc/systemd/journald.conf.d/houndex.conf" << 'CONF'
[Journal]
Storage=persistent
SystemMaxUse=1G
MaxRetentionSec=30day
CONF
systemctl restart systemd-journald

echo 'The server is ready. The value of DEPLOY_KNOWN_HOSTS:'
echo
awk '{ print "houndex", $1, $2 }' "$etc/ssh/ssh_host_ed25519_key.pub"

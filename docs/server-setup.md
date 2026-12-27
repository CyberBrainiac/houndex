# Server setup (VPS)

This page tells how the production server is set up: the packages, the users, Docker, PostgreSQL, the firewall and SSH. Read it before you write the deployment (Dockerfiles, compose file, CI/CD) or change the server.

Status: initial setup done on 2026-12-14. The app is not deployed. The domain `houndex.online` exists since 2026-12-25. Its DNS is at Cloudflare, and it does not point to the server yet. How the app gets to this server is in [`deployment.md`](deployment.md).

The repository is public. Do not write the server IP address, the SSH port or any password in this page or in other files of the repository.

## 1. Server

| Item     | Value                                                                       |
| -------- | --------------------------------------------------------------------------- |
| Provider | HostZealot, KVM-SSD 2048, Warsaw                                            |
| OS       | Ubuntu 24.04 LTS                                                            |
| Hardware | 4 vCPU, 2 GB RAM, 30 GB SSD                                                 |
| Swap     | 2 GB file `/swapfile` (in `/etc/fstab`). `vm.swappiness=1` (provider value) |
| Timezone | UTC. Logs and cron use UTC. Convert to local time in the app, not here      |
| Access   | SSH alias `houndex` in `~/.ssh/config` of the developer PC (custom port)    |

## 2. Updates

- `unattended-upgrades` installs the Ubuntu security updates and the PostgreSQL updates (origin `apt.postgresql.org`) each day.
- When an update needs a reboot, the server reboots at 04:00 UTC. Files: `/etc/apt/apt.conf.d/52unattended-upgrades-local`, `/etc/apt/apt.conf.d/53unattended-upgrades-pgdg`.
- Docker packages do not update automatically, because a Docker update restarts the containers. Update them by hand: `apt-get update && apt-get install --only-upgrade docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin`.

## 3. Users

| User     | Use                                                                                              | Login                                    |
| -------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------- |
| `root`   | Server administration                                                                            | SSH key (password login is still on, §6) |
| `deploy` | Deployment from CI/CD. Member of the `docker` group. No password, no `sudo`. Owns `/srv/houndex` | SSH key only                             |

The `docker` group gives root rights on the host. Treat the `deploy` key as a root key: keep it only in the GitHub Actions secrets and on the developer PC.

GitHub Actions gets its own key pair. `deploy/setup.sh` gives this key only the release script, with no shell (SEC-05.13, [`deployment.md`](deployment.md) §5). Do not reuse the developer key.

## 4. Docker

- Docker Engine and the plugins `docker compose` and `docker buildx` come from the official Docker repository (`/etc/apt/sources.list.d/docker.list`).
- `/etc/docker/daemon.json` sets the `local` log driver with rotation (3 files of 10 MB for each container).
- The app files go in `/srv/houndex` (owner `deploy`).
- **Docker bypasses the firewall.** A port that a container publishes (`ports: "3000:3000"`) is open to the internet, also when `ufw` does not allow it. So the containers of the app publish no port: the site comes in through a Cloudflare Tunnel ([`deployment.md`](deployment.md) §2). When you need a port for a test, publish it on localhost only (`ports: "127.0.0.1:3000:3000"`).

## 5. PostgreSQL

| Item     | Value                                                                                                                                                                                                                                          |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Version  | PostgreSQL 18 from the PGDG repository (`apt.postgresql.org`), cluster `18/main`, port 5432                                                                                                                                                    |
| Listens  | `127.0.0.1`, `::1` and `172.17.0.1` (the Docker bridge). Not on the public interface                                                                                                                                                           |
| Access   | `pg_hba.conf`: local socket, localhost, and the Docker networks `172.16.0.0/12` with `scram-sha-256`                                                                                                                                           |
| Database | `houndex`, owner role `houndex`, `UTF8` with the built-in locale `C.UTF-8` (made again on 2026-12-21, change `261217-1318`). `PUBLIC` has no access (`REVOKE ALL ON DATABASE houndex FROM PUBLIC`). The pg-boss tables go in the same database |
| Settings | `/etc/postgresql/18/main/conf.d/10-houndex.conf`: `max_connections=50`, `shared_buffers=256MB`, `effective_cache_size=768MB`, `work_mem=4MB`, `maintenance_work_mem=64MB`                                                                      |
| Start    | A systemd drop-in starts PostgreSQL after Docker, so that the address `172.17.0.1` exists                                                                                                                                                      |

The password of the `houndex` role is in `/srv/houndex/secrets/postgres.env` on the server (owner `deploy`, mode `600`). The file has these variables:

- `POSTGRES_USER`, `POSTGRES_DB`, `POSTGRES_PASSWORD`.
- `DATABASE_URL_HOST`: the connection string from the host (`127.0.0.1`).
- `DATABASE_URL`: the connection string from a container (`host.docker.internal`).

### Access from the developer PC (pgAdmin)

Port 5432 is closed to the internet. Connect through an SSH tunnel. pgAdmin has it built in:

| pgAdmin tab | Field                    | Value                                                               |
| ----------- | ------------------------ | ------------------------------------------------------------------- |
| Connection  | Host name/address        | `127.0.0.1`                                                         |
| Connection  | Port                     | `5432`                                                              |
| Connection  | Maintenance database     | `houndex`                                                           |
| Connection  | Username                 | `houndex`                                                           |
| Connection  | Password                 | `POSTGRES_PASSWORD` from `postgres.env` (see below)                 |
| SSH Tunnel  | Use SSH tunneling        | On                                                                  |
| SSH Tunnel  | Tunnel host, Tunnel port | The `HostName` and `Port` of the `houndex` alias in `~/.ssh/config` |
| SSH Tunnel  | Username                 | `root`                                                              |
| SSH Tunnel  | Authentication           | Identity file: the `IdentityFile` of the `houndex` alias            |

Read the password: `ssh houndex "grep POSTGRES_PASSWORD /srv/houndex/secrets/postgres.env"`.

Other tools (psql, an IDE) can use a manual tunnel: `ssh -N -L 15432:127.0.0.1:5432 houndex`, then connect to `127.0.0.1:15432`.

### Access from a container

A container that connects to PostgreSQL needs `postgres.env` as its `env_file`, and `host.docker.internal:host-gateway` in `extra_hosts`. [`deploy/compose.yaml`](../deploy/compose.yaml) shows both. Its network has the fixed range `172.30.0.0/24`, which is inside the range that the firewall and `pg_hba.conf` allow.

Each release saves a copy of the database in `/srv/houndex/backups/` and keeps the 5 newest ones ([`deployment.md`](deployment.md) §4). A copy in another place is still open (§7).

## 6. Firewall and SSH

| Item         | State                                                                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ufw`        | Active. Rules: deny incoming, allow outgoing, allow the SSH port, 80/tcp, 443/tcp, and 5432/tcp from `172.16.0.0/12` (Docker).                                                                                          |
| `fail2ban`   | Jail `sshd` on the SSH port: 5 failed logins in 10 minutes give a ban of 1 hour (action `ufw`). `/etc/fail2ban/jail.local` sets `journalmatch` to `ssh.service`, because Ubuntu 24.04 names the unit `ssh`, not `sshd`. |
| SSH password | Password login is still on. Key login works for `root` and `deploy`.                                                                                                                                                    |

The root `authorized_keys` file has only the developer key. The provider support keys (`*@support`) were removed on 2026-12-14.

Unban an IP: `fail2ban-client set sshd unbanip <ip>`.

If you lose SSH access, log in through the console of the HostZealot control panel. The console does not use SSH, so the firewall and the SSH settings do not block it.

## 7. Open items

- SSH password login off (key login only), after the developer agrees.
- The first release of the app, the tunnel of `houndex.online` and the GitHub deployment: [`deployment.md`](deployment.md) §6. After it, close ports 80 and 443 in `ufw`.
- PostgreSQL backups in another place (for example a daily `pg_dump` to off-server storage). A release makes a copy on this server only.
- Monitoring of disk, memory and the containers.
- journald retention for the worker log (`docs/scraper-architecture.md` §5.5): `deploy/setup.sh` sets it in the first setup.

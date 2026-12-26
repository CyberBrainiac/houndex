# Design — 261226-1422 Release scripts of the server

## 1. Decisions

| ID   | Decision                                                                                                                                                                                                                                                                                                          | Reason                                                                                                                                                                                                              |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RS1  | The line of the deploy key in `authorized_keys` starts with `restrict,command="/srv/houndex/bin/gate.sh"`. The script reads the commit from `SSH_ORIGINAL_COMMAND`. NEW rule SEC-05.13 (`unit`).                                                                                                                  | The user `deploy` can start containers, so a normal key of this user has the rights of `root`. This line gives the key one command, with no shell, no file copy and no port forwarding.                             |
| RS2  | `gate.sh` accepts only 40 characters `0-9a-f`. It gets `main` of the public repository into `/srv/houndex/repo`. The commit must be an ancestor of `origin/main` or the same commit. `flock` allows one release at a time.                                                                                        | A stolen key can then start only code that `main` already had. The files of `deploy/` come from Git and not from the caller.                                                                                        |
| RS3  | `gate.sh` is a copy in `/srv/houndex/bin/`. All other scripts run from the checkout of the commit.                                                                                                                                                                                                                | A commit can change its own release steps. It cannot change the check of the key. A change of `gate.sh` needs `setup.sh` again.                                                                                     |
| RS4  | After a failed release, `gate.sh` runs `release.sh` of the previous commit and ends with the exit code 1. The file `/srv/houndex/release` has the last good commit. A rollback does not undo a migration.                                                                                                         | The site works again with no person. `prisma migrate deploy` accepts a database that is newer than the code. So each migration must work with the version before it: `openspec/README.md` §8 item 6 gets this rule. |
| RS5  | The steps of `release.sh`: get the images, copy the database, run `migrate`, `docker compose up --detach --wait --wait-timeout 120 --remove-orphans`, load the Caddyfile again, compare the version, delete old images. `set -euo pipefail` stops at the first error.                                             | Each step that can fail before `up` leaves the old containers alone. A second run of the same commit repeats all steps with no damage. Caddy does not see a changed file by itself.                                 |
| RS6  | The version check sends `GET /backend/health` from the Caddy container and compares `version` with the commit. Old images: `docker image prune --all --force --filter until=168h`.                                                                                                                                | It tests Caddy and the back app with no open port. The disk has 30 GB, and one version needs about 2.4 GB with `migrate`. An older image comes from the registry again.                                             |
| RS7  | The copy is `pg_dump --format=custom` of the server to `/srv/houndex/backups/<UTC time>-<12 characters of the commit>.dump`, mode `600`. The script keeps the 5 newest files. `PGPASSWORD` gives the password.                                                                                                    | The copy is the way back after a wrong migration. The password is not in the process list.                                                                                                                          |
| RS8  | `restore.sh` stops `back` and `worker`, makes one more copy, then does all in one transaction of `psql`: delete the schemas `pgboss` and `public`, make `public`, and run the SQL of `pg_restore --no-owner`. `COMMIT` comes only after a complete file.                                                          | `pg_restore --clean` fails on the partitions of pg-boss (`cannot drop inherited constraint`). With one transaction, a broken file changes nothing.                                                                  |
| RS9  | `setup.sh` runs as `root` and reads the public key from the standard input. It makes the folders, copies `gate.sh`, writes the key line, writes `/etc/systemd/journald.conf.d/houndex.conf`, checks that the secret files exist, and shows the value of `DEPLOY_KNOWN_HOSTS`. A second run gives the same result. | The setup is one command, and Git has it. The value starts with the name `houndex` and not with the address of the server. It removes `\r`, because PowerShell adds it.                                             |
| RS10 | `compose.sh` sets `HOUNDEX_COMMIT` from `/srv/houndex/release` and gives its arguments to `docker compose --file /srv/houndex/repo/deploy/compose.yaml`.                                                                                                                                                          | Compose needs the commit for each command. A person must not type it.                                                                                                                                               |

## 2. Flow of a release

```mermaid
flowchart TD
  S(["gate.sh: commit from SSH"]) --> Q1{"commit is on main?"}
  Q1 -- "yes" --> R[["release.sh commit"]]
  Q1 -- "no" --> X(["Refuse: exit 2 or 4"])
  R --> Q2{"release passed?"}
  Q2 -- "yes" --> W["write the commit to<br/>/srv/houndex/release"]
  Q2 -- "no" --> P[["release.sh previous commit"]]
  W --> E0(["Exit 0"])
  P --> E1(["Exit 1"])
```

## 3. Exit codes of gate.sh

| Code | Meaning                                                        |
| ---- | -------------------------------------------------------------- |
| 0    | The new version runs                                           |
| 1    | The release failed. The previous version runs, if there is one |
| 2    | The command is not a commit SHA                                |
| 3    | Another release runs                                           |
| 4    | The commit is not on `main`                                    |

## 4. Sources

- `authorized_keys`: https://man.openbsd.org/sshd.8#AUTHORIZED_KEYS_FILE_FORMAT
- `docker compose up`: https://docs.docker.com/reference/cli/docker/compose/up/
- `pg_dump` and `pg_restore`: https://www.postgresql.org/docs/18/app-pgdump.html, https://www.postgresql.org/docs/18/app-pgrestore.html
- Prisma in production: https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/development-and-production

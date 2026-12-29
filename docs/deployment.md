# Deployment

This page describes how Houndex gets from the branch `main` to the server and how to run it there: the release, the containers, the first setup, the rollback and the usual problems.

Status (2026-12-28): **live**. The first release reached the server on 2026-12-28, and `https://houndex.online` works through the tunnel. The OpenSpec changes `261226-1418` to `261226-1423` have the details. A broken release and the restore of a database copy were tried only on a test computer, not on the server.

This page is public. It has no server address, no SSH port, no key, no token and no password. Keep it so.

## 1. Overview

A merge into `main` starts everything. No person signs in to the server for a release.

```mermaid
flowchart LR
  M["merge into main"] --> CI["GitHub Actions:<br/>all checks"]
  CI --> I["build, test and<br/>push the images"]
  I --> R[("GitHub Container<br/>Registry")]
  I -- "SSH: commit" --> S["server:<br/>release script"]
  R -- "images" --> S
  S --> A["new containers"]
```

| Part           | Choice                                           | Reason                                                                                              |
| -------------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| Build          | In GitHub Actions, not on the server             | The server has 2 GB of memory. A build of the front app can use all of it                           |
| Images         | GitHub Container Registry (`ghcr.io`), public    | Free. The code is public too, and the images have no secret. The server needs no password for them  |
| Way to deploy  | GitHub Actions starts one script through SSH     | Simple, and the result shows in GitHub                                                              |
| Way to the app | Cloudflare Tunnel, then Caddy                    | The server has no open port for the site, needs no certificate, and its address stays hidden        |
| API address    | `https://houndex.online/backend`                 | The session cookie needs one host for both apps ([`auth-architecture.md`](auth-architecture.md) §3) |
| Database       | PostgreSQL on the server, outside the containers | It is there already ([`server-setup.md`](server-setup.md) §5). A release never touches its files    |

## 2. What runs on the server

`deploy/compose.yaml` describes the containers. They share one private network, and **no container publishes a port**.

```mermaid
flowchart LR
  V["visitor"] -- "HTTPS" --> CF["Cloudflare"]
  CF -- "tunnel" --> T["cloudflared"]
  T --> C["Caddy"]
  C -- "/backend/*" --> B["back app"]
  C -- "other paths" --> F["front app"]
  F -- "GET /me" --> B
  B --> D[("PostgreSQL")]
  W["worker"] --> D
```

| Container     | Work                                                                                  | Memory limit |
| ------------- | ------------------------------------------------------------------------------------- | ------------ |
| `cloudflared` | Opens the tunnel from the server to Cloudflare                                        | 128 MB       |
| `caddy`       | Sends a request to the correct app. Removes `/backend` from the path for the back app | 128 MB       |
| `front`       | The site (Next.js)                                                                    | 384 MB       |
| `back`        | The API (NestJS)                                                                      | 384 MB       |
| `worker`      | The scraper and the other jobs. It uses the image of the back app                     | 512 MB       |
| `migrate`     | Applies the database migrations, then stops. It runs only during a release            | –            |

With no traffic, the apps and Caddy need about 240 MB together. The limits stop one broken container before it takes the memory of PostgreSQL.

**The address of the visitor.** The back app limits the requests of each IP address (SEC-09.8). Behind a tunnel, each request comes from `cloudflared`, so Caddy reads the real address from the header `CF-Connecting-IP`, which Cloudflare sets. A visitor cannot use `X-Forwarded-For` to look like another person. This is safe only while Caddy has no published port.

## 3. A release step by step

1. GitHub Actions runs all checks on the new commit of `main`. A failed check stops here.
2. It builds the three images, tests them, and pushes them with the commit SHA as the tag.
3. It connects to the server and sends one thing: the commit SHA.
4. The server checks that this commit is on `main`, then gets the images.
5. It saves a copy of the database in `/srv/houndex/backups/` and keeps the last 5 copies.
6. It applies the new database migrations. The old version still runs.
7. It starts the new containers of the site and waits until they are healthy. Caddy holds the requests for the short time of the change: in the test, 140 of 140 requests got their answer, the slowest in 0.8 seconds. Then it starts the worker and the tunnel.
8. It asks `GET /health` for the version. The version must be the new commit.
9. GitHub Actions asks the same through the public address.

**When a step fails**, the site stays on the old version or goes back to it, and GitHub sends an email about the failed run:

| Failed step | Result                                                                                                        |
| ----------- | ------------------------------------------------------------------------------------------------------------- |
| 1 to 6      | The old containers never stopped                                                                              |
| 7 or 8      | The server starts the previous version again                                                                  |
| 9           | The new version runs, but the way from the internet to it does not work. Look at Cloudflare and `cloudflared` |

A release starts only after the running one ends. When more merges wait, only the newest one is released. A release that started also ends when somebody cancels the run in GitHub. The server keeps the output of the last one in `/srv/houndex/release.log`.

## 4. Daily use

### Release a new version

Merge `development` into `main` with a pull request. The rest is automatic. The result is in GitHub under **Actions**, and the running version is at `https://houndex.online/backend/health`.

### Go back to an older version

1. In GitHub, open **Actions → Deploy → Run workflow**.
2. Keep the branch `main`, type the full commit SHA of the good version, and start it.
3. Correct the problem in `development`. The next merge into `main` releases the newest code again.

A rollback changes the code, not the database. That works because of one rule:

> **A migration must also work with the version before it.** Do not delete or rename a column in the release that stops using it. Do it in the next release.

### Stop the automatic releases

Set the GitHub variable `DEPLOY_ENABLED` to `false`. A merge then only builds the images.

### Look at the server

Run these from PowerShell. `houndex` is the SSH alias of the developer PC.

| You want              | Command                                                                  |
| --------------------- | ------------------------------------------------------------------------ |
| The containers        | `ssh houndex '/srv/houndex/repo/deploy/compose.sh ps'`                   |
| The log of one app    | `ssh houndex '/srv/houndex/repo/deploy/compose.sh logs --tail 100 back'` |
| The log of the worker | `ssh houndex 'journalctl -t houndex-worker -o cat -n 100'`               |
| The last release      | `ssh houndex 'cat /srv/houndex/release.log'`                             |
| Memory and CPU        | `ssh houndex 'docker stats --no-stream'`                                 |
| Restart one app       | `ssh houndex '/srv/houndex/repo/deploy/compose.sh restart back'`         |
| Use a changed secret  | `ssh houndex '/srv/houndex/repo/deploy/compose.sh up -d'`                |

### Read an email about the check of the scraper

After each scheduled cycle, the GitHub workflow **Scrape watch** asks the site if the cycle finished (change `261229-1510`). A failed run and its email from GitHub mean one of these:

- the server or the site does not answer;
- the worker did not start the cycle, or a site did not finish it in 50 minutes.

Section 7 tells what to check. To repeat the check, open **Actions → Scrape watch → Run workflow**.

GitHub sends the email to the person who made the workflow or last changed its schedule. Failed workflows must be on in **GitHub Settings → Notifications → Actions**. After 60 days with no activity in the repository, GitHub stops the scheduled workflows. To turn the check on again, open **Actions → Scrape watch → Enable workflow**.

### Put a database copy back

This deletes all data that is newer than the copy. Use it only when the data is broken.

1. Choose a copy. Its name has the UTC time and the commit whose release made it. The copy has the data from **before** the migrations of this commit: `ssh houndex 'ls -lt /srv/houndex/backups'`
2. Put it back: `ssh houndex '/srv/houndex/repo/deploy/restore.sh <file name>'`. The script stops the back app and the worker, saves one more copy of the data of now, and puts the old data back. When the file is broken, the data stays as it was.
3. Release the version **before** this commit, as in "Go back to an older version". The older runs in **Actions → Deploy** have its SHA. This starts the apps again.

The copies are on the same server, so they do not help when the server is lost. A daily copy to another place is still open ([`server-setup.md`](server-setup.md) §7).

## 5. Settings and secrets

A setting that is not secret is in `deploy/compose.yaml`, for example `TRUST_PROXY=1`. A secret is in one of two places, and never in Git.

**On the server**, in `/srv/houndex/secrets/` (owner `deploy`, mode `600`):

| File              | Content                                                                                                                              | Who reads it                |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------ | --------------------------- |
| `postgres.env`    | The database user, password and URLs. It exists                                                                                      | `back`, `worker`, `migrate` |
| `cloudflared.env` | `TUNNEL_TOKEN`: the token of the Cloudflare tunnel                                                                                   | `cloudflared`               |
| `app.env`         | Other secrets of the app. `RESEND_API_KEY` turns on the alert emails for the developer and the email digest. The file can be missing | `back`, `worker`            |

**In GitHub**, in the environment `production`. Only a run on the branch `main` can read them:

| Secret               | Content                                                           |
| -------------------- | ----------------------------------------------------------------- |
| `DEPLOY_HOST`        | The address of the server                                         |
| `DEPLOY_PORT`        | The SSH port                                                      |
| `DEPLOY_SSH_KEY`     | The private key that GitHub Actions uses, and nobody else         |
| `DEPLOY_KNOWN_HOSTS` | The public key of the server, so that nobody can pretend to be it |

**What a stolen deploy key can do.** The server ties this key to one script. The script accepts only the SHA of a commit that is on `main` already. So a thief can start an old version of Houndex again, but cannot get a shell, copy files or run other code.

This makes `main` the real door to the server: who can push to `main` can change the site. Protect the branch (§6, step 1) and the GitHub account (two-factor sign-in).

## 6. First setup

Do this one time, after the changes are done. Each command is one line for PowerShell.

**Step 1. Protect `main`.** In GitHub, open **Settings → Rules → Rulesets → New branch ruleset**. Choose the target `main`. Turn on **Require a pull request before merging** and **Require status checks to pass**. Add the checks `checks`, `journey`, `docker` and `secrets`. For a project of one person, set the number of approvals to 0.

**Step 2. Merge `development` into `main`.** The images go to the registry. The release does not start yet, because `DEPLOY_ENABLED` is not set. GitHub refuses the first upload of each new package with `denied`. Open the CI run and choose **Re-run failed jobs** until the job `images` passes (3 times for the 3 packages). Then open **your GitHub profile → Packages** and check that `houndex-back`, `houndex-front` and `houndex-migrate` are public. If one is private, choose **Package settings → Change visibility → Public**.

**Step 3. Save the tunnel token on the server.** After you start the command, paste the token and press Enter. The screen shows nothing.

```powershell
ssh -t houndex 'read -rs T; install -o deploy -g deploy -m 600 /dev/null /srv/houndex/secrets/cloudflared.env; echo TUNNEL_TOKEN=$T > /srv/houndex/secrets/cloudflared.env'
```

**Step 4. Make the deploy key.** Press Enter two times when it asks for a passphrase.

```powershell
ssh-keygen -t ed25519 -C github-actions-deploy -f $HOME\.ssh\houndex_deploy
```

**Step 5. Prepare the server.** The first command gets the code. The second one checks the secret files, installs the release script, gives the new key only this script, and shows the value of `DEPLOY_KNOWN_HOSTS`. When `gate.sh` or `setup.sh` changes later, run the second command again.

```powershell
ssh houndex 'runuser -u deploy -- git clone https://github.com/CyberBrainiac/houndex.git /srv/houndex/repo'
```

```powershell
Get-Content $HOME\.ssh\houndex_deploy.pub | ssh houndex 'bash /srv/houndex/repo/deploy/setup.sh'
```

**Step 6. Fill GitHub.** In **Settings → Environments**, make the environment `production`. Under **Deployment branches and tags**, allow only `main`. Add the four secrets of §5. `DEPLOY_SSH_KEY` is the whole text of the file `houndex_deploy` (without `.pub`). After that, delete this file from the PC.

**Step 7. Connect the domain.** In Cloudflare:

1. **Networking → Tunnels → your tunnel → Routes → Add route → Published application**: the hostname `houndex.online` with an empty subdomain, and the service URL `http://caddy:80`. Cloudflare makes the DNS record.
2. Check the settings of [`domain-and-email-setup.md`](domain-and-email-setup.md) §5.
3. Optional: a redirect rule from `https://www.*` to `https://${1}` with the status 301. It needs a proxied DNS record for `www`.

**Step 8. Release.** In **Settings → Secrets and variables → Actions → Variables**, add `DEPLOY_ENABLED` with the value `true`. Then run **Actions → Deploy → Run workflow** with the newest commit SHA of `main`.

**Step 9. Fill the start data.** This writes the search filters of the job sites. It also adds 9 test searches: `node.js`, `react` and `qa` on each of the 3 sites. The scraper then has work before the first customer comes.

```powershell
ssh houndex '/srv/houndex/repo/deploy/compose.sh run --rm migrate pnpm --filter back exec prisma db seed'
```

**Step 10. Close the web ports.** Open `https://houndex.online` first. When the site works, the ports 80 and 443 have no use:

```powershell
ssh houndex 'ufw delete allow 80/tcp; ufw delete allow 443/tcp; ufw status'
```

## 7. When something does not work

| Problem                                            | Check                                                                                                                                                                                                                 |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The run stops at `pnpm audit`                      | A package has a new security hole. Update it in `development`                                                                                                                                                         |
| `Refused: the commit is not on main`               | The SHA is from another branch, or `main` was changed by force                                                                                                                                                        |
| `denied` or `unauthorized` when the images come    | The packages are still private (§6, step 2)                                                                                                                                                                           |
| `denied` in the CI job `images`                    | The package is new: GitHub refuses its first upload. Choose **Re-run failed jobs** (§6, step 2)                                                                                                                       |
| `Host key verification failed`                     | `DEPLOY_KNOWN_HOSTS` does not start with the word `houndex`, or the server was installed again                                                                                                                        |
| `has no TUNNEL_TOKEN` in step 5 of §6              | The token is not on the server yet: do step 3 of §6                                                                                                                                                                   |
| Error `1033` of Cloudflare on the site             | `cloudflared` does not run: look at its log. A wrong token gives `Provided Tunnel token is not valid`                                                                                                                 |
| Error `502` on the site                            | Caddy has no answer from an app: look at `compose.sh ps`                                                                                                                                                              |
| The migration fails with `P3009`                   | An earlier migration stopped in the middle. The old version still runs. Correct the database by hand, then use `prisma migrate resolve`                                                                               |
| `Refused: another release runs`                    | Wait for it. After a restart of the server, the lock is free                                                                                                                                                          |
| The check of the scraper failed (**Scrape watch**) | Open `https://houndex.online/backend/health`. No answer: look at the containers. An answer: read the log of the worker and look for the cycle of 10:00 or 18:00. A site with only failed runs also has an alert email |
| An app cannot connect to the database              | The network of the containers must be inside `172.16.0.0/12`, because the firewall and PostgreSQL allow only this range ([`server-setup.md`](server-setup.md) §5)                                                     |

## 8. Not included

- **Sign-in.** The deployed site shows the public pages only, until the sign-in exists ([`auth-architecture.md`](auth-architecture.md) §11.6). The developer session never works in production.
- A second server for tests. The pull request checks start the same containers.
- Copies of the database in another place, and monitoring of the server itself: the check of §4 sees only the scraper and the public address ([`server-setup.md`](server-setup.md) §7).

## 9. Sources

- GitHub: [environments](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments), [concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency), [start of a workflow by a workflow](https://docs.github.com/en/actions/concepts/security/github_token), [visibility of packages](https://docs.github.com/en/packages/learn-github-packages/configuring-a-packages-access-control-and-visibility)
- GitHub: [scheduled workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows), [notifications for workflow runs](https://docs.github.com/en/actions/concepts/workflows-and-actions/notifications-for-workflow-runs)
- Cloudflare: [tunnel](https://developers.cloudflare.com/tunnel/setup), [redirect from `www`](https://developers.cloudflare.com/rules/url-forwarding/examples/redirect-www-to-root/), [headers](https://developers.cloudflare.com/fundamentals/reference/http-headers/)
- Prisma: [migrations in production](https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/development-and-production)
- Caddy: [`reverse_proxy`](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy), [trusted proxies](https://caddyserver.com/docs/caddyfile/options#trusted-proxies)

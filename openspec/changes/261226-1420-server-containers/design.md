# Design — 261226-1420 Containers of the server

## 1. Decisions

| ID   | Decision                                                                                                                                                                                                                                                                                                                       | Reason                                                                                                                                                                                   |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SC1  | No service has `ports`, `network_mode: host`, `privileged` or the Docker socket. NEW rule SEC-05.12 (`config`). The site comes in only through `cloudflared`.                                                                                                                                                                  | Docker opens a published port also when `ufw` closes it. A request that goes around Cloudflare could set `CF-Connecting-IP` itself.                                                      |
| SC2  | Each service has `read_only: true`, `cap_drop: [ALL]`, `security_opt: ['no-new-privileges:true']` and a `tmpfs` for `/tmp`. Exceptions: Caddy gets the capability `NET_BIND_SERVICE` and `tmpfs` for `/data` and `/config`. The front app gets `tmpfs` for `.next/cache`. `migrate` is not read-only.                          | A hole in one app then gives an attacker very little. The images run with these settings. Caddy needs the capability for port 80.                                                        |
| SC3  | `worker` uses the image of the back app with the command `node --disable-proto=delete apps/back/dist/worker.js`. Its health check is off. It has the log driver `journald` with the tag `houndex-worker`.                                                                                                                      | The health check of the image calls `GET /health`, and the worker has no HTTP server. The log stays after a release (`docs/scraper-architecture.md` §5.5).                               |
| SC4  | `migrate` uses the image of the target `migrate` and has the profile `release`.                                                                                                                                                                                                                                                | `docker compose up` then never starts it. Only a release runs it (change `261226-1422`).                                                                                                 |
| SC5  | The outside images have an exact tag and a digest: `caddy:2.11.9-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0` and `cloudflare/cloudflared:2026.12.2@sha256:1984c699f48667554b8249e4f4953bf3d217ec20a9f6974a3770fb79712087e4`. Dependabot gets the ecosystem `docker-compose` for `/deploy`. | The same rule as for the Dockerfiles (SEC-06.15, SEC-06.14).                                                                                                                             |
| SC6  | The own images have the name `${HOUNDEX_IMAGES:-ghcr.io/cyberbrainiac/houndex}-<app>:${HOUNDEX_COMMIT}`. The secret files are in `${HOUNDEX_SECRETS:-/srv/houndex/secrets}`. `HOUNDEX_COMMIT` has no default.                                                                                                                  | One value chooses the version of all apps. The tests use other image names and another folder.                                                                                           |
| SC7  | `back`, `worker` and `migrate` read `postgres.env`. `back` and `worker` also read `app.env`, which can be missing. `cloudflared` reads `cloudflared.env`. Settings that are not secret are in `environment` of the compose file (§3).                                                                                          | A setting in Git has a history and a review. Each container gets only its own secrets.                                                                                                   |
| SC8  | Memory limits: `back` and `front` 384 MB, `worker` 512 MB, `caddy` and `cloudflared` 128 MB. The network has the fixed range `172.30.0.0/24`. `back` and `worker` have `stop_grace_period: 30s`.                                                                                                                               | The server has 2 GB. With no traffic, the apps use 57–102 MB each. The firewall and PostgreSQL allow only `172.16.0.0/12`. A job of the worker gets 20 s to stop (change `261217-1319`). |
| SC9  | Caddy listens on port 80 with no TLS. It sends `/backend/*` to `back:3000` without the prefix, and each other path to `front:3001`.                                                                                                                                                                                            | Cloudflare gives the HTTPS. The path cannot be `/api`: the front app has `/api/csp-report`. The back app needs no change.                                                                |
| SC10 | Caddy trusts private addresses as proxies and reads the client IP address from `CF-Connecting-IP`. It replaces `X-Forwarded-For` with this one address. The back app has `TRUST_PROXY=1`.                                                                                                                                      | Without `client_ip_headers`, Caddy takes the address that a visitor writes in `X-Forwarded-For`, and the visitor can go around the rate limit (SEC-09.8).                                |
| SC11 | `lb_try_duration 20s` for both apps.                                                                                                                                                                                                                                                                                           | Caddy then holds a request while a container starts again. In the test, a release with 60 requests gave 60 answers `200`, the slowest in 0.8 s.                                          |
| SC12 | NEW `scripts/docker/build.mjs` builds `template-back`, `template-front` and `template-migrate`, with `NEXT_PUBLIC_API_URL=https://houndex.online/backend`. NEW `stack.compose.yaml` adds PostgreSQL and a port on `127.0.0.1` for the test only. The test does not start `cloudflared`.                                        | One command for the developer and CI. CI then tests the images that the server gets. The tunnel needs a real token.                                                                      |

## 2. Containers

```mermaid
flowchart LR
  T["cloudflared"] --> C["caddy :80"]
  C -- "/backend/*" --> B["back :3000"]
  C -- "other paths" --> F["front :3001"]
  F -- "GET /me" --> B
  B --> D[("PostgreSQL<br/>on the server")]
  W["worker"] --> D
```

## 3. Settings

| Service  | Settings                                                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `back`   | `APP_VERSION=${HOUNDEX_COMMIT}`, `CORS_ORIGIN=https://houndex.online`, `TRUST_PROXY=1`, `LOG_FORMAT=json`                                   |
| `worker` | `APP_VERSION=${HOUNDEX_COMMIT}`, `CORS_ORIGIN=https://houndex.online` for the links in the emails (change `261226-1415`), `LOG_FORMAT=json` |
| `front`  | `API_INTERNAL_URL=http://back:3000`. The image sets `CSP_MODE=enforce`                                                                      |

`SCRAPER_SITES` stays at its default for `back` and `worker`: all sites. The front container gets a health check with `GET /`, because the start page needs no session and no back app.

## 4. Caddyfile

```text
{
	servers {
		trusted_proxies static private_ranges
		client_ip_headers CF-Connecting-IP
	}
}

:80 {
	handle_path /backend/* {
		reverse_proxy back:3000 {
			header_up X-Forwarded-For {client_ip}
			lb_try_duration 20s
		}
	}
	handle {
		reverse_proxy front:3001 {
			header_up X-Forwarded-For {client_ip}
			lb_try_duration 20s
		}
	}
}
```

Mount the folder `deploy/caddy`, not the file: Git replaces a changed file, and a container with a mounted file keeps the old one.

## 5. Sources

- Compose file: https://docs.docker.com/reference/compose-file/services/
- Caddy: https://caddyserver.com/docs/caddyfile/directives/reverse_proxy, https://caddyserver.com/docs/caddyfile/options#trusted-proxies
- Headers of Cloudflare: https://developers.cloudflare.com/fundamentals/reference/http-headers/
- Tunnel: https://developers.cloudflare.com/tunnel/setup
- Dependabot: https://docs.github.com/en/code-security/reference/supply-chain-security/supported-ecosystems-and-repositories

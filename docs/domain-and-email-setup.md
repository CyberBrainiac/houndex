# Domain and email

This page describes how the domain `houndex.online` and its email are set up: who gives the DNS, how an email comes in, how an email goes out and how Cloudflare protects the site.

Status (2026-12-26): the DNS and the email work. The site is not on the domain yet.

This page is public. It has no server address, no key, no token and no personal email address. Keep it so.

## 1. Overview

Three services share the work. All three run on a free plan, except the registration of the domain.

| Service                                  | What it does                                                                        |
| ---------------------------------------- | ----------------------------------------------------------------------------------- |
| [Hostinger](https://www.hostinger.com)   | Registrar: the domain is registered there until December 2029. It does nothing else |
| [Cloudflare](https://www.cloudflare.com) | Holds the DNS, forwards the incoming email and protects the site                    |
| [Resend](https://resend.com)             | Sends the emails of the app                                                         |

```mermaid
flowchart LR
  P["person"] -- "email to support@" --> ER["Cloudflare<br/>Email Routing"]
  ER --> M["mailbox of<br/>the maintainer"]
  A["back app"] -- "digest" --> R["Resend"]
  R -- "email from digest." --> C["mailbox of<br/>the customer"]
  V["visitor"] -- "HTTPS" --> CF["Cloudflare<br/>protection"]
  CF -- "tunnel" --> S["server"]
```

The first path works. In the second path, Resend is ready, but the back app does not send emails yet. The third path starts with the first deployment.

| Address                           | Use                                                           |
| --------------------------------- | ------------------------------------------------------------- |
| `houndex.online`                  | The site                                                      |
| `support@houndex.online`          | Questions and requests of people                              |
| `dmarc@houndex.online`            | Automatic reports about emails in the name of the domain (§4) |
| `vacancies@digest.houndex.online` | The sender of the digest. It only sends                       |

## 2. DNS

Cloudflare holds all DNS records. A record at Hostinger has no effect.

| Name                       | Type    | Value                                                | Why it exists                               |
| -------------------------- | ------- | ---------------------------------------------------- | ------------------------------------------- |
| `@`                        | `MX`    | `route1`, `route2`, `route3` of `mx.cloudflare.net`  | Incoming email goes to Cloudflare           |
| `@`                        | `TXT`   | `v=spf1 include:_spf.mx.cloudflare.net ~all`         | SPF of the root domain                      |
| `cf2024-1._domainkey`      | `TXT`   | Public key                                           | DKIM of Cloudflare                          |
| `send.digest`              | `CNAME` | `send.forge.rmta.net`, not proxied                   | SPF and returned emails of Resend           |
| `resend._domainkey.digest` | `TXT`   | Public key                                           | DKIM of Resend                              |
| `_dmarc`                   | `TXT`   | `v=DMARC1; p=none; rua=mailto:dmarc@houndex.online;` | DMARC of the root domain and all subdomains |

`@` is the root domain. SPF, DKIM and DMARC are explained in §4.

Two rules for a new record:

- Never add a record with the IP address of the server. It shows the address to everybody, and public archives keep old records.
- Leave the `CNAME` of Resend on "DNS only" (gray cloud). With the proxy on, Resend cannot verify the domain.

## 3. Incoming email

Cloudflare Email Routing forwards `support@` and `dmarc@` to the mailbox of the maintainer. It refuses an email to any other address of the domain.

It only receives. An answer to a person goes out from the mailbox of the maintainer, not from `support@`. To answer from `support@`, the project needs a real mailbox at an email provider.

To add an address, make a new rule in Cloudflare: **Compute → Email Service → Email Routing**.

## 4. Outgoing email

Resend sends the emails of the app from the subdomain `digest.houndex.online`.

**Why a subdomain.** Mail services give each sending domain a reputation. If people mark digests as spam, only the subdomain suffers. Other types of email, for example a password restore, get their own subdomain later.

**How a mail service knows that an email is real.** Three DNS records work together:

| Record | What it answers                                                                |
| ------ | ------------------------------------------------------------------------------ |
| SPF    | Which servers can send for the domain?                                         |
| DKIM   | Is the signature of the email correct, and did nobody change the email?        |
| DMARC  | What must a mail service do with an email that fails? Where do the reports go? |

A test email of 2026-12-26 passed all three checks. DMARC has the policy `p=none` now: it only collects reports. After some weeks of real emails with no failure, change it to `p=quarantine` (spam folder) and then to `p=reject`.

**Tracking is off.** Resend does not track opened emails or clicks.

**Limits of the free plan:** 100 emails a day, 3,000 a month and 3 domains. A customer gets one digest a day at most, so the plan is enough for about 100 customers. The next plan costs $20 a month, for 50,000 emails with no daily limit.

**Send a test email** from PowerShell. Write your key and your address:

```powershell
Invoke-RestMethod -Method Post -Uri "https://api.resend.com/emails" -Headers @{ Authorization = "Bearer <API key>" } -ContentType "application/json" -Body (@{ from = "Houndex <vacancies@digest.houndex.online>"; to = "<your address>"; subject = "Test"; text = "Test" } | ConvertTo-Json)
```

The answer has the `id` of the email. In Gmail, **Show original** shows the results of SPF, DKIM and DMARC.

## 5. Protection of the site

The visitors will reach the site only through Cloudflare. This hides the address of the server and stops DDoS attacks before they reach it. The price is one more service that can fail, and Cloudflare can read the traffic, so the privacy policy must name it. The security rules of the app ([`security.md`](security.md)) stay the same.

Settings for the first deployment:

| Setting                                | Value | Reason                                                                                                                        |
| -------------------------------------- | ----- | ----------------------------------------------------------------------------------------------------------------------------- |
| Always Use HTTPS                       | On    | A plain HTTP request goes to HTTPS (SEC-07.8)                                                                                 |
| Minimum TLS version                    | 1.2   | Older versions have known holes                                                                                               |
| Free Managed Ruleset                   | On    | It stops widely used attacks                                                                                                  |
| Email Address Obfuscation              | Off   | It adds a script to the pages, and the strict CSP (SEC-05.8) can block it                                                     |
| Rocket Loader, automatic Web Analytics | Off   | They change or add scripts too                                                                                                |
| Bot Fight Mode                         | Off   | It can block the AI agents of the customers and the messages of Resend. No firewall rule can make an exception                |
| Rate limiting rule                     | None  | The back app has its own limit. Use this rule during an attack                                                                |
| Cache rules                            | None  | Cloudflare keeps CSS, JavaScript and images by default. A rule for all pages can show the data of one customer to another one |

## 6. Secrets

| Secret                         | Where it is used                                                             |
| ------------------------------ | ---------------------------------------------------------------------------- |
| API key of Resend              | The back app. It can only send emails, and only from `digest.houndex.online` |
| Token of the Cloudflare tunnel | The server. With this token, a person can receive the traffic of the site    |

Keep them in a password manager and in the secret files of the server ([`server-setup.md`](server-setup.md)). Never write them in Git, in a log or in a chat. When one leaks, make a new one in the dashboard of the service and delete the old one.

## 7. When something does not work

| Problem                                         | Check                                                                                                                                 |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| No email comes to `support@`                    | The rule in Email Routing is on, and the destination address is confirmed. Look in the spam folder                                    |
| Resend does not verify the domain               | The records are the same as in the dashboard of Resend. The `CNAME` is not proxied. The name does not have `houndex.online` two times |
| Digests go to spam                              | **Show original** in Gmail: SPF, DKIM and DMARC have `PASS`. Resend shows the returned emails and the spam complaints                 |
| Resend answers `429`                            | More than 10 requests a second, or the daily limit is used up. The daily limit starts again at 00:00 UTC                              |
| The domain stops working after a contact change | The registrar asks the owner to confirm the email address again. The limit is 15 days                                                 |

## 8. Notes for the open work

These facts wait for their own pages. When the page of the deployment or of the mailer has them, delete the part here.

### 8.1 Site on the domain (deployment)

The path of a request: browser → Cloudflare → tunnel → `cloudflared` container → Caddy container → front app or back app. `cloudflared` opens the connection from the server to Cloudflare.

| Way                               | Work                                                                                                                                                                  | Choice          |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| Cloudflare Tunnel                 | One more container and one token. No open ports, no certificate on the server                                                                                         | **Recommended** |
| Open port 443 for Cloudflare only | A certificate on the server and a firewall list of the Cloudflare addresses. Docker goes around `ufw` ([`server-setup.md`](server-setup.md) §4), so a mistake is easy | Backup          |

1. In Cloudflare, open **Networking → Tunnels → Create Tunnel** and choose Docker. Save the token on the server in `/srv/houndex/secrets/` (owner `deploy`, mode `600`).
2. Add `cloudflared` and Caddy to the compose file of the apps. No container publishes a port.
3. Add a route of the tunnel: `houndex.online` → `http://caddy:80`. Cloudflare makes the DNS record.
4. Redirect `www.houndex.online` to `https://houndex.online` with a redirect rule of Cloudflare.
5. Turn on the settings of section 5.
6. Set the variables of the apps: `TRUST_PROXY=1`, `CORS_ORIGIN=https://houndex.online`, `CSP_MODE=enforce`. The front app is built with `NEXT_PUBLIC_API_URL`, the public address of the API.
7. Check the site from outside. Then close ports 80 and 443 in `ufw`.

**The IP address of the visitor.** The rate limit of the back app counts requests for each IP address (SEC-09.8), so Caddy must pass on the right one. Use this configuration. `/backend` is an example: the deployment change decides the path of the API, and it cannot be `/api` ([`auth-architecture.md`](auth-architecture.md) §2).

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
		}
	}
	handle {
		reverse_proxy front:3001 {
			header_up X-Forwarded-For {client_ip}
		}
	}
}
```

This was tested with Caddy 2.11.2 on 2026-12-25, with requests that copy the headers of Cloudflare and no real tunnel. The line `client_ip_headers` is necessary: without it, Caddy took the address that the visitor wrote in `X-Forwarded-For`, so a visitor could go around the rate limit. The configuration is safe only while Caddy has no published port.

### 8.2 Digest (mailer)

- **Request:** `POST https://api.resend.com/emails` through `safeFetch()`, with `api.resend.com` in `ALLOWED_HOSTS`. The npm package `resend` makes its own requests, so it goes around SEC-08.1.
- **Place:** a job of the worker sends the emails, not a request of the API.
- **Frequency:** the email digest comes one time a day at most, with no choice. The frequency of Telegram (MVP-12) is a separate choice: up to 2 times a day, after each run of the scraper. The page `/settings/notifications` still has one frequency for the two channels until change `261225-1319` is done.
- **Two sends of one email:** give each email the header `Idempotency-Key`, for example `digest/<user ID>/<date of the digest>`. Resend keeps the key for 24 hours and does not send the email again.
- **Limits:** 10 requests a second for the account. After the answer `429`, the job must wait. If the daily limit is used up, it must wait until 00:00 UTC.
- **Variables:** `RESEND_API_KEY` and the sender address. In development with no key, the app writes a log line and sends nothing.
- **Unsubscribe:** the headers `List-Unsubscribe` and `List-Unsubscribe-Post` give the mail services their "Unsubscribe" button. The mail service then sends a `POST` with a **form** body. `JsonBodyGuard` answers `415` to it today, so this one route needs an exception from SEC-01.11.
- **Bad addresses:** Resend can pause an account with more than 4% of returned emails or more than 0.08% of spam complaints. The webhook events `email.bounced` and `email.complained` must turn off the digest of this customer. The webhook needs a check of its signature over the raw body.
- **Privacy policy:** Resend keeps the data of the account in the USA, also with the region Ireland. The policy must name Resend and Cloudflare.

## 9. Sources

- Cloudflare: [email](https://developers.cloudflare.com/email-service/configuration/domains/), [protection of the server](https://developers.cloudflare.com/fundamentals/security/protect-your-origin-server/), [tunnel](https://developers.cloudflare.com/tunnel/get-started/), [headers](https://developers.cloudflare.com/fundamentals/reference/http-headers/), [Bot Fight Mode](https://developers.cloudflare.com/bots/get-started/bot-fight-mode/), [cache](https://developers.cloudflare.com/cache/concepts/default-cache-behavior/)
- Resend: [domains](https://resend.com/docs/add-a-domain), [mail servers (Forge)](https://resend.com/docs/forge), [DMARC](https://resend.com/docs/dashboard/domains/dmarc), [limits](https://resend.com/docs/knowledge-base/account-quotas-and-limits), [prices](https://resend.com/pricing), [idempotency keys](https://resend.com/docs/dashboard/emails/idempotency-keys), [unsubscribe](https://resend.com/docs/dashboard/emails/add-unsubscribe-to-transactional-emails), [webhook check](https://resend.com/docs/webhooks/verify-webhooks-requests)

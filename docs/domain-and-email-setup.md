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

The first path works. In the second path, Resend is ready, but the app is not in production, so it sends no digest yet: [`mailer-architecture.md`](mailer-architecture.md) describes the emails. The third path starts with the first deployment ([`deployment.md`](deployment.md)).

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

**Why a subdomain.** Mail services give each sending domain a reputation. If people mark digests as spam, only the subdomain suffers. Other types of email, for example the codes of the sign-in, get their own subdomain later.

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

## 8. Sources

- Cloudflare: [email](https://developers.cloudflare.com/email-service/configuration/domains/), [protection of the server](https://developers.cloudflare.com/fundamentals/security/protect-your-origin-server/), [tunnel](https://developers.cloudflare.com/tunnel/get-started/), [headers](https://developers.cloudflare.com/fundamentals/reference/http-headers/), [Bot Fight Mode](https://developers.cloudflare.com/bots/get-started/bot-fight-mode/), [cache](https://developers.cloudflare.com/cache/concepts/default-cache-behavior/)
- Resend: [domains](https://resend.com/docs/add-a-domain), [mail servers (Forge)](https://resend.com/docs/forge), [DMARC](https://resend.com/docs/dashboard/domains/dmarc), [limits](https://resend.com/docs/knowledge-base/account-quotas-and-limits), [prices](https://resend.com/pricing)

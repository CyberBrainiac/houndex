# Domain, Cloudflare and email setup

This page is the plan for the domain `houndex.online`: the DNS and the site protection (Cloudflare), the emails that the app sends (Resend) and the emails that people send to us (Cloudflare Email Routing). Read it before you change a DNS record, deploy the site or write the email digest (MVP-11).

Status: **email set up, site not connected** (2026-12-26). Steps 1 to 3 and the DMARC record of step 4 are done. Open: the test email and the stricter DMARC policy (step 4), the site (step 5) and the digest of the back app (step 6). The decisions are in section 8. The limits and the menus of the services were checked on 2026-12-25.

The repository is public. Do not write the server IP address, an API key, a tunnel token or a personal email address in this page.

## 1. Summary

| Question                                           | Answer                                                                                         |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| What comes first, the domain or Resend?            | The domain. Resend checks DNS records, so the DNS must have its final place first.             |
| Does Resend need a running site?                   | No. It needs only DNS records. You can verify the domain before the first deployment.          |
| Is Cloudflare worth it?                            | Yes, with the free plan (section 3).                                                           |
| Which address sends the emails?                    | A subdomain: `digest.houndex.online`. The root domain sends nothing.                           |
| Which address gets the emails of people?           | `support@houndex.online`. Cloudflare forwards it to a personal mailbox.                        |
| How does the traffic of the site reach the server? | Through Cloudflare Tunnel. Ports 80 and 443 of the server can then close.                      |
| What does it cost?                                 | Nothing except the domain. The first limit that you can reach is 100 emails a day (section 7). |

**The order is important.** Move the DNS to Cloudflare **before** you add the records of Resend. If you add them at Hostinger first, you must add them again at Cloudflare.

## 2. Domain

| Item         | Value                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------- |
| Name         | `houndex.online`                                                                                      |
| Registrar    | Hostinger. The domain stays there. Only the DNS moves to Cloudflare                                   |
| Period       | 3 years, bought on 2026-12-25. It ends about 2029-12-25; the exact date is in the Hostinger dashboard |
| Auto-renewal | Off (2026-12-25). Without a renewal by hand, the domain ends with its period                          |
| Owner email  | Confirmed (2026-12-25)                                                                                |
| DNS          | Cloudflare (checked on 2026-12-26)                                                                    |
| Used for     | Email only. The site is not connected yet                                                             |

## 3. Cloudflare: is it worth it

Yes. The free plan is enough for this project.

| Advantage                                                                                               | Disadvantage                                                                                                        |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| It hides the IP address of the server. An attacker cannot go around the protection to the server itself | One more service that can fail. When Cloudflare is down, the site is down                                           |
| It stops DDoS attacks before they reach a server with 2 GB of RAM                                       | Cloudflare opens the HTTPS traffic and closes it again, so it can read the traffic. The privacy policy must name it |
| It has basic firewall rules against widely used attacks                                                 | Some of its features add scripts to the pages. They conflict with our strict CSP and must stay off (section 5)      |
| Email Routing gives `support@houndex.online` for free. It needs the DNS at Cloudflare                   |                                                                                                                     |

Cloudflare does not replace the security of the app. The rules of [`security.md`](security.md) stay the same.

**Why not Cloudflare for the outgoing emails too?** Cloudflare Email Sending is a beta. On the free plan it sends only to your own confirmed addresses, so it cannot send a digest to a customer. Resend can.

## 4. Steps

Steps 1 to 4 need no code and no deployment. Do them now, in this order. Steps 5 and 6 come with the deployment and with MVP-11.

### Step 1. Move the DNS to Cloudflare

1. **Done (2026-12-25):** confirm your email address as the owner of the domain at Hostinger. The limit is 15 days, and a domain with no confirmed address stops working. A change of the contact data starts this check again.
2. Turn on two-factor sign-in at Hostinger. A person with this account can take the domain.
3. Make an account at [Cloudflare](https://dash.cloudflare.com/sign-up) and turn on two-factor sign-in there too.
4. In Cloudflare, open **Domains → Onboard a domain**, type `houndex.online` and choose the **Free** plan.
5. Cloudflare shows the records that it found at Hostinger. Delete the `A`, `AAAA` and `CNAME` records of the Hostinger parking page and all `MX` records. Nothing uses them, and an old `MX` record stops step 2.
6. Do **not** add an `A` record with the IP address of the server. The tunnel of step 5 needs none, and old DNS records stay in public archives.
7. In Hostinger, make sure that DNSSEC is off for the domain. With DNSSEC on, the domain stops working after the change.
8. In Hostinger, open **DNS → `houndex.online` → DNS / Nameservers → Change Nameservers**. Type the two nameservers that Cloudflare gave you, and save.
9. Wait until Cloudflare shows the domain as **Active**. It takes from some minutes to 24 hours.

From now on, change DNS records only in Cloudflare. A record at Hostinger has no effect.

### Step 2. Get the emails of people (`support@`)

1. In Cloudflare, open **Compute → Email Service → Email Routing → Onboard Domain** and choose `houndex.online`. Cloudflare adds its `MX`, SPF and DKIM records to the root domain.
2. Add your personal mailbox as the destination address, and confirm it with the link in the email that you get.
3. Make two rules: `support@houndex.online` and `dmarc@houndex.online` go to this mailbox. An address with no rule refuses the email.
4. Send a test email to `support@houndex.online` from **another** mailbox.

**Limit:** this service only receives. Your answer goes out from your personal address. The Gmail function "Send mail as" for other domains ends in January 2027, so do not plan with it. If you must answer from `support@`, you need a paid mailbox later.

### Step 3. Verify the sending subdomain in Resend

1. Make an account at [Resend](https://resend.com) and turn on two-factor sign-in.
2. Open **Domains → Add Domain**. Type `digest.houndex.online` and choose the region **Ireland (`eu-west-1`)**: it is the nearest one to Ukraine. A later change of the region means a new domain setup.
3. Choose **Sign in to Cloudflare**. Resend then adds the records by itself. The manual way is in section 6.
4. Leave "Receiving", open tracking and click tracking off. Houndex counts the clicks with its own redirect address (MVP-15), with no data about the browser.
5. Wait for the status **Verified**. It takes about 15 minutes, at most 72 hours.
6. Make an API key with the permission **Sending access** and only for this domain. Resend shows it one time. Keep it in a password manager. It never goes into Git or a chat.

**Why a subdomain:** mail services give each sending domain a reputation. If people mark digests as spam, only `digest.houndex.online` loses its reputation, and not the root domain. Emails of the sign-in (step 2 of [`auth-architecture.md`](auth-architecture.md) §11.5) must later get their own subdomain, for example `account.houndex.online`. Then spam marks on the digest do not stop a password restore. The free plan has 3 domains.

### Step 4. Turn on DMARC and test

SPF and DKIM prove who sent an email. DMARC tells the mail services what to do with an email that has no such proof.

1. Add the DMARC record of section 6 with `p=none`. It covers the root domain and all subdomains. If step 2 or 3 made a DMARC record already, change that one: only one can exist.
2. Send a test email to a Gmail address: from the Resend dashboard, or with this one-line command in PowerShell (write your key and your address). A sent email gives an `id`:

   ```powershell
   Invoke-RestMethod -Method Post -Uri "https://api.resend.com/emails" -Headers @{ Authorization = "Bearer <API key>" } -ContentType "application/json" -Body (@{ from = "Houndex <vacancies@digest.houndex.online>"; to = "<your address>"; subject = "Test"; text = "Test" } | ConvertTo-Json)
   ```

3. In Gmail, open the email and choose **Show original**. SPF, DKIM and DMARC must have the value `PASS`.
4. After 2 to 4 weeks of real emails with `PASS`, change `p=none` to `p=quarantine`, and later to `p=reject`. Other people then cannot send emails in the name of `houndex.online`.

### Step 5. Connect the site (with the first deployment)

This step belongs to the deployment task. The path of a request:

```text
browser → Cloudflare (HTTPS) → tunnel → cloudflared container → Caddy container → front app or back app
```

`cloudflared` is a small program of Cloudflare. It opens a connection **from** the server **to** Cloudflare, so the server needs no open port for the site.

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

### Step 6. Send the digest from the back app (MVP-11)

This step needs OpenSpec changes. These facts are for them:

- **Request:** `POST https://api.resend.com/emails` through `safeFetch()`, with `api.resend.com` in `ALLOWED_HOSTS`. The npm package `resend` makes its own requests, so it goes around SEC-08.1.
- **Place:** a job of the worker sends the emails, not a request of the API.
- **Frequency:** the email digest comes one time a day at most, with no choice. The frequency of Telegram (MVP-12) is a separate choice: up to 2 times a day, after each run of the scraper. The page `/settings/notifications` still has one frequency for the two channels until change `261225-1319` is done.
- **Two sends of one email:** give each email the header `Idempotency-Key`, for example `digest/<user ID>/<date of the digest>`. Resend keeps the key for 24 hours and does not send the email again.
- **Limits:** 10 requests a second for the account. After the answer `429`, the job must wait. If the daily limit is used up, it must wait until 00:00 UTC.
- **Variables:** `RESEND_API_KEY` and the sender address. In development with no key, the app writes a log line and sends nothing.
- **Unsubscribe:** the headers `List-Unsubscribe` and `List-Unsubscribe-Post` give the mail services their "Unsubscribe" button. The mail service then sends a `POST` with a **form** body. `JsonBodyGuard` answers `415` to it today, so this one route needs an exception from SEC-01.11.
- **Bad addresses:** Resend can pause an account with more than 4% of returned emails or more than 0.08% of spam complaints. The webhook events `email.bounced` and `email.complained` must turn off the digest of this customer. The webhook needs a check of its signature over the raw body.
- **Privacy policy:** Resend keeps the data of the account in the USA, also with the region Ireland. The policy must name Resend and Cloudflare.

## 5. Cloudflare settings

| Setting                                      | Value            | Reason                                                                                                                                                    |
| -------------------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Always Use HTTPS                             | On               | A plain HTTP request goes to HTTPS (SEC-07.8)                                                                                                             |
| Minimum TLS version                          | 1.2              | Older versions have known holes                                                                                                                           |
| Free Managed Ruleset (WAF)                   | On               | It stops widely used attacks. Look at the WAF page to make sure that it is on                                                                             |
| Email Address Obfuscation                    | **Off**          | It is on by default. It adds a script to the pages, and the strict CSP (SEC-05.8) can block it                                                            |
| Rocket Loader, automatic Web Analytics       | **Off**          | They change or add scripts too                                                                                                                            |
| Bot Fight Mode                               | **Off**          | It can block the AI agents of the customers (MVP-14) and the webhook of Resend. No firewall rule can make an exception for them                           |
| Rate limiting rule (1 rule in the free plan) | Not at the start | The back app has its own limit. The free rule counts only 10 seconds for each IP address. Use it when an attack comes                                     |
| Cache rules                                  | None             | Cloudflare keeps CSS, JavaScript and images by default, and no HTML or JSON. A rule that caches all can show the data of one customer to another customer |

## 6. DNS records

All records after steps 1 to 5. The records of steps 2 to 4 were checked in the public DNS on 2026-12-26. Copy the values from the dashboards when you make a record again. `Name` has no `houndex.online` at the end, because Cloudflare adds it.

| Name                       | Type    | Value                                                | Who adds it       | Step |
| -------------------------- | ------- | ---------------------------------------------------- | ----------------- | ---- |
| `@`                        | `MX`    | `route1`, `route2`, `route3` of `mx.cloudflare.net`  | Email Routing     | 2    |
| `@`                        | `TXT`   | `v=spf1 include:_spf.mx.cloudflare.net ~all`         | Email Routing     | 2    |
| `cf2024-1._domainkey`      | `TXT`   | The DKIM key of Cloudflare                           | Email Routing     | 2    |
| `send.digest`              | `CNAME` | `send.forge.rmta.net`, not proxied (DNS only)        | Resend, or you    | 3    |
| `resend._domainkey.digest` | `TXT`   | `p=...`, the DKIM key of Resend                      | Resend, or you    | 3    |
| `_dmarc`                   | `TXT`   | `v=DMARC1; p=none; rua=mailto:dmarc@houndex.online;` | You               | 4    |
| `@`                        | `CNAME` | `<tunnel ID>.cfargotunnel.com`, proxied              | Cloudflare Tunnel | 5    |

The `CNAME` belongs to Forge, the own mail servers of Resend. Forge runs only in North Virginia (`us-east-1`), also when the domain has the region Ireland. It gives the `MX` and SPF values of `send.digest`, so these records do not exist in Cloudflare. Older guides show the servers of Amazon (`amazonses.com`) there. If Resend shows other records than this table, use the records of Resend.

If the domain does not verify after 24 hours, check these points: the record is in Cloudflare and not at Hostinger, the name does not have `houndex.online` two times, the value has no extra quotes or spaces, and the `CNAME` is not proxied (gray cloud).

## 7. Limits of the free plans

| Service       | Limit                                                             | What it means for Houndex                                                                                                                 |
| ------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Resend        | 100 emails a day, 3,000 a month, 3 domains. Each recipient counts | About 100 customers, because each one gets one email a day at most. Telegram (MVP-12) is the main channel, so this is enough at the start |
| Resend, paid  | 50,000 emails a month for $20, no daily limit                     | The next step when the free plan is too small                                                                                             |
| Email Routing | No limit for forwarding                                           | Enough                                                                                                                                    |
| Cloudflare    | 5 firewall rules and 1 rate limiting rule                         | Enough                                                                                                                                    |

## 8. Decisions

| #   | Question                                     | Answer                                                                                       |
| --- | -------------------------------------------- | -------------------------------------------------------------------------------------------- |
| 1   | Which subdomain sends the emails?            | Decided (2026-12-25): `digest.houndex.online`                                                |
| 2   | How many digests does a customer get?        | Decided (2026-12-25): one email a day at most. Telegram: up to 2 a day, the customer chooses |
| 3   | Does the auto-renewal of the domain stay on? | Decided (2026-12-25): no, it is off                                                          |
| 4   | Does the DNS move to Cloudflare?             | Decided: yes. Done                                                                           |
| 5   | Tunnel or open ports for the site?           | Open. Recommendation: tunnel. You can decide it with the deployment                          |

## 9. Sources

- Resend: [add a domain](https://resend.com/docs/add-a-domain), [records at Cloudflare](https://resend.com/docs/knowledge-base/cloudflare), [a domain does not verify](https://resend.com/docs/knowledge-base/what-if-my-domain-is-not-verifying), [regions](https://resend.com/docs/dashboard/domains/regions), [Forge](https://resend.com/docs/forge), [DMARC](https://resend.com/docs/dashboard/domains/dmarc), [prices](https://resend.com/pricing), [limits](https://resend.com/docs/knowledge-base/account-quotas-and-limits), [idempotency keys](https://resend.com/docs/dashboard/emails/idempotency-keys), [unsubscribe](https://resend.com/docs/dashboard/emails/add-unsubscribe-to-transactional-emails), [webhook check](https://resend.com/docs/webhooks/verify-webhooks-requests)
- Cloudflare, DNS and email: [onboard a domain](https://developers.cloudflare.com/fundamentals/manage-domains/add-site/), [email setup](https://developers.cloudflare.com/email-service/configuration/domains/), [email prices](https://developers.cloudflare.com/email-service/platform/pricing/)
- Cloudflare, protection: [protect the server](https://developers.cloudflare.com/fundamentals/security/protect-your-origin-server/), [tunnel setup](https://developers.cloudflare.com/tunnel/get-started/), [headers](https://developers.cloudflare.com/fundamentals/reference/http-headers/), [Bot Fight Mode](https://developers.cloudflare.com/bots/get-started/bot-fight-mode/), [email obfuscation](https://developers.cloudflare.com/waf/tools/scrape-shield/email-address-obfuscation/), [managed rules](https://developers.cloudflare.com/waf/managed-rules/), [rate limiting](https://developers.cloudflare.com/waf/rate-limiting-rules/), [cache](https://developers.cloudflare.com/cache/concepts/default-cache-behavior/)
- Hostinger: [confirm the owner of the domain](https://www.hostinger.com/support/1583443-how-to-verify-domain-registrant-s-contact-details-at-hostinger/), [change the nameservers](https://www.hostinger.com/support/1696789-how-to-change-nameservers-at-hostinger/), [auto-renewal](https://www.hostinger.com/support/how-to-manage-domain-auto-renewal-at-hostinger/)
- Gmail: [the end of "Send mail as" for other domains](https://www.smtp2go.com/blog/gmail-send-mail-as-ending/) (an article of SMTP2GO)

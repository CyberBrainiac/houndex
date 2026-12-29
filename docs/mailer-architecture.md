# Mailer architecture

This page describes how Houndex sends emails: what a customer gets, which part does what, and what happens when something fails. The first email is the daily digest of new vacancies (MVP-11). The alert email for the developer (section 4) and later emails, for example for the sign-in, use the same parts.

Status: built. It sends no digest yet: no customer can sign in. Section 10 tells what must come before the first real one. The domain and the DNS records work already: see [`domain-and-email-setup.md`](domain-and-email-setup.md).

The OpenSpec changes hold the exact requirements. When a spec and this page differ, the spec is correct: update this page.

## 1. What the customer gets

- One email a day at most, at about 19:00 Kyiv time. The scraper starts at 18:00 and stops before 18:50, so the email has the vacancies of the day.
- Only vacancies that are new for this customer: found after the last digest, not opened yet, and not closed.
- No new vacancies: no email.
- The digest is off at the start. The customer turns it on at `/settings/notifications`.
- Each email has a link that turns the digest off without a sign-in.

The customer cannot choose the frequency of the email. Telegram gets its own choice later (MVP-12).

## 2. The parts

Sending:

```mermaid
flowchart LR
  DB[("PostgreSQL")] -- "new vacancies" --> J["digest job<br/>in the worker"]
  J -- "message" --> S["EmailSender"]
  S -- "HTTPS" --> R["Resend"]
  R -- "email" --> C["mailbox of<br/>the customer"]
```

Stopping:

```mermaid
flowchart LR
  C["mailbox of<br/>the customer"] -- "unsubscribe" --> F["front app"]
  F -- "token" --> B["back app"]
  R["Resend"] -- "returned email,<br/>complaint" --> B
  B -- "digest off" --> DB[("PostgreSQL")]
```

| Part            | What it does                                                                                          | What it does not know                  |
| --------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------- |
| **Digest job**  | Finds the customers and their new vacancies, writes the message, saves the result                     | How an email goes out                  |
| **Template**    | Makes the subject, the HTML and the plain text from a list of vacancies                               | The database and Resend                |
| `EmailSender`   | Sends one finished message and tells what went wrong                                                  | What a vacancy, a digest or a table is |
| **Unsubscribe** | Turns the digest off with the token of the email                                                      | Who the person is                      |
| **Webhook**     | Gets the events of Resend and turns the digest off for an address that returns emails or reports spam | Why the email was sent                 |

The job runs in the worker process, not in the API. A slow answer of Resend then never holds a request of a customer.

`EmailSender` is an interface with two classes. `ResendEmailSender` sends real emails. `LogEmailSender` only writes a log line: development uses it when there is no API key. To move to another email service, write one more class.

## 3. One run of the digest job

```mermaid
flowchart TD
  S(["19:00: next customer<br/>with the digest on"]) --> P{"message of today<br/>waits in the table?"}
  P -- "yes" --> SEND["send the saved message"]
  P -- "no" --> N{"no new vacancy?"}
  N -- "yes" --> SKIP(["No email"])
  N -- "no" --> SAVE["write the message<br/>and save it: pending"]
  SAVE --> SEND
  SEND --> OK{"Resend accepted it?"}
  OK -- "yes" --> SENT(["Save: sent"])
  OK -- "no" --> ERR(["Error: section 4"])
```

**The message is saved before it is sent.** Resend can accept an email while its answer gets lost on the way. The job then does not know the result and must send again. Two things together prevent a second email:

1. The request has an idempotency key with the ID of the digest. For 24 hours, Resend answers a repeated key with the old result and sends nothing.
2. Resend accepts a repeated key only with **the same content**. Different content gets the error `409`. The list of vacancies can change within minutes, so the job sends the saved message and does not write a new one.

The table has a unique key of the customer and the day, so a second digest for one day cannot exist.

**Which vacancies are new?** The period starts at the end of the last **sent** digest, or when the customer turned the digest on. It ends 5 minutes before the run. A digest that failed does not move the period, so its vacancies come in the next digest. A vacancy counts from the first time that a search request of the customer found it. The same vacancy on a second site is not new.

**A long list.** The email shows 20 vacancies at most and then the number of the others with a link to the feed. Gmail cuts an email of more than about 102 KB. A test email with 20 long vacancies had 45 KB.

## 4. When sending fails

`EmailSender` turns each failure into one of four kinds. The job needs only the kind.

| Kind        | Examples                                                         | What the job does                                                                                                                |
| ----------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `temporary` | No connection, time limit, `5xx`, more than 10 requests a second | Goes to the next customer. After 3 such errors in a row it stops. The queue runs the job again after 15 minutes, 4 times at most |
| `quota`     | The daily or monthly limit is used up                            | Stops and sends an alert. The other customers are first in the next run                                                          |
| `refused`   | Wrong API key, the domain is not verified                        | Stops and sends an alert: a person must repair it                                                                                |
| `message`   | Resend refuses this one message                                  | Marks this digest as failed and goes to the next customer                                                                        |

An alert is the event `email.stopped` in the alert outbox that the scraper uses too ([`scraper-architecture.md`](scraper-architecture.md) §9).

**The alert email** (change `261229-1509`). Another job of the worker, `AlertEmailJob`, sends the new alerts to the developer every 5 minutes: from `alerts@digest.houndex.online` to `support@houndex.online`. When its send fails, it changes nothing, and the next run tries again. It makes no alert about itself. The alerts share the daily limit of 100 emails with the digests, so one email has all new alerts.

## 5. How a customer stops the emails

| Way                                                      | What happens                                                                              |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Checkbox at `/settings/notifications`                    | The customer turns the digest off                                                         |
| Link in the email                                        | Opens `/unsubscribe`. The button on the page turns the digest off                         |
| Button "Unsubscribe" of Gmail and others                 | The mail service sends a `POST` to `/api/unsubscribe` of the front app                    |
| Email to `support@houndex.online`                        | The maintainer turns the digest off                                                       |
| The address returns emails, or the customer reports spam | Resend sends an event to the webhook. The digest goes off, and the settings page tells it |

Opening the link does not turn the digest off by itself. Programs that check emails for viruses open each link, so a person must click the button.

The front app takes the `POST` of the mail services because this request has a **form** body. The back app accepts only JSON (SEC-01.11), and this rule stays without an exception. The front app reads the token from the address and sends JSON to the back app.

```mermaid
sequenceDiagram
  participant G as Gmail
  participant F as front app
  participant B as back app
  G->>F: POST /api/unsubscribe?token=... (form)
  F->>B: POST /email-digests/unsubscribe (JSON)
  B->>B: turn the digest off
  B-->>F: 204
  F-->>G: 200
```

The token is the random ID of one digest. It can only turn the digest off: it opens no data and no account.

**Why the webhook matters.** Resend can stop an account with more than 4% returned emails or more than 0.08% spam complaints. After a returned email or a complaint, Resend also puts the address on its own block list. The maintainer must remove it there before the customer can get emails again.

## 6. Tables

```mermaid
erDiagram
  app_user ||--o| notification_setting : "has"
  app_user ||--o{ email_digest : "gets"

  notification_setting {
    uuid user_id PK
    timestamptz email_digest_since "null: off"
    enum email_stop_reason "set by the webhook"
  }
  email_digest {
    uuid id PK "random, also the token"
    uuid user_id FK
    date day "unique with user_id"
    enum status "pending, sent, failed"
    timestamptz found_until "end of the period"
    json message "only while pending"
    varchar error_kind
    timestamptz created_at
    timestamptz sent_at
  }
```

- The deletion of an account deletes both.
- `message` holds the address and the content of the email. The job clears it after the last try.
- The type of `message` is `json`, not `jsonb`. PostgreSQL changes the order of the keys in `jsonb`, and a repeated email must be the same, byte for byte.

## 7. Settings

| Variable                | Who needs it   | Without it                                                                                                                      |
| ----------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `RESEND_API_KEY`        | Worker         | Development: the emails go to the log only. Production: the digest job and the alert email job do not run, and the log tells it |
| `RESEND_WEBHOOK_SECRET` | Back app (API) | The webhook answers `503`                                                                                                       |

Both are secrets ([`domain-and-email-setup.md`](domain-and-email-setup.md) §6). On the server, they are in the file `/srv/houndex/secrets/app.env`, which the back app and the worker read. The sender `vacancies@digest.houndex.online`, the time and the limit of 20 vacancies are constants in the code.

## 8. Security and privacy

- **Text of other sites.** A vacancy title comes from a job site and can have HTML in it. The template changes the special characters of each text (`escapeHtml()`), and a link must start with `https:` or `http:`.
- **Outgoing requests** go through `safeFetch()`, which can reach only the hosts of its list (SEC-08.1). The npm package `resend` sends its own requests around this list, so the app does not use it.
- **Webhook.** Anybody can find its address. It accepts a message only with a correct signature that is not older than 5 minutes.
- **Log.** It has the kind of an error and numbers. It never has an address, a token, a key or the content of an email (SEC-10.6).
- **No tracking.** The email has no pictures, no tracking pixel and no changed links.
- **Privacy policy.** Resend gets the address and the content of each email and keeps them for 30 days in the USA. The policy must name Resend and Cloudflare before the first real digest.

## 9. How to test

| Test                      | How                                                                                                                                                                                                          | Real email?    |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------- |
| Unit and database tests   | A fake `EmailSender`, or a fake transport under `safeFetch()`                                                                                                                                                | No             |
| The whole job on a PC     | `pnpm --filter back email:digest` without `RESEND_API_KEY`: one run now, the log shows the result                                                                                                            | No             |
| The look of the email     | `pnpm --filter back email:preview` writes an example as an HTML file. Open it in a browser                                                                                                                   | No             |
| Real sending              | `email:digest` with an API key and your own address in the local account                                                                                                                                     | Yes            |
| Returned email, complaint | The test addresses `bounced@resend.dev`, `complained@resend.dev`, `delivered@resend.dev` and `suppressed@resend.dev`. They do not hurt the reputation of the domain, but each one counts for the daily limit | To Resend only |

[`development.md`](development.md#check-the-email-digest) has the steps for a real email on your PC.

These facts were tried on 2026-12-26 with PostgreSQL 18 and a small local server that answers as the documentation of Resend tells. No request went to the real Resend:

| Question                                                         | Result                                                                                                 |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Does `safeFetch()` send what Resend needs?                       | Yes, but it sets no `User-Agent`, and Resend refuses such a request with `403`. The sender must set it |
| Is a lost answer safe?                                           | Yes with the saved message. A new message with the same key gives `409`                                |
| Can we check the signature of the webhook without a new package? | Yes. A small check with `node:crypto` gave the same results as the official package `svix`             |
| How long does it take to find the vacancies?                     | About 0.1 s for one customer (100 customers, 30,000 postings)                                          |
| Does the one-click `POST` with a form body reach the front app?  | Yes                                                                                                    |

## 10. Order of the work

| Change        | Result                                                                        | Built |
| ------------- | ----------------------------------------------------------------------------- | ----- |
| `261226-1413` | `EmailSender`, the Resend class, the log class, the error kinds               | yes   |
| `261226-1414` | The setting of the digest: table, endpoints, a real form on the settings page | yes   |
| `261226-1415` | The digest job, the template, the table `email_digest`                        | yes   |
| `261226-1416` | Unsubscribe: the endpoint, the page and the one-click route                   | yes   |
| `261226-1417` | The webhook for returned emails and complaints                                | yes   |

Order of the steps before production:

1. All five changes are built and deployed.
2. `RESEND_API_KEY` is in `/srv/houndex/secrets/app.env`, and the worker started again. This step turns the alert emails on. It also turns the digest job on, but the job finds no customer before the sign-in, so it sends nothing.

Before the release of the sign-in, because then a customer can turn the digest on:

1. The privacy policy names Resend and Cloudflare.
2. Resend has a webhook to `https://houndex.online/backend/webhooks/resend` (the prefix `/backend` leads to the back app, [`deployment.md`](deployment.md)) with the events `email.bounced`, `email.complained` and `email.suppressed`. Its secret is in `RESEND_WEBHOOK_SECRET`. The free plan allows one webhook.

## 11. How to add another email

For example, the email with the code for a new password ([`auth-architecture.md`](auth-architecture.md) §6.5).

1. Write a template that gives the subject, the HTML and the text.
2. Add a job to the worker that calls `EmailSender` with an idempotency key of its own, for example `email-code/<ID>/<try>`.
3. Use another subdomain as the sender, for example `account.houndex.online`. A spam complaint about a digest then does not hurt the emails that a person waits for.
4. Do not add the unsubscribe headers. A person needs this email and asked for it.
5. Count the emails: all types share the daily limit of the plan. When digests use up the limit, a password email does not go out. Move to a paid plan before this happens.

## 12. Decisions

| Decision                                         | Reason                                                                                                         |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| One digest a day, at 19:00, with no choice       | The free plan has 100 emails a day. After the 18:00 run of the scraper, the email has all vacancies of the day |
| The digest is off until the customer turns it on | An email that nobody asked for becomes a spam complaint                                                        |
| No package for the API or the templates          | One request and one template need little code. The table rules of email HTML stay visible in one file          |
| A table of digests, not only a job in the queue  | It stops a second email of one day, keeps the message for a repeat and tells where the next period starts      |
| The webhook, not a daily question to Resend      | The digest goes off before the next email goes out                                                             |

## 13. Sources

- Resend: [send an email](https://resend.com/docs/api-reference/emails/send-email), [errors](https://resend.com/docs/api-reference/errors), [idempotency keys](https://resend.com/docs/dashboard/emails/idempotency-keys), [missing `User-Agent`](https://resend.com/docs/knowledge-base/403-error-1010), [limits](https://resend.com/docs/knowledge-base/account-quotas-and-limits), [block list](https://resend.com/docs/dashboard/emails/email-suppressions), [test addresses](https://resend.com/docs/dashboard/emails/send-test-emails), [webhook events](https://resend.com/docs/webhooks/event-types), [webhook signature](https://resend.com/docs/webhooks/verify-webhooks-requests)
- [Svix: check a signature by hand](https://docs.svix.com/receiving/verifying-payloads/how-manual)
- [RFC 8058: one-click unsubscribe](https://www.rfc-editor.org/rfc/rfc8058)
- [Gmail: rules for senders](https://support.google.com/a/answer/14229414)

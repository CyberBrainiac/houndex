# Design — 261229-1509 Alerts by email

This file gives the decisions (§1), the text of each alert (§2) and the items for later (§3).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                               | Reason                                                                                                                                                                                     |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AE1 | The alert channel is an email through the `EmailSender` of change `261226-1413`.                                                                                                                                                                       | The domain, Resend and the sender work already. A Telegram bot does not exist yet, and its work comes after the sign-in. The outbox stays, so a Telegram channel can take its place later. |
| AE2 | NEW `AlertEmailJob` in the worker: queue `alert-email`, schedule `*/5 * * * *`, options `{ retryLimit: 0 }`. It reads the `alert_event` rows with `sent_at` `null`, the lowest ID first, 50 at most. With no such row, it sends nothing.               | The outbox keeps an alert when the email service does not answer. The next run comes after 5 minutes, so a retry is not necessary.                                                         |
| AE3 | One run sends one email with all its alerts. After the email service accepts it, the job sets `sent_at` of these rows to now.                                                                                                                          | A bad cycle can give an alert for each site. One email is easier to read, and it uses less of the daily limit of 100 emails.                                                               |
| AE4 | The idempotency key is `alert-email/<first ID>-<last ID>-<number of alerts>`. The email has only data of the rows, and no time of the send.                                                                                                            | The answer of the email service can get lost. The next run then sends the same rows with the same key and the same bytes, and Resend sends no second email.                                |
| AE5 | NEW `alertEmail(alerts)` in `alert-template.ts` gives the subject, the HTML and the plain text (§2). It changes each value with `escapeHtml()`. The texts of the types are a `Record<AlertType, string>`.                                              | A message of an error can have text of a job site. With the record, a new alert type with no text does not compile.                                                                        |
| AE6 | The job is in `workerHandlers()` only when `canSendDigest(env)` is true. Its new name is `canSendEmail(env)`. Else the one log line of the digest also names the alerts: `The email digest and the alert emails are off: RESEND_API_KEY has no value`. | Outside development, the log sender would mark an alert as sent, and nobody would get it. The digest has the same rule.                                                                    |
| AE7 | The sender is `Houndex alerts <alerts@digest.houndex.online>`, and the address is `support@houndex.online`. Both are constants.                                                                                                                        | The API key can send only from `digest.houndex.online`. `support@` goes to the mailbox of the developer, and it is public already. The repository gets no private address.                 |
| AE8 | When the send fails, the job logs the kind of the error and changes no row. It sends no new alert.                                                                                                                                                     | The next run tries again. An alert about the alert channel could not go out. The check from outside (change `261229-1510`) covers this case.                                               |

**Order of the steps before production.** `RESEND_API_KEY` also turns on the digest job. No customer can sign in now, so the digest job finds no customer and sends nothing. The privacy policy and the webhook of Resend must be ready before the release of the sign-in, not before the key.

## 2. Content of the email

The subject for one alert is `Houndex alert: <type>, <site>`, for example `Houndex alert: site.blocked, dou`. An alert with no site has no `, <site>`. The subject for more alerts is `Houndex: <number> alerts`.

Each alert has these lines:

1. The level and the type, for example `CRITICAL site.blocked`.
2. The text of the type.
3. `Site: <name>` from `siteName()`, only for an alert with a site.
4. `Time: <created_at>` from `formatKyivDateTime()`.
5. `Cycle: <cycleId>` and `Run: <runId>`, only when they have a value.
6. One line for each item of `details`: `<name>: <value>`.

| Type                    | Text                                                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------------------------- |
| `site.blocked`          | `The site refused the scraper. It is off until the next cycle. When this repeats, turn the site off.`   |
| `parser.layout_changed` | `The page of the site has a new layout. The snapshot of the run has the page. The adapter needs a fix.` |
| `parser.list_not_found` | `The result page does not exist. The site changed its URLs, or the adapter builds a wrong one.`         |
| `cycle.degraded`        | `The site gave no vacancy, but it had some before. Open the site and compare.`                          |
| `job.dead`              | `The job of the site failed after all retries. The log of the worker has the reason.`                   |
| `job.stale`             | `A run gives no sign of life. Look at the worker.`                                                      |
| `email.stopped`         | `The email digest stopped. Look at the account of Resend.`                                              |

## 3. Later

- `process.crash` is not an alert: the container starts again, and the check of change `261229-1510` finds a worker that does not come back.
- A Telegram channel can read the same outbox after the Telegram bot exists.

# Design — 261226-1415 Daily email digest

This file gives the decisions (§1), the table (§2) and one run of the job (§3). It also gives the email (§4), the code contracts (§5) and the items for later (§6). [`docs/mailer-architecture.md`](/docs/mailer-architecture.md) §3 has the diagram of the job.

## 1. Decisions

| ID   | Decision                                                                                                                                                                                                                                                                                                                                    | Reason                                                                                                                                                                                                                |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ED1  | NEW `EmailDigestJob`: queue `email-digest`, schedule `0 19 * * *`, options `{ retryLimit: 4, retryDelay: 900, expireInSeconds: 1800 }`. The time is one constant.                                                                                                                                                                           | The deadline of the 18:00 cycle is 18:50, so the digest has the vacancies of the two cycles of the day. The last retry is at about 20:00.                                                                             |
| ED2  | NEW table `email_digest` (§2) with a unique key (`user_id`, `day`). `day` is the date in Kyiv.                                                                                                                                                                                                                                              | The database itself stops a second digest of one day, also when two jobs run.                                                                                                                                         |
| ED3  | The period of a digest starts after the later one of two times: `email_digest_since`, and `found_until` of the last `sent` digest. It ends 5 minutes before the run.                                                                                                                                                                        | Only a sent digest moves the period, so the vacancies of a failed digest come in the next one. A match gets its time before its transaction ends, so a match of the last minutes can be missing in the query.         |
| ED4  | A new vacancy is in the feed with the status `new`, and its first find is in the period. The first find is the lowest value of "the later time of the match and the link" for all postings and links of the customer, with the rule of `foundByJoinSql()`. NEW `VacancyFeedService.listFoundBetween()` reads them in the order of the feed. | The feed rules stay in one place. The same vacancy on a second site, or after a change of the search request, is not new again. A match that is older than the search request counts from the link.                   |
| ED5  | The job saves the finished email in `message` with the status `pending`, and then sends it. A retry sends the saved email with the same key, `email-digest/<id>`. The job sets `message` to `null` at `sent` and `failed`. The type of the column is `json`, not `jsonb`.                                                                   | The answer of Resend can get lost after Resend accepted the email. Only the same content with the same key is safe then. `jsonb` changes the order of the keys. The address stays in the table no longer than needed. |
| ED6  | The kind of an `EmailError` decides the next step (§3, step 6). `quota` and `refused` stop the job with an alert and no retry. After 3 `temporary` errors in a row, the job stops and throws, so the queue retries it.                                                                                                                      | A next customer cannot succeed with a used up limit or a wrong key. 3 errors in a row are a problem of the service, not of one email.                                                                                 |
| ED7  | The job takes the customers in the order of their last sent digest, the oldest first and customers with no digest before all.                                                                                                                                                                                                               | When the daily limit is used up, the customers who got nothing are first on the next day.                                                                                                                             |
| ED8  | The template is a function of TypeScript that gives the subject, the HTML and the plain text (§4). It uses no template package. NEW `escapeHtml()` changes each text of the vacancy. A link to a site goes through `safeHttpUrl()`.                                                                                                         | One email needs no package. A title is outside data and can have HTML in it (XSS, a false link).                                                                                                                      |
| ED9  | The email shows 20 vacancies at most, and then the number of the others. `siteName()`, `salaryText()` and `placeText()` move from the front app to `@repo/shared`.                                                                                                                                                                          | Gmail cuts an email of more than about 102 KB. The email and the pages show the same texts.                                                                                                                           |
| ED10 | Outside development, `workerHandlers()` has `EmailDigestJob` only when `RESEND_API_KEY` has a value. With no value, the worker writes the line `The email digest is off: RESEND_API_KEY has no value` at its start.                                                                                                                         | With `LogEmailSender`, a digest gets the status `sent` with no email, and the customer loses the vacancies.                                                                                                           |
| ED11 | NEW script `email:digest` runs the job one time now. NEW script `email:preview` writes the email with example data to `apps/back/email-preview/digest.html`. Git ignores this folder.                                                                                                                                                       | The developer can check the email with no wait until 19:00 and with no real email.                                                                                                                                    |

## 2. Table `email_digest`

| Column        | Type                         | Rule                                                                                                           |
| ------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `id`          | `uuid`                       | Primary key, random (version 4). Version 7 has the time in it, and change `261226-1416` uses the ID as a token |
| `user_id`     | `uuid`                       | Foreign key to `app_user`, `ON DELETE CASCADE`                                                                 |
| `day`         | `date`                       | The date in Kyiv. Unique with `user_id`                                                                        |
| `status`      | NEW enum `EmailDigestStatus` | `pending`, `sent` or `failed`                                                                                  |
| `found_until` | `timestamptz`                | The end of the period                                                                                          |
| `message`     | `json`                       | The `EmailMessage`. Not `null` only for `pending`                                                              |
| `error_kind`  | `varchar(20)`                | The kind of the error of a `failed` digest                                                                     |
| `created_at`  | `timestamptz`                | Not null                                                                                                       |
| `sent_at`     | `timestamptz`                | Not null only for `sent`                                                                                       |

## 3. One run of the job

1. The job calculates `day` and the end of the period from the current time.
2. Each `pending` digest of an earlier day gets the status `failed` with the kind `temporary`. When there is one or more, the job sends the alert `email.stopped` with the level `warning`.
3. The job reads the customers with the digest on and with no `sent` or `failed` digest of `day`, in the order of ED7.
4. For each customer, it checks the stop signal. A `pending` digest of `day` goes to step 6.
5. The job reads the new vacancies (ED3, ED4). With no vacancy, it goes to the next customer and writes no row. Else it makes the email and saves the `pending` row.
6. The job calls `EmailSender.send()`:

| Result      | Row               | Next step                                                     |
| ----------- | ----------------- | ------------------------------------------------------------- |
| Accepted    | `sent`, `sent_at` | Next customer                                                 |
| `message`   | `failed`          | Log line `warn`, next customer                                |
| `temporary` | Stays `pending`   | Next customer. The third one in a row stops the loop          |
| `quota`     | `failed`          | Alert `email.stopped` with the level `critical`. The job ends |
| `refused`   | `failed`          | Alert `email.stopped` with the level `critical`. The job ends |

7. When a digest of `day` is still `pending` and the job did not end in step 6, the job throws an error. The queue then retries the job.
8. The job writes one log line with the numbers of the sent and failed digests.

The alert has `site: null`, `cycleId: null`, `runId: null`, `jobKey: 'digest-<day>-<kind>'` and `details: { reason: <kind> }`. So one day has one alert for each kind.

## 4. The email

| Part     | Content                                                                                                                                                                                   |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| From     | `Houndex <vacancies@digest.houndex.online>`                                                                                                                                               |
| Reply-To | `support@houndex.online`                                                                                                                                                                  |
| Subject  | `14 new vacancies on Houndex` or `1 new vacancy on Houndex`                                                                                                                               |
| Heading  | `14 new vacancies` or `1 new vacancy`, then `Your search requests found them. You have not opened them yet.` With 1 vacancy: `Your search requests found it. You have not opened it yet.` |
| Vacancy  | The title with a link to `/vacancies/<id>`, the company or `Company not shown`, the salary, the place, and a link `Open on DOU` for each site                                             |
| More     | `And 11 more.` when the period has more than 20 vacancies                                                                                                                                 |
| Button   | `Open all new vacancies` with a link to `/vacancies?status=new`                                                                                                                           |
| Footer   | `You get this email because the email digest is on in your Houndex settings.` and the link `Change the settings` to `/settings/notifications`                                             |
| Tag      | `digest_id` with the ID of the digest                                                                                                                                                     |

- The links to Houndex start with `CORS_ORIGIN`, the origin of the front app.
- The HTML has one column of 600px at most, styles only in the attributes, the colors of the light theme and no picture.
- The plain text has the same parts and the full addresses.
- The email does not have the name of the customer, an HR contact or the description of a vacancy.

## 5. Code contracts

```ts
// NEW apps/back/src/email-digest/digest-template.ts
export interface DigestContent {
  readonly vacancies: readonly Vacancy[]; // 20 at most
  readonly total: number;
  readonly appOrigin: string;
}
export function digestEmail(content: DigestContent): Pick<EmailMessage, 'subject' | 'html' | 'text'>;

// apps/back/src/vacancy-feed/vacancy-feed.service.ts
listFoundBetween(userId: string, after: Date, until: Date, take: number): Promise<VacancyPage>; // NEW

// packages/shared/src/utils
export function escapeHtml(text: string): string; // NEW: & < > " ' to character references
export function kyivDay(date: Date): string; // moved from dedup-key.ts: 'YYYY-MM-DD'
```

The query of ED4. `after` is not in the period, and `until` is:

```sql
SELECT hits.vacancy_id
FROM (<feedSql(userId, { status: 'new' }, now)>) AS hits
JOIN (
  SELECT p.vacancy_id, min(greatest(m.created_at, l.created_at)) AS found_at
  FROM vacancy_posting p <foundByJoinSql(userId)>
  GROUP BY p.vacancy_id
) AS found USING (vacancy_id)
WHERE found.found_at > <after> AND found.found_at <= <until>
```

It was tried on 2026-12-26 with PostgreSQL 18, 100 customers, 30,000 postings and 150,000 matches. The page and the total took 88 ms for one customer on average, and 119 ms at most.

## 6. Not in this change

| Item                                                          | Where it goes                  |
| ------------------------------------------------------------- | ------------------------------ |
| Unsubscribe link and the headers for the button of Gmail      | Change `261226-1416`           |
| Returned emails and spam complaints                           | Change `261226-1417`           |
| Links to the sites through a Houndex address, to count clicks | The change of MVP-15           |
| The email in Ukrainian                                        | The change of the translations |
| The digest in Telegram                                        | The changes of MVP-12          |

# Design — 261226-1413 Email sender

This file gives the decisions (§1), the shapes of the code (§2), the kinds of errors (§3) and the items for later (§4). [`docs/mailer-architecture.md`](/docs/mailer-architecture.md) shows the whole mailer.

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                      | Reason                                                                                                                                                                        |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ES1 | NEW interface `EmailSender` with one method, `send(message, idempotencyKey)`, and the token `EMAIL_SENDER`. The folder is `apps/back/src/common/email/`. It knows no digest and no table.                                                                                     | Each type of email can use it. A test gives a fake one. A new email service is one more class.                                                                                |
| ES2 | `ResendEmailSender` sends `POST https://api.resend.com/emails` with `safeFetch()` and a time limit of 30 seconds. It does not use the package `resend`. It writes the fields of the body in one fixed order.                                                                  | The package sends its own requests and goes around the host list (SEC-08.1). Resend compares the content of a repeated request, so the same message must give the same bytes. |
| ES3 | `ALLOWED_HOSTS` gets `api.resend.com` with 1 request at one time and 200 ms between two requests. Each request has the header `User-Agent: houndex-mailer/1.0`.                                                                                                               | Resend allows 10 requests a second, and 5 is enough. It refuses a request with no `User-Agent` with `403`, and `safeFetch()` sets none.                                       |
| ES4 | Each failure is an `EmailError` with one of 4 kinds: `temporary`, `quota`, `refused` or `message` (§3). The sender reads the status and the field `name` of the response. It never retries.                                                                                   | The caller needs only the kind. The queue of the worker retries, so a second retry in the sender only makes the waiting time longer.                                          |
| ES5 | `RESEND_API_KEY` is optional. With a value, `EmailModule` gives `ResendEmailSender`. With no value, it gives `LogEmailSender`.                                                                                                                                                | A developer needs no account at Resend. Change `261226-1415` (ED9) does not start the digest job outside development with no key.                                             |
| ES6 | The log and the message of `EmailError` have only the kind, the status and the `name` of the error of Resend. `name` is outside data: the sender uses it only when it matches `^[a-z_]{1,50}$`. `LogEmailSender` writes the subject and the number of characters of the text. | An address, a key, a token or the content of an email must not be in a log (SEC-10.6).                                                                                        |
| ES7 | A status of 200 to 299 means that Resend accepted the email. The sender does not read the body then.                                                                                                                                                                          | No code needs the ID of Resend: the tag of the message finds the digest again (change `261226-1417`).                                                                         |

## 2. Shapes

```ts
// NEW apps/back/src/common/email/email-sender.ts
export interface EmailMessage {
  readonly from: string; // for example 'Houndex <vacancies@digest.houndex.online>'
  readonly to: string;
  readonly replyTo?: string;
  readonly subject: string;
  readonly html: string;
  readonly text: string;
  readonly headers?: Readonly<Record<string, string>>;
  /** Names and values: ASCII letters, digits, _ and -. */
  readonly tags?: Readonly<Record<string, string>>;
}

export interface EmailSender {
  /** Resolves when the email service accepted the email. Rejects with an EmailError. */
  send(message: EmailMessage, idempotencyKey: string): Promise<void>;
}

// NEW apps/back/src/common/email/email-error.ts
export type EmailErrorKind = 'temporary' | 'quota' | 'refused' | 'message';
export class EmailError extends Error {
  readonly kind: EmailErrorKind;
}
```

The body of the request, in this order: `from`, `to`, `reply_to`, `subject`, `html`, `text`, `headers`, `tags`. A field with no value is not in the body. `tags` is a list of `{ name, value }`. The request has the headers `Authorization: Bearer <key>`, `Content-Type: application/json`, `Idempotency-Key` and `User-Agent`.

## 3. Kinds of errors

The first row that fits gives the kind.

| Response                                                                        | Kind        |
| ------------------------------------------------------------------------------- | ----------- |
| `safeFetch()` rejects, for example no connection or the time limit              | `temporary` |
| Status `500` or more                                                            | `temporary` |
| `429` with the name `daily_quota_exceeded` or `monthly_quota_exceeded`          | `quota`     |
| Other `429`, for example `rate_limit_exceeded`                                  | `temporary` |
| `401` or `403`: wrong key, stopped account, domain with no verification         | `refused`   |
| `409` with the name `invalid_idempotent_request`: same key with another content | `message`   |
| Other `409`, for example `concurrent_idempotent_requests`                       | `temporary` |
| Other status, for example `400` or `422`                                        | `message`   |

## 4. Not in this change

| Item                                 | Where it goes                             |
| ------------------------------------ | ----------------------------------------- |
| The digest, its template and its job | Change `261226-1415`                      |
| Returned emails and spam complaints  | Change `261226-1417`                      |
| Emails of the sign-in                | The change of the sign-in with a password |

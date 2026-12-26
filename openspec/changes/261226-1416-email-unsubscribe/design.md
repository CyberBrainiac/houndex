# Design — 261226-1416 Unsubscribe from the email digest

This file gives the decisions (§1), the texts of the page (§2) and the answers of the Route Handler (§3). [`docs/mailer-architecture.md`](/docs/mailer-architecture.md) §5 has the diagram of the calls.

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                   | Reason                                                                                                                                                               |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UN1 | The token is the ID of the digest: 122 random bits (UUID version 4). The customer of this digest is the one whose digest goes off. The token does not expire and works more than one time.                                                                                 | Nobody can guess it. It can only turn the digest off and shows no data, so it needs no hash and no end time. A person can open an email of the last year.            |
| UN2 | NEW public route `POST /email-digests/unsubscribe` with `{ token }`. It sets `email_digest_since` to `null` and returns `204`, also when the digest is off already. An unknown token returns `404`. A token with another form returns `400`.                               | A second click is not an error. The deletion of an account deletes its digests, so their tokens are then unknown.                                                    |
| UN3 | The link in the email opens `/unsubscribe?token=<token>`. Only the button on the page sends the request.                                                                                                                                                                   | A `GET` never changes data (SEC-01.10). Virus filters of mail services open each link of an email.                                                                   |
| UN4 | The mail services send `POST /api/unsubscribe?token=<token>` with the form body `List-Unsubscribe=One-Click` (RFC 8058). A Route Handler of the front app takes it. It reads only the token, never a cookie or the body. It sends the JSON request of UN2 to the back app. | The back app refuses each body that is not JSON (SEC-01.11), and this rule stays with no exception. The public address of the front app is in `CORS_ORIGIN` already. |
| UN5 | `/api/unsubscribe` accepts a request from another site. SEC-01.14 of `docs/security.md` gets this exception with the reason.                                                                                                                                               | The mail services send this request from their own servers. The right comes from the token and not from a cookie, so another site can do nothing without the token.  |
| UN6 | Each digest has the link `Unsubscribe` in the footer and the headers `List-Unsubscribe: <{origin}/api/unsubscribe?token={token}>` and `List-Unsubscribe-Post: List-Unsubscribe=One-Click`.                                                                                 | Gmail and other services show their button "Unsubscribe" only with these 2 headers. An easy way out is better than a spam report.                                    |

The headers and the form request were tried on 2026-12-26 with the Next.js version of this repository: the Route Handler gets the `POST` with a form body and with an `Origin` of another site.

## 2. Texts of the page

| State                            | Text                                                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Title and heading                | `Email digest`                                                                                                |
| Before the click                 | `Houndex then sends no more digests to your email.` and the button `Turn off the email digest`                |
| After the click                  | `The email digest is off. You can turn it on again in the settings.` with a link to `/settings/notifications` |
| Unknown token, wrong or no token | `This link does not work. Turn off the email digest in the settings.` with the same link                      |
| No answer of the back app        | The message of `getErrorMessage()`, and the button stays                                                      |

The page tells search engines not to index it (`robots: { index: false }`).

## 3. Answers of `/api/unsubscribe`

| Request                                  | Answer                                                                                                    |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `POST`, the back app returns `204`       | `200` with no body                                                                                        |
| `POST` with a wrong, unknown or no token | `404` with no body                                                                                        |
| `POST`, another error of the back app    | `503` with no body: the mail service can send it again                                                    |
| `GET`                                    | `303` with `Location: /unsubscribe?token=<token>`: some programs open the address of the header as a link |

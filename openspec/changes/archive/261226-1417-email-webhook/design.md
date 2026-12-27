# Design — 261226-1417 Returned emails and spam complaints

This file gives the decisions (§1), the check of the signature (§2), the events (§3), the texts (§4) and the items for later (§5).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                               | Reason                                                                                                                                                                                     |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| WH1 | NEW public route `POST /webhooks/resend`. The right comes from the signature, not from a session. The body is JSON, so `JsonBodyGuard` needs no exception. The answer is `200`.                        | Resend sends the event from its servers and has no session. It takes only `200` as a success and else sends the event again for some hours.                                                |
| WH2 | The check of the signature is own code with `node:crypto` (§2), with no new package. It compares with `timingSafeEqual()` (SEC-07.5).                                                                  | The check has about 10 lines. It was compared on 2026-12-26 with the official package `svix` 2.11.2: the results were the same for correct, changed, old and malformed messages.           |
| WH3 | NestJS keeps the raw body for this check: `rawBody: true` in NEW `APP_OPTIONS` of `configure-app.ts`. `main.ts` and `createTestApp()` use it.                                                          | The signature is of the exact bytes. JSON that the app writes again has other bytes. The tests must have the setup of production (SEC-00.6).                                               |
| WH4 | The controller reads the raw body and has no DTO. After the signature check, a `zod` schema reads only the fields of §3. A correct signature with an unknown event or shape gives `200` and no change. | The global pipe refuses unknown fields, and Resend can add a field at any time. A `400` makes Resend send the same event again and again.                                                  |
| WH5 | The tag `digest_id` of the event finds the customer. An event with no such tag or with an unknown digest changes nothing.                                                                              | The address can belong to two accounts, and it can change. Emails of other types have no such tag.                                                                                         |
| WH6 | An event of §3 sets `email_digest_since` to `null` and `email_stop_reason` to the reason. The same event again gives the same result.                                                                  | Resend can send one event more than one time and in another order.                                                                                                                         |
| WH7 | `NotificationSettings` gets `emailStopped: boolean`. The page shows a text for `true`. A `PUT` with `emailDigest: true` deletes the reason. The customer cannot see the reason itself.                 | Resend keeps the address on its block list, also when the customer turns the digest on again. So the customer must write to the support. The reason stays in the table for the maintainer. |
| WH8 | `RESEND_WEBHOOK_SECRET` is optional: `whsec_` and then base64. With no value, the route returns `503`.                                                                                                 | A route that cannot check the signature must refuse all messages. Resend sends the event again after the developer sets the value.                                                         |

## 2. Check of the signature

1. The headers `svix-id`, `svix-timestamp` and `svix-signature` have a value. `svix-timestamp` is a whole number of seconds.
2. The time is at most 5 minutes before or after the clock of the server.
3. The key is the base64 part of the secret after `whsec_`. The signed text is `<svix-id>.<svix-timestamp>.<raw body>`.
4. The expected signature is the HMAC-SHA256 in base64.
5. `svix-signature` is a list with spaces between the items, for example `v1,<base64> v1,<base64>`. One item with `v1` and the expected signature is enough. Resend sends two items after a change of the secret.

An example for the unit test (the secret is not real):

| Value            | Text                                                            |
| ---------------- | --------------------------------------------------------------- |
| Secret           | `whsec_` and then the base64 text of `0123456789abcdef01234567` |
| `svix-id`        | `msg_1`                                                         |
| `svix-timestamp` | `1798286400` (2026-12-26 12:00:00 UTC)                          |
| Raw body         | `{"type":"email.bounced"}`                                      |
| `svix-signature` | `v1,RI5do9b45+XWTD+fxL2/FKXikFXqlSj5E6Q69NTJ0TI=`               |

## 3. Events

| Event of Resend                                     | Reason in `email_stop_reason`                     |
| --------------------------------------------------- | ------------------------------------------------- |
| `email.bounced` with `data.bounce.type` `Permanent` | `bounced`                                         |
| `email.complained`                                  | `complained`                                      |
| `email.suppressed`                                  | `suppressed`                                      |
| `email.bounced` with another type                   | No change: a full mailbox can work again tomorrow |
| Other events                                        | No change                                         |

The schema reads `type`, `data.tags.digest_id` and `data.bounce.type`. The log line has the event and the reason. It has no address (SEC-10.6).

## 4. Text on the settings page

`The digest is off: the email service cannot send to your address. Write to support@houndex.online.` The address is a `mailto:` link.

## 5. Not in this change

| Item                                                | Where it goes                                                                         |
| --------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Removal of an address from the block list of Resend | The maintainer does it by hand in the dashboard of Resend                             |
| A page for the admin with the stopped addresses     | The admin panel, when the number of the emails needs it                               |
| Complaints of Gmail                                 | Gmail does not send them to Resend for each email. Google Postmaster Tools shows them |

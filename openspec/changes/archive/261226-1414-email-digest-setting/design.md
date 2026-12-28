# Design — 261226-1414 Setting of the email digest

This file gives the decisions (§1), the shapes (§2), the texts (§3) and the items for later (§4).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                  | Reason                                                                                                                                                      |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NS1 | NEW table `notification_setting` with one row for each customer. `email_digest_since` is the time when the customer turned the digest on, and `null` means off. The row goes away with the customer (`ON DELETE CASCADE`).                                | One column holds the choice and the start of the first period, so the first digest has no old vacancies. Telegram gets its columns in the same table later. |
| NS2 | NEW `GET /notification-settings` gives `{ emailDigest }`. With no row, the value is `false`. NEW `PUT /notification-settings` with `{ emailDigest }` makes or changes the row and gives the new settings. The customer comes from the session (SEC-01.5). | The digest is off until the customer turns it on. An email that nobody asked for is spam.                                                                   |
| NS3 | A `PUT` with `true` keeps `email_digest_since` when the digest is on already. After an off, the next on sets a new time. One SQL statement does both: `INSERT ... SELECT id FROM app_user ... ON CONFLICT DO UPDATE ... RETURNING`.                       | A second save of the page must not move the period and hide vacancies.                                                                                      |
| NS4 | A `PUT` of a session with no `app_user` row returns `401`. The statement of NS3 gives no row then, and the service throws `UnauthorizedException`.                                                                                                        | The deleted account cannot come back. `POST /search-requests` does the same.                                                                                |
| NS5 | `/settings/notifications` has the part `Email` first and the part `Telegram` second. Each part has its own form and button. The type `NotificationSettings` moves to `@repo/shared` with the field `emailDigest` only.                                    | The two channels save to two places. An error of one part does not touch the other part.                                                                    |
| NS6 | The frequency stays in the Telegram part, with the 3 values of today. The demo store keeps `{ connected, frequency }` in the field `telegram`, and the data functions move to NEW `telegram.api.ts`.                                                      | The email digest has a fixed frequency: 1 time a day (`docs/mailer-architecture.md` §1). Change `261225-1319` then changes only the Telegram labels.        |
| NS7 | `DemoNotice` gets the text as its children. The notice of the Telegram part tells that the Telegram bot does not work yet. The page `/settings/agent-access` keeps the old text.                                                                          | The old text tells that the page saves no change. This is wrong for the email part.                                                                         |

## 2. Shapes

```ts
// NEW packages/shared/src/notification-settings.ts
export interface NotificationSettings {
  emailDigest: boolean;
}
```

| Column of `notification_setting` | Type          | Rule                                                        |
| -------------------------------- | ------------- | ----------------------------------------------------------- |
| `user_id`                        | `uuid`        | Primary key, foreign key to `app_user`, `ON DELETE CASCADE` |
| `email_digest_since`             | `timestamptz` | `null`: the digest is off                                   |
| `updated_at`                     | `timestamptz` | Not null                                                    |

The Prisma model is `NotificationSetting`. The DTO is `UpdateNotificationSettingsDto` with `@IsBoolean() emailDigest`.

## 3. Texts

| Place                     | Text                                                                                                                                         |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Part `Email`              | Checkbox `Send the digest to my email`, text `One email a day at most, at about 19:00 Kyiv time. No new vacancies, no email.`, button `Save` |
| Part `Telegram`, notice   | `Demo data: the Telegram bot does not work yet.`                                                                                             |
| Part `Telegram`           | The texts of the connection of today, the group `Frequency` with the 3 labels of today, button `Save the frequency`                          |
| After a save of each form | `The settings are saved.`                                                                                                                    |

## 4. Not in this change

| Item                                              | Where it goes         |
| ------------------------------------------------- | --------------------- |
| The digest job and the email                      | Change `261226-1415`  |
| The link in the email that turns the digest off   | Change `261226-1416`  |
| The text for an address that returns emails       | Change `261226-1417`  |
| New labels of the Telegram frequency              | Change `261225-1319`  |
| The Telegram bot and its settings in the back app | The changes of MVP-12 |

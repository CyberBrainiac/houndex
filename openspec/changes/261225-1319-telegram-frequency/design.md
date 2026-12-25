# Design — 261225-1319 Frequency only for Telegram

This file gives the decisions (§1), the shapes of the code (§2), the texts (§3) and the items for later (§4).

## 1. Decisions

| ID  | Decision                                                                                                                                                           | Reason                                                                                                                                                               |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NF1 | The frequency applies only to Telegram. The field `frequency` gets the name `telegramFrequency`, and the type `DigestFrequency` gets the name `TelegramFrequency`. | The free plan of the email service sends 100 emails a day (`docs/domain-and-email-setup.md` §7). Telegram has no such limit. The old name does not tell the channel. |
| NF2 | The 3 values stay the same, and the default stays `once_a_day`. The label of `twice_a_day` is `2 times a day, after each search`.                                  | The scraper runs two times a day, so more messages have no new vacancies.                                                                                            |
| NF3 | The form shows the group also when Telegram is not connected.                                                                                                      | The page works this way today. The customer can set the frequency before the connection.                                                                             |
| NF4 | The email digest has only the checkbox. A text below it tells the frequency. The settings have no field for the frequency of the email.                            | A field with one possible value has no use. The job of the email digest (MVP-11) holds the rule.                                                                     |

## 2. Shapes

```ts
// apps/front/src/features/notifications/notifications.api.ts
export type TelegramFrequency = 'twice_a_day' | 'once_a_day' | 'every_two_days'; // NEW name
export interface NotificationSettings {
  telegramConnected: boolean;
  telegramFrequency: TelegramFrequency; // NEW name, default once_a_day
  emailDigest: boolean; // default false, 1 time a day at most
}
export type DigestInput = Pick<NotificationSettings, 'emailDigest' | 'telegramFrequency'>;
```

## 3. Texts

| Place                  | Text                                                                                                |
| ---------------------- | --------------------------------------------------------------------------------------------------- |
| Group of the frequency | `Frequency in Telegram` with `2 times a day, after each search`, `1 time a day`, `1 time in 2 days` |
| Email                  | Checkbox `Send the digest to my email`, text `The email digest comes 1 time a day.`                 |

The form shows the group first and the email second. The button `Save` and its messages stay the same.

## 4. Not in this change

| Item                                                              | Where it goes                    |
| ----------------------------------------------------------------- | -------------------------------- |
| Table `notification_setting`, endpoints and the job of the digest | The changes of MVP-11 and MVP-12 |
| Time of the messages for `once_a_day` and `every_two_days`        | The changes of MVP-11 and MVP-12 |

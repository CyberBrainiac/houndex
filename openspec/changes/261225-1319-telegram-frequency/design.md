# Design — 261225-1319 Frequency only for Telegram

## 1. Decisions

| ID  | Decision                                                                                                                          | Reason                                                                                                                                          |
| --- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| NF1 | The group has the name `Frequency in Telegram`. The form shows it also when Telegram is not connected.                            | The email digest comes 1 time a day at most and has no choice (change `261226-1414`). The customer can set the frequency before the connection. |
| NF2 | The 3 values stay the same, and the default stays `once_a_day`. The label of `twice_a_day` is `2 times a day, after each search`. | The scraper runs two times a day, so more messages have no new vacancies.                                                                       |

## 2. Texts

The group `Frequency in Telegram` has `2 times a day, after each search`, `1 time a day` and `1 time in 2 days`. All other texts stay the same.

## 3. Not in this change

| Item                                                       | Where it goes         |
| ---------------------------------------------------------- | --------------------- |
| The Telegram settings in the back app and the bot          | The changes of MVP-12 |
| Time of the messages for `once_a_day` and `every_two_days` | The changes of MVP-12 |

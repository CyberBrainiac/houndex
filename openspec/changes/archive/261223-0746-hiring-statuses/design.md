# Design — 261223-0746 Hiring stage statuses

## 1. Decisions

| ID  | Decision                                                                                                                                                                 | Reason                                                                                                                               |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| HS1 | The statuses are the 10 values of §2, in the order of the table. `STATUS_LABELS` holds them. The filter and the control read their options from it.                      | The order is the usual order of the hiring process. One list gives all options.                                                      |
| HS2 | `hr_interview` replaces `interview`. No code converts the old value.                                                                                                     | With 3 exact interview stages, `Interview` has no clear meaning. The statuses exist only in the demo data, so no saved data changes. |
| HS3 | `/applications` shows one section for each status of an application: `Offer`, `C level interview`, `Tech interview`, `Test task`, `HR interview`, `Applied`, `Rejected`. | The latest stage needs the attention of the customer first.                                                                          |
| HS4 | `APPLICATION_STATUSES` moves to `vacancy.ts` in the order of HS3. `listApplications()` and `ApplicationList` use it.                                                     | Two lists with 7 values can become different.                                                                                        |

## 2. Statuses

| Value               | Label               | Who sets it                | Application | New in this change |
| ------------------- | ------------------- | -------------------------- | ----------- | ------------------ |
| `new`               | `New`               | The system                 | No          | No                 |
| `viewed`            | `Viewed`            | The system or the customer | No          | No                 |
| `applied`           | `Applied`           | The customer               | Yes         | No                 |
| `hr_interview`      | `HR interview`      | The customer               | Yes         | Yes                |
| `test_task`         | `Test task`         | The customer               | Yes         | Yes                |
| `tech_interview`    | `Tech interview`    | The customer               | Yes         | Yes                |
| `c_level_interview` | `C level interview` | The customer               | Yes         | Yes                |
| `offer`             | `Offer`             | The customer               | Yes         | Yes                |
| `rejected`          | `Rejected`          | The customer               | Yes         | No                 |
| `not_interested`    | `Not interested`    | The customer               | No          | No                 |

The customer can set each status except `new` at any time. A company can skip a stage or change the order.

## 3. Not in this change

| Item                                | Where it goes                                                       |
| ----------------------------------- | ------------------------------------------------------------------- |
| Table and endpoints of the statuses | The back change of the statuses (MVP-10). It uses the values of §2. |
| Date and notes of an interview      | After the MVP                                                       |

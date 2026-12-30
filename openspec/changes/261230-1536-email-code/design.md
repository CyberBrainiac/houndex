# Design — 261230-1536 Code by email

[`docs/auth-architecture.md`](/docs/auth-architecture.md) has the diagram of the whole flow.

## 1. Decisions

| ID   | Decision                                                                                                                                                                     | Reason                                                                                                                                                                       |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| EC1  | `POST /auth/email-code` saves a row and a job, and returns `202` with no body. It does not read the accounts.                                                                | The answer and its time are the same for each email (SEC-04.3, SEC-04.12).                                                                                                   |
| EC2  | The cookie `__Host-email-code` has 32 random bytes for 15 minutes. The row has the SHA-256 of it. A code works only with this cookie.                                        | An attacker cannot try codes in the flow of another person, and cannot use up the tries of that person.                                                                      |
| EC3  | One flow serves a new account and a new password. The page does not know which one it is.                                                                                    | One flow is easier to test, and the page tells nothing about the account.                                                                                                    |
| EC4  | The job data is `{ kind: 'code', codeId }`. The worker makes the code with `crypto.randomInt()`.                                                                             | The code is in no queue table.                                                                                                                                               |
| EC5  | The code has 8 digits. The row has the HMAC-SHA256 of the row ID and the code, with the key `AUTH_CODE_SECRET`.                                                              | 8 digits have only 100 million values, so a plain hash is broken in seconds. With 6 digits, one year of guesses opens an account with a chance of 1.8%, with 8 digits 0.02%. |
| EC6  | The worker chooses the email by the account (§3). It sends to the address of the account, not to the typed one.                                                              | A typed address can look the same and be another one.                                                                                                                        |
| EC7  | 3 codes in 1 hour and 10 in 24 hours for each address. The worker counts them. Over the limit, no email goes out, and the answer of EC1 is the same.                         | Nobody can fill the mailbox of another person. 10 codes with 5 tries are 50 guesses a day.                                                                                   |
| EC8  | Before the send, the worker reads the MX record of the domain. With no such domain, it sends nothing. After a DNS error, it sends.                                           | Resend stops an account with more than 4% of returned emails.                                                                                                                |
| EC9  | `POST /auth/check-code` counts the try before it compares the code, in one SQL statement (§4). A code has 5 tries.                                                           | Parallel requests get no more than 5 tries.                                                                                                                                  |
| EC10 | A correct code gives the row a new cookie value and 15 more minutes. It is not a session: its one right is a new password for this email.                                    | A cookie from before the check gets no new right (SEC-04.9).                                                                                                                 |
| EC11 | `AUTH_CODE_SECRET` is optional. The two endpoints return `503` when it has no value, or when `canSendEmail()` is false.                                                      | A person must not wait for an email that never comes. The site starts without the variable.                                                                                  |
| EC12 | SEC-04.12 also permits a code of 8 digits with 5 tries that works only with a random value of 32 bytes. One-time codes by email are no longer out of scope in `security.md`. | The developer chose a code and not a link.                                                                                                                                   |

A new attempt of the job makes a new code, so only the last email works.

## 2. Table `email_code`

| Column       | Type           | Rule                                                                   |
| ------------ | -------------- | ---------------------------------------------------------------------- |
| `id`         | `uuid`         | Primary key, UUID version 7                                            |
| `flow_hash`  | `char(64)`     | Not null, unique. SHA-256 of the cookie value                          |
| `email`      | `varchar(254)` | Not null, lowercase. Index with `sent_at`                              |
| `user_id`    | `uuid`         | Null for a new account. Foreign key to `app_user`, `ON DELETE CASCADE` |
| `code_hash`  | `char(64)`     | Null: no code was sent                                                 |
| `tries`      | `smallint`     | Not null, default 0                                                    |
| `created_at` | `timestamptz`  | Not null, default `now()`                                              |
| `sent_at`    | `timestamptz`  | The time of the code                                                   |
| `checked_at` | `timestamptz`  | The time of the correct code                                           |
| `expires_at` | `timestamptz`  | Not null: 15 minutes after the start, and after the correct code       |
| `used_at`    | `timestamptz`  | The time of the new password (change `261230-1537`)                    |

## 3. Choice of the email

```mermaid
flowchart TD
    S(["job with codeId"]) --> A{"row is open?"}
    A -- "yes" --> B{"password credential<br/>has this email?"}
    A -- "no" --> N1(["send nothing"])
    B -- "yes" --> C{"customer is<br/>an admin?"}
    B -- "no" --> D{"an account has<br/>this email?"}
    C -- "yes" --> G1(["use-google"])
    C -- "no" --> P(["code-new-password"])
    D -- "yes" --> G2(["use-google"])
    D -- "no" --> W(["code-new-account"])
```

The limit of EC7 counts all three emails.

## 4. Check of the code

```sql
UPDATE email_code
SET tries = tries + 1
WHERE flow_hash = $1 AND code_hash IS NOT NULL AND checked_at IS NULL
  AND expires_at > now() AND tries < 5
RETURNING id, code_hash;
```

The code then compares the HMAC with `timingSafeEqual()`. The next statement sets `checked_at`, a new `flow_hash` and `expires_at`, with `checked_at IS NULL` in its condition.

| Code           | Status | Message                                                         |
| -------------- | ------ | --------------------------------------------------------------- |
| `CODE_REFUSED` | 400    | `The code is wrong or too old. Check it or ask for a new code.` |

## 5. Limits

| Endpoint                | Limit                                                      |
| ----------------------- | ---------------------------------------------------------- |
| `POST /auth/email-code` | 5 in 60 seconds for each IP address                        |
| `POST /auth/check-code` | 5 in 60 seconds for each IP address, 5 tries for each code |

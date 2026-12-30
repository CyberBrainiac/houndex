# Design — 261230-1537 New account, password restore and password reset

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                | Reason                                                                                                                                      |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| SP1 | `POST /auth/set-password` with `{ password, remember }` needs the cookie of an email flow with a checked code. It works one time, in 15 minutes.                                                                                                                        | No account and no password exist before the code. So nobody can prepare an account for the email of another person (account pre-hijacking). |
| SP2 | A refused password does not use up the flow.                                                                                                                                                                                                                            | The person types another password, and needs no new code.                                                                                   |
| SP3 | A flow with no `user_id` makes the account with an empty name and starts a session with the choice `remember` of the body. The response is `200` with `{ signedIn: true }`.                                                                                             | The person proved the email a minute ago. The app does not need the name.                                                                   |
| SP4 | A flow with a `user_id` changes the password and deletes all sessions. It also ends the other flows of the email and adds a notice email. All is in one transaction. The response is `200` with `{ signedIn: false }`.                                                  | OWASP: no automatic sign-in after a restore. The person proves that they know the new password (SEC-04.10, SEC-10.4).                       |
| SP5 | The transaction of a new account takes a lock on the email: `pg_advisory_xact_lock()`. When an account now has the email, it returns the answer `CODE_REFUSED`.                                                                                                         | Another tab, or the Google sign-in, can make the account between the code and the password.                                                 |
| SP6 | `PUT /me/password` with `{ currentPassword, newPassword }` returns `204`. With no password credential, it returns `404`. The new session keeps the choice `remember` of the old one. `GET /me` has the new field `hasPassword`, so the page knows if it shows the form. | An open computer or a stolen cookie is not enough to take the account.                                                                      |
| SP7 | A wrong current password returns `400` with the code `CURRENT_PASSWORD_WRONG`. It counts as a wrong try (PS8 of change `261230-1534`). The limit is 5 in 60 seconds for each customer.                                                                                  | The endpoint is not a second way to guess a password. `401` tells the front app that the session is over.                                   |
| SP8 | A password has 15 to 128 characters and no other rule. SEC-04.8 changes from 8 to 15.                                                                                                                                                                                   | NIST SP 800-63B-4 asks for 15 when the password is the only proof.                                                                          |
| SP9 | The back app asks Pwned Passwords with the first 5 characters of the SHA-1 hash. When the service does not answer in 3 seconds, the password is accepted, with a log line.                                                                                              | The password never leaves the back app. A failure of another service must not stop a restore.                                               |

## 2. Steps of `POST /auth/set-password`

```mermaid
flowchart TD
    S(["POST /auth/set-password"]) --> A{"cookie has an open flow<br/>with a checked code?"}
    A -- "yes" --> B{"password fits<br/>the rules?"}
    A -- "no" --> X1(["400 CODE_REFUSED"])
    B -- "yes" --> C["calculate the hash,<br/>start a transaction"]
    B -- "no" --> X2(["400, the flow<br/>stays open"])
    C --> D{"flow is not used<br/>by another request?"}
    D -- "yes" --> E{"flow has<br/>a user_id?"}
    D -- "no" --> X3(["400 CODE_REFUSED"])
    E -- "yes" --> F["change the password,<br/>delete all sessions"]
    E -- "no" --> G["make the account,<br/>start a session"]
    F --> R1(["200, signedIn: false"])
    G --> R2(["200, signedIn: true"])
```

`UPDATE email_code SET used_at = now() WHERE id = $1 AND used_at IS NULL AND expires_at > now()` decides which of 2 parallel requests wins.

## 3. Error codes

| Code                     | Status | Message                                                               |
| ------------------------ | ------ | --------------------------------------------------------------------- |
| `PASSWORD_LENGTH`        | 400    | `Use 15 to 128 characters.`                                           |
| `PASSWORD_STOLEN`        | 400    | `This password is in a list of stolen passwords. Choose another one.` |
| `CURRENT_PASSWORD_WRONG` | 400    | `The current password is wrong.`                                      |

## 4. Shapes

```ts
// packages/shared/src/password-rules.ts
export const PASSWORD_MIN = 15;
export const PASSWORD_MAX = 128;
/** True when the password has 15 to 128 characters (code points). */
export function hasPasswordLength(password: string): boolean;

// packages/shared/src/account.ts
export interface SetPasswordResult { signedIn: boolean }
export interface Account { /* the fields of today */ hasPassword: boolean }
```

The host `api.pwnedpasswords.com` goes into `ALLOWED_HOSTS`. The request has the header `Add-Padding: true`, so the size of the response tells nothing.

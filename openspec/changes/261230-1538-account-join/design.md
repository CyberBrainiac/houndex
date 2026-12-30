# Design — 261230-1538 One account for Google and the password

## 1. Decisions

| ID  | Decision                                                                                                                                                                         | Reason                                                                                             |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| AJ1 | "Google owns the mailbox" means: the address ends with `@gmail.com`, or the ID token has the claim `hd` (a company mailbox at Google). `email_verified` is `true` in both cases. | This is the rule of Google. For other addresses, Google advises to ask for the password.           |
| AJ2 | A join adds a `user_identity` row to the customer, and a job for the notice `google-added`. The sessions and the password stay.                                                  | The password account exists only after a code from the same mailbox. So the same person owns both. |
| AJ3 | With another mailbox, the answer is `409` with the code `PASSWORD_ACCOUNT`. No account is made.                                                                                  | A person with the Google account of an old mailbox must not open the account of the new owner.     |
| AJ4 | A password account with the role `admin` gives the same `409`.                                                                                                                   | No automatic step gives a new way into an admin account.                                           |
| AJ5 | For a customer with a password credential, a Google sign-in updates the name and `last_sign_in_at`, and not the email.                                                           | The email of the account and the email of the password must stay equal.                            |
| AJ6 | The find and the write are in one transaction with the lock on the email of SP5 (change `261230-1537`).                                                                          | A new password and a first Google sign-in can come at the same time.                               |

The other direction does not join: a customer with only Google who asks for a code gets the email `use-google` (EC6 of change `261230-1536`).

## 2. Steps of a Google profile

```mermaid
flowchart TD
    S(["signIn(profile)"]) --> A{"sub is in<br/>user_identity?"}
    A -- "yes" --> R1(["sign in"])
    A -- "no" --> B{"password credential<br/>has this email?"}
    B -- "yes" --> C{"Google owns the mailbox<br/>and no admin?"}
    B -- "no" --> N["make a customer"]
    N --> R2(["sign in, new account"])
    C -- "yes" --> J["add the identity<br/>and the notice"]
    C -- "no" --> X(["409"])
    J --> R3(["sign in"])
```

## 3. Error code

| Code               | Status | Message                                                                 |
| ------------------ | ------ | ----------------------------------------------------------------------- |
| `PASSWORD_ACCOUNT` | 409    | `This email has an account with a password. Sign in with the password.` |

Only a person with a confirmed Google account of this email sees the message, so it tells nothing to others.

`ProviderProfile` gets the NEW field `ownsMailbox: boolean`.

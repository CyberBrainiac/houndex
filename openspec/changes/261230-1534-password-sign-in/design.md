# Design — 261230-1534 Sign-in with the email and the password

## 1. Decisions

| ID   | Decision                                                                                                                                                                                                               | Reason                                                                                                                                  |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| PS1  | NEW table `password_credential` with one row for each customer with a password. Its `email` is unique and lowercase. `app_user.email` stays not unique.                                                                | The email finds the customer of a password. A Google account is found by its ID, so its email can change (UA3 of change `261223-0911`). |
| PS2  | The hash is Argon2id with 19 MiB of memory, 2 passes, 1 lane and 16 random bytes of salt: `crypto.argon2()` of Node.js.                                                                                                | The minimum of OWASP. No new package is necessary (SEC-04.2).                                                                           |
| PS3  | The row has the parameters, the salt and the hash in the PHC form `$argon2id$v=19$m=19456,t=2,p=1$<salt>$<hash>`. After a correct password with old parameters, the sign-in saves a new hash.                          | The parameters can grow later, and no customer must change the password.                                                                |
| PS4  | The password gets the Unicode form NFKC before the hash.                                                                                                                                                               | The same letters can have different bytes on a phone and on a PC.                                                                       |
| PS5  | Each refused sign-in returns `401` with the error code `SIGN_IN_REFUSED` and one message (§3).                                                                                                                         | The answer does not tell if the email has an account (SEC-04.3).                                                                        |
| PS6  | For an unknown email, the service calculates the hash of the password with a fixed salt. It also does this during the wait of PS8.                                                                                     | Without it, the shorter time of the answer tells that the email has no account.                                                         |
| PS7  | NEW `KeyRateGuard`, based on `ThrottlerGuard`: it counts a request for a key. The key here is the SHA-256 of the email in the body. The limit is 5 in 60 seconds, next to 5 in 60 seconds for each IP address.         | An attacker with many IP addresses gets no more tries (SEC-04.4). An unknown email has the same limit, so `429` tells nothing.          |
| PS8  | `failed_count` counts the wrong tries in a row. From the 10th, `next_try_at` is 1 minute later, then 2, and at most 15. From the 100th, only a restore opens the password again. A try during the wait does not count. | 5 tries a minute are 7,200 a day. The wait makes them about 100 a day.                                                                  |
| PS9  | The sign-in refuses a customer with the role `admin`, with the same answer.                                                                                                                                            | An admin signs in with Google, where the 2-step verification is on.                                                                     |
| PS10 | The body has the choice `remember`. It goes to `SessionService.start()`. A body with no choice gives `400`.                                                                                                            | As GS10 of change `261230-1532`.                                                                                                        |

**Accepted risk:** a person who sends wrong passwords for an email all the time also stops the owner. The Google sign-in and the restore still work.

## 2. Table `password_credential`

| Column          | Type           | Rule                                                        |
| --------------- | -------------- | ----------------------------------------------------------- |
| `user_id`       | `uuid`         | Primary key, foreign key to `app_user`, `ON DELETE CASCADE` |
| `email`         | `varchar(254)` | Not null, unique, lowercase                                 |
| `password_hash` | `varchar(255)` | Not null (PS3)                                              |
| `failed_count`  | `integer`      | Not null, default 0                                         |
| `next_try_at`   | `timestamptz`  | Null: no wait                                               |
| `updated_at`    | `timestamptz`  | Not null, Prisma `@updatedAt`                               |

One SQL statement adds 1 to `failed_count` and calculates `next_try_at`, so parallel tries all count.

## 3. Error code

| Code              | Status | Message                                                                                     |
| ----------------- | ------ | ------------------------------------------------------------------------------------------- |
| `SIGN_IN_REFUSED` | 401    | `Wrong email or password. After many wrong tries, wait 15 minutes or restore the password.` |

## 4. Steps of a sign-in

```mermaid
flowchart TD
    S(["POST /auth/sign-in"]) --> A{"under the limits of the<br/>IP address and the email?"}
    A -- "yes" --> B[("read the row<br/>by the email")]
    A -- "no" --> T(["429"])
    B --> C{"row found, no admin<br/>and no wait?"}
    C -- "yes" --> D["Argon2id with<br/>the salt of the row"]
    C -- "no" --> E["Argon2id with<br/>the fixed salt"]
    E --> X1(["401"])
    D --> F{"hash is equal?"}
    F -- "yes" --> G["set failed_count to 0,<br/>start a session"]
    F -- "no" --> H["count the wrong try"]
    G --> R(["204"])
    H --> X2(["401"])
```

## 5. Shapes

```ts
// apps/back/src/password/password-hasher.ts
hash(password: string): Promise<string>;
verify(password: string, stored: string): Promise<boolean>;
needsNewHash(stored: string): boolean;

// apps/back/src/common/dto/email.decorator.ts
/** Trims, changes to lowercase, and accepts one ASCII email address of 254 characters at most. */
export function IsAccountEmail(): PropertyDecorator;
```

Only ASCII: two addresses can look the same with letters of another alphabet.

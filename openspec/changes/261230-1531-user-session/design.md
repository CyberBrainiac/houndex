# Design — 261230-1531 Sessions of the customers

[`docs/auth-architecture.md`](/docs/auth-architecture.md) has the full picture of the sign-in.

## 1. Decisions

| ID   | Decision                                                                                                                                                                                                                          | Reason                                                                                                                                                              |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| US1  | A session is a row of the NEW table `user_session`. The cookie has a random token of 32 bytes in base64url (43 characters). The table has only its SHA-256 hash.                                                                  | A deleted row ends the session at once. A copy of the database opens no account. Nobody can guess 32 random bytes, so a fast hash is enough (SEC-04.7, SEC-04.9).   |
| US2  | The row has `created_at` and `last_used_at`, and no end time. The check calculates the end from the roles of now.                                                                                                                 | A customer who gets the role `admin` gets the short times at once.                                                                                                  |
| US3  | NEW `SessionService.start(userId, remember, request, response)`: deletes the session of the old cookie, saves a new row and sets the cookie. Each sign-in calls it.                                                               | A token from before the sign-in gets no new right (SEC-04.9).                                                                                                       |
| US4  | NEW `SessionService.endAll(userId, tx?)`: deletes all sessions of a customer, also in the transaction of the caller.                                                                                                              | A new password must end all sessions in the same step (SEC-04.10, SEC-10.4).                                                                                        |
| US5  | A session of a customer ends 30 days after its start, or after 7 days with no request. A session of an admin ends after 24 hours, or after 1 hour with no request.                                                                | The limits of NIST SP 800-63B-4 for one and for two proofs. A person who looks for a job opens the app each few days (SEC-04.13).                                   |
| US6  | The verifier writes `last_used_at` only when it is older than 5 minutes. The roles come from `app_user` at each request.                                                                                                          | A page sends many requests. One write for each of them gives nothing. A removed role stops at once.                                                                 |
| US7  | The two endpoints need a session, return `204` and delete the cookie. The path has the prefix `/auth`.                                                                                                                            | The front app deletes its cookie also after a `401`.                                                                                                                |
| US8  | `configureApp()` sets `Cache-Control: no-store` on each response.                                                                                                                                                                 | Almost all data belongs to one customer. One rule for all routes cannot miss a new route.                                                                           |
| US9  | NEW `AuthCleanupJob`: queue `auth-cleanup`, each day at 03:30 Kyiv time. It deletes the rows that are too old for a customer.                                                                                                     | The maintenance job of the scraper is only for the scraper data. A later change adds the old email codes.                                                           |
| US10 | In development with `DEV_ADMIN_TOKEN`, `DevAdminVerifier` checks its token first. For another token, it asks `DbSessionVerifier`.                                                                                                 | The developer opens the admin pages with no Google account, and can also test the real sign-in.                                                                     |
| US11 | `start()` gets the choice `remember`, and the row keeps it. With `false`, the cookie has no `Max-Age`, and the session ends after 12 hours, or after 2 hours with no request. The shorter time of the choice and the role counts. | On a shared computer, the browser deletes the cookie when it closes. Some browsers bring such a cookie back after a restart, so the back app also has a short time. |

## 2. Table `user_session`

| Column         | Type          | Rule                                                            |
| -------------- | ------------- | --------------------------------------------------------------- |
| `id`           | `uuid`        | Primary key, UUID version 7                                     |
| `user_id`      | `uuid`        | Not null, foreign key to `app_user`, `ON DELETE CASCADE`, index |
| `token_hash`   | `char(64)`    | Not null, unique. SHA-256 of the token in hexadecimal           |
| `remember`     | `boolean`     | Not null. `false`: the session of a shared computer (US11)      |
| `created_at`   | `timestamptz` | Not null, default `now()`                                       |
| `last_used_at` | `timestamptz` | Not null, default `now()`                                       |

The cookie: `__Host-session=<token>; Max-Age=<seconds>; Path=/; HttpOnly; Secure; SameSite=Lax`. `Max-Age` is 2592000 for a customer and 86400 for an admin. With `remember: false`, the cookie has no `Max-Age`.

## 3. Check of a session

```mermaid
flowchart TD
    S(["verify(request)"]) --> A{"cookie has 43<br/>base64url characters?"}
    A -- "yes" --> B[("read the row and the roles<br/>by the hash of the token")]
    A -- "no" --> N1(["null"])
    B --> C{"row found?"}
    C -- "yes" --> D{"both times of the<br/>session are not over?"}
    C -- "no" --> N2(["null"])
    D -- "yes" --> E{"last_used_at is older<br/>than 5 minutes?"}
    D -- "no" --> N3(["null"])
    E -- "yes" --> F["write last_used_at"]
    E -- "no" --> G["keep last_used_at"]
    F --> R(["ID and roles"])
    G --> R
```

`AuthGuard` changes `null` and an error to `401` already.

## 4. Shapes

```ts
// apps/back/src/common/cookie.ts
/** The value of a cookie of the request, or `undefined`. */
export function readCookie(request: Request, name: string): string | undefined;

// apps/back/src/user-session/session.service.ts
start(userId: string, remember: boolean, request: Request, response: Response): Promise<void>;
end(request: Request, response: Response): Promise<void>;
endAll(userId: string, tx?: Prisma.TransactionClient): Promise<void>;
```

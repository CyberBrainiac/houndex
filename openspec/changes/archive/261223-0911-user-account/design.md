# Design — 261223-0911 User account tables and API

The full picture of the user tables is in [`docs/user-data-architecture.md`](../../../../docs/user-data-architecture.md).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                                                                                         | Reason                                                                                                                                                                            |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UA1 | NEW Prisma model `User`, table `app_user`.                                                                                                                                                                                                                                                                                                                       | `user` is a reserved word of PostgreSQL. A table with this name needs quotes in each SQL text.                                                                                    |
| UA2 | The primary key is a UUID version 7 (`@default(uuid(7))`, type `uuid`). The other tables keep integer keys.                                                                                                                                                                                                                                                      | `SessionUser.id` is a string already. A UUID does not tell the number of customers, and nobody can guess the next one. Version 7 grows with the time, so the index stays compact. |
| UA3 | `email` is not unique. It is the email of the last sign-in.                                                                                                                                                                                                                                                                                                      | The provider ID identifies a customer (UA5). An email can change, or move to another person. A unique email can then block a sign-in.                                             |
| UA4 | `roles` is an array of the enum `UserRole`. It has one value today: `admin`. A customer has an empty array. The developer sets `admin` with SQL. No endpoint changes a role.                                                                                                                                                                                     | `SessionUser.roles` has the same shape. An endpoint that gives roles is a risk with no need today.                                                                                |
| UA5 | NEW table `user_identity` with the unique pair (`provider`, `provider_user_id`). The enum `IdentityProvider` has `google`. `provider_user_id` is the `sub` of the Google ID token.                                                                                                                                                                               | A later sign-in with Telegram or LinkedIn adds one enum value and rows, with no change of `app_user`. The `sub` of Google never changes.                                          |
| UA6 | `signIn(profile)` reads the identity. For a known identity, it updates `email`, `name` and `last_sign_in_at`. For a new identity, it creates the customer and the identity in one transaction. After a unique violation (`P2002`), it reads the identity again one time. It returns a `SessionUser`. The caller gives only a profile that the provider verified. | Two tabs can do the first sign-in at the same time. The unique pair lets one of them create the customer.                                                                         |
| UA7 | `GET /me` returns `Account` (§3). When the session has no customer row, the endpoint returns `401 Unauthorized`.                                                                                                                                                                                                                                                 | The row can be deleted while another device still has a session. That device must sign in again.                                                                                  |
| UA8 | `DELETE /me` deletes the `app_user` row and returns `204 No Content`. Each table with data of a customer has a foreign key with `ON DELETE CASCADE`. The shared tables (`site_query`, `vacancy`) have no customer ID.                                                                                                                                            | One statement deletes all data of the customer. A later table cannot be forgotten, because its foreign key does the work.                                                         |

Not in this change: the sign-in itself, the session table and the choice of the auth library. SEC-04.1 gives this choice to the developer. The sign-in change adds them.

## 2. Tables

`app_user`:

| Column            | Type           | Rule                            |
| ----------------- | -------------- | ------------------------------- |
| `id`              | `uuid`         | Primary key, UUID version 7     |
| `email`           | `varchar(254)` | Not null, not unique (UA3)      |
| `name`            | `varchar(100)` | Not null. A longer name is cut. |
| `roles`           | `UserRole[]`   | Not null, default `{}`          |
| `created_at`      | `timestamptz`  | Not null, default `now()`       |
| `updated_at`      | `timestamptz`  | Not null, Prisma `@updatedAt`   |
| `last_sign_in_at` | `timestamptz`  | Null before the first sign-in   |

`user_identity`:

| Column             | Type                      | Rule                                                            |
| ------------------ | ------------------------- | --------------------------------------------------------------- |
| `id`               | `integer`, auto increment | Primary key                                                     |
| `user_id`          | `uuid`                    | Not null, foreign key to `app_user`, `ON DELETE CASCADE`, index |
| `provider`         | enum `IdentityProvider`   | Not null                                                        |
| `provider_user_id` | `varchar(255)`            | Not null                                                        |
| `created_at`       | `timestamptz`             | Not null, default `now()`                                       |

Unique index: (`provider`, `provider_user_id`).

## 3. Shapes

```ts
// packages/shared/src/account.ts
export interface Account {
  id: string;
  email: string;
  name: string;
  roles: string[];
  createdAt: string; // ISO text in UTC
}

// apps/back/src/user-account/user-account.service.ts
export interface ProviderProfile {
  provider: IdentityProvider;
  providerUserId: string;
  email: string;
  name: string;
}
signIn(profile: ProviderProfile): Promise<SessionUser>;
getAccount(userId: string): Promise<Account>;
deleteAccount(userId: string): Promise<void>;
```

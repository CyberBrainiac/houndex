# Design — 261223-1259 Admin session in development

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                              | Reason                                                                                                                                                                                                                                                    |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DA1 | NEW env variable `DEV_ADMIN_TOKEN`: 32 to 128 characters of `A-Z`, `a-z`, `0-9`, `_` and `-`. It is optional and has no default. With no value, no request has a session.                                             | The back app listens on all network interfaces, so a session with no secret is open to each device in the network of the developer. The developer turns the function on with one line in `apps/back/.env`.                                                |
| DA2 | NEW `DevAdminVerifier` implements `SessionVerifier`. It reads `Authorization: Bearer <token>` and compares the SHA-256 hashes of the two tokens with `crypto.timingSafeEqual`. A missing or wrong token gives `null`. | The guards stay the same: `AuthGuard` and `RolesGuard` check the request as in production. The two hashes have the same length, which `timingSafeEqual` needs (SEC-07.5). A browser never adds a `Bearer` token by itself, so the token has no CSRF risk. |
| DA3 | The session user is `{ id: '00000000-0000-0000-0000-000000000000', roles: ['admin'] }`.                                                                                                                               | The ID has the type of `app_user.id` (change `261223-0911`, UA2), and no customer has it. This session is for the admin endpoints, not for the data of a customer.                                                                                        |
| DA4 | The provider of `SESSION_VERIFIER` in `app.module.ts` is a factory. It gives `DevAdminVerifier` only when `isDevelopment()` is true and the token has a value. Else it gives `NoSessionVerifier`.                     | Two conditions must be true, so a forgotten variable on the server opens nothing. `parseEnv()` does not refuse the variable outside development, because `pnpm --filter back db:seed` reads the same env file with no `NODE_ENV`.                         |
| DA5 | The sign-in change replaces the factory and deletes `DevAdminVerifier` and `DEV_ADMIN_TOKEN`.                                                                                                                         | With a sign-in, the developer uses a real account with the role `admin`. One way to get a session is easier to keep safe.                                                                                                                                 |

## 2. Use

1. Make a token: `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.
2. Add `DEV_ADMIN_TOKEN=<token>` to `apps/back/.env`.
3. Start the back app again with `pnpm dev`.
4. Send a request with the token:

```bash
curl http://localhost:3000/admin/scrape-status -H "Authorization: Bearer <token>"
```

In PowerShell, write `curl.exe` in place of `curl`.

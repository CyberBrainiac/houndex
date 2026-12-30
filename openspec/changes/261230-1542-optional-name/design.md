# Design — 261230-1542 Optional name of a customer

## 1. Decisions

| ID  | Decision                                                                                                                                              | Reason                                                             |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| ON1 | `app_user.name` is an empty text when the customer has no name. The column stays not null.                                                            | One empty value, no migration, and the type stays `string`.        |
| ON2 | NEW `displayName({ name, email })` in `@repo/shared`: the name, or the part of the email before `@`.                                                  | The header and a later email show the same text.                   |
| ON3 | `PUT /me/name` with `{ name }` returns `204`. The name has 0 to 100 characters and no control character. The service removes the spaces around it.    | `IsPlainText(0, 100)` exists. The limit is the size of the column. |
| ON4 | The badge of the header shows the first letter of `displayName()` in uppercase. The panel shows `displayName()` and the email.                        | A customer with no name has a letter too.                          |
| ON5 | `/settings` has the field `Name (optional)` in place of the line `Name:`. After the change, the page loads the session again with `router.refresh()`. | The header comes from the server.                                  |

The emails do not use the name now. A greeting in the digest can use `displayName()` later.

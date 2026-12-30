# Design — 261230-1541 Sign-out and password on the account page

## 1. Decisions

| ID  | Decision                                                                                                                                                                         | Reason                                                                                                        |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| AS1 | The Server Action `endSession()` sends `POST /auth/sign-out` with the session cookie and `X-Forwarded-For`, as `getSession()`. Then it deletes the cookie.                       | A deleted cookie does not stop a stolen copy (SEC-04.7).                                                      |
| AS2 | After an error of the back app, `endSession()` still deletes the cookie, and logs the error. A `401` is no error.                                                                | The person must always be able to leave. The session then ends by its idle time.                              |
| AS3 | `Session` gets the field `hasPassword` of `GET /me`. The page shows the form, or the text `You sign in with Google.`                                                             | A customer with only Google has no current password.                                                          |
| AS4 | The form has the current password and the new one, with the rules and the checkbox of `NewPasswordForm`. There is no field to repeat the password. The call has no retry.        | The person can look at the password. The API layer repeats a `PUT`, and each repeat can count as a wrong try. |
| AS5 | `Sign out on all devices` sends `POST /auth/sign-out-all`, clears the React Query cache and calls `endSession()`. After an error, the session stays and the page shows the text. | The person must know if the other devices are still signed in.                                                |

## 2. Texts of the page

| Part                  | Text                                                                                                                  |
| --------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Heading of the block  | `Password`                                                                                                            |
| Fields                | `Current password`, `New password` with the help `Use 15 to 128 characters. A few random words are easy to remember.` |
| Button                | `Change the password`                                                                                                 |
| After the change      | `The password is changed. All other devices are signed out.`                                                          |
| No password           | `You sign in with Google.`                                                                                            |
| Button of the devices | `Sign out on all devices`                                                                                             |

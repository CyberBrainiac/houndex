# Design — 261230-1540 Pages for the email and the password

## 1. Decisions

| ID   | Decision                                                                                                                                                     | Reason                                                                                                         |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| EP1  | `/sign-in` shows the Google button first, then the form, then the links `Create an account` and `Forgot the password?`.                                      | Google is the fastest way and needs no email.                                                                  |
| EP2  | `/sign-up` and `/forgot-password` use the same `EmailForm`. `/sign-up` also has the Google button. After `202`, both open `/set-password`.                   | One flow of the back app, so one form.                                                                         |
| EP3  | The text after the send is the same for each email (§2).                                                                                                     | The page does not know if the email has an account.                                                            |
| EP4  | The page saves `{ email, checked, remember }` in `sessionStorage` until the end of the flow. It never saves the code or the password.                        | A phone can load the page again after a look at the mail app. The new code needs the email.                    |
| EP5  | The code has one text field with `inputmode="numeric"` and `autocomplete="one-time-code"`, and with no `maxlength`.                                          | Paste and the suggestion of the phone work. `maxlength="8"` cuts `1234 5678` to 7 digits (a test in Chromium). |
| EP6  | NEW `parseEmailCode(text)` removes spaces and dashes, and gives 8 digits or `null`. With 8 digits, the field shows `1234 5678`.                              | The field looks the same as the email.                                                                         |
| EP7  | The page checks the code by itself when it has 8 digits. The same refused code is not sent 2 times by itself. The field is locked during the check.          | No click is necessary, and one complete code uses one try.                                                     |
| EP8  | The button `Check the code` is always there, and the help text tells about the automatic check. After a network error, only the button sends the code again. | WCAG 3.2.2: a page tells before it sends a form by itself.                                                     |
| EP9  | `Send a new code` works 60 seconds after the last send.                                                                                                      | The back app sends 3 codes in an hour at most.                                                                 |
| EP10 | `/sign-in` and `/sign-up` have the line `By continuing, you agree to the Terms of use and the Privacy policy.` with 2 links. No checkbox.                    | Google can start an account on both pages.                                                                     |
| EP11 | The checkbox `Remember me on this device` is on `/sign-in` and `/sign-up`. The saved flow of EP4 keeps the choice of `/sign-up` for the last step.           | A new account starts a session 2 pages later.                                                                  |

After a sign-in, the pages open the target with `window.location.assign()` (GB5 of change `261230-1539`).

## 2. Texts of the pages

| Page               | Title and heading               | Parts                                                 |
| ------------------ | ------------------------------- | ----------------------------------------------------- |
| `/sign-in`         | `Sign in`, `Sign in to Houndex` | Fields `Email` and `Password`, button `Sign in`       |
| `/sign-up`         | `Create an account`             | Field `Email`, button `Send the code`, link `Sign in` |
| `/forgot-password` | `Restore the password`          | Field `Email`, button `Send the code`, link `Sign in` |
| `/set-password`    | `Set a password`                | Step 1 and step 2 below                               |

With `503`, the forms for the email show `No email can go out now. Try again later, or continue with Google.`

| State of `/set-password` | Text                                                                                               |
| ------------------------ | -------------------------------------------------------------------------------------------------- |
| Step 1                   | `If the address is correct, an email with a code comes to {email}. The code works for 15 minutes.` |
| Step 1, field            | Label `Code from the email`, help `The page checks the code after the last digit.`                 |
| Step 1, wrong form       | `The code has 8 digits.`                                                                           |
| Step 1, no email came    | `No email? Look in the spam folder, or send a new code after 1 minute.`                            |
| Step 1, new code         | `A new code is on its way. The old code does not work now.`                                        |
| Step 2, field            | Label `New password`, help `Use 15 to 128 characters. A few random words are easy to remember.`    |
| Step 2, parts            | Checkbox `Show the password`, button `Save the password`                                           |
| After a restore          | `The password is changed. Sign in with the new password.` and a link to `/sign-in`                 |
| No saved flow            | `This page needs a code from an email.` and links to `/sign-up` and `/forgot-password`             |

## 3. Automatic check

```mermaid
flowchart TD
    S(["text of the field changes"]) --> A{"parseEmailCode()<br/>gives 8 digits?"}
    A -- "yes" --> B{"same code as the<br/>last refused one?"}
    A -- "no" --> W1(["send nothing"])
    B -- "yes" --> W2(["send nothing"])
    B -- "no" --> C["lock the field,<br/>POST /auth/check-code"]
    C --> D{"204?"}
    D -- "yes" --> R1(["step 2"])
    D -- "no" --> R2(["open the field,<br/>show the error"])
```

## 4. Attributes of the fields

| Field                   | Attributes                                                                                                                                       |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Email                   | `type="email"`, `autocomplete="username"`                                                                                                        |
| Password of the sign-in | `type="password"`, `autocomplete="current-password"`                                                                                             |
| New password            | `type="password"`, `autocomplete="new-password"`. A hidden field has the email with `autocomplete="username"`, so a password manager saves both. |

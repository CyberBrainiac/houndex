# Design — 261230-1535 Emails of the sign-in

## 1. Decisions

| ID  | Decision                                                                                                                                                                 | Reason                                                                                                              |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| SE1 | The texts are in §2. Each email is HTML and plain text, with the look of the digest. The common parts of the look go from `digest-template.ts` to NEW `email-layout.ts`. | One look, and no second copy of the same code.                                                                      |
| SE2 | The email shows a code as 2 groups of 4 digits with a gap. The gap is a CSS padding and not a space. The element has `user-select: all`. The subject has no code.        | With a real space, a double click selects only 4 digits (a test in Chromium). A locked screen can show the subject. |
| SE3 | NEW queue `auth-email`. The job data is `{ kind, userId }`, with no address and no text.                                                                                 | A job row must not have private data. The worker reads the address at the time of the send.                         |
| SE4 | 2 more tries: after 30 seconds and after 60 seconds.                                                                                                                     | A person waits for the email. A later email has no use.                                                             |
| SE5 | `quota` and `refused` send one alert `email.stopped` for each day and kind. `message` is only a log line. No case is an error for the person.                            | Only the developer can repair the account of the email service.                                                     |
| SE6 | The sender is `Houndex <sign-in@account.houndex.online>`, and answers go to `support@houndex.online`. The emails have no unsubscribe link.                               | A spam report about a digest must not stop the codes. The person asked for these emails.                            |
| SE7 | In development with no key, `FileEmailSender` writes the HTML and the text to `apps/back/email-files/`. Git ignores the folder. `LogEmailSender` stays for the tests.    | The code must not be in the log (SEC-10.6), and the developer must read it.                                         |
| SE8 | `email:preview` writes the 5 new emails next to `digest.html`.                                                                                                           | The developer sees the look with no send.                                                                           |

Outside development with no `RESEND_API_KEY`, the worker does not have `AuthEmailJob`, as for the digest (ED10 of change `261226-1415`).

## 2. Texts

| Kind                | Subject                                            | Text                                                                                                                                                                                                                                     |
| ------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `code-new-account`  | `Your code for a new Houndex account`              | `Type this code on the page where you started. It works for 15 minutes.` Then the code. Then `Never tell this code to anybody. Houndex never asks for it.` and `You did not ask for it? Do nothing: no account exists without the code.` |
| `code-new-password` | `Your code for a new Houndex password`             | As above. The last line is `You did not ask for it? Do nothing: your password did not change.`                                                                                                                                           |
| `use-google`        | `Sign in to Houndex with Google`                   | `Your Houndex account has no password. Use the button "Continue with Google".` and a link to `/sign-in`                                                                                                                                  |
| `password-changed`  | `Your Houndex password was changed`                | `The password of your account was changed, and all other devices are signed out.` and `It was not you? Restore your password now.` with a link to `/forgot-password`                                                                     |
| `google-added`      | `Google sign-in was added to your Houndex account` | `You can now sign in with Google or with your password.` and `It was not you? Write to support@houndex.online.`                                                                                                                          |

Example of the code in the HTML:

```html
<span style="font:32px monospace;-webkit-user-select:all;user-select:all">1234<span style="padding-left:12px">5678</span></span>
```

The plain text has `1234 5678`.

## 3. Shapes

```ts
export type AuthNotice = 'password-changed' | 'google-added';
export interface AuthEmailJobData { kind: AuthNotice; userId: string }

// auth-email-templates.ts
codeEmail(kind: 'code-new-account' | 'code-new-password', code: string): EmailContent;
noticeEmail(kind: AuthNotice | 'use-google', appOrigin: string): EmailContent;
```

`EmailContent` is `Pick<EmailMessage, 'subject' | 'html' | 'text'>`. Change `261230-1536` adds the job kind of the codes.

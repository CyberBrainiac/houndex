# Delta for password-sign-in

Shared data of the examples:

- U1 is a customer with a password credential: the email `anna@example.com` and the password `correct horse battery`.
- "A wrong password" is `wrong horse battery 1`. `nobody@example.com` has no account.
- "The refused answer" is `401` with the error code `SIGN_IN_REFUSED` and the message `Wrong email or password. After many wrong tries, wait 15 minutes or restore the password.`
- The body has `remember: true`, except where a scenario gives another value.
- The database test empties `app_user` before each test. The limits of the requests are off, except in the scenarios about them. The clock of the test is `2026-12-30T10:00:00Z`.

## ADDED Requirements

### Requirement: Hash of a password

`PasswordHasher` SHALL make an Argon2id hash with 19 MiB of memory, 2 passes, 1 lane and a new random salt. It SHALL accept the same password in each Unicode form.

#### Scenario: Hash has the parameters and no password (SEC-04.2)

- **WHEN** `hash('correct horse battery')` runs 2 times
- **THEN** each result starts with `$argon2id$v=19$m=19456,t=2,p=1$` and does not have the password
- **AND** the 2 results are different

#### Scenario: Only the correct password fits

- **GIVEN** the hash of `correct horse battery`
- **WHEN** `verify()` runs with `correct horse battery`, and then with `Correct horse battery`
- **THEN** the results are `true` and `false`

#### Scenario: Same letters in another Unicode form

- **GIVEN** the hash of a password with `é` as one character
- **WHEN** `verify()` runs with `é` as `e` and an accent
- **THEN** the result is `true`

#### Scenario: Hash with old parameters gets a new one

- **GIVEN** the hash of U1 has `m=8192`
- **WHEN** U1 signs in with the correct password
- **THEN** `password_hash` of U1 starts with `$argon2id$v=19$m=19456,t=2,p=1$`

### Requirement: Sign-in with a password

`POST /auth/sign-in` with `{ email, password, remember }` SHALL start a session for the correct password of the email. It SHALL return `204`. It SHALL ignore the case of the email and the spaces around it.

#### Scenario: Correct password starts a session

- **WHEN** the client sends `POST /auth/sign-in` with `Anna@Example.com` and the password of U1
- **THEN** the response is `204`, and it sets the cookie `__Host-session`
- **AND** `GET /me` with this cookie returns the ID of U1

#### Scenario: Sign-in on a shared computer

- **WHEN** the client sends the correct password of U1 with `remember: false`
- **THEN** the response is `204`, and the cookie `__Host-session` has no `Max-Age`

#### Scenario: Wrong body is refused (SEC-02.1)

- **WHEN** the client sends `POST /auth/sign-in` with `{}`, with no `remember`, with the email `anna`, with the email `аnna@example.com` (a Cyrillic `а`), and with a password of 5000 characters
- **THEN** each response is `400`
- **AND** no response body has the password

#### Scenario: Another site cannot sign a person in (SEC-01.12)

- **WHEN** the client sends `POST /auth/sign-in` with the correct password and `crossSite()`
- **THEN** the response is `403`

#### Scenario: Too many tries for one email (SEC-04.4)

- **GIVEN** 5 IP addresses each sent 1 sign-in for `anna@example.com` in the last 60 seconds
- **WHEN** IP address 6 sends the correct password of U1
- **THEN** the response is `429`
- **AND** the same 6 requests for `nobody@example.com` give `429` for the 6th too

#### Scenario: Too many tries of one IP address (SEC-04.4)

- **GIVEN** one IP address sent 5 sign-ins for 5 emails in the last 60 seconds
- **WHEN** it sends one more sign-in
- **THEN** the response is `429`

### Requirement: Same answer for each refused sign-in

The back app SHALL give the refused answer for an unknown email, a wrong password and an admin account. It SHALL give the same answer during the wait after wrong passwords. It SHALL calculate one Argon2id hash in each of these cases.

#### Scenario: Unknown email and wrong password look the same (SEC-04.3)

- **WHEN** the client sends a sign-in for `nobody@example.com`, and then for U1 with a wrong password
- **THEN** each response is the refused answer, with the same headers except the request ID and the date
- **AND** `PasswordHasher` calculated 1 hash for each request

#### Scenario: Password does not open an admin account

- **GIVEN** U1 has the role `admin`
- **WHEN** the client sends the correct password of U1
- **THEN** the response is the refused answer
- **AND** `PasswordHasher` calculated 1 hash

#### Scenario: Log has no password (SEC-10.5, SEC-10.6)

- **WHEN** the client sends a wrong password for U1
- **THEN** the log has 1 line with `SIGN_IN_REFUSED` and `/auth/sign-in`
- **AND** no log line has the password or `anna@example.com`

### Requirement: Wait after wrong passwords

After the 10th wrong password in a row, the back app SHALL refuse each sign-in of the account for 1 minute. Each next wrong password SHALL make the wait 1 minute longer, to 15 minutes at most. After the 100th, it SHALL refuse each password. A correct password SHALL set the count to 0.

#### Scenario: Correct password waits after 10 wrong ones (SEC-04.4)

- **GIVEN** the client sent 10 wrong passwords for U1
- **WHEN** the client sends the correct password after 30 seconds, and then after 61 seconds
- **THEN** the first response is the refused answer, and the second one is `204`

#### Scenario: Wait grows to 15 minutes

- **GIVEN** `failed_count` of U1 is 40, and there is no wait
- **WHEN** the client sends a wrong password
- **THEN** `next_try_at` is `2026-12-30T10:15:00Z`

#### Scenario: Try during the wait does not count

- **GIVEN** `next_try_at` of U1 is 5 minutes later, and `failed_count` is 14
- **WHEN** the client sends a wrong password
- **THEN** `failed_count` is 14, and `next_try_at` does not change

#### Scenario: Password is closed after 100 wrong ones

- **GIVEN** `failed_count` of U1 is 100, and `next_try_at` is 1 day ago
- **WHEN** the client sends the correct password
- **THEN** the response is the refused answer

#### Scenario: Correct password starts a new count

- **GIVEN** `failed_count` of U1 is 9
- **WHEN** the client sends the correct password, and then 1 wrong password
- **THEN** `failed_count` is 1

#### Scenario: Parallel wrong passwords all count

- **WHEN** the client sends 8 wrong passwords for U1 at the same time
- **THEN** `failed_count` is 8

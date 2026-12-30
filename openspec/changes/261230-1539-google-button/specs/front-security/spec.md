# Delta for front-security

## MODIFIED Requirements

### Requirement: Security headers of the front app

Each response of the front app SHALL have these headers: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy: same-origin-allow-popups` and `Strict-Transport-Security: max-age=31536000; includeSubDomains`.

#### Scenario: Headers stop type guessing and URL leaks (SEC-05.3)

- **WHEN** the test reads `SECURITY_HEADERS`
- **THEN** it has `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`

#### Scenario: Front app cannot be framed (SEC-05.9)

- **WHEN** the test reads `SECURITY_HEADERS`
- **THEN** it has `X-Frame-Options: DENY` and `Cross-Origin-Opener-Policy: same-origin-allow-popups`

#### Scenario: Headers apply to each path (SEC-05.3)

- **WHEN** the test calls `headers()` of the Next.js config
- **THEN** the result has one entry with the source `/:path*` and all headers of `SECURITY_HEADERS`
- **AND** one header is `Strict-Transport-Security: max-age=31536000; includeSubDomains`

### Requirement: Strict content security policy

The policy of the front app SHALL allow a script only with the nonce of the response or from a script that has it (`'strict-dynamic'`). Outside development, `script-src` SHALL NOT have `'unsafe-inline'` or `'unsafe-eval'`. A `<style>` element SHALL need the nonce. Only a `style` attribute SHALL be allowed with no nonce (`style-src-attr 'unsafe-inline'`). The policy SHALL have `object-src 'none'`, `base-uri 'none'` and `frame-ancestors 'none'`. `connect-src` SHALL allow the origin of the back app. For the Google button, the policy SHALL allow `https://accounts.google.com/gsi/` in `frame-src` and `connect-src`, and `https://accounts.google.com/gsi/style` in `style-src`. It SHALL allow no other site.

#### Scenario: Production policy is strict (SEC-05.8)

- **WHEN** the test calls `buildCsp()`
- **THEN** `script-src` is `'self' 'nonce-abc123' 'strict-dynamic'`
- **AND** the policy has `object-src 'none'`, `base-uri 'none'`, `frame-ancestors 'none'` and `upgrade-insecure-requests`
- **AND** `script-src` and `style-src` do not have `unsafe-inline` or `unsafe-eval`
- **AND** `style-src-attr` is `'unsafe-inline'`

#### Scenario: Policy allows the back app (SEC-05.8)

- **WHEN** the test calls `buildCsp()`
- **THEN** `connect-src` is `'self' http://localhost:3000 https://accounts.google.com/gsi/`

#### Scenario: Development policy allows eval (SEC-05.8)

- **WHEN** the test calls `buildCsp('abc123', { dev: true, apiOrigin: 'http://localhost:3000' })`
- **THEN** `script-src` has `'unsafe-eval'`
- **AND** the policy does not have `upgrade-insecure-requests`

#### Scenario: Policy allows only the Google button (SEC-05.8)

- **WHEN** the test calls `buildCsp()`
- **THEN** `frame-src` is `https://accounts.google.com/gsi/`
- **AND** `style-src` is `'self' 'nonce-abc123' https://accounts.google.com/gsi/style`
- **AND** `script-src` has no address of Google

### Requirement: Browser blocks a script without the nonce

The browser SHALL NOT run an inline script without the nonce on a page of the front app. The scripts of the front app SHALL run.

#### Scenario: Injected inline script does not run (SEC-05.8) (journey)

- **GIVEN** the HTML of `/` has an injected inline script without the nonce that sets `window.injected = true`
- **WHEN** the test opens `/`
- **THEN** `window.injected` is `undefined`
- **AND** the page gets a `securitypolicyviolation` event

#### Scenario: Front app scripts run with the nonce (SEC-05.8) (journey)

- **WHEN** the test opens `/`
- **THEN** the page gets no `securitypolicyviolation` event
- **AND** the browser console has no CSP error

#### Scenario: Script with the nonce loads the Google address (SEC-05.8) (journey)

- **GIVEN** the test answers `https://accounts.google.com/gsi/client` with a small script that sets `window.googleLoaded = true`
- **WHEN** the test opens `/`, and then clicks `Sign in`
- **THEN** `window.googleLoaded` is `true`
- **AND** the page gets no `securitypolicyviolation` event

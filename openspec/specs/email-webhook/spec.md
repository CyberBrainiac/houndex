# email-webhook

## Purpose

The email service Resend tells the back app about returned emails and spam complaints. The digest then goes off for this customer. So Houndex does not send to a dead address, and the reputation of the domain stays good.

Shared data of the examples:

- `RESEND_WEBHOOK_SECRET` has the secret of `design.md` §2 of change `261226-1417`. "A signed event" has correct headers of the current time for its raw body.
- U1 is a customer with the digest on. D1 is a `sent` digest of U1.
- `bounce` is the event `{ type: 'email.bounced', data: { to: ['anna@example.com'], tags: { digest_id: D1 }, bounce: { type: 'Permanent' } } }`.

## Requirements

### Requirement: Signature of the webhook

`verifyWebhookSignature()` SHALL accept a message only with a correct HMAC-SHA256 signature of the ID, the time and the raw body. It SHALL refuse a message that is more than 5 minutes older or newer than the clock.

#### Scenario: Correct signature is accepted

- **WHEN** the function gets the example of `design.md` §2, and the clock has the time of the example
- **THEN** the result is `true`

#### Scenario: Changed body is refused (SEC-07.5)

- **WHEN** the function gets the example with one more space in the body
- **THEN** the result is `false`

#### Scenario: Old message is refused

- **WHEN** the function gets the example, and the clock is 301 seconds later
- **THEN** the result is `false`

#### Scenario: One of two signatures is enough

- **WHEN** the function gets the example with a wrong `v1` signature before the correct one
- **THEN** the result is `true`

#### Scenario: Malformed headers are refused

- **WHEN** the function gets the example with no `svix-id`, with the time `abc`, and with the signature `v1,` and `v2,<the correct signature>`
- **THEN** each result is `false`

### Requirement: Events of the email service

`POST /webhooks/resend` SHALL turn the digest off after a permanent return, a complaint or a blocked address of a digest. It SHALL save the reason. It SHALL return `200` for each signed event, also when it changes nothing. It SHALL refuse a message with a wrong signature with `401`.

#### Scenario: Permanent return turns the digest off

- **WHEN** Resend sends the signed event `bounce`
- **THEN** the response is `200`
- **AND** `email_digest_since` of U1 is `null`, and `email_stop_reason` is `bounced`

#### Scenario: Complaint and blocked address turn the digest off

- **WHEN** Resend sends the signed event `email.complained` for a digest of U1, and `email.suppressed` for a digest of U2
- **THEN** each response is `200`
- **AND** the digests of the 2 customers are off with the reasons `complained` and `suppressed`

#### Scenario: Short problem changes nothing

- **WHEN** Resend sends `bounce` with `data.bounce.type` `Transient`, signed
- **THEN** the response is `200`, and the digest of U1 is on

#### Scenario: Unknown event changes nothing

- **WHEN** Resend sends the signed events `{ type: 'email.delivered', data: {} }`, `{ type: 'new.event' }` and `bounce` with the ID of no digest
- **THEN** each response is `200`, and the digest of U1 is on

#### Scenario: Wrong signature is refused (SEC-01.3)

- **WHEN** a client sends `bounce` with a wrong signature, and then with no signature
- **THEN** each response is `401`, and the digest of U1 is on

#### Scenario: No secret refuses all messages (SEC-07.3)

- **GIVEN** `RESEND_WEBHOOK_SECRET` has no value
- **WHEN** Resend sends the signed event `bounce`
- **THEN** the response is `503`, and the digest of U1 is on

#### Scenario: Log of an event has no address (SEC-10.6)

- **WHEN** Resend sends the signed event `bounce`
- **THEN** the logger has 1 line with `email.bounced`
- **AND** no log line has `anna@example.com`

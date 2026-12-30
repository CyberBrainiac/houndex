# Delta for user-session

## ADDED Requirements

### Requirement: Old email codes are deleted

`AuthCleanupJob` SHALL also delete each `email_code` row that is older than 24 hours. The limit of the codes for an address counts the newer rows.

#### Scenario: Old email code is deleted and a new one stays

- **GIVEN** an email flow of 25 hours ago and an email flow of 23 hours ago
- **WHEN** the job runs
- **THEN** `email_code` has only the flow of 23 hours ago

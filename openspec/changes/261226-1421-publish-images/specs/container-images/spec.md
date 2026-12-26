# Delta for container-images

Shared data of the examples:

- `scripts/ci-config.test.mjs` (`node:test`) reads `.github/workflows/ci.yml` of the repository.

## ADDED Requirements

### Requirement: Published images

After a push to `main`, CI SHALL push the images `houndex-back`, `houndex-front` and `houndex-migrate` to `ghcr.io/cyberbrainiac` with the commit SHA as the tag. CI SHALL push only images that passed `pnpm test:docker` in the same job. CI SHALL NOT push images for a pull request.

#### Scenario: Images come only from main

- **WHEN** the test reads the job `images`
- **THEN** its condition needs the event `push` and the branch `main`
- **AND** it needs the jobs `checks`, `journey` and `secrets`

#### Scenario: Tests run before the push

- **WHEN** the test reads the steps of the job `images`
- **THEN** `pnpm docker:build` comes first, then `pnpm test:docker`, then `docker push`

#### Scenario: Tag is the commit

- **WHEN** the test reads the `docker push` lines of the job `images`
- **THEN** each of the 3 images has the tag `$GITHUB_SHA`
- **AND** `ci.yml` has no tag `latest`

#### Scenario: Only one job can publish (SEC-06.8)

- **WHEN** the test reads all jobs
- **THEN** only the job `images` has `packages: write`

### Requirement: CI runs of main

A new push to `main` SHALL NOT cancel a CI run of `main` that already runs. A new push to a pull request SHALL cancel the old run of this pull request.

#### Scenario: Only runs of a pull request are cancelled

- **WHEN** the test reads `concurrency` of `ci.yml`
- **THEN** `cancel-in-progress` is `${{ github.event_name == 'pull_request' }}`

### Requirement: Source of an image

Each image SHALL have the label `org.opencontainers.image.source` with the address of the repository.

#### Scenario: Images have the source label

- **WHEN** the test runs `docker inspect` for `template-back`, `template-front` and `template-migrate`
- **THEN** each label is `https://github.com/CyberBrainiac/houndex`

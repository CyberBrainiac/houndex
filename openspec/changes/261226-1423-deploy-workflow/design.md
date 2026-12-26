# Design — 261226-1423 Release from GitHub

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                | Reason                                                                                                                                                                                |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DW1 | `deploy.yml` starts only with `workflow_dispatch` and has one input: `commit`, the full SHA. The first step refuses each other form. The input goes to the shell only as an env variable.                                               | The automatic release and the rollback are the same workflow, so both have one history in GitHub. A value inside the script text could run as a command.                              |
| DW2 | One job with the environment `production` and `timeout-minutes: 15`. The developer allows only the branch `main` for this environment.                                                                                                  | A workflow of another branch then cannot read the secrets of the server.                                                                                                              |
| DW3 | The job calls `ssh` directly, with no action of another person. Options: `StrictHostKeyChecking=yes`, `HostKeyAlias=houndex`, `IdentitiesOnly=yes`, `ServerAliveInterval=30`. The key file has the mode `600` and is in `$RUNNER_TEMP`. | The key goes to no code of others. The alias keeps the address of the server out of `DEPLOY_KNOWN_HOSTS`. GitHub hides the address and the port in the log, because they are secrets. |
| DW4 | `concurrency: { group: deploy-production, cancel-in-progress: false }`.                                                                                                                                                                 | A release must not stop in the middle. GitHub keeps one waiting release, and the newest one replaces it.                                                                              |
| DW5 | After `ssh`, the job calls `https://houndex.online/backend/health` for at most 60 seconds, until `version` is the commit. A wrong answer fails the job and changes nothing on the server.                                               | Only this step sees the tunnel and Cloudflare. A failure of Cloudflare is not a reason to go back to an old version.                                                                  |
| DW6 | NEW job `deploy` in `ci.yml`: needs `images`, runs `gh workflow run deploy.yml --ref main -f commit=$GITHUB_SHA`, with the permission `actions: write` only.                                                                            | `GITHUB_TOKEN` can start `workflow_dispatch`. The CI run has no secret of the server. The job is skipped when a check fails, because `images` needs all checks.                       |
| DW7 | The job `deploy` has the condition `vars.DEPLOY_ENABLED == 'true'`. A release by hand does not need the variable.                                                                                                                       | The first merge into `main` comes before the server is ready. The developer can also stop the automatic releases with no commit.                                                      |

## 2. Flow

```mermaid
sequenceDiagram
  actor D as Developer
  participant C as ci.yml
  participant W as deploy.yml
  participant S as Server
  participant P as houndex.online
  D->>C: merge into main
  C->>C: checks, then images
  C->>W: start with the commit
  W->>S: ssh with the commit
  S-->>W: exit code of gate.sh
  W->>P: GET /backend/health
  P-->>W: version
```

## 3. Sources

- Start of a workflow with `GITHUB_TOKEN`: https://docs.github.com/en/actions/concepts/security/github_token
- Environments: https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments
- Concurrency: https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency

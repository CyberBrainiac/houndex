# Design — 261226-1418 High security holes in three packages

## 1. Decisions

| ID  | Decision                                                                                                                                                              | Reason                                                                                                                                                                                                     |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AH1 | `overrides` of `pnpm-workspace.yaml` gets `"prisma>mysql2": 3.27.0` and `"parse5@<8.1.1": 8.1.1`.                                                                     | The newest `prisma` 7 and `cheerio` still ask for the old versions. The app uses neither package directly: PostgreSQL needs no `mysql2`, and `cheerio/slim` parses with `htmlparser2`.                     |
| AH2 | `auditConfig.ignoreGhsas` gets `GHSA-42h4-gpjh-8xhf` and `GHSA-67qx-9g9r-35qr` (`domutils`).                                                                          | The fix is only in `domutils` 4. `cheerio` 1.2.0 does not work with it: `adapter.isTag is not a function`. No newer `cheerio` exists.                                                                      |
| AH3 | The comment of each ignored warning tells why the hole is not open. `getFeed()`: no code calls it. `removeSubsets()`: only the worker calls it, for pages of 3 sites. | A hostile page can only make one job of the worker slow. `safeFetch()` limits the size of a page to 5 MB, and a site job has a time limit. Remove the two lines when a `cheerio` with `domutils` 4 exists. |
| AH4 | `runChecks()` reads each entry of `ignoreGhsas`. The line directly before the entry must be a comment with a reason of 10 or more characters.                         | The ignore comments of the code have the same rule (SEC-00.4). An ignored warning with no reason stays for ever.                                                                                           |

## 2. Sources

- Settings of pnpm: https://pnpm.io/settings

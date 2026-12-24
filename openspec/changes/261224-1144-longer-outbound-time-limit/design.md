# Design — 261224-1144 Longer time limit of an outbound request

## 1. Decisions

| ID  | Decision                                                                                                                       | Reason                                                                                                           |
| --- | ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| OT1 | The time limit of an outbound call is 120 seconds. It replaces the 10 seconds of OR4 (change `261207-1140`).                   | On a slow network, one page of the Happy Monday feed (720 KB) took 88 seconds, and a DNS lookup took 16 seconds. |
| OT2 | The limit stays one constant for all hosts. It covers the wait for the rate limit, the DNS lookup, the redirects and the body. | One rule is simple. All calls come from the worker, so no user waits for an HTTP response.                       |
| OT3 | The retries do not change: 3 retries with waits of 2, 8 and 30 seconds.                                                        | A broken connection needs a new request, not a longer wait.                                                      |

## 2. Effect on the other limits

| Limit                                      | Value                               | Effect                                                                                  |
| ------------------------------------------ | ----------------------------------- | --------------------------------------------------------------------------------------- |
| Heartbeat of a run                         | 60 s                                | No effect. A timer writes it while a request waits, so the run is not stale.            |
| One request to a site that does not answer | 4 tries of 120 s, and 40 s of waits | The run fails after about 9 minutes. With 10 seconds, it failed after about 80 seconds. |
| Site job                                   | 7200 s, 2 retries                   | No effect. The first request that fails after its retries ends the run.                 |

The size limit of 5 MB (SEC-08.4) does not change.

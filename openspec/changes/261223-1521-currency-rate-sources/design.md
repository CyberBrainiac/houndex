# Design — 261223-1521 Currency sources with a backup

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                                                  | Reason                                                                                                                                                                                                |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA1 | NEW interface `CurrencyRateSource` (§2): `id`, `host` and `fetchRates()`. Each source converts its own response to `UsdRates`. A source gets `fetchJson()` in its constructor.                                                                                                                                            | The rest of the code does not know the form of an API. A test gives a fake `fetchJson()` or a fake source.                                                                                            |
| CA2 | NEW env variable `CURRENCY_RATE_SOURCES`: a comma-separated list of source IDs, with one or more IDs and no repeats. The order is the order of the reads. The default is `nbu`. A restart of the worker applies a new value. The IDs are in NEW `currency-source-ids.ts`, so `env.ts` does not import the sources.        | It is the same form as `SCRAPER_SITES`. The rates change one time a day, so a restart is fast enough.                                                                                                 |
| CA3 | NEW `CurrencyRateReader.read(now)` reads the sources in order and gives the rates of the first source that passes the check, with its ID. It writes one `Logger.warn` line for each failed source, with the ID and the error message. When all sources fail, it throws an `AggregateError` with the error of each source. | One run then uses the backup with no wait. The log and the error show each failed source. `toAppError()` already converts an `AggregateError`.                                                        |
| CA4 | The reader checks the rates of each source: each rate is a finite number more than 0, and `rateDate` is at most 7 days before or after `now`.                                                                                                                                                                             | An API that stops its updates can still answer with status 200. The bank gives the rates of the next work day, so the date can be after today. 7 days are longer than a weekend with public holidays. |
| CA5 | The reader checks the sources in `onModuleInit()`: each ID of the variable has exactly one source, and the host and the limits of that source are in `ALLOWED_HOSTS`. An error stops the start. NEW helper `isAllowedHost()` does the host check for the reader and for `AdapterRegistry`.                                | A wrong list is a bug that must show at the start, not at 09:00. The adapters of the sites have the same check.                                                                                       |
| CA6 | `nbu-rates.ts` moves to `sources/nbu.source.ts` with NEW class `NbuSource`. `toUsdRates()`, the URL and the schema do not change. `CurrencyRateJob` gets the reader in place of `fetchJson()`. The token `FETCH_JSON` goes away.                                                                                          | The job has no code of one API.                                                                                                                                                                       |
| CA7 | NEW column `source` in `currency_rate`: `varchar(20)`, null allowed. The job writes the ID of the source to the rows `UAH` and `EUR`. The row `USD` keeps null.                                                                                                                                                           | It shows if the backup gave the rate. A text column needs no migration for a new source. Null is a fixed rate or a rate from before the migration.                                                    |
| CA8 | Both rates of a run come from one source. The reader never joins the rates of two sources.                                                                                                                                                                                                                                | The rates of two sources can have different dates and methods.                                                                                                                                        |

## 2. Contract

`apps/back/src/currency-rate/currency-rate-source.ts`:

```ts
/** One API of currency rates. */
export interface CurrencyRateSource {
  /** The ID in CURRENCY_RATE_SOURCES, for example `nbu`. */
  readonly id: string;
  /** The host with its limits, the same as in ALLOWED_HOSTS. */
  readonly host: AllowedHost;
  /** Reads the rates of today, or throws. */
  fetchRates(): Promise<UsdRates>;
}

/** The USD value of 1 UAH and of 1 EUR. It moves here from nbu-rates.ts. */
export interface UsdRates {
  readonly rateDate: Date;
  readonly rates: Readonly<Record<'UAH' | 'EUR', number>>;
}
```

The module gives the reader two values: `CURRENCY_SOURCES` (all sources) and `CURRENCY_SOURCE_ORDER` (the IDs of the variable). A unit test makes the reader with `new CurrencyRateReader(sources, order)`.

To add a source: write its file and its test in `sources/`, add its ID to `currency-source-ids.ts`, its host to `ALLOWED_HOSTS` and its class to `CURRENCY_SOURCES`. A source with an API key also gets its own env variable.

## 3. One run of the job

```mermaid
flowchart TD
  S(["Rate job starts"]) --> N{"one more source in the list?"}
  N -- "yes" --> R["read the rates of the source"]
  N -- "no" --> F["throw AggregateError"]
  R --> C{"rates pass the check?"}
  C -- "yes" --> W[("save the rates and the source ID")]
  C -- "no: error or old date" --> L["log a warning"]
  L --> N
  W --> E(["Job ends"])
  F --> Q(["Queue retries the job"])
```

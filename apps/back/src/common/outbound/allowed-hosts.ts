// The one list of the hosts that the back app can call (openspec change 261207-1140, OR1).

export interface AllowedHost {
  /** The exact lower-case host name, with no wildcard, for example `api.jobs.example`. */
  host: string;
  /** The most requests to the host at one time. */
  maxConcurrent: number;
  /** The least time between two request starts, in ms. */
  minIntervalMs: number;
}

/** Each platform change adds its host here (SEC-08.1). */
export const ALLOWED_HOSTS: readonly AllowedHost[] = [
  // The official feed of Happy Monday: 30 requests per minute for each IP
  // (openspec change 261217-1338, HM1).
  { host: 'happymonday.ua', maxConcurrent: 1, minIntervalMs: 2500 },
  // The RSS search of DOU: one request every 3 s (openspec change 261217-1343, DO1).
  { host: 'jobs.dou.ua', maxConcurrent: 1, minIntervalMs: 3000 },
  // The search pages of Djinni: one request every 3 s (openspec change 261217-1344, DJ1).
  { host: 'djinni.co', maxConcurrent: 1, minIntervalMs: 3000 },
  // The rates of the National Bank of Ukraine: one request a day (openspec change 261223-0915, CR4).
  { host: 'bank.gov.ua', maxConcurrent: 1, minIntervalMs: 1000 },
  // The backup of these rates: one request when the bank fails (openspec change 261223-1522, CF3).
  { host: 'api.frankfurter.dev', maxConcurrent: 1, minIntervalMs: 1000 },
  // The emails: 5 requests a second, half of the limit of Resend (openspec change 261226-1413, ES3).
  { host: 'api.resend.com', maxConcurrent: 1, minIntervalMs: 200 },
];

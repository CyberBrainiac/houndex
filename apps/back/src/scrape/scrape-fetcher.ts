import { wait } from '@repo/shared';
import type {
  SafeFetchOptions,
  SafeResponse,
} from '../common/outbound/index.js';
import { classifyResponse } from './errors/classify-response.js';
import type { ResponseExpectation } from './errors/classify-response.js';
import { ScrapeError } from './errors/scrape.error.js';
import type { ScrapeErrorKind } from './errors/scrape.error.js';
import { toScrapeError } from './errors/to-scrape-error.js';

// The requests of one run of a site job: retries, retry budget and pace
// (openspec change 261217-1330, SE4–SE6).

/** `safeFetch()` of `apps/back/src/common/outbound/`, or a fake in a test. */
export type SafeFetchFn = (
  target: string,
  options?: SafeFetchOptions,
) => Promise<SafeResponse>;

/** The token of the SafeFetchFn of the engine (openspec change 261217-1331, EN5). */
export const SAFE_FETCH = Symbol('SAFE_FETCH');

/** One request to a site: a GET of the URL. */
export interface ScrapeRequest {
  readonly url: string;
  readonly headers?: Readonly<Record<string, string>>;
}

/** One retry, for the log of the engine. `attempt` is 1 for the first retry. */
export interface RetryInfo {
  readonly kind: ScrapeErrorKind;
  readonly attempt: number;
  readonly delayMs: number;
}

export interface ScrapeFetcherOptions {
  readonly fetch: SafeFetchFn;
  /** The run signal: it stops a wait at once. */
  readonly signal: AbortSignal;
  /** The headers of each request, for example the `User-Agent` of the bot. */
  readonly headers?: Readonly<Record<string, string>>;
  /** The factor of a retry delay of a network or server error. A test gives `() => 1`. */
  readonly jitter?: () => number;
  readonly onRetry?: (info: RetryInfo) => void;
}

/** The waits before the retries 1, 2 and 3 of a network or server error (SE4). */
const RETRY_DELAYS_MS = [2000, 8000, 30_000];
const MAX_RETRIES = RETRY_DELAYS_MS.length;
const RETRY_AFTER_DEFAULT_MS = 60_000;
const RETRY_AFTER_MAX_MS = 300_000;
/** The retries of one fetcher in all (SE5). */
const RETRY_BUDGET = 20;
/** The pace after the first overload, and its maximum (SE6). */
const PACE_START_MS = 2000;
const PACE_MAX_MS = 30_000;
const RETRYABLE = new Set<ScrapeErrorKind>(['network', 'server', 'overload']);

/** ±20% (SE4). */
// security-check-ignore SEC-07.4: the jitter of a retry delay is not a token or a code
const defaultJitter = () => 0.8 + Math.random() * 0.4;

/**
 * Sends the requests of one run with `safeFetch()`, classifies each response and retries the
 * errors that a retry can fix. One instance for each run: the retry budget and the pace cover
 * all site queries of the run (SE4–SE6).
 */
export class ScrapeFetcher {
  private readonly jitter: () => number;
  private retriesLeft = RETRY_BUDGET;
  private pace = 0;
  private calls = 0;

  constructor(private readonly options: ScrapeFetcherOptions) {
    this.jitter = options.jitter ?? defaultJitter;
  }

  /** Each call of `safeFetch()` so far, the retries included. */
  get requests(): number {
    return this.calls;
  }

  /** The extra delay before each request, after an overload (SE6). */
  get paceMs(): number {
    return this.pace;
  }

  /**
   * The response of a request. For a vacancy page that is not found, `null`. Rejects with a
   * ScrapeError, or with the abort reason of the run signal.
   */
  fetch(
    request: ScrapeRequest,
    expect: ResponseExpectation & { kind: 'list' },
  ): Promise<SafeResponse>;
  fetch(
    request: ScrapeRequest,
    expect: ResponseExpectation,
  ): Promise<SafeResponse | null>;
  async fetch(
    request: ScrapeRequest,
    expect: ResponseExpectation,
  ): Promise<SafeResponse | null> {
    const { signal } = this.options;
    let retryWait = 0;
    for (let retries = 0; ; retries++) {
      // A retry waits the longer of its own wait and the pace.
      const delay = Math.max(retryWait, this.pace);
      if (delay > 0) await wait(delay, signal);
      signal.throwIfAborted();
      const error = await this.send(request, expect);
      if (!(error instanceof ScrapeError)) return error.response;
      if (error.kind === 'overload') this.slowDown();
      if (
        !RETRYABLE.has(error.kind) ||
        retries >= MAX_RETRIES ||
        this.retriesLeft === 0
      ) {
        throw error;
      }
      this.retriesLeft -= 1;
      retryWait = this.retryDelay(error, retries);
      this.options.onRetry?.({
        kind: error.kind,
        attempt: retries + 1,
        delayMs: Math.max(retryWait, this.pace),
      });
    }
  }

  /** One call of `safeFetch()`: the response to give, or the ScrapeError. */
  private async send(
    request: ScrapeRequest,
    expect: ResponseExpectation,
  ): Promise<{ response: SafeResponse | null } | ScrapeError> {
    const accept = expect.contentTypes.join(', ');
    const headers = {
      accept,
      ...request.headers,
      ...this.options.headers,
    };
    this.calls += 1;
    let response: SafeResponse;
    try {
      response = await this.options.fetch(request.url, { headers });
    } catch (thrown) {
      const error = toScrapeError(thrown, this.options.signal);
      // The abort reason is thrown again with no change (SE3).
      if (!(error instanceof ScrapeError)) throw error;
      return error;
    }
    const result = classifyResponse(response, expect);
    if (result instanceof ScrapeError) return result;
    return { response: result.class === 'ok' ? response : null };
  }

  /** The wait before the next retry (SE4). */
  private retryDelay(error: ScrapeError, retries: number): number {
    if (error.kind === 'overload') {
      return Math.min(
        error.retryAfterMs ?? RETRY_AFTER_DEFAULT_MS,
        RETRY_AFTER_MAX_MS,
      );
    }
    return Math.round((RETRY_DELAYS_MS[retries] ?? 0) * this.jitter());
  }

  /** 2 s after the first overload, then double, at most 30 s (SE6). */
  private slowDown(): void {
    this.pace = Math.min(
      this.pace === 0 ? PACE_START_MS : this.pace * 2,
      PACE_MAX_MS,
    );
  }
}
